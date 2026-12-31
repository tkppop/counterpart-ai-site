/**
 * Cloudflare Worker entry point (used with Workers Static Assets via wrangler.jsonc).
 * Static assets in ./dist are served automatically before this Worker runs.
 * Non-asset routes like POST /api/book are handled here.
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

async function handleBook(request, env) {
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

    const lead = {
        name: sanitize(body.name, 120),
        email: sanitize(body.email, 180),
        phone: sanitize(body.phone, 40),
        company: sanitize(body.company, 160),
        agent: sanitize(body.agent, 180) || 'Not sure yet — help me choose',
        note: sanitize(body.note, 2000),
        sourceUrl: sanitize(body.sourceUrl, 500),
        submittedAt: new Date().toISOString(),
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

    const webhookUrl = env?.GOOGLE_SCRIPT_WEBHOOK_URL;
    if (!webhookUrl) {
        return jsonResponse(
            {
                ok: false,
                code: 'NOT_CONFIGURED',
                error: 'Booking webhook is not configured yet.',
            },
            503
        );
    }

    const secret = env?.GOOGLE_SCRIPT_SECRET || '';
    const forwardPayload = secret ? { ...lead, secret } : lead;

    try {
        const upstream = await fetch(webhookUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(forwardPayload),
            redirect: 'follow',
        });

        const text = await upstream.text();
        let parsed = null;
        try {
            parsed = JSON.parse(text);
        } catch {
            // Apps Script may return plain text if customized
        }

        if (!upstream.ok || (parsed && parsed.ok === false)) {
            console.error('[worker /api/book] Upstream error:', upstream.status, text.slice(0, 300));
            return jsonResponse(
                {
                    ok: false,
                    error: 'Could not save your booking request right now. Please try again.',
                },
                502
            );
        }

        return jsonResponse({ ok: true, delivered: true }, 200);
    } catch (err) {
        console.error('[worker /api/book] Fetch error:', err);
        return jsonResponse(
            {
                ok: false,
                error: 'Could not reach the booking service right now. Please try again.',
            },
            502
        );
    }
}

export default {
    async fetch(request, env) {
        const url = new URL(request.url);
        if (url.pathname === '/api/book') {
            return handleBook(request, env);
        }
        return new Response('Not found', { status: 404 });
    },
};
