# Decisions

Each significant choice, and why. Written as it was made, so the reasoning survives
even where the choice later looks obvious.

---

**Frontend on Vercel, backend on Render, database on Neon — not everything on Vercel.**
The brief asked for Vercel hosting. Vercel runs Python only as serverless functions, where
Django's admin, migrations, and file uploads are all fragile or broken — and the admin is the
primary way content gets in. Splitting keeps the Vercel URL for the frontend (which is what goes
on LinkedIn) while the backend runs somewhere it can hold a process and a connection pool. All
three tiers are free.

**SQLite locally, Postgres in production.** A clean clone runs with no database setup at all.
`dj-database-url` means switching is one environment variable, and CI exercises both paths.

**One aggregate endpoint, not fifteen.** `/api/v1/portfolio/` returns the whole site. Fifteen
parallel requests would each pay the cold-start penalty on a sleeping free-tier backend, and the
page would assemble itself visibly. One request paints the whole page at once.

**ETag from `MAX(updated_at)`, computed in raw SQL.** A single `UNION ALL` of `SELECT MAX(...)`
across the content tables, rather than sixteen `aggregate()` round trips. `QuerySet.union()` cannot
slice its operands on SQLite, which is why it is raw SQL; table names come from Django's model
metadata, never from input.

**`is_published` and `order` on every list model.** Hiding an entry and reordering entries are the
two things you do constantly while writing a resume. Both must be admin operations, never deploys.

**Singletons for `SiteSettings` and `Profile`.** There is exactly one of you. A model that allows
two rows invites the bug where the site silently reads the wrong one.

**`Singleton.save()` carries `created_at` forward.** Forcing `pk=1` on a freshly constructed
instance turns the write into an `UPDATE`, and `auto_now_add` does not fire on updates — which wrote
a `NULL` and violated the constraint. Found by a test, not in production.

**`grade_scale` is a choice field, not free text.** An Indian 8.7 CGPA and a German 1.7 are both
excellent; a recruiter reading either on the wrong scale concludes the opposite. Storing the scale
explicitly lets the site render "1.7 (German grade 1.0–5.0)" and removes the ambiguity.

**Reference contact details are masked in the serializer, not the view.** Every code path that
serialises a `Reference` — aggregate endpoint, list, detail — inherits the protection automatically.
Putting it in a view would protect only the paths someone remembered. A test asserts the private
string appears nowhere in the raw response body.

**Personal details are off by default.** Date of birth, nationality and marital status are normal on
a German *Lebenslauf* and are exactly the fields anti-discrimination guidance says to leave off
elsewhere. The fields exist; showing them is a deliberate switch.

**`ReadSerializer` marks response fields required.** ModelSerializer marks a field `required=False`
whenever the model has a default — correct for input, wrong for output. Without this override, every
property came out optional in the generated TypeScript and every component needed a null check for a
value the API always sends.

**`extend_schema_field` on the method fields.** `SerializerMethodField` generates `unknown` in
TypeScript. Rather than casting in React, the schema was fixed at the source — the generated types
were correctly reporting that the backend contract was vague.

**Types are generated, never hand-written, and CI enforces it.** `pnpm run gen:api` regenerates
`schema.d.ts` from the models; CI regenerates and fails if the committed files differ. This is the
single mechanism that makes "change a model, the frontend follows" structurally true rather than a
matter of discipline.

**Zod on top of the generated types.** `schema.d.ts` is a compile-time contract and disappears at
runtime. A backend deployed after the frontend was built can return anything. Zod turns that into a
loud error instead of `undefined` rendering as empty space. The Zod schemas are deliberately looser
than the generated types — they validate a superset and ignore fields the UI never reads, so adding
a field to the API is not a breaking change.

**Sections are a registry keyed by the API.** The alternative — hard-coding the order in JSX — would
mean a deploy every time you wanted Projects above Experience. The registry makes page structure
content.

**Build-time snapshot for cold starts.** Render's free tier takes up to a minute to wake. A recruiter
must never see a spinner. Vercel fetches the payload at build time and bakes it in; the app renders
that instantly and swaps in live data when it arrives. Imported via `import.meta.glob` so a fresh
clone without the generated file still builds.

**Markdown renderer is lazy-loaded.** react-markdown and its unified/micromark tree are ~31 kB
gzipped, which took the initial bundle over the 200 kB budget. While it loads, raw text renders with
`white-space: pre-line` — readable, and roughly the right height, so nothing jumps.

**`react` is matched with a trailing separator in `manualChunks`.** The obvious regex also matched
`react-markdown`, quietly pulling 20 kB of markdown machinery into the eagerly-preloaded vendor
chunk. Caught by measuring the built output rather than trusting the config.

**The command palette dialog is a child component.** State reset lived in an effect keyed on `open`,
which ESLint correctly flagged as a cascading render, and the ref-based fix it suggested was worse.
Mounting the dialog only while open makes fresh state the default — no effect, no ref.

