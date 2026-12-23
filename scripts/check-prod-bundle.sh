#!/usr/bin/env bash
# D16: the production build holds none of the developer menu. Run it right
# after `pnpm build`. `pnpm dev` and `pnpm build:staging` leave a build in
# dist/ that has the menu, and this check rejects that build.
set -euo pipefail
dir="${1:-dist}"
if [ ! -f "$dir/index.html" ]; then
  echo "No build in $dir: run pnpm build first." >&2
  exit 1
fi
if grep -rliE 'dev-menu|developer menu|mountDevMenu' "$dir"; then
  echo "The files above hold the developer menu (D16). Production needs a plain pnpm build." >&2
  exit 1
fi
echo "No developer menu in $dir."
