#!/usr/bin/env bash
# The server the browser checks run against (D14): the production build in
# the real runtime (wrangler dev / workerd), with a fresh local D1 every run so
# setup always starts from an empty garden. Never touches a remote database.
set -euo pipefail
export WRANGLER_SEND_METRICS=false WRANGLER_HIDE_BANNER=true
state=.wrangler/e2e
rm -rf "$state"
pnpm exec vite build --logLevel warn
pnpm exec wrangler d1 migrations apply DB --local --persist-to "$state" >/dev/null
# A made-up favour: the real list is private and never in the repository (R-33).
pnpm exec wrangler d1 execute DB --local --persist-to "$state" --command \
  "INSERT INTO favour_menu (id, title, price, phone_line, position) VALUES ('test-one', 'A test favour', 2, 'A test line.', 1)" >/dev/null
exec pnpm exec wrangler dev --port "${E2E_PORT:-8788}" --persist-to "$state" --log-level warn
