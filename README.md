# TEA N TAlk Front-End MVP

A responsive HTML + CSS + JavaScript prototype for a meetup/community platform.

## Run it

1. Keep `index.html`, `style.css`, and `script.js` in the same folder.
2. Open `index.html` in a browser.

## Configure livestream access on Vercel

Set `ACCESS_CODE` and `LIVE_STREAM_URL` as server-side environment variables in the Vercel project settings. Update `ACCESS_CODE` there before each live session; do not put the code in browser JavaScript. The `/api/verify-live-code` endpoint returns the livestream URL only after a correct code is submitted.

## Current prototype features

- Responsive homepage
- Upcoming events
- Event registration demo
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
