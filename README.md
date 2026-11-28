# TEA N TAlk Front-End MVP

A responsive HTML + CSS + JavaScript prototype for a meetup/community platform.

## Run it

1. Keep `index.html`, `style.css`, and `script.js` in the same folder.
2. Open `index.html` in a browser.

## Configure livestream access on Vercel

Set `ACCESS_CODE` and `LIVE_STREAM_URL` as server-side environment variables in the Vercel project settings. Update `ACCESS_CODE` there before each live session; do not put the code in browser JavaScript. The `/api/verify-live-code` endpoint returns the livestream URL only after a correct code is submitted.

## Configure event reservations

1. Run `supabase-reservations.sql` in the Supabase SQL Editor. It creates the event and reservation tables, seeds the current event with a capacity of 30, and installs an atomic reservation function that prevents duplicate phone numbers for the same event.
2. Set `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` in Vercel Project Settings > Environment Variables. Keep the service role key server-side; never add it to browser code.
3. Redeploy the Vercel project. The homepage will load the current attendee count, disable reservations at capacity, and accept reservations through `/api/reservations`.

The reservation API is available when served by Vercel (or `vercel dev` with the environment variables configured); opening `index.html` directly does not provide the API route.

### Run the API locally

1. Link the project to Vercel with `npx vercel link` and authenticate if prompted.
2. Add the two Supabase variables to `.env.local` (copy the names from `.env.example`) or pull the configured Vercel values with `npx vercel env pull .env.local`. Do not commit `.env.local`.
3. Run `npx vercel dev` from the project root and open the local URL it prints. Do not use a static file server (including `npx serve` or VS Code Live Server); those do not run `/api/reservations`.

The Supabase SQL setup must be run in the correct Supabase project before reservations can be saved. The service role key must only be configured as a server-side environment variable in `.env.local` and Vercel.

## Current prototype features

- Responsive homepage
- Upcoming events
- Event reservations with Supabase persistence
- Live-stream placeholder
- Live chat mockup
- Recording library
- Community feed
- Groups
- Activities
- Premium membership section
- Mobile navigation
- Toast notifications

## Next development stage

Connect the UI to:
- User authentication
- Database
- Real event management
- Video storage
- Live streaming provider
- Subscription/payment gateway
- Admin dashboard
- Community moderation
