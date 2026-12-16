# NTCPWC Deployment Guide

## Architecture

The database runs as its **own stack**, separate from the app (`cms` + `web`):

- `docker-compose.db.yml` — Postgres only. Start, stop, back up, restore and upgrade it
  without ever touching the app containers.
- `docker-compose.yml` — the app (`cms`, `web`). Connects to Postgres over a shared
  Docker network, not a hardcoded link in the same file.

They're connected by one external Docker network (`ntcpwc_shared`), created once per
server:
```bash
docker network create ntcpwc_shared
```

## First-time setup

### 1. Generate secrets
```bash
cd deploy/
bash scripts/setup-secrets.sh > .env
# Edit .env — fill in SMTP details, domain URLs
```

### 2. Start the database stack (once, independently)
```bash
docker network create ntcpwc_shared   # one-time, per server
docker compose -f deploy/docker-compose.db.yml up -d
```
This is the only stack you touch to restart Postgres, upgrade its image, or do
maintenance — the app containers don't need to come down for any of that.

### 3. Start locally (development)
```bash
# In project root
docker compose -f deploy/docker-compose.yml -f deploy/docker-compose.dev.yml up
# CMS admin: http://localhost:1337/admin
# Website:   http://localhost:3000
```

### 4. Create the first admin user
Visit http://localhost:1337/admin and create your admin account.

### 5. Assign roles in Strapi admin
Settings → Administration Panel → Users → invite people and give each one a role:
- **Author** writes and edits content and sets Review status to "Pending review". They cannot publish, unpublish or mark content "Approved" (enforced in `cms/src/plugins/ops`).
- **Editor** is the reviewer: approves and publishes.
- **Super Admin** does everything, including users, roles and site analytics.

The first time Strapi starts, Editors get "View site analytics", "View review queue and content health" and "Refresh the website", and Authors get "View review queue and content health". Change any role under Settings → Roles → *role* → Plugins; the permissions are "View site analytics", "View review queue and content health", "Refresh the website" and "Export newsletter subscribers" (Super Admin only by default).

Done automatically when Strapi starts (`cms/src/index.js`):
- the Public role gets read access (find/findOne) to the website's content types;
- a "Website revalidation" webhook to `WEBSITE_REVALIDATE_URL` is created, so published changes appear on the site within seconds.

Anonymous API requests can never read drafts (`cms/src/middlewares/published-only.js`).

### 6. Draft preview
The Content Manager's **Open preview** button shows an unpublished product, service, research or facility on the real website. It needs no API token: the website proves itself with `STRAPI_PREVIEW_SECRET` (set the same value as `DRAFT_SECRET` on the website, which `docker-compose.yml` does for you). The website must be reachable from the editor's browser at `NEXT_PUBLIC_URL`.

### 6b. Shared secret for website → Strapi writes
`ANALYTICS_SECRET` must be identical in the website and Strapi. The website's server uses it to send page views and newsletter signups to Strapi; without it both are switched off (the endpoints answer 503).

