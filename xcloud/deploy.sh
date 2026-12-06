#!/bin/bash
set -euo pipefail

# Pinterest Engine - xCloud Deployment Script
# Deploys both API (NestJS) and Web (Next.js) to xCloud Web Apps server

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"

# xCloud configuration - update these for your environment
XCLOUD_HOST="${XCLOUD_HOST:-}"
XCLOUD_USER="${XCLOUD_USER:-}"
XCLOUD_SITE_PATH="${XCLOUD_SITE_PATH:-}"
SSH_KEY="${SSH_KEY:-}"

if [ -z "$XCLOUD_HOST" ] || [ -z "$XCLOUD_USER" ] || [ -z "$XCLOUD_SITE_PATH" ]; then
  echo "Error: Set XCLOUD_HOST, XCLOUD_USER, and XCLOUD_SITE_PATH environment variables"
  echo ""
  echo "Example:"
  echo "  export XCLOUD_HOST=your-server.xcloud.host"
  echo "  export XCLOUD_USER=your-site-user"
  echo "  export XCLOUD_SITE_PATH=/home/your-site-user/htdocs"
  echo "  export SSH_KEY=~/.ssh/your_key  # optional"
  exit 1
fi

SSH_OPTS="-o StrictHostKeyChecking=no -o ConnectTimeout=10"
if [ -n "$SSH_KEY" ]; then
  SSH_OPTS="$SSH_OPTS -i $SSH_KEY"
fi

ssh_cmd() {
  ssh $SSH_OPTS "$XCLOUD_USER@$XCLOUD_HOST" "$@"
}

scp_cmd() {
  scp $SSH_OPTS "$@"
}

echo "=== Pinterest Engine Deployment ==="
echo "Host: $XCLOUD_HOST"
echo "User: $XCLOUD_USER"
echo "Path: $XCLOUD_SITE_PATH"
echo ""

# Step 1: Build locally
echo "[1/6] Building API..."
cd "$PROJECT_ROOT"
pnpm install --frozen-lockfile
cd packages/db && npx prisma generate && cd "$PROJECT_ROOT"
cd apps/api && npx nest build && cd "$PROJECT_ROOT"

echo "[2/6] Building Web..."
cd apps/web && npx next build && cd "$PROJECT_ROOT"

# Step 2: Create deployment archive
echo "[3/6] Creating deployment archive..."
DEPLOY_DIR=$(mktemp -d)
ARCHIVE="$DEPLOY_DIR/pinterest-engine-deploy.tar.gz"

tar czf "$ARCHIVE" \
  --exclude='node_modules' \
  --exclude='.next/cache' \
  --exclude='.git' \
  --exclude='apps/extension' \
  apps/api/dist \
  apps/api/package.json \
  apps/web/.next \
  apps/web/public \
  apps/web/package.json \
  apps/web/next.config.ts \
  packages/db/prisma \
  packages/db/package.json \
  packages/shared/package.json \
  package.json \
  pnpm-lock.yaml \
  pnpm-workspace.yaml \
  docker-compose.yml

echo "  Archive: $(du -h "$ARCHIVE" | cut -f1)"

# Step 3: Upload
echo "[4/6] Uploading to server..."
scp_cmd "$ARCHIVE" "$XCLOUD_USER@$XCLOUD_HOST:$XCLOUD_SITE_PATH/deploy.tar.gz"

# Step 4: Deploy on server
echo "[5/6] Deploying on server..."
ssh_cmd << 'REMOTE_SCRIPT'
set -euo pipefail
cd "$XCLOUD_SITE_PATH"

# Backup current deployment
if [ -d "current" ]; then
  BACKUP="backup-$(date +%Y%m%d-%H%M%S)"
  cp -r current "$BACKUP"
  echo "  Backed up to $BACKUP"
  # Keep only last 3 backups
  ls -dt backup-* 2>/dev/null | tail -n +4 | xargs rm -rf 2>/dev/null || true
fi

# Extract new deployment
mkdir -p current
cd current
tar xzf ../deploy.tar.gz
rm ../deploy.tar.gz

# Install production dependencies
corepack enable && corepack prepare pnpm@latest --activate 2>/dev/null || npm i -g pnpm
pnpm install --frozen-lockfile --prod

# Generate Prisma client
cd packages/db && npx prisma generate && cd ../..

# Run migrations if any pending
cd packages/db && npx prisma migrate deploy && cd ../..

# Copy environment file if exists
if [ -f "../.env" ]; then
  cp ../.env .env
fi

echo "  Files deployed successfully"
REMOTE_SCRIPT

# Step 5: Restart services
echo "[6/6] Restarting services..."
ssh_cmd << 'RESTART_SCRIPT'
set -euo pipefail
cd "$XCLOUD_SITE_PATH/current"

# Restart API using PM2 or systemd
if command -v pm2 &>/dev/null; then
  pm2 delete pinterest-api 2>/dev/null || true
  pm2 delete pinterest-web 2>/dev/null || true
  NODE_ENV=production pm2 start apps/api/dist/main.js --name pinterest-api
  NODE_ENV=production pm2 start node_modules/.bin/next --name pinterest-web -- start -p 3000 --dir apps/web
  pm2 save
  echo "  Services started via PM2"
else
  echo "  Warning: PM2 not found. Install with: npm i -g pm2"
  echo "  Then start manually:"
  echo "    cd $XCLOUD_SITE_PATH/current"
  echo "    NODE_ENV=production pm2 start apps/api/dist/main.js --name pinterest-api"
  echo "    NODE_ENV=production pm2 start node_modules/.bin/next --name pinterest-web -- start -p 3000 --dir apps/web"
fi
RESTART_SCRIPT

# Cleanup
rm -rf "$DEPLOY_DIR"

echo ""
echo "=== Deployment Complete ==="
echo "API: https://$XCLOUD_HOST:4000/health/ready"
echo "Web: https://$XCLOUD_HOST"
