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
- Settings → Roles → Editor: grant Create/Update on all content types, NO publish permission
- Settings → Roles → Reviewer: grant Read/Update/Publish on all content types
- Settings → Roles → Public: grant Read-only (find, findOne) on all PUBLISHED content types

### 5. Create a read-only API token
Settings → API Tokens → Create new token → Full access = Read only
Copy the token → add to `STRAPI_API_TOKEN` in `.env`

### 6. Configure webhook in Strapi
Settings → Webhooks → Create:
- URL: `http://web:3000/api/revalidate`
- Headers: `x-revalidate-secret: <your STRAPI_REVALIDATE_SECRET>`
- Events: entry.publish, entry.unpublish, entry.delete

### 7. Run the seed script (one time)
```bash
docker compose -f deploy/docker-compose.yml exec cms node scripts/seed.js
```

### 8. Production deploy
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
