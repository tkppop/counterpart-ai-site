/**
 * Cloudflare Worker entry point (used with Workers Static Assets via wrangler.jsonc).
 * Static assets in ./dist are served automatically before this Worker runs.
 * POST /api/book persists leads to Cloudflare KV (BOOKINGS_KV), logs a structured
 * observability event, and optionally forwards alerts to a webhook or Google Apps Script.
 */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function sanitize(value, maxLen) {
    if (typeof value !== 'string') return '';
    return value.trim().slice(0, maxLen);
}

function jsonResponse(data, status = 200) {
    return new Response(JSON.stringify(data), {
        status,
        headers: {
            'Content-Type': 'application/json; charset=utf-8',
            'Cache-Control': 'no-store',
        },
    });
}

async function sendOptionalNotifications(lead, env) {
    const tasks = [];

    // 1. Optional simple alert webhook (Slack, Discord, ntfy, Zapier, Make, etc.)
    if (env?.ALERT_WEBHOOK_URL) {
        const summary = [
            `New Counterpart 15-min call request`,
            `Name: ${lead.name}`,
            `Email: ${lead.email}`,
            lead.phone ? `Phone: ${lead.phone}` : null,
            `Company: ${lead.company}`,
            `Focus: ${lead.agent}`,
            lead.note ? `Note: ${lead.note}` : null,
        ]
            .filter(Boolean)
            .join('\n');

        // Include both `text` (Slack) and `content` (Discord) plus structured `lead`
        tasks.push(
            fetch(env.ALERT_WEBHOOK_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    text: summary,
                    content: summary,
                    event: 'booking_received',
                    lead,
                }),
            }).catch((err) => {
                console.error('[worker /api/book] Alert webhook error:', err);
            })
        );
    }

    // 2. Optional Google Apps Script webhook (Google Sheets + Gmail)
    if (env?.GOOGLE_SCRIPT_WEBHOOK_URL) {
        const secret = env?.GOOGLE_SCRIPT_SECRET || '';
        const payload = secret ? { ...lead, secret } : lead;
        tasks.push(
            fetch(env.GOOGLE_SCRIPT_WEBHOOK_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
                redirect: 'follow',
            }).catch((err) => {
                console.error('[worker /api/book] Google webhook error:', err);
            })
        );
    }

    if (tasks.length > 0) {
        await Promise.allSettled(tasks);
    }
}

async function handleBook(request, env, ctx) {
    if (request.method === 'OPTIONS') {
        return new Response(null, { status: 204 });
    }

    if (request.method !== 'POST') {
        return jsonResponse({ ok: false, error: 'Method not allowed' }, 405);
    }

    let body;
    try {
        body = await request.json();
    } catch {
        return jsonResponse({ ok: false, error: 'Invalid JSON payload' }, 400);
    }

    if (!body || typeof body !== 'object') {
        return jsonResponse({ ok: false, error: 'Missing request payload' }, 400);
    }

    // Silently ignore honeypot bot submissions
    if (sanitize(body.website, 200)) {
        return jsonResponse({ ok: true }, 200);
    }

    const submittedAt = new Date().toISOString();
    const id = crypto.randomUUID().slice(0, 8);

    const lead = {
        id,
        status: 'new',
        name: sanitize(body.name, 120),
        email: sanitize(body.email, 180),
        phone: sanitize(body.phone, 40),
        company: sanitize(body.company, 160),
        agent: sanitize(body.agent, 180) || 'Not sure yet — help me choose',
        note: sanitize(body.note, 2000),
        sourceUrl: sanitize(body.sourceUrl, 500),
        submittedAt,
    };

    if (lead.name.length < 2) {
        return jsonResponse({ ok: false, error: 'Please enter your full name.' }, 400);
    }
    if (!EMAIL_RE.test(lead.email)) {
        return jsonResponse({ ok: false, error: 'Please enter a valid work email address.' }, 400);
    }
    if (lead.company.length < 2) {
        return jsonResponse({ ok: false, error: 'Please enter your company name.' }, 400);
    }

    const hasKv = Boolean(env?.BOOKINGS_KV);
    const hasGoogleWebhook = Boolean(env?.GOOGLE_SCRIPT_WEBHOOK_URL);

    if (!hasKv && !hasGoogleWebhook) {
        return jsonResponse(
            {
                ok: false,
                code: 'NOT_CONFIGURED',
                error: 'Booking storage is not configured yet.',
            },
            503
        );
    }

    // Primary persistence: Cloudflare Workers KV
    if (hasKv) {
        const key = `booking:${submittedAt}:${id}`;
        try {
            await env.BOOKINGS_KV.put(key, JSON.stringify(lead), {
                metadata: {
                    name: lead.name,
                    email: lead.email,
                    phone: lead.phone,
                    company: lead.company,
                    agent: lead.agent,
                    submittedAt,
                },
            });
        } catch (err) {
            console.error('[worker /api/book] KV write error:', err);
            return jsonResponse(
                {
                    ok: false,
                    error: 'Could not save your booking request right now. Please try again.',
                },
                502
            );
        }
    }

    // Structured event log for Cloudflare Workers Observability
    console.log(
        JSON.stringify({
            event: 'booking_received',
            id: lead.id,
            name: lead.name,
            email: lead.email,
            phone: lead.phone || null,
            company: lead.company,
            agent: lead.agent,
            submittedAt: lead.submittedAt,
        })
    );

    // Optional alert webhook / Google Sheets forwarding (non-blocking when KV saved it)
    const notifyPromise = sendOptionalNotifications(lead, env);
    if (ctx && typeof ctx.waitUntil === 'function') {
        ctx.waitUntil(notifyPromise);
    } else {
        await notifyPromise;
    }

    return jsonResponse({ ok: true, id: lead.id, saved: true }, 200);
}

export default {
    async fetch(request, env, ctx) {
        const url = new URL(request.url);
        if (url.pathname === '/api/book') {
            return handleBook(request, env, ctx);
        }
        return new Response('Not found', { status: 404 });
    },
};
