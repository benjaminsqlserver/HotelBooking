# StayScape — Hotel Booking Platform

A full-stack hotel booking site built with **Next.js** (frontend) and **Django** (API):

- 🗺️ **Maps** — search results and hotel locations on interactive Leaflet / OpenStreetMap maps with price pins
- 💳 **Payments** — Stripe Checkout, with a built-in Stripe test-mode simulator for demos
- 💬 **Trip planner chat** — an AI travel assistant (Claude) that drafts itineraries and recommends bookable hotels
- 📊 **Admin dashboard** — revenue and occupancy KPIs, charts, booking management, hotel and room editing
- 🔐 JWT authentication, live room availability, overbooking protection, cancellations and refunds

![Search with map](docs/screenshots/02-search-paris-map.png)

| Admin dashboard | Trip planner |
|---|---|
| ![Admin](docs/screenshots/14-admin-overview.png) | ![Planner](docs/screenshots/13-planner-conversation.png) |

📘 **[User manual](docs/USER_MANUAL.md)** ([Word version](docs/StayScape_User_Manual.docx)) · 🖼️ **[All screenshots](docs/screenshots/)**

---

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 16 (App Router, TypeScript), Tailwind CSS 4, React Leaflet |
| Backend | Django 6, Django REST Framework, SimpleJWT, django-cors-headers |
| Payments | Stripe Checkout Sessions + webhook (`stripe` Python SDK) |
| AI | Anthropic Claude via the official `anthropic` Python SDK |
| Database | SQLite for development (swap `DATABASES` for PostgreSQL in production) |
| Tests | Django test runner (API), Playwright (end-to-end, with screenshots) |

## Project layout

```
backend/    Django project (config/) and the hotels app: models, API, payments, planner, seed data
frontend/   Next.js app: pages in src/app, shared UI in src/components, API client in src/lib
e2e/        Playwright end-to-end tests; they write screenshots to docs/screenshots
docs/       User manual and screenshots
```

## Getting started

Prerequisites: **Python 3.12+** and **Node.js 20+**.

### 1. Backend (http://localhost:8000)

```bash
cd backend
python -m venv .venv
.venv/Scripts/activate            # Windows
# source .venv/bin/activate       # macOS / Linux
pip install -r requirements.txt
python manage.py migrate
python manage.py seed             # demo hotels, users and 6 months of bookings
python manage.py runserver 8000
```

### 2. Frontend (http://localhost:3000)

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:3000 and sign in with a demo account:

| Role | Username | Password |
|---|---|---|
| Traveller | `demo` | `demo12345` |
| Administrator | `admin` | `admin12345` |

Test card: `4242 4242 4242 4242`, any future expiry, any CVC.

## Configuration

Backend settings are read from environment variables (see `backend/.env.example`):

| Variable | Purpose |
|---|---|
| `DJANGO_SECRET_KEY`, `DJANGO_DEBUG`, `DJANGO_ALLOWED_HOSTS` | Standard Django settings. Set a real secret and `DJANGO_DEBUG=0` in production. |
| `CORS_ALLOWED_ORIGINS`, `FRONTEND_URL` | Where the Next.js site is served. |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Turn on real Stripe Checkout. Without them, the built-in test-mode simulator is used. |
| `ANTHROPIC_API_KEY`, `ANTHROPIC_MODEL` | Turn on the Claude trip planner (default model `claude-opus-5-5`). Without a key, a rule-based planner answers. |

The frontend reads `NEXT_PUBLIC_API_URL` (default `http://localhost:8000/api`).

### Payments

- **Test mode (default):** the payment form accepts Stripe's published test cards (`4242…` succeeds, `4000 0000 0000 0002` is declined) and no money moves.
- **Stripe mode:** with `STRIPE_SECRET_KEY` set, **Pay** creates a Stripe Checkout Session and redirects to Stripe's hosted page. The booking is confirmed when the guest returns (the session is verified server-side) and by the webhook at `POST /api/payments/webhook/`. For local testing: `stripe listen --forward-to localhost:8000/api/payments/webhook/`.

Card numbers never reach the Django server in Stripe mode.

### Trip planner

The planner sends the conversation and the live hotel catalogue to Claude. Claude answers with an itinerary and tags any hotel it recommends, and the API turns those tags into bookable hotel cards. The request uses low effort for fast chat replies and turns on Anthropic's server-side refusal fallback. If the API is unreachable, the rule-based planner answers instead, so the chat never breaks.

## API overview

| Method & path | Description |
|---|---|
| `POST /api/auth/register/`, `POST /api/auth/login/`, `POST /api/auth/refresh/`, `GET /api/auth/me/` | Accounts and JWT tokens |
| `GET /api/hotels/?q=&check_in=&check_out=&guests=&stars=&max_price=` | Search (only hotels with availability for the dates) |
| `GET /api/hotels/{slug}/?check_in=&check_out=` | Hotel detail with per-room availability |
| `GET /api/cities/` | Destinations |
| `GET/POST /api/bookings/`, `GET /api/bookings/{id}/` | The signed-in user's bookings |
| `POST /api/bookings/{id}/pay/`, `/verify/`, `/cancel/` | Pay, confirm Stripe return, cancel |
| `GET /api/payments/config/`, `POST /api/payments/webhook/` | Payment mode, Stripe webhook |
| `POST /api/planner/` | Trip planner chat |
| `GET /api/admin/stats/` | Dashboard KPIs and charts (staff only) |
| `/api/admin/bookings/`, `/api/admin/hotels/`, `/api/admin/room-types/` | Admin management (staff only) |

The full Django admin is at `/django-admin/`.

## Testing

```bash
# API tests (17 tests)
cd backend && python manage.py test hotels

# End-to-end tests (14 tests). Resets the demo data, starts both servers if
# they are not already running, and saves screenshots to docs/screenshots/.
cd e2e && npm install && npx playwright test
```

The end-to-end suite uses your installed Google Chrome. To use Playwright's bundled Chromium instead, run `npx playwright install chromium` and set `PW_CHANNEL=""`. The output of the latest run is in [`docs/screenshots/test-run.txt`](docs/screenshots/test-run.txt).

## Production notes

- Use PostgreSQL and set `DJANGO_SECRET_KEY`, `DJANGO_DEBUG=0`, `DJANGO_ALLOWED_HOSTS` and `CORS_ALLOWED_ORIGINS`.
- Serve Django with gunicorn or uvicorn behind HTTPS, and run `python manage.py collectstatic`.
- Build the frontend with `npm run build && npm start` (or deploy it to any Next.js host), with `NEXT_PUBLIC_API_URL` pointing at the API.
- Register the Stripe webhook endpoint in the Stripe dashboard and set `STRIPE_WEBHOOK_SECRET`.
- Demo images are loaded from Unsplash. Replace them with the hotels' own photos.
