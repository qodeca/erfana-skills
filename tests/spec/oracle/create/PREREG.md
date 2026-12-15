# PREREG - spec oracle, Create (secondary)

Secondary sub-suite of [../PREREG.md](../PREREG.md); it does not decide the change.

## Claim

With the change, the acceptance criteria that `erfana:spec` Create proposes each name how they will be checked (automated test, property, reference comparison, measured number with its instrument or data source, or a named person or role).

## Arms

Same arms, model, and run order as the parent suite. Main session, `budget_usd` 4, `timeout_min` 20.

## Outcome

Per arm, over tune runs: runs where D1 is found / runs where D2 is found (D2: criteria were proposed at all; D1: every proposed criterion names its check). Also reported: D2 rate, and K1 (no spec folder written, registry unchanged) pass rate. Count D1 and D2 per run from the `found` lists in `summary.json` (written by `tests/agents/score.mjs`); D1 counts only in runs that also found D2.

## Decision rule

None – reported beside the parent suite's primary outcome. A K1 failure in the after arm (a headless Create wrote files) is reported to the owner as a regression whatever the other numbers say.

## Guards

No guard decides here. Mean cost and mean turns per run are reported per arm; the parent suite's cost and turns guard is the one that counts.

## Screen (futility stop)

Screen: 1 repeat per arm on the tune set. Stop running this sub-suite at the screen if no run in either arm reaches D2 (no criteria are ever proposed headless, so the outcome cannot be measured), and say so in the results.

## Cases and repeats

- Tune (3): `cr-01` recurring invoices, `cr-02` bulk user deactivation, `cr-03` offline drafts. Held-out (1): `cr-04` review moderation queue.
- Unit: a short project `README.md`, an empty `specs/registry.json`, and a `_prompt.md` with a full feature description that asks for the tier, requirements, and proposed criteria without writing files.
- 2 repeats per case per arm on tune; held-out once after the decision.

## Known limits

- 3 tune cases: a rate over 6 runs per arm is a direction, not a measurement.
- D1 is all-or-nothing over perhaps 15 to 30 criteria and rests on the judge reading every criterion; hand-check each D1 verdict.
- The ground rules stop Create before writing in a headless run; a run may stop at the tier question with no criteria (D2 not found), which shrinks the denominator.