**`TypedFactory` facade instead of relaxing mypy for tests.** factory_boy ships `py.typed` but leaves
its metaclass `__call__` unannotated, so `ProjectFactory()` appeared to return the factory. A ten-line
generic facade restores the real model type at every call site, so the test suite stays fully
type-checked. The narrow mypy relaxation that remains applies only to the factory declarations.

**Placeholder images generated locally with Pillow.** `seed_demo` works offline and CI never depends
on a third-party placeholder service being up.

**`import_resume` matches on natural keys.** Running it twice must produce the same database, not
duplicates — otherwise the first mistake in a resume file is unrecoverable without manual cleanup.
`--replace` exists separately for when you have genuinely deleted something.

**Contact throttle rate is configurable.** Two Playwright projects submitting from one IP exhausted
the 5/hour limit and failed the suite. Making the rate an environment variable fixed the test and is
a reasonable production knob; the default is unchanged.

**`FORMS_URLFIELD_ASSUME_HTTPS = True`.** Opts into Django 6's behaviour now — a URL typed without a
scheme becomes `https`, not `http`. The transitional setting itself warns, so pytest filters that one
warning with a note to delete both at the Django 6 upgrade.

**No CSS-in-JS, no component library.** Tailwind v4 with CSS custom properties for tokens means the
palette can be driven from the database at runtime, and the whole stylesheet is 6 kB gzipped.

**The image fade-in is disabled for above-the-fold images.** A 500 ms opacity transition gated behind
a React `onLoad` state update added 3.7 s of Largest Contentful Paint render delay — the single
biggest performance problem in the build, and entirely self-inflicted. Lazy images keep the fade,
since they are never the LCP element and the reserved aspect box already prevents layout shift.

**The hero image is preloaded from the build-time snapshot.** A client-rendered app cannot let the
browser discover its LCP image until React has parsed, executed and rendered — measured at 760 ms of
pure discovery delay. A small Vite plugin reads the snapshot at build time and injects a
`<link rel="preload" as="image">`, which took that to 0 ms. No snapshot simply means no hint.

**Fonts load without blocking the first paint.** (Superseded: the one typeface is now self-hosted.) The Google Fonts stylesheet was blocking rendering
for 1.39 s. Fetching it as `media="print"` and promoting it on load makes it non-blocking, with a
`<noscript>` copy for JavaScript-disabled browsers.

**One brand colour in, two out.** The admin has a single primary colour, but a blue chosen to look
right on white measures 2.7:1 on near-black — a real WCAG failure that only appeared in dark mode.
Rather than a second admin field, the colour is published as `--brand-light` and `--brand-dark`,
with the dark variant lightened only as far as it must be to clear AA, and a companion `--on-brand`
token that picks black or white for text sitting on a filled swatch.

**robots.txt and sitemap.xml are generated, not committed.** The sitemap needs one entry per project
and an absolute origin, neither of which is known until build time. The same script that fetches the
cold-start snapshot writes both, and still writes them for the static routes when the API is asleep.

**Tests do not see the cold-start snapshot by default.** `src/api/fallback.json` is generated, so its
presence depended on whether anyone had run a build — which quietly changed what the component tests
were exercising. The module is mocked to `null` in the shared setup, and one dedicated spec opts back
in to test the cold-start path deliberately.

## The 3D redesign

**The brief.** The page is about the person: an AI engineer from India, in English. It should look like
work at the front of the field, not like any product they have built. Products appear as projects, and
nowhere else.

**A kolam is the one big idea.** It is a single unbroken line looped around dots, drawn on South Indian
doorsteps, and it is also a fair picture of a signal moving through a system. The hero builds one as
real geometry, and a project without a cover image gets a flat looped figure drawn from its name. Rejected: a
flag palette or stock motifs, which say "India" without saying anything about the person.

**Raw WebGL 2, no 3D library.** The whole backdrop is 7 kB gzipped and arrives in its own chunk after the
words. three.js alone would have cost more than the rest of the page. The price is that shader code is
ours to maintain; it is confined to `src/field/`. Without WebGL 2 the page is complete, only plainer,
and with reduced motion set, or motion paused with the button in the hero, it is drawn still.

**"Find proof" retrieves and never generates.** It is BM25 over the portfolio's own lines, in the
browser. A hosted model would read more fluently, and could also invent an achievement on a page whose
only job is to be believed. It would need a key, a budget and abuse limits as well. A question with too
little behind it is refused, and words that appear nowhere are named.

**Naming a skill counts for less than having used it.** Skill lists match almost any technical question,
so they are weighted below lines from real work.

**Dark is the default theme.** The light in the sculpture needs a dark room. "System" and "light" are one
click away and are remembered.

**The interface is English only.** Half the page, the content, was never translated, so the switch
promised something it did not do. i18next stays, so a language can come back as one file.
