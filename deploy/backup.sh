#!/bin/sh
# Dumps the IronRune database and keeps the last 7 dumps.
# Cron (/etc/cron.d/ironrune-backup): 30 3 * * * root /opt/ironrune/backup.sh >> /var/log/ironrune-backup.log 2>&1
# Restore: docker compose -f docker-compose.prod.yml exec -T db pg_restore -U ironrune -d ironrune --clean --if-exists < FILE
set -eu
umask 077 # dumps hold password hashes
cd "$(dirname "$0")"
dir=${BACKUP_DIR:-/opt/backups/ironrune}
mkdir -p "$dir"
file="$dir/ironrune-$(date +%Y%m%d-%H%M%S).dump"
docker compose -f docker-compose.prod.yml exec -T db pg_dump -U ironrune -Fc ironrune > "$file.tmp"
mv "$file.tmp" "$file"
ls -1t "$dir"/ironrune-*.dump | tail -n +8 | xargs -r rm --
echo "$(date -Is) backup $file"
