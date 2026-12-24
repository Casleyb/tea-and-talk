# Tea & Talk: project structure and build brief

## What this project is

Tea & Talk is a live talk show held at Los Barbados Lounge (KNUST, Mango Road). The website lets people:

1. Reserve a seat for the next show.
2. Watch the show live if they can't be there, using an access code.
3. Watch past shows in the recorded library.

The host uses the reservation list to take attendance on the day.

## Stack: keep it as it is

- Plain HTML, CSS and JavaScript. No framework and no build step.
- Vercel serverless functions in `api/` (CommonJS, `module.exports`).
- Supabase Postgres, reached only from `api/` with the service role key.
- Full-length recordings hosted outside the repo.

Do not add React, Next.js, a bundler or an ORM.

## Target structure

```text
tea-and-talk/
├── api/                              # Each file here is a public endpoint
│   ├── reservations.js               # GET seat count, POST a reservation
│   ├── attendance.js                 # Host only: list, check in, undo
│   └── verify-live-code.js           # Check code, record online attendance, return stream URL
│
├── lib/                              # Server-only helpers, never sent to the browser
│   ├── supabase.js                   # Config, headers, RPC calls
│   ├── http.js                       # JSON responses, body parsing, method checks
│   └── validate.js                   # Name, phone and secret-code checks
│
├── public/                           # Everything the browser can load
│   ├── index.html
│   ├── recorded-library.html
│   ├── host.html                     # Host attendance page (noindex)
│   ├── css/
│   │   ├── base.css                  # Variables, reset, light and dark themes
│   │   ├── components.css            # Navbar, buttons, cards, dialogs, toast, footer
│   │   ├── home.css
│   │   ├── library.css
│   │   └── host.css
│   ├── js/
│   │   ├── site-ui.js                # Theme, menu, splash, loader (all pages)
│   │   ├── api-client.js             # Shared fetch and error handling
│   │   ├── home.js                   # Starts the home page
│   │   ├── reservations.js           # Reservation dialog
│   │   ├── livestream.js             # Livestream dialog
│   │   ├── recordings.js             # Builds recording cards and the player
│   │   ├── library.js                # Starts the library page
│   │   └── host.js                   # Host attendance page
│   ├── data/
│   │   ├── event.json                # The next show: edit for each event
│   │   └── recordings.json           # Past shows: add one entry per recording
│   └── images/
│       ├── logos/
│       ├── events/
│       └── recordings/
│
├── supabase/
│   └── migrations/
│       ├── 0001_reservations.sql     # The existing SQL, unchanged
│       └── 0002_attendance.sql       # Attendance table and functions
│
├── tests/                            # API and phone-number tests (node --test)
├── .env.example
├── .gitignore
└── README.md
```

## Where the current files go

| Now | Move to |
| --- | --- |
| `index.html`, `recorded-library.html` | `public/` |
| `style.css` | Split across `public/css/` |
| Inline `<style>` in `recorded-library.html` | `public/css/library.css` |
| `site-ui.js` | `public/js/site-ui.js`, plus the menu code from `script.js` |
| `script.js` | Split into `home.js`, `reservations.js`, `livestream.js`, `recordings.js` and `api-client.js` |
| `api/reservations.js`, `api/verify-live-code.js` | Stay in `api/`; shared code moves to `lib/` |
| `supabase-reservations.sql` | `supabase/migrations/0001_reservations.sql` |
| `tea-and-talk-logo 2.png` | `public/images/logos/tea-and-talk.png` |
| `los-barbados-logo.png` | `public/images/logos/los-barbados.png` |
| `communicate.jpg` | `public/images/events/communicate.jpg` |
| `leadership ph.jpg` | `public/images/recordings/leadership.jpg` |
| `enough of the boxers ph.jpg` | `public/images/recordings/enough-of-the-boxers.jpg` |
| `tnt expectationn.jpg` | `public/images/recordings/expectations.jpg` |
| `video.MP4`, `video 2.MP4`, `video exp.mp4` | An external video host; do not delete the originals |

Use lowercase names with hyphens and no spaces. Update every reference when a file moves. Leave the ignored `meethub/` folder alone.

## Data files

`public/data/event.json`. The API reads the event ID from this file too, so it is never hard-coded elsewhere.

```json
{
  "id": "you-talk-but-do-you-communicate",
  "title": "YOU TALK. BUT DO YOU COMMUNICATE",
  "when": "FRIDAY • 7:30 PM",
  "venue": "Los Barbados Lounge, KNUST, Mango Road",
  "host": "Bismark Adu Appiah",
  "image": "/images/events/communicate.jpg"
}
```

