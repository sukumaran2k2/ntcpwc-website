#!/bin/bash
# NTCPWC CMS Restore Script
# Usage: ./restore.sh <db_backup.sql.gz> [uploads_backup.tar.gz]

set -euo pipefail

COMPOSE_DIR="$(cd "$(dirname "$0")/.." && pwd)"
source "${COMPOSE_DIR}/.env"

DB_BACKUP="${1:?Usage: $0 <db_backup.sql.gz> [uploads_backup.tar.gz]}"
UPLOADS_BACKUP="${2:-}"

echo "⚠️  This will REPLACE the current database. Press Ctrl+C to cancel."
sleep 5

# Restore database (Postgres runs in its own stack, container name "ntcpwc-pg")
echo "Restoring database from ${DB_BACKUP}..."
gunzip -c "${DB_BACKUP}" | docker exec -i ntcpwc-pg psql -U "${DATABASE_USERNAME}" "${DATABASE_NAME}"
echo "  ✓ Database restored"

# Restore uploads (optional)
if [[ -n "${UPLOADS_BACKUP}" ]]; then
  echo "Restoring uploads from ${UPLOADS_BACKUP}..."
  docker compose -f "${COMPOSE_DIR}/docker-compose.yml" \
    run --rm --entrypoint="" cms tar xzf - -C / < "${UPLOADS_BACKUP}"
  echo "  ✓ Uploads restored"
fi

echo "✅ Restore complete. Restart the services: docker compose restart cms web"
