#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"

if ! command -v node >/dev/null 2>&1; then
  echo
  echo "  Node.js 20+ is required. Install it from https://nodejs.org/ and run this again."
  echo "  On Windows, double-click start.bat instead - it downloads a portable runtime."
  echo
  exit 1
fi

if [ ! -f "server/node_modules/ws/package.json" ]; then
  echo
  echo "  First run - installing dependencies. This needs internet once."
  echo
  npm install --prefix server --no-audit --no-fund
fi

exec node server/server.js
