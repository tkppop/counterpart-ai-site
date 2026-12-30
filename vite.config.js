import { defineConfig, loadEnv } from 'vite';
import tailwindcss from '@tailwindcss/vite';

/**
 * Local dev middleware so POST /api/book works during `npm run dev`.
 * In production, Vercel uses `/api/book.js` and Cloudflare Pages uses `/functions/api/book.js`.
 */
function localBookingApiPlugin() {
  return {
    name: 'local-booking-api',
    configureServer(server) {
      server.middlewares.use('/api/book', async (req, res) => {
        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ ok: false, error: 'Method not allowed' }));
          return;
        }

        let raw = '';
        req.on('data', (chunk) => {
          raw += chunk;
        });

        req.on('end', async () => {
          res.setHeader('Content-Type', 'application/json');
          let payload;
          try {
            payload = JSON.parse(raw || '{}');
          } catch {
            res.statusCode = 400;
            res.end(JSON.stringify({ ok: false, error: 'Invalid JSON payload' }));
            return;
          }

          if (payload.website) {
            res.statusCode = 200;
            res.end(JSON.stringify({ ok: true }));
            return;
          }

          const env = loadEnv(server.config.mode, process.cwd(), '');
          const webhookUrl = env.GOOGLE_SCRIPT_WEBHOOK_URL || process.env.GOOGLE_SCRIPT_WEBHOOK_URL;

          if (webhookUrl) {
            try {
              const upstream = await fetch(webhookUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
                redirect: 'follow',
              });
              if (!upstream.ok) {
                res.statusCode = 502;
                res.end(JSON.stringify({ ok: false, error: 'Upstream webhook returned an error' }));
                return;
              }
              res.statusCode = 200;
              res.end(JSON.stringify({ ok: true, delivered: true }));
              return;
            } catch (err) {
              res.statusCode = 502;
              res.end(JSON.stringify({ ok: false, error: 'Failed to reach Google webhook' }));
              return;
            }
          }

          // Local dev preview when GOOGLE_SCRIPT_WEBHOOK_URL is not configured yet
          console.log('[dev /api/book] Received booking request:', payload);
          res.statusCode = 200;
          res.end(JSON.stringify({ ok: true, delivered: false, mode: 'dev-preview' }));
        });
      });
    },
  };
}

export default defineConfig({
  plugins: [tailwindcss(), localBookingApiPlugin()],
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
});
