#!/usr/bin/env bash
# PostToolUse hook: format the one file that was just edited.
#
# Formatting is not a gate. This always exits 0 — if the formatter is missing or
# unhappy, that is the linter's problem to report, not a reason to block an edit.
set -uo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"

file="$(python3 -I -c '
import json, sys
try:
    payload = json.load(sys.stdin)
except Exception:
    sys.exit(0)
print(payload.get("tool_input", {}).get("file_path", ""))
' 2>/dev/null)"

[[ -z "$file" || ! -f "$file" ]] && exit 0

case "$file" in
  "$ROOT"/backend/*.py)
    (cd "$ROOT/backend" && uv run ruff format "$file" >/dev/null 2>&1
     uv run ruff check --fix "$file" >/dev/null 2>&1) || true
    ;;
  "$ROOT"/frontend/*.ts|"$ROOT"/frontend/*.tsx|"$ROOT"/frontend/*.css|"$ROOT"/frontend/*.json)
    (cd "$ROOT/frontend" && pnpm exec prettier --write "$file" >/dev/null 2>&1) || true
    ;;
esac

exit 0
