#!/usr/bin/env bash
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
  cp .env.local.example .env
  echo "WARNING: created .env from example. Edit $WEB_DIR/.env and fill in real secrets."
fi

export NVM_DIR="$HOME/.nvm"
[ -s "$NVM_DIR/nvm.sh" ] && . "$NVM_DIR/nvm.sh"

npm ci --ignore-scripts --prefix ..
npm ci
npx prisma generate
npx prisma db push
npx playwright install chromium --with-deps
npm run build

pm2 startOrReload ecosystem.config.cjs --env production

pm2 save
pm2 status
