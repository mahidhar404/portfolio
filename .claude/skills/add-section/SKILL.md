---
name: add-section
description: Add a new kind of section to the portfolio (a new content type, not a reorder). Use when asked to add a section the site has never had — a blog, talks, publications, testimonials. Not for reordering, renaming or hiding sections, which are database edits and need no code.
---

# Adding a new kind of section

Read this first: **most "add a section" requests are not this skill.** Reordering,
renaming, hiding and relabelling are `SiteSettings.sections` edits in the Django
admin. Only a genuinely new *content type* needs code. Check which one is being
asked for before writing anything.

## Why this needs a skill

The coupling is invisible and splits across two languages. Do all six steps or the
section silently never renders — no error, no failing test, just a gap in the page.

## The six steps

1. **Model** — `backend/portfolio/models.py`
   - Add the key to `SectionKey`.
   - Add it to `default_sections()` so fresh databases get it.
   - Add the model itself. Inherit `TimeStamped`; inherit `Orderable` too if the
     entries are user-sortable.

2. **Migration** — `cd backend && uv run python manage.py makemigrations portfolio`
   Read the generated file before committing it. CI fails if migrations are
   incomplete.

3. **Serializer** — `backend/portfolio/serializers.py`
   Subclass `ReadSerializer[M]`, which marks every field `required=True` so the
   generated TypeScript is not needlessly optional. If a field is computed, give it
   `@extend_schema_field` — an imprecise OpenAPI type is a backend bug, never
   something to cast around in React.

4. **Payload and admin**
   - `build_portfolio_payload()` in `backend/portfolio/views.py` — the aggregate
     endpoint. Also confirm the new table is picked up by `content_version()`, or
     the ETag will not change when this content changes.
   - `backend/portfolio/admin.py` — this is how data actually gets entered.

5. **Regenerate the contract** — `make gen-api`
   Never hand-write `frontend/src/api/schema.d.ts`. Commit the regenerated output;
   CI regenerates it and fails if the committed copy differs.

6. **Frontend**
   - The component in `frontend/src/sections/`.
   - Register it in `frontend/src/sections/index.ts`. **This is the step that gets
     forgotten.** The registry is `Record<SectionKey, ComponentType<SectionProps>>`,
     so TypeScript will complain if the key is missing — let it.
   - Extend `frontend/src/test/fixtures.ts` so other tests keep compiling.

## Done means

- `make check` passes.
- A test asserts the section renders when enabled and is absent when disabled.
- Toggling it in the admin changes the live page with no redeploy.
- `make gen-api` produces no diff.

If the section needs long-form prose, note that `react-markdown` is deliberately
lazy-loaded and deliberately absent from `manualChunks` in `vite.config.ts`.
Naming it there forces a preloaded shared chunk and blows the bundle budget.
