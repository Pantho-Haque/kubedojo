#!/usr/bin/env bash
# Check, commit, push and deploy in one go.
#   pnpm ship "Add the click-to-explain terminal"      # lint + typecheck + tests, commit, push, deploy worker + web
#   SKIP_CHECKS=1 pnpm ship "Fix a typo"               # skip the checks
#   NO_DEPLOY=1 pnpm ship "WIP"                        # commit and push only
set -euo pipefail
cd "$(dirname "$0")/.."

msg="${1:-}"
[ -n "$msg" ] || { echo 'usage: pnpm ship "commit message"' >&2; exit 1; }

# dist-ssr is rebuilt by every build: keep the committed copy, and drop test reports
clean() { git checkout -- dist-ssr 2>/dev/null || true; git clean -fdq dist-ssr; rm -f qa-report.json e2e-*-report.json; }
clean

if [ -z "${SKIP_CHECKS:-}" ]; then
  echo '▶ checks'; pnpm run lint && pnpm run typecheck && pnpm test
  clean
fi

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
  pnpm run deploy
  clean
fi
echo '✓ shipped'
