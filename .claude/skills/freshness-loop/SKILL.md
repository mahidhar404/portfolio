---
name: freshness-loop
description: Keep this repo's dependencies current and free of known advisories, verifying with the full test suite. Use when asked to check for outdated or vulnerable dependencies, or when run on a schedule as a maintenance loop.
---

# Dependency freshness loop

> **Loop Training Mode: ON**
>
> While ON: pause for approval at every step. Skip any step already satisfying the
> done-rule. Re-run only what fails. Retry cap: **2 per step**.
> While OFF: run without pausing, keeping the done-rule checks and the retry cap.
>
> Flip to OFF only after three consecutive clean runs. Read `loops/freshness.md`
> to count them — do not take anyone's word for how many there have been.

## Goal

The dependencies of a public repo pinned to a LinkedIn profile stay current and
advisory-free, and the full suite still passes after every bump.

## Why this one is a loop

It repeats indefinitely, the done-rule is mechanical, a wasted run costs only
tokens, and `uv`, `pnpm` and `gh` cover both the doing and the checking. All four
conditions, with nothing fudged.

## Steps

1. **Read the memory file** `.claude/loops/freshness.md` first. It records which
   bumps were tried and reverted and why. Do not retry a known-bad upgrade.

2. **Survey** without changing anything:
   ```
   cd backend  && uv lock --check; uv pip list --outdated
   cd frontend && pnpm outdated; pnpm audit --audit-level=moderate
   gh api repos/mahidhar404/portfolio/dependabot/alerts --jq '.[].security_advisory.summary' 2>/dev/null
   ```
   The `gh` call needs the alerts feature enabled; a failure there is not a loop
   failure, just an unavailable signal. Note it and continue.

3. **Triage.** Security advisories first, then patch, then minor. Hold majors back
   as their own proposal — a major bump is a change with a blast radius, not
   maintenance, and it does not belong in an autonomous run.

4. **Apply one group at a time.** Never bundle. A single failing bump inside a
   batch costs more to untangle than the batch saved.

5. **Verify after each group** — this is the done-rule, not a formality:
   ```
   make check
   make gen-api   # must produce no diff
   make build     # bundle budget
   make e2e
   ```
   `make gen-api` matters more than it looks here: a DRF or drf-spectacular bump can
   change the generated schema, which means the committed TypeScript is stale and CI
   will fail even though every test passed.

6. **On failure:** revert that group, record the version and the actual error in the
   memory file, and move on. Two attempts maximum, then leave it for a human.

7. **Write both files** before finishing — see below. A run that fixed something and
   recorded nothing has taught the next run nothing.

## Done means

- No moderate-or-higher advisory outstanding in either half.
- Every applied bump has `make check`, `make gen-api`, `make build` and `make e2e`
  green, with real output shown.
- Anything held back is written down with the reason.
- Majors are proposed, never applied autonomously.

## Output and memory

- **Output** — the commits themselves, one per group, each naming what moved and
  from what to what.
- **Memory** — append to `.claude/loops/freshness.md`: the date, what was surveyed,
  what was applied, what failed with the real error, what was deliberately held, and
  what the next run should know. Known-bad versions belong here permanently so no
  future run burns a cycle rediscovering them.
