<p align="center">
  <img src=".github/assets/header.svg" width="100%" alt="Jobtrail. Made for my own job search. Applications, appointments and notes in one place, with response rate and reminders to follow up.">
</p>

<p align="center">
  <a href="https://jobtrail.jensbaumann.com/"><img src="https://raw.githubusercontent.com/JensBaumannDev/JensBaumannDev/main/assets/btn-live.webp" height="46" alt="Jobtrail live demo"></a>
</p>

---

## Table of Contents
1. [Introduction](#introduction)
2. [Features](#features)
3. [Tech Stack](#tech-stack)
4. [Installation & Setup](#installation--setup)
5. [API](#api)
6. [Project Structure](#project-structure)
7. [Testing](#testing)
8. [Key Decisions](#key-decisions)
9. [Deployment](#deployment)
10. [License](#license)

---

## Introduction

**Jobtrail** is the job application tracker I built for my own job search. A spreadsheet worked for the first few applications, but it never told me which company still owed me an answer, when my next interview was or where I should follow up.

Jobtrail keeps applications, interviews, notes and the companies I want to apply to in one place. A summary shows the response rate, upcoming appointments and follow-ups that are due, and a PDF overview prints the whole search on one A4 page.

There is no registration. I log in with my own account, and everyone else can try the app as a guest: every guest gets a separate demo account with sample data, which is deleted after three hours.

The project has its own frontend and backend: an **Angular** app that can be installed as a PWA and a **Django REST** API with session login. The interface is in German and English.

---

## Features

* **Applications:** Company, website, role, location, work mode, status, next step with an appointment date, job ad link, contact person and salary expectation. The date applied and the date of the first response are set automatically when the status changes.
* **Seven statuses:** Not applied, awaiting response, intro call scheduled, further interview, offer, rejected after application and rejected after interview, each with its own colour.
* **Dashboard:** The start page shows what comes next, the key figures (active applications, response rate, appointments in the next seven days, follow-ups due after 14 days without an answer) and the applications by status, laid out as the way from "not applied" to "offer" with rejections apart.
* **Search, filters and sorting:** Search while typing, filter by status, "remote only" and "follow-up due", sort by company, location, next step, status and date applied. Lists show ten entries per page.
* **Notes:** Several notes per application, shown when I open its card, next to the facts. Applications and watchlist entries open as cards inside the list, and add forms open at the top of the list.
* **Watchlist:** Companies I'm interested in, with careers page, location and a plan. One click turns an entry into an application, and the note comes along.
* **PDF overview:** Choose title, sections, columns and statuses, see a live A4 preview and print it or save it as a PDF.
* **Undo instead of confirm:** Every delete happens right away and can be taken back from a toast.
* **Guest demo:** Every guest gets their own temporary account with sample data. Nobody sees anyone else's entries, and everything is deleted after three hours or on logout.
* **PWA:** Installable on desktop and phone. The app shell works offline and shows a clear message when there is no connection.
* **Languages:** German and English.
* **Design:** One light design with a gradient page head, grey and lilac surfaces and white cards. There is no dark mode.
* **Accessibility:** WCAG AA, full keyboard navigation, a minimum font size of 16px and sizes in `rem`, working down to 320px width.

---

## Tech Stack

<img src=".github/assets/stack.svg" width="100%" alt="Backend: Python, Django, Django REST, PostgreSQL. Frontend: Angular, TypeScript, SCSS. Ops and tools: Docker, Nginx, Linux, Git.">

* **Frontend:** Angular 21 (standalone components, signals, OnPush, lazy-loaded routes), TypeScript, SCSS with BEM, ngx-translate, Angular service worker
* **Backend:** Python 3.14, Django 6.1, Django REST Framework 3.18
* **Authentication:** Django sessions in HttpOnly cookies with CSRF protection, login rate limits per IP
* **Database:** PostgreSQL 18
* **Deployment:** Docker & Docker Compose, gunicorn, nginx, Let's Encrypt
* **Quality:** pytest, pytest-django, pytest-cov, Vitest, Prettier

---

## Installation & Setup

### Prerequisites
* [Docker Desktop](https://www.docker.com/products/docker-desktop/) (includes Docker Compose)
* [Node.js](https://nodejs.org/) 24 with npm
* [Git](https://git-scm.com/)

PostgreSQL and Python run inside Docker and do not need to be installed locally.

### 1. Clone the repository
```bash
git clone https://github.com/JensBaumannDev/Jobtrail.git
cd Jobtrail
```

### 2. Create the environment file
```bash
cp backend/.env.example backend/.env
```
Set your own `DJANGO_SECRET_KEY`. The `.env` file contains secrets and is never committed.

### 3. Start the database and the backend
```bash
docker compose up -d --build
```

### 4. Prepare the database
```bash
docker compose exec backend python manage.py migrate
docker compose exec backend python manage.py createcachetable
docker compose exec backend python manage.py createsuperuser
```
`createcachetable` creates the table for the login rate limit. The superuser is your own account, since there is no registration. The guest login works right away.

### 5. Start the frontend
```bash
cd frontend
npm install
npm start
```
The app opens at `http://localhost:4200`. The dev server forwards `/api` to the backend on port 8000 (`proxy.conf.json`).

---

## API

The Django REST API lives under `/api/` and answers in JSON. Login uses a Django session in an HttpOnly cookie, so every write request needs the CSRF token from `auth/csrf/`.

Account endpoints are under `auth/` (login, guest login, logout, current user, password change). Applications, notes and the watchlist are plain REST resources, plus `watchlist/{id}/convert/` to turn an entry into an application. Every query is filtered by the logged-in user, so someone else's object returns `404`.

Logins are limited to 10 and guest logins to 5 per IP and hour. A guest can create at most 50 applications, 50 notes and 30 watchlist entries, and at most 30 guests can be active at the same time. All endpoints with examples are in [`docs/api.md`](docs/api.md).

---

## Project Structure

```text
Jobtrail/
├── backend/
│   ├── config/                # Settings and URLs
│   ├── accounts/              # User, session login, guests with sample data, cleanup, rate limits
│   ├── tracker/               # Applications, notes, watchlist
│   ├── Dockerfile             # Development image
│   ├── Dockerfile.prod        # Production image with gunicorn
│   └── requirements.txt
├── frontend/
│   ├── public/                # Fonts, icons, manifest, translations (i18n/de.json, en.json)
│   ├── nginx/                 # nginx inside the production frontend container
│   └── src/
│       ├── app/
│       │   ├── components/    # Building blocks: lists, forms, details, filters, pager, status distribution, PDF preview, footer, toast
│       │   ├── pages/         # Dashboard, login, applications, watchlist, PDF overview, legal pages, 404
│       │   ├── services/      # API access, session, toasts, language, connection
│       │   └── core/          # Filters, sorting, summary and PDF logic as plain functions
│       └── styles/            # SCSS abstracts and base styles
├── deploy/                    # nginx template for the server
├── docs/                      # Scope, architecture, API and decision records
├── compose.yaml               # Development: db and backend
└── compose.prod.yaml          # Server: db, backend with gunicorn, frontend with nginx
```

---

## Testing

The backend was developed test-first and has about 500 tests. They cover every endpoint with success and each error case, isolation between users and guests, guest expiry and cleanup, rate limits and the number of database queries per list. The tests run inside the container against PostgreSQL:
```bash
docker compose exec backend pytest --cov
```

The frontend has about 160 unit tests for filters, sorting, the summary, services and components:
```bash
cd frontend
npx ng test --watch=false
npm run build
```

**Code style:** functions with at most 14 lines, files with at most 400 lines, clear names without abbreviations, strict TypeScript without `any` in the frontend.

---

## Key Decisions

Every larger decision is written down with its reason in [`docs/decisions/`](docs/decisions/). A few of them:

* **Temporary guest users instead of one demo account.** With a shared demo account, visitors would see and change each other's entries, and whatever they type would stay in the database. Every guest login creates its own user with sample data, which is deleted after three hours, on logout or by an hourly cleanup.
* **Session cookie instead of a token.** Frontend and API run under one subdomain, and there is only one real user. A Django session in an HttpOnly cookie with CSRF protection is simpler, can't be read by scripts, and logout takes effect on the server immediately.
* **Undo instead of a confirmation dialog.** Confirmation dialogs get clicked away without reading. Deleting removes the item at once and shows a toast with "Undo". The request only goes out after ten seconds.
* **PDF through the browser's print dialog.** The PDF should look exactly like the live preview. Printing the same markup with a print stylesheet guarantees that, without a PDF library on the server.
* **Summary and filters in the frontend.** I'll have a few dozen applications, a few hundred at most. The API returns them in one request, and signals calculate figures, filters and sorting instantly while typing. A test keeps the number of queries for that request constant.
* **Offline only the app shell.** The service worker caches the app itself, never API responses. My data and guest data never stay on a device, and there is no sync logic to get wrong.

---

## Deployment

The live version runs on my Hetzner Cloud server with `compose.prod.yaml`:

* **nginx** on the host terminates HTTPS with a Let's Encrypt certificate, forwards `/api/` and `/admin/` to gunicorn and everything else to the frontend container. The template is in `deploy/nginx/`.
* The frontend container serves the built Angular app with security headers and cache rules that keep service worker updates fresh.
* All containers run in their own network. The app containers are bound to `127.0.0.1` and only reachable through nginx, the database has no port outside.
* The backend collects the admin static files on start. Settings and secrets come from an environment file on the server, `.env.production.example` lists the variables.
* A cron job runs `delete_expired_guests` every hour.

---

## License

No license, all rights reserved. You can read the code, but not reuse or host it.

---

<a href="mailto:info@jensbaumann.com"><img src="https://raw.githubusercontent.com/JensBaumannDev/JensBaumannDev/main/assets/contact.webp" width="100%" alt="Got a job, a project or just an idea? I'd love to hear from you."></a>

<p align="center">
  <a href="https://jensbaumann.com/"><img src="https://raw.githubusercontent.com/JensBaumannDev/JensBaumannDev/main/assets/btn-portfolio.webp" height="46" alt="Portfolio: jensbaumann.com"></a>
  <a href="https://www.linkedin.com/in/jens-baumann-7a6866315/"><img src="https://raw.githubusercontent.com/JensBaumannDev/JensBaumannDev/main/assets/btn-linkedin.webp" height="46" alt="LinkedIn"></a>
  <a href="https://www.malt.de/profile/jensbaumann"><img src="https://raw.githubusercontent.com/JensBaumannDev/JensBaumannDev/main/assets/btn-malt.webp" height="46" alt="Malt"></a>
  <a href="mailto:info@jensbaumann.com"><img src="https://raw.githubusercontent.com/JensBaumannDev/JensBaumannDev/main/assets/btn-email.webp" height="46" alt="Email: info@jensbaumann.com"></a>
</p>
