---
name: sync-resume
description: Load or update the portfolio's real content from resume data — locally or against the live Render database. Use when asked to add a job, skill, project or qualification, to refresh the site from a new resume, or to populate a freshly deployed database.
---

# Syncing resume content

Content lives in the database, never in code. There is no file to edit to change
what the site says.

## The privacy rule, first

`my-resume.json` holds a real phone number and personal email, and the GitHub repo
is **public**. It is gitignored and must stay that way.

- Never `git add -f` it (a deny rule blocks this).
- Never paste its contents into a tracked file, a commit message, a test fixture or
  `demo_data.py`.
- Before any commit that touches resume work, run `git status` and confirm it is
  still untracked.
- Demo content for the public repo goes in `backend/portfolio/demo_data.py` and must
  be a fictional persona, never the real one.

## Local

```
cd backend && uv run python manage.py import_resume ../my-resume.json
```

The command validates against `backend/portfolio/resume_schema.py` and refuses
malformed input rather than half-importing. Read what it reports.

## Live, after deploy

The Render database starts **empty**. Local SQLite content is not copied anywhere.
Run the same command in a Render shell against the live Postgres, with
`my-resume.json` uploaded there — or enter the content through the Django admin.
Do not add the real data to the repo to get it onto the server.

## Adding one item by hand

For a single skill or bullet, the Django admin at `/admin/` is faster than editing
JSON and reimporting. If you go that route, mirror the change back into
`my-resume.json` so the file stays the source of truth — otherwise the next import
silently reverts it.

## Done means

- `/api/v1/portfolio/` returns the new content.
- Its ETag changed (the aggregate endpoint keys off `MAX(updated_at)`).
- The homepage shows it without a rebuild.
- `my-resume.json` and the database agree.
- `git status` shows no personal data staged.
