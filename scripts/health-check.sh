#!/usr/bin/env bash
# Usage: scripts/health-check.sh <base-url>
# Passes when GET <base-url>/api/health answers {"ok":true} (ticket #10).
# workers.dev refuses default library User-Agents (error 1010), so send one.
set -euo pipefail
base="${1:?usage: health-check.sh <base-url>}"
body="$(curl -fsS --retry 6 --retry-delay 5 --retry-all-errors \
  -A "dogwood-grove-deploy-check/1.0" "${base%/}/api/health")"
if [ "$body" != '{"ok":true}' ]; then
  echo "health check failed: ${base%/}/api/health answered: $body" >&2
  exit 1
fi
echo "health ok: ${base%/}/api/health"