### 7. Import the original website content (fresh database only)
The importer reads `cms/scripts/seed-data/*.json` (the original website's content) and uploads images from `web/public`. Entries that already exist are skipped.
```bash
# local development
cd cms && npm run seed

# inside Docker, with the website's images mounted
docker compose -f deploy/docker-compose.yml run --rm -v "$(pwd)/web/public:/opt/web-public" cms npm run seed -- --assets=/opt/web-public
```
When moving to the IIT server, restore a backup instead (see below).

### 8. Production deploy
```bash
# Database stack first (if not already running — see step 2)
docker compose -f deploy/docker-compose.db.yml up -d

# Then the app stack
docker compose -f deploy/docker-compose.yml up -d --build
```

## Backup

Nightly automatic backup via cron:
```bash
chmod +x deploy/scripts/backup.sh
echo "0 2 * * * /opt/ntcpwc/deploy/scripts/backup.sh >> /var/log/ntcpwc-backup.log 2>&1" | crontab -
```

## IIT Server migration

1. Copy the repo to the server
2. Copy `.env` (never commit it)
3. `docker network create ntcpwc_shared` (one-time), then `docker compose -f deploy/docker-compose.db.yml up -d`
4. Copy backup: `scp backup.sql.gz user@iitserver:/opt/backups/`
5. Restore: `bash deploy/scripts/restore.sh backup.sql.gz uploads.tar.gz`
6. Start the app: `docker compose -f deploy/docker-compose.yml up -d --build`
7. Update DNS: `www.ntcpwc.iitm.ac.in → server IP`
8. Use `nginx.conf` (place SSL cert from IIT IT)

## Approval workflow

| Role | Can do |
|------|--------|
| Author | Create drafts, edit, set Review status = Pending review |
| Editor (reviewer) | Review, approve, publish, reject with a note |
| Super Admin | Everything |

An author sets `reviewStatus = pending_review` → it appears under **Needs review** on the admin home page and in **Website tools** (and reviewers are emailed if `REVIEWER_EMAILS` and SMTP are set) → the reviewer opens **Open preview**, then publishes or rejects with `reviewNote`.

## Admin dashboard

The Strapi admin has these additions (all under `cms/src/admin` and `cms/src/plugins`):

| Where | What |
|-------|------|
| Home → *Website visits* | 7-day visitors, page views and active visitors |
| Home → *Needs review* | Drafts waiting for a reviewer |
| **Site analytics** (menu) | Visitors, page views, sessions, bounce rate, top pages, sources, devices, browsers, countries; chart and table views |
| **Website tools** (menu) | Review queue, content health (published / pending / rejected / missing cover image), *Refresh website now*, newsletter subscribers CSV |
| **Site Settings** (Content Manager) | Footer links, social links, contact emails, footer text and an announcement banner shown above the navigation bar |
| **Newsletter Subscriber** (Content Manager) | Signups from the website footer |

## Staff dashboard on the website

The website's **Staff Login** (`/login`) signs staff in with their Strapi account (the same email and password as the CMS) and opens `/staff`: analytics, review queue, content health and tools, in light or dark mode. Each person only sees what their Strapi role allows; the website never decides permissions itself.

**Editing content.** The sidebar of `/staff` is a full content editor: lists with search, sorting and filters, then forms for products, services, research, facilities, training, programs, media & news, gallery albums, people, job openings, the home page, gallery layout and site settings, plus the newsletter subscriber list. It includes an image/file library with upload, repeatable items (specs, photos, slides, FAQs…) with reordering, automatic web addresses (slugs), draft / review / publish, unpublish, discard changes, delete and a draft preview. Nothing is duplicated: it reads and writes the same Strapi content through a locked-down proxy (`/api/staff/cms`), so Strapi's roles and validation still decide what each person can do.

- Fields, their order and which are required come from Strapi (Content-Type Builder and Settings → Configure the view), so a field added in Strapi appears in the editor automatically. A **new content type** needs one line in `web/lib/staff-cms.js` to appear in the sidebar.
- Authors see **Submit for review**; Editors and Super Admins see **Approve & publish** and **Send back**. Changing an approved entry as an Author sends it back to review.
- Uploads up to 100 MB go through the website. If a reverse proxy sits in front (see `nginx.conf`), raise its `client_max_body_size` to at least 100m.

- The website keeps the sign-in in two httpOnly, SameSite=Strict cookies (`ntcpwc_staff`, `ntcpwc_staff_rt`) that browser scripts cannot read, and renews Strapi's 30-minute access token automatically until the Strapi session ends.
- Set `CMS_PUBLIC_URL` (website environment) to the CMS address, e.g. `https://cms.ntcpwc.iitm.ac.in`, to show the "Open the CMS" buttons.
- "Forgot password?" asks Strapi to email a reset link, so Strapi needs working SMTP settings.
- `/login` and `/staff` are excluded from search engines and from analytics.

## Analytics and cookies

Analytics are first-party and self-hosted: page views are stored in Strapi's own database (table `analytics_pageviews`), with no IP address, and are deleted after 400 days (`ANALYTICS_RETENTION_DAYS`). Dashboard days use `ANALYTICS_TIMEZONE` (default Asia/Kolkata).

The website only records a page view after the visitor accepts **Analytics** cookies, and it respects Do Not Track and Global Privacy Control. The visitor's choice is saved in the `ntcpwc_consent` cookie (one year), so it applies on every page; "Cookie settings" in the footer reopens it. Cookies used:

| Cookie | Purpose | Needs consent |
|--------|---------|---------------|
| `ntcpwc_consent` | Remembers the cookie choice | No (necessary) |
| `ntcpwc_staff`, `ntcpwc_staff_rt` | Keep staff signed in to the dashboard (staff only) | No (necessary) |
| `ntcpwc_vid` | Anonymous visitor id, 1 year | Analytics |
| `ntcpwc_sid` | Visit id, ends with the browser session | Analytics |
| theme / text size / language (browser storage, `googtrans`) | Remember display preferences | Functional |

Because only consenting visitors are counted, the dashboard shows a lower bound of real traffic.
