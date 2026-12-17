# Working rules for this repo

Only things you cannot learn by reading the code. Everything else — the stack, the
directory layout, the test commands — is in README.md or visible in the files.

## Privacy

`my-resume.json` holds real personal data (phone number, personal email) and the
GitHub repo at `mahidhar404/portfolio` is **public**. It is gitignored, along with
`backend/db.sqlite3`, `media/` and `.env*`. Never force-add any of them, and never
copy their contents into a tracked file.

## The backend/frontend contract

`frontend/src/api/schema.d.ts` is generated from the Django models, via DRF
serializers and `openapi.json`. Never hand-write an API type — run `make gen-api`.
CI regenerates it and fails the build if the committed output differs.

If an OpenAPI type comes out vaguer than it should be, fix the serializer. Do not
paper over it with a cast in React.

## Sections are database-driven

Which sections render, in what order, under what label, is one JSON column:
`SiteSettings.sections`. Adding a *new kind* of section is the only case that needs
code, and it needs two edits that are easy to miss separately — a new `SectionKey`
in `backend/portfolio/models.py` and a matching entry in
`frontend/src/sections/index.ts`. Reordering, renaming or hiding needs neither.

## Two deliberately different looks

`/` is the designed page. `/resume` is a print view and is *meant* to be plain —
no cards, no animation, tight leading, so it prints to a clean one-pager. Plain text
there is not a CSS regression.

## Local quirks

The Vite dev server binds IPv6 only: `http://localhost:5173` works,
`http://127.0.0.1:5173` returns nothing.

## Deployment topology

Frontend on Vercel, Django on Render, Postgres on Neon, media on Cloudinary. Django
is deliberately not on Vercel — serverless breaks admin, migrations and uploads.
Render starts with an empty database; content is loaded with
`manage.py import_resume`, not copied from local SQLite.
