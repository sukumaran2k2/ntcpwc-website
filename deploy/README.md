# NTCPWC Deployment Guide

## First-time setup

### 1. Generate secrets
```bash
cd deploy/
bash scripts/setup-secrets.sh > .env
# Edit .env — fill in SMTP details, domain URLs
```

### 2. Start locally (development)
```bash
# In project root
docker compose -f deploy/docker-compose.yml -f deploy/docker-compose.dev.yml up
# CMS admin: http://localhost:1337/admin
# Website:   http://localhost:3000
```

### 3. Create the first admin user
Visit http://localhost:1337/admin and create your admin account.

### 4. Configure roles in Strapi admin
- Settings → Administration Panel → Roles → Editor: grant Create/Update on all content types, NO publish permission
- Settings → Administration Panel → Roles → Reviewer: grant Read/Update/Publish on all content types

Done automatically when Strapi starts (`cms/src/index.js`):
- the Public role gets read access (find/findOne) to the website's content types;
- a "Website revalidation" webhook to `WEBSITE_REVALIDATE_URL` is created, so published changes appear on the site within seconds.

Anonymous API requests can never read drafts (`cms/src/middlewares/published-only.js`).

### 5. Optional: API token for draft preview
Settings → API Tokens → Create new token → Token type = Read-only.
Add it as `STRAPI_API_TOKEN` in `.env`. Only needed to preview unpublished drafts on the website.

### 6. Import the original website content (fresh database only)
The importer reads `cms/scripts/seed-data/*.json` (the original website's content) and uploads images from `web/public`. Entries that already exist are skipped.
```bash
# local development
cd cms && npm run seed

# inside Docker, with the website's images mounted
docker compose -f deploy/docker-compose.yml run --rm -v "$(pwd)/web/public:/opt/web-public" cms npm run seed -- --assets=/opt/web-public
```
When moving to the IIT server, restore a backup instead (see below).

### 7. Production deploy
```bash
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
3. Copy backup: `scp backup.sql.gz user@iitserver:/opt/backups/`
4. Restore: `bash deploy/scripts/restore.sh backup.sql.gz uploads.tar.gz`
5. Update DNS: `www.ntcpwc.iitm.ac.in → server IP`
6. Use `nginx.conf` (place SSL cert from IIT IT)

## Approval workflow

| Role | Can do |
|------|--------|
| Editor | Create drafts, edit, set reviewStatus = pending_review |
| Reviewer | Review, approve (publish), reject with note |
| Admin | Everything |

Editors set `reviewStatus = pending_review` → reviewers get email → reviewer opens preview link → publishes or rejects with `reviewNote`.
