#!/usr/bin/env bash
# Stop hook: do not let a turn end with this repo's own checks failing.
#
# The gotcha this exists for: ruff, mypy, pytest and tsc all exit 1 on failure,
# and exit 1 from a hook is a non-blocking warning — Claude Code reports the turn
# complete anyway. Only exit code 2 blocks the stop and feeds stderr back to the
# model, which is what forces it to go fix the failure instead of announcing
# success. Every failure path below must exit 2.
#
# Scope is deliberate. Only the halves whose source actually changed get checked,
# and only the fast gates: Playwright, Docker and the bundle budget stay in CI,
# because a 2-minute wait at the end of every turn trains you to disable the hook.
#
# Kill switch:  PORTFOLIO_SKIP_VERIFY=1
set -uo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$ROOT" || exit 0

[[ "${PORTFOLIO_SKIP_VERIFY:-0}" == "1" ]] && exit 0

payload="$(cat 2>/dev/null || true)"

# A Stop hook fires again on the turn it blocks. Without this guard, a genuine
# failure the model cannot fix becomes an endless loop.
if [[ "$(jq -r '.stop_hook_active // false' <<<"$payload" 2>/dev/null)" == "true" ]]; then
  exit 0
fi

# Tracked edits plus new files, as plain paths. git status --porcelain would need
# unquoting and mangles renames.
changed="$( { git diff --name-only HEAD -- backend frontend
              git ls-files --others --exclude-standard -- backend frontend
            } 2>/dev/null )"
[[ -z "$changed" ]] && exit 0

backend_touched=0
frontend_touched=0
grep -qE '^backend/.*\.py$'            <<<"$changed" && backend_touched=1
grep -qE '^frontend/src/.*\.(ts|tsx)$' <<<"$changed" && frontend_touched=1
(( backend_touched || frontend_touched )) || exit 0

log="$(mktemp -t portfolio-verify)"
trap 'rm -f "$log"' EXIT
failed=()

run() { # run <label> <dir> <command...>
  local label="$1" dir="$2"; shift 2
  if ! (cd "$dir" && "$@") >>"$log" 2>&1; then
    failed+=("$label")
  fi
}

if (( backend_touched )); then
  run "ruff"   backend uv run ruff check .
  run "mypy"   backend uv run mypy portfolio config tests
  run "pytest" backend uv run pytest -q
fi

if (( frontend_touched )); then
  run "tsc"    frontend pnpm exec tsc -b --noEmit
  run "vitest" frontend pnpm exec vitest run --silent
fi

(( ${#failed[@]} == 0 )) && exit 0

{
  echo "Repo checks failed: ${failed[*]}"
  echo "You changed source in this turn, so these ran automatically. Fix them"
  echo "before reporting the work done. Actual output follows."
  echo
  tail -n 120 "$log"
} >&2

exit 2
