#!/usr/bin/env bash
# Deploy / update CareerNorth on a Linux server (e.g. EC2) with PM2.
set -euo pipefail

REPO="https://github.com/VishalDevx/careernorth.git"
APP_DIR="$HOME/careernorth"
WEB_DIR="$APP_DIR/web"

if [ ! -d "$APP_DIR/.git" ]; then
  git clone "$REPO" "$APP_DIR"
else
  git -C "$APP_DIR" pull --ff-only
fi

cd "$WEB_DIR"

if [ ! -f .env ]; then
  cp .env.example .env
  echo "Created $WEB_DIR/.env from the example — review it and add your keys."
fi

# Auth.js refuses to start in production without a secret: generate one once.
if ! grep -qE '^AUTH_SECRET="?[^" ]+' .env; then
  SECRET="$(openssl rand -base64 32)"
  if grep -q '^AUTH_SECRET=' .env; then
    sed -i "s|^AUTH_SECRET=.*|AUTH_SECRET=\"$SECRET\"|" .env
  else
    echo "AUTH_SECRET=\"$SECRET\"" >> .env
  fi
  echo "Generated AUTH_SECRET in .env"
fi

export NVM_DIR="$HOME/.nvm"
[ -s "$NVM_DIR/nvm.sh" ] && . "$NVM_DIR/nvm.sh"

# Root deps (shared engine types), then the web app.
npm ci --ignore-scripts --prefix ..
npm ci
npx prisma generate

# Only touch the database when one is configured.
DB_URL="$(grep -E '^DATABASE_URL=' .env | head -1 | cut -d= -f2- | tr -d '"' || true)"
if [ -n "$DB_URL" ]; then
  DATABASE_URL="$DB_URL" npx prisma db push --skip-generate
else
  echo "DATABASE_URL is empty — running without a database (browser storage only)."
fi

npm run build

pm2 startOrReload ecosystem.config.cjs --env production
pm2 save
pm2 status
