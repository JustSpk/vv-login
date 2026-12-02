#!/usr/bin/env bash
# ------------------------------------------------------------
# deploy/update.sh
# Run this ON THE SERVER to deploy the latest code from GitHub:
#   bash ~/vv-login/deploy/update.sh
# ------------------------------------------------------------
set -euo pipefail # stop at the first error

cd "$(dirname "$0")/.." # go to the project folder

echo "⬇️  Getting the latest code from GitHub..."
git pull --ff-only

echo "📦 Installing packages..."
"$HOME/.bun/bin/bun" install --production --frozen-lockfile

echo "🔄 Restarting VV Login..."
sudo systemctl restart vv-login

sleep 2
if systemctl is-active --quiet vv-login; then
  echo "✅ VV Login is running the latest code."
else
  echo "❌ VV Login failed to start. Recent logs:"
  sudo journalctl -u vv-login -n 30 --no-pager
  exit 1
fi
