#!/usr/bin/env bash
# Builds the production images here, ships them to the server over SSH and restarts the stack.
# The server only runs images: it is too small to build them. See docs/deploy.md.
#
# Usage: scripts/deploy.sh [version]      (default: git describe, e.g. v0.1.0)
# Env overrides: DEPLOY_HOST (mmi), DEPLOY_DIR (/opt/ironrune), SITE_URL, BASE_PATH, PUBLIC_API_URL.
set -euo pipefail
cd "$(dirname "$0")/.."

HOST=${DEPLOY_HOST:-mmi}
DIR=${DEPLOY_DIR:-/opt/ironrune}
SITE_URL=${SITE_URL:-https://mmi24c16.mmi-troyes.fr}
BASE_PATH=${BASE_PATH:-/ironrune}
PUBLIC_API_URL=${PUBLIC_API_URL:-$SITE_URL$BASE_PATH/api}
PLATFORM=${DEPLOY_PLATFORM:-linux/amd64}
VERSION=${1:-$(git describe --tags --always --dirty)}

if [[ $VERSION == *-dirty ]]; then
  echo "Uncommitted changes: commit them or pass a version explicitly." >&2
  exit 1
fi

step() { printf '\n\033[1m==> %s\033[0m\n' "$*"; }

step "Build ironrune-api:$VERSION ($PLATFORM)"
docker buildx build --platform "$PLATFORM" --target prod -f apps/api/Dockerfile -t "ironrune-api:$VERSION" --load .

step "Build ironrune-web:$VERSION ($PLATFORM, $SITE_URL$BASE_PATH)"
docker buildx build --platform "$PLATFORM" --target prod -f apps/web/Dockerfile \
  --build-arg "NEXT_PUBLIC_SITE_URL=$SITE_URL$BASE_PATH" \
  --build-arg "NEXT_PUBLIC_BASE_PATH=$BASE_PATH" \
  --build-arg "NEXT_PUBLIC_API_URL=$PUBLIC_API_URL" \
  -t "ironrune-web:$VERSION" --load .

step "Ship images to $HOST"
docker save "ironrune-api:$VERSION" "ironrune-web:$VERSION" | gzip | ssh "$HOST" 'gunzip | docker load'
scp -q docker-compose.prod.yml deploy/apache-ironrune.conf deploy/backup.sh "$HOST:$DIR/"

step "Restart the stack on $HOST:$DIR"
# Sent as an argument, not on stdin: `docker compose exec` reads stdin and would swallow the rest of the script.
remote=$(cat <<EOF
set -euo pipefail
cd "$DIR"
test -f .env || { echo "Missing $DIR/.env (template: deploy/.env.example)" >&2; exit 1; }
# Dump the database before migrations run (skipped on the first deploy).
if [ -n "\$(docker compose -f docker-compose.prod.yml ps -q db 2>/dev/null)" ]; then ./backup.sh; fi
if grep -q '^IRONRUNE_VERSION=' .env; then
  sed -i 's/^IRONRUNE_VERSION=.*/IRONRUNE_VERSION=$VERSION/' .env
else
  echo 'IRONRUNE_VERSION=$VERSION' >> .env
fi
docker compose -f docker-compose.prod.yml up -d --no-build --remove-orphans
for i in \$(seq 1 30); do
  if docker compose -f docker-compose.prod.yml exec -T api wget -qO- http://127.0.0.1:4000/health/ready >/dev/null 2>&1; then
    echo "API ready"; break
  fi
  [ "\$i" = 30 ] && { echo "API not ready after 60 s" >&2; docker compose -f docker-compose.prod.yml logs --tail 50 api; exit 1; }
  sleep 2
done
# Keep only the running version of our own images (the disk is small). Never prune globally: other stacks share the daemon. Roll back by deploying an older tag.
docker image ls --format '{{.Repository}}:{{.Tag}}' | grep -E '^ironrune-(web|api):' | grep -v ':$VERSION\$' | xargs -r docker rmi || true
for svc in api web; do
  image=\$(docker inspect --format '{{.Config.Image}}' "\$(docker compose -f docker-compose.prod.yml ps -q \$svc)")
  echo "\$svc runs \$image"
  [ "\$image" = "ironrune-\$svc:$VERSION" ] || { echo "\$svc does not run $VERSION" >&2; exit 1; }
done
EOF
)
ssh "$HOST" "bash -c $(printf '%q' "$remote")" </dev/null

step "Deployed $VERSION: $SITE_URL$BASE_PATH"
