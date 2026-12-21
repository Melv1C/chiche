#!/bin/sh
# Build and serve one side of `vp run shots`: `before` is the merge-base with main, `after` this checkout.
set -e

if [ "$1" = before ]; then
  base=$(git merge-base origin/main HEAD)
  dir="${TMPDIR:-/tmp}/chiche-before-$base"
  if [ ! -f "$dir/.output/nitro.json" ]; then
    mkdir -p "$dir"
    git archive "$base" | tar -x -C "$dir"
    (cd "$dir" && vp install --frozen-lockfile --ignore-scripts && vp build)
  fi
  cd "$dir"
else
  vpx scripts/e2e-database.ts
  vp build
fi

# Both sides pick the same lines of the mascot
exec node --import 'data:text/javascript,Math.random=()=>0.3' .output/server/index.mjs
