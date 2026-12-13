# Architecture

## Overview

```
Browser (Angular SPA, PWA)
        │  JSON over HTTPS, session cookie + CSRF token
        ▼
Django + Django REST Framework  ──  PostgreSQL
        ▲
        │  hourly
Cleanup job (management command) deletes expired guests
```

Frontend and API run on the same subdomain, so the session cookie works without any cross-site setup.

## Repository layout

```
backend/    Django project
frontend/   Angular app
docs/       documentation
```

## Backend

| App | Responsibility |
|---|---|
| `accounts` | login, logout, current user, password change, guest accounts and their cleanup |
| `tracker` | applications, notes, watchlist |

Every model that belongs to a user has a foreign key to that user, and every queryset is filtered by the logged-in user. That way nobody ever sees someone else's data.

## Data model

### Application

| Field | Type | Notes |
|---|---|---|
| `user` | FK → User | owner |
| `company` | text | required |
| `website` | URL | required |
| `role` | text | default "Fullstack Developer" |
| `location` | text | optional |
| `work_mode` | choice | `remote` (default), `hybrid`, `on_site` |
| `status` | choice | see below, default `not_applied` |
| `applied_on` | date | set to today when the status first leaves `not_applied`, never overwritten, read-only in the API |
| `responded_on` | date | set to today on the first status after `awaiting_response` (calls, interviews, offer, both rejections), never overwritten, read-only in the API |
| `next_step` | text | optional |
| `next_step_on` | date | optional appointment |
| `job_ad_url` | URL | optional |
| `contact` | text | optional |
| `salary_expectation` | text | optional |
| `created_at`, `updated_at` | datetime | |

Text fields hold at most 120 characters (next step 200, salary expectation 60), URLs 500, note texts 5000. Lists come newest first, notes by last update.

Statuses: `not_applied`, `awaiting_response`, `intro_call_scheduled`, `further_interview`, `offer`, `rejected_after_application`, `rejected_after_interview`.

### Note

| Field | Type | Notes |
|---|---|---|
| `application` | FK → Application | deleted with the application |
| `title` | text | title or text is required (database constraint) |
| `text` | text | |
| `created_at`, `updated_at` | datetime | |

### WatchItem

| Field | Type | Notes |
|---|---|---|
| `user` | FK → User | owner |
| `company` | text | required |
| `website` | URL | required |
| `careers_url` | URL | optional |
| `location` | text | optional |
| `plan` | choice | `apply` (default), `watch` |
| `note` | text | optional |
| `created_at`, `updated_at` | datetime | |

### Guest marker

A guest is a temporary user named `guest-<random id>` with the flag `is_guest` on the user model. `date_joined` is the creation time, the guest expires three hours later. All data the guest creates belongs to that user and is deleted with it after three hours. Guest users have no usable password.

## Authentication

- Django session authentication. The frontend fetches a CSRF cookie before the first write.
- Login attempts are rate limited per IP with DRF throttling; the counters live in the database cache (ADR 0011).
- There is no registration endpoint. I create my own account through the Django admin.

## Guest access

1. "Log in as guest" creates a new temporary guest user with its own guest ID, fills it with sample data and starts a session.
2. The guest session expires after three hours. Every request from a guest older than three hours is rejected, even before cleanup has run.
3. Logging out deletes the guest account immediately.
4. A management command runs every hour and deletes all expired guests, together with their data.
5. Limits: at most 30 active guests at a time, 5 guest logins per IP (IPv6 per /64 network) and hour, and per guest 50 applications, 50 notes and 30 watchlist entries. The sample data counts. Reaching a limit returns `429` and creates nothing, also for `convert`.
6. Sample data: seven applications covering every status, three notes and three watchlist entries, with dates relative to the day of the login. One application is due for a follow-up and two have an appointment in the next week.

The cleanup runs as `python manage.py delete_expired_guests`.

Guests can't change a password or open the admin.

## Frontend

- Standalone components, signals, OnPush change detection, lazy-loaded routes
- One service per resource for API access
- Pages: dashboard (start page), login, applications, watchlist, PDF overview, imprint, privacy policy and a 404 page
- Lists show at most 10 entries per page; entries open as cards with their details and notes
- One light design with a single palette in `_variables.scss`, no dark mode (ADR 0015)
- Summary figures, filters and sorting are computed in the browser from the loaded list
- All texts in German and English
- PDF through the browser's print dialog with its own print stylesheet. Page numbers sit in `@page` margin boxes, which also hide the browser's own header and footer. The preview shows the whole A4 page scaled down to the available width
- Guests see a blue demo notice under the navigation with the time their data is deleted
- Installable as a PWA. The Angular service worker caches only the app shell (HTML, JavaScript, CSS, fonts, translations, icons) and never API responses (ADR 0013). It is only active in the production build
- Without a connection a yellow notice under the navigation says that data can't be loaded or saved
- A `429` in a form names the demo limit that is reached. On the guest login a `429` says too many guest logins came from the network, a `503` says the demo is busy

## Deployment

Jobtrail runs with Docker on my Hetzner Cloud server (ADR 0014). `compose.prod.yaml` starts three containers in their own network:

- `db`: PostgreSQL, no port outside the network
- `backend`: Django with gunicorn, collects the admin static files on start
- `frontend`: nginx with the built Angular app and the admin static files

Both app containers listen only on localhost. The nginx on the server handles HTTPS and sends `/api/` and `/admin/` to the backend and everything else to the frontend (template in `deploy/nginx/jobtrail.conf`). That makes one proxy in front of Django, so `DJANGO_NUM_PROXIES` is `1`.

Settings come from `.env.production` on the server. `.env.production.example` lists the variables.

First deployment:

```bash
docker compose -f compose.prod.yaml up -d --build
docker compose -f compose.prod.yaml exec backend python manage.py migrate
docker compose -f compose.prod.yaml exec backend python manage.py createcachetable
docker compose -f compose.prod.yaml exec backend python manage.py createsuperuser
```

Update: `git pull`, then `docker compose -f compose.prod.yaml up -d --build` and `migrate`.

A cron job on the server runs `delete_expired_guests` every hour.