`public/data/recordings.json`. Both the home page and the library page build their cards from this file.

```json
[
  {
    "id": "leadership",
    "title": "Leadership",
    "description": "Leadership lessons for building stronger teams.",
    "duration": "18 min",
    "poster": "/images/recordings/leadership.jpg",
    "videoUrl": "REPLACE_WITH_HOSTED_VIDEO_URL"
  }
]
```

Each new event also needs a row in `tea_talk_events` with the same ID. Never put the access code, stream URL or host code in these files, because everything in `public/` is visible to visitors.

## How attendance works

Reservation and attendance are separate facts. A reservation means "I plan to come". Attendance means "this person was there".

1. **Reserve:** a visitor gives their name and phone number. The existing seat limit stays.
2. **In person:** the host opens `host.html`, enters the host code, finds the person and presses **Check in**. The host can also add a walk-in or undo a mistake.
3. **Online:** a viewer enters their name, phone number and access code. A correct code records them as an online attendee, then opens the stream. No reservation is needed, and online viewers do not use up seats.

The host page shows totals for reserved, checked in at the venue, watching online, and reserved but not checked in.

### Database: `0002_attendance.sql`

Table `tea_talk_attendance`:

| Column | Notes |
| --- | --- |
| `id` | Primary key |
| `event_id` | References `tea_talk_events` |
| `name`, `phone` | As entered |
| `phone_key` | Standardised phone number |
| `channel` | `in_person` or `online` |
| `checked_in_at` | Defaults to now |

Rules:

- Unique on `(event_id, phone_key)`, so checking in twice counts once.
- If someone recorded as online is later checked in at the venue, change them to `in_person`. Never change `in_person` to `online`.
- `054 064 2585`, `+233 54 064 2585` and `00233 54 064 2585` must produce the same `phone_key`. The current SQL only strips symbols, so it treats these as different people. Use the same key when checking for duplicate reservations.
- Do not change or delete existing reservations.
- Enable row level security, and allow only `service_role` to run the functions.

### API

| Endpoint | Who | Purpose |
| --- | --- | --- |
| `GET /api/reservations` | Public | Seat count only, never names or phones |
| `POST /api/reservations` | Public | Create a reservation |
| `POST /api/verify-live-code` | Public | Takes `name`, `phone`, `code`; checks the code first |
| `POST /api/attendance` | Host code | `action` is `list`, `check_in` or `undo` |

If saving online attendance fails after a correct code, log the error and still let the viewer in.

## Environment variables

```text
SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=
ACCESS_CODE=
LIVE_STREAM_URL=
HOST_CODE=
```

- `HOST_CODE` must differ from `ACCESS_CODE` and be at least 12 characters, because it protects guests' phone numbers. Send it in the request body, never in a URL.
- Compare codes on the server with a constant-time check.
- `.gitignore` must cover `.env`, `.env.local`, `.env.*.local`, `.vercel/` and `node_modules/`.

## Fix these existing problems

- "Join an event" says the visitor is registered but saves nothing. Make it open the reservation dialog.
- After a successful reservation, the form stays visible because `display:grid` overrides the `hidden` attribute. Add `[hidden]{display:none!important}`.
- "LIVE NOW", "34:12" and the chat quotes are hard-coded. Remove them.
- The recorded library page has no menu button on phones, and its Library and Community links point to sections that don't exist.
- The footer says "MeetHub". Change it to Tea & Talk and link the real Instagram and TikTok accounts. Remove LinkedIn and Newsletter unless real links are supplied.
- In dark mode, the small play icon is nearly white on a white circle.

## Order of work

Finish and check each step before starting the next.

1. Move files into the new folders and fix paths. The site should look and behave the same.
2. Move event and recording details into the JSON files.
3. Split the CSS and JavaScript.
4. Add the attendance SQL and API.
5. Build `host.html` and update the livestream form.
6. Fix the existing problems listed above.
7. Update `README.md` with setup steps and a short "before each show" checklist.

Ask the owner before deleting files, running SQL on the live database or deploying.

## Done when

- Both public pages load under `vercel dev` with no console errors or missing files.
- Pages work at 375 px and 1280 px wide, in light and dark mode.
- Reserving works, and the same phone number in another format is rejected as a duplicate.
- A reserved guest can be checked in, checked in again without being counted twice, and undone.
- A walk-in can be added.
- A wrong access code records nothing. A correct one records an online attendee and opens the stream.
- `/api/attendance` returns nothing useful without the host code.
- Adding one entry to `recordings.json` shows the recording on both pages.
- No secret appears anywhere in `public/`.
