#!/bin/bash
# NTCPWC CMS Nightly Backup
# Cron: 0 2 * * * /opt/ntcpwc/deploy/scripts/backup.sh >> /var/log/ntcpwc-backup.log 2>&1

set -euo pipefail

BACKUP_DIR="/opt/backups/ntcpwc"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
RETAIN_DAYS=30
COMPOSE_DIR="$(cd "$(dirname "$0")/.." && pwd)"

# Load environment variables
source "${COMPOSE_DIR}/.env"

echo "[$(date '+%Y-%m-%d %H:%M:%S')] Starting backup..."

mkdir -p "${BACKUP_DIR}/db" "${BACKUP_DIR}/uploads"

# ─── Database backup ─────────────────────────────────────────────────────────
# Postgres runs in its own stack (docker-compose.db.yml), container name "ntcpwc-pg" —
# we talk to it directly by container name so this script doesn't care which compose
# file (or host) manages it.
DB_BACKUP="${BACKUP_DIR}/db/ntcpwc_${TIMESTAMP}.sql.gz"
docker exec ntcpwc-pg pg_dump -U "${DATABASE_USERNAME}" "${DATABASE_NAME}" | gzip > "${DB_BACKUP}"
echo "  ✓ Database backup: ${DB_BACKUP}"

# ─── Uploads backup ──────────────────────────────────────────────────────────
UPLOADS_BACKUP="${BACKUP_DIR}/uploads/uploads_${TIMESTAMP}.tar.gz"
docker compose -f "${COMPOSE_DIR}/docker-compose.yml" \
  run --rm --entrypoint="" cms tar czf - /opt/app/public/uploads > "${UPLOADS_BACKUP}"
echo "  ✓ Uploads backup: ${UPLOADS_BACKUP}"

# ─── Clean up old backups ────────────────────────────────────────────────────
find "${BACKUP_DIR}/db" -name "*.sql.gz" -mtime +${RETAIN_DAYS} -delete
find "${BACKUP_DIR}/uploads" -name "*.tar.gz" -mtime +${RETAIN_DAYS} -delete
echo "  ✓ Cleaned backups older than ${RETAIN_DAYS} days"

echo "[$(date '+%Y-%m-%d %H:%M:%S')] Backup complete."
