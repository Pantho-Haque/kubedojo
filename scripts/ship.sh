#!/usr/bin/env bash
# Check, commit, push and deploy in one go.
#   pnpm ship "Add the click-to-explain terminal"      # lint + typecheck + tests, commit, push, deploy web (+ worker if worker/ changed)
#   WORKER=1 pnpm ship "msg"                           # deploy the worker even if worker/ did not change
#   SKIP_CHECKS=1 pnpm ship "Fix a typo"               # skip the checks
#   NO_DEPLOY=1 pnpm ship "WIP"                        # commit and push only
set -euo pipefail
cd "$(dirname "$0")/.."

msg="${1:-}"
[ -n "$msg" ] || { echo 'usage: pnpm ship "commit message"' >&2; exit 1; }

# test reports are not committed (dist-ssr is a build output and git-ignored)
clean() { rm -f qa-report.json e2e-*-report.json; }
clean

if [ -z "${SKIP_CHECKS:-}" ]; then
  echo '▶ checks'; pnpm run lint && pnpm run typecheck && pnpm test
  clean
fi

# what the remote had before this ship: the worker is deployed only if worker/ changed since then
base="$(git rev-parse -q --verify '@{u}' || true)"

echo '▶ commit'
git add -A
if git diff --cached --name-only | grep -E '(^|/)(\.env[^/]*|\.dev\.vars|.*\.pem|.*\.key|credentials\.json|settings\.local\.json)$'; then
  echo '✗ these look like secrets; unstage them (git restore --staged <file>) and retry' >&2; exit 1
fi
if git diff --cached --quiet; then echo '(nothing to commit)'; else git commit -m "$msg"; fi

echo '▶ push'
git push -u origin "$(git branch --show-current)"

if [ -z "${NO_DEPLOY:-}" ]; then
  echo '▶ deploy'
  if [ -n "${WORKER:-}" ] || [ -z "$base" ] || ! git diff --quiet "$base" HEAD -- worker/; then
    pnpm run deploy:worker
  else
    echo '(worker/ unchanged: skipping the worker deploy)'
  fi
  pnpm run deploy:web
  clean
fi
echo '✓ shipped'
