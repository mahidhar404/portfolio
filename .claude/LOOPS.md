# Loop candidates, and the ones rejected

Every candidate below was put through the four-condition test: does it repeat, can
a rule decide it is done, can we afford some wasted runs, does the agent have the
tools for both doing and checking. All four must be yes. Two passed.

| Candidate | Repeats | Done-rule | Affordable | Has tools | Verdict |
|---|---|---|---|---|---|
| Dependency & security freshness | yes, weekly | yes | yes | yes | **built** — `freshness-loop` |
| Live site health | yes, daily | yes | yes | yes | **built** — `health-loop` |
| Résumé content freshness | yes | **no** | yes | no | rejected |
| Lighthouse score watch | yes | yes | yes | **no** | deferred |
| Blog drafting | **no** | **no** | yes | no | rejected |
| Design and UI polish | **no** | **no** | — | — | rejected |

## Why the rejections matter more than the builds

**Résumé freshness** fails condition 2 and it is not close. No rule can decide
whether a résumé is current — that is a judgment about your career, not a check. A
loop here would either nag on a fixed timer, which is a calendar reminder and not a
loop, or invent a standard for "current" and then grade you against something it
made up. Rejected on purpose.

**Lighthouse watch** fails only condition 4: Lighthouse CI is not wired into this
repo. It would pass once it is, and the done-rule already exists — the measured
scores in `ARCHITECTURE.md`, with mobile performance at 89 as the floor. Worth
building after deploy, when there is a live URL to measure rather than a local
preview.

**Blog drafting** fails conditions 1 and 2. Writing is not a loop. A skill that
encodes voice and structure is the right shape, and it is worth building when the
blog section exists.

**Design polish** fails on repetition. It is one-off work with a human verdict at
the end, which is what Layer 3 of the verification funnel is for.

A loop that fails the test and gets built anyway burns tokens to produce output
nobody trusts. Most work in a repo this size is not loop-shaped, and that is the
expected answer rather than a gap.
