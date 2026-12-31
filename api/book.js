/**
 * Vercel Serverless Function: POST /api/book
 * Validates booking submissions and forwards them to Google Apps Script
 * (which logs to Google Sheets and sends Gmail notifications).
 */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function sanitize(value, maxLen) {
    if (typeof value !== 'string') return '';
    return value.trim().slice(0, maxLen);
}

export default async function handler(req, res) {
    if (req.method === 'OPTIONS') {
        res.status(204).end();
        return;
    }

    if (req.method !== 'POST') {
        res.status(405).json({ ok: false, error: 'Method not allowed' });
        return;
    }

    let body = req.body;
    if (typeof body === 'string') {
        try {
            body = JSON.parse(body);
        } catch {
            res.status(400).json({ ok: false, error: 'Invalid JSON payload' });
            return;
        }
    }

    if (!body || typeof body !== 'object') {
        res.status(400).json({ ok: false, error: 'Missing request payload' });
        return;
    }

    // Silently ignore honeypot bot submissions
    if (sanitize(body.website, 200)) {
        res.status(200).json({ ok: true });
        return;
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
        res.status(400).json({ ok: false, error: 'Please enter your full name.' });
        return;
    }
    if (!EMAIL_RE.test(lead.email)) {
        res.status(400).json({ ok: false, error: 'Please enter a valid work email address.' });
        return;
    }
    if (lead.company.length < 2) {
        res.status(400).json({ ok: false, error: 'Please enter your company name.' });
        return;
    }

    const webhookUrl = process.env.GOOGLE_SCRIPT_WEBHOOK_URL;
    if (!webhookUrl) {
        res.status(503).json({
            ok: false,
            code: 'NOT_CONFIGURED',
            error: 'Booking webhook is not configured yet.',
        });
        return;
    }

    const secret = process.env.GOOGLE_SCRIPT_SECRET || '';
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
            console.error('[api/book] Upstream webhook error:', upstream.status, text.slice(0, 300));
            res.status(502).json({
                ok: false,
                error: 'Could not save your booking request right now. Please try again.',
            });
            return;
        }

        res.status(200).json({ ok: true, delivered: true });
    } catch (err) {
        console.error('[api/book] Fetch error:', err);
        res.status(502).json({
            ok: false,
            error: 'Could not reach the booking service right now. Please try again.',
        });
    }
}
