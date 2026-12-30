# Counterpart Website

Production-ready marketing site for **Counterpart**, built with **Vite** + **Tailwind CSS v4** (compiled at build time—no Play CDN) and bundled **Lucide** icons. Ready for zero-config deployment on **Vercel** or **Cloudflare Pages**, with a built-in `/api/book` serverless endpoint backed by **Google Sheets**, **Gmail**, and **Google Calendar**.

## Local Development

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
npm run preview
```

## Deploy to Vercel

1. Go to [vercel.com/new](https://vercel.com/new) and import `tkppop/counterpart-ai-site`.
2. Vercel auto-detects **Vite** (`npm run build` → `dist`) and automatically deploys [`api/book.js`](./api/book.js) at `/api/book`.
3. Add environment variables in **Project Settings → Environment Variables** (see below), then redeploy.

## Deploy to Cloudflare (Workers & Pages)

1. Go to **Cloudflare Dashboard → Workers & Pages → + Create application → From Git repository → Connect GitHub** and select `tkppop/counterpart-ai-site`.
2. Configure the build settings:
   - **Build command:** `npm run build`
   - **Deploy command:** `npx wrangler deploy`
3. Cloudflare reads [`wrangler.jsonc`](./wrangler.jsonc), serves your Vite static assets from `dist/`, runs [`worker/index.js`](./worker/index.js) on `/api/book`, and applies [`public/_headers`](./public/_headers).
4. Add environment variables in **Settings → Variables and Secrets** (see below), then trigger a redeploy. *(Legacy Cloudflare Pages is also supported via [`functions/api/book.js`](./functions/api/book.js).)*

## Connect Google Sheets, Gmail & Google Calendar (~2 minutes)

The "Book a 15-Min Call" modal submits to `/api/book`, which validates the submission, filters bot spam, and forwards it to a free **Google Apps Script Web App** that logs leads to Google Sheets and sends Gmail notifications.

1. **Create a Google Sheet** (e.g., `Counterpart Leads`).
2. In the Sheet, open **Extensions → Apps Script**, replace the editor contents with [`google-apps-script/Code.gs`](./google-apps-script/Code.gs), and save.
3. Click **Run** on `testSetup` once to create the formatted `Booking Requests` tab and authorize Sheets + Gmail permissions.
4. *(Optional)* In Apps Script **Project Settings → Script Properties**, add:
   - `NOTIFICATION_EMAIL`: email address to notify (defaults to your Google account email)
   - `CALENDAR_BOOKING_URL`: your Google Calendar Appointment Schedule URL (included in the prospect confirmation email)
   - `WEBHOOK_SECRET`: any random string (set the same value as `GOOGLE_SCRIPT_SECRET` in Vercel/Cloudflare)
5. Click **Deploy → New deployment → Web app**:
   - **Execute as:** `Me`
   - **Who has access:** `Anyone`
   - Copy the Web app URL (ends in `/exec`).
6. In **Vercel** or **Cloudflare Pages**, set these environment variables:
   - `GOOGLE_SCRIPT_WEBHOOK_URL` = your Apps Script `/exec` URL *(required for live form delivery)*
   - `GOOGLE_SCRIPT_SECRET` = same secret if you set `WEBHOOK_SECRET` *(optional)*
   - `VITE_CALENDAR_BOOKING_URL` = your [Google Calendar Appointment Schedule](https://calendar.google.com) link *(optional — adds instant slot booking in the modal & confirmation screen)*
   - `VITE_CONTACT_EMAIL` = fallback email address shown if the form endpoint is unavailable *(optional)*
