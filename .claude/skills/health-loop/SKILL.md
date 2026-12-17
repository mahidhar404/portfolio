---
name: health-loop
description: Check that the deployed portfolio is actually up and serving real content — frontend, API, cold start and cache headers. Use after a deploy, when the live site is suspected down, or on a schedule once the site is public.
---

# Live site health loop

> **Loop Training Mode: ON**
>
> While ON: pause for approval at every step. Skip steps already passing. Re-run
> only failures. Retry cap: **3 per step**, because a cold Render start legitimately
> needs a second attempt.
> While OFF: run without pausing, keeping the done-rule checks and the retry cap.
>
> This loop is read-only against production. It diagnoses and reports; it does not
> redeploy, roll back or change environment variables. Those are decisions for a
> human, and an autonomous run must not make them.

## Prerequisite

The site must be deployed. Until then this loop has nothing to check — do not run it
against `localhost` and call the result health. Fill these in once deployed:

- Frontend: `https://<vercel-url>`
- API: `https://<render-url>`

## Goal

A recruiter opening the link sees real content, from a cold start, within a few
seconds.

## Steps

1. **Read `.claude/loops/health.md`.** Recurring symptoms matter more than any
   single run. Three cold starts over 30 seconds in a row is a hosting problem, not
   three unrelated slow days.

2. **API, cold.** Do not warm it first — the cold path is the one that matters,
   because Render's free tier spins down and a recruiter is always the first
   visitor after idle:
   ```
   curl -s -o /dev/null -w 'status=%{http_code} total=%{time_total}s\n' \
     https://<render-url>/api/v1/health/
   ```

3. **Content is real, not empty.** A 200 proves the server booted, not that the
   database has anything in it. An empty Render database returns a valid, empty
   payload and the page renders blank:
   ```
   curl -s https://<render-url>/api/v1/portfolio/ | jq '{
     skills:    (.skills      | length),
     roles:     (.experience  | length),
     projects:  (.projects    | length),
     name:       .profile.full_name }'
   ```
   Every count must be non-zero. This is the check that catches the single most
   likely post-deploy failure.

4. **Caching works.** Re-request with the returned ETag and confirm a 304, and that
   `Cache-Control` is present. A broken ETag means every visitor pays full cost:
   ```
   etag=$(curl -sI https://<render-url>/api/v1/portfolio/ | awk -F'"' '/[Ee][Tt]ag/{print $2}')
   curl -s -o /dev/null -w '%{http_code}\n' -H "If-None-Match: \"$etag\"" \
     https://<render-url>/api/v1/portfolio/
   ```

5. **Frontend.** Load the Vercel URL in the browser pane. Confirm the hero renders a
   real name, the console is clean, and the fallback snapshot is not being served in
   place of live data — a page that looks right while the API is down is the failure
   mode most likely to go unnoticed.

6. **Report.** No silent passes: state the cold-start time even when it is fine, so
   the memory file can show the trend.

## Done means

- `/api/v1/health/` returns 200.
- `/api/v1/portfolio/` returns non-zero skills, experience and projects.
- A conditional request returns 304 and `Cache-Control` is set.
- The frontend renders real content with a clean console.
- Cold start is under 30s; if not, say so rather than retrying until it looks good.

## Output and memory

- **Output** — a short report: each check, pass or fail, with the measured number.
- **Memory** — append to `.claude/loops/health.md`: date, cold-start time, content
  counts, anything that failed and what it turned out to be. Trends are the point.
  Track cold-start times across runs; a steady climb is the signal that the free
  tier has stopped being adequate.
