# Loop memory

One file per loop, appended to at the end of every run. The agent forgets between
runs; these files are how a loop gets better instead of rediscovering the same dead
end every week.

Committed on purpose. The history is the value — a known-bad dependency version
recorded here saves a future run a wasted cycle, and a climbing cold-start time is
only visible across runs.

- `freshness.md` — dependency and advisory runs
- `health.md` — live site checks

See `../LOOPS.md` for which candidates were rejected and why.
