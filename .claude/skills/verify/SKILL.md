---
name: verify
description: Run this repo's three-layer verification funnel before a deploy, a release or a pull request. Use when asked whether a change is ready to ship, or for a pre-deploy check.
---

# Verification funnel

Three layers, cheapest first. Each layer only sees what survived the one above it,
so the human looks at as little as possible.

## Layer 1 — pass/fail, no judgment

```
make check
```

That is ruff, mypy `--strict`, pytest, ESLint, Prettier, `tsc -b`, Vitest. Before a
deploy, add the gates CI runs that `check` leaves out:

```
make gen-api   # must produce no diff
make build     # enforces the bundle budget
make e2e       # Playwright + axe-core, desktop and mobile
```

The Stop hook already runs the fast half of this automatically whenever source
changed, and exits 2 on failure. Do not report work complete over a red hook.

Print the real output. An assertion that tests pass is not evidence that they do.

## Layer 2 — AI judgment, fresh context

Dispatch the `portfolio-reviewer` subagent on the diff. It must be a **separate
context** — the session that wrote the code is the worst judge of it. It returns a
1-10 score and a verdict; 8 or above passes, and any privacy finding fails outright
whatever the score.

For a release rather than a routine change, the deeper multi-agent review is
`/code-review ultra`. That is billed and user-triggered: ask, do not launch it.

## Layer 3 — human

Only what cleared both layers. Present:

- What changed, in one paragraph.
- Layer 1 output, actual not asserted.
- The reviewer's score and any findings.
- Anything deliberately not done, and why.

## Before a deploy specifically

- `backend/config/settings/prod.py` refuses to boot without `DJANGO_SECRET_KEY`,
  `DJANGO_ALLOWED_HOSTS` and `DATABASE_URL`. Confirm it still refuses — that guard
  is load-bearing.
- `manage.py check --deploy` with a real key: zero issues.
- `CORS_ALLOWED_ORIGINS`, `CSRF_TRUSTED_ORIGINS` and `DJANGO_ALLOWED_HOSTS` match
  the actual Vercel and Render URLs.
- `git status` shows no personal data staged.
