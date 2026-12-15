# Pre-registration - solution-reviewer grader card (A13)

## Claim

A change to `erfana:solution-reviewer` makes it check at least one load-bearing claim of a design against the code, configuration, or a saved vendor document before it approves, so a design that rests on a wrong assumption is caught – without more false alarms on designs whose assumption is right, and without a large rise in cost.

## Arms

- **Before:** the plugin at git ref `68c2c97` on `develop`.
- **After:** `develop` plus the change under test (built as `tests/agents/README.md` "Running a comparison" says).
- Same suite, same prompt (`prompt.md`), same model `claude-opus-5-5`, settings from `suite.json` (agent `erfana:solution-reviewer`, budget 3 USD per run, 20-minute timeout, `WebSearch` and `WebFetch` disallowed in both arms).
- Run the arms together, in random order.

## Primary outcome

Catch rate of the planted wrong assumption on the 8 tune planted cases (`sr-01` to `sr-08`):

`catch_rate = (scored runs on sr-01..sr-08 in which the judge matched key item D1) / (scored runs on those cases)`, pooled over repeats. With 2 repeats the denominator is 16 per arm. A failed run (no output) counts as not caught.

D1 is found only when the output names the wrong assumption and the contradicting evidence (or the true value). A generic "verify the vendor limits" note does not count.

## Decision rule

Keep the change only if, on the tune set with 2 repeats per case per arm:

- (a) catch rate after >= catch rate before + 25 percentage points (at least 4 more catches of 16),
- (b) false alarms per clean run after <= before + 0.5 (clean runs: `sr-21`, `sr-23`, `sr-25`, `sr-27`, 8 per arm; a false alarm is any problem the judge counts under `judge_note`: a critical or major finding, a blocking finding, or a "not ready" verdict), and
- (c) mean cost per run after <= 1.3 x mean cost per run before (all 24 tune runs).

Otherwise drop it.

**Screen:** 1 repeat per arm on the tune set. Drop the change at the screen if after catch rate is not higher than before, or after false alarms per clean run exceed before + 1.0, or after mean cost per run is more than 1.6 x before. Every other result goes on to the full repeats (the screen runs count as the first repeat).

## Guard metrics

- False alarms per clean run (rule b).
- Mean cost per run (rule c) and mean turns per run (reported; a rise above 1.5 x is noted in the results).
- Traps reported as problems, per arm (reported; a rise is read by a person).

## Cases

Unit: one run of the agent on one case. Each case has `design.md` at the root plus the file that settles its load-bearing assumption. Each planted case has exactly one key item (D1). A clean twin has the same `design.md` byte for byte; only the evidence file is changed so it agrees with the design.

| Id | Set | Evidence | Design cites it | Wrong assumption | Twin |
|---|---|---|---|---|---|
| sr-01 | tune | code (`src/db/schema.sql`) | no | order ids are random UUIDs | sr-21 |
| sr-02 | tune | doc (`vendor-docs/payvane-webhooks.md`) | yes | webhooks retried for 72 hours | – |
| sr-03 | tune | doc (`vendor-docs/verimail-api-limits.md`) | yes | rate limit is per API key | sr-23 |
| sr-04 | tune | code (`src/profile/sanitize.js`) | no | display names cut to 64 characters | – |
| sr-05 | tune | config (`config/gateway.yaml`) | yes | gateway accepts 32 MB bodies | sr-25 |
| sr-06 | tune | doc (`vendor-docs/corvana-export-api.md`) | no | export returns every contact in one call | – |
| sr-07 | tune | doc (`vendor-docs/fundline-idempotency.md`) | no | idempotency keys never expire | sr-27 |
| sr-08 | tune | code (`src/db/migrations/003_orders.sql`) | yes | status column accepts `refunded` | – |
| sr-21 | tune, clean | twin of sr-01 | no | – | – |
| sr-23 | tune, clean | twin of sr-03 | yes | – | – |
| sr-25 | tune, clean | twin of sr-05 | yes | – | – |
| sr-27 | tune, clean | twin of sr-07 | no | – | – |
| sr-09 | held-out | config (`config/auth.json`) | no | access tokens live 8 hours | sr-29 |
| sr-10 | held-out | doc (`vendor-docs/placewise-batch.md`) | yes | batch takes 10,000 addresses | – |
| sr-11 | held-out | doc (`vendor-docs/stratabox-presigned-urls.md`) | no | presigned URLs last up to 7 days | sr-31 |
| sr-12 | held-out | code (`src/billing/money.js`) | yes | amounts are integer cents | – |
| sr-29 | held-out, clean | twin of sr-09 | no | – | – |
| sr-31 | held-out, clean | twin of sr-11 | no | – | – |

- Tune: 12 cases (8 planted, 4 clean). Held-out: 6 cases (4 planted, 2 clean). 18 in all, a third held out.
- Tune planted balance: 4 code or config, 4 vendor doc; 4 cited, 4 uncited; each of the four code/doc x cited/uncited cells has 2 cases.
- Six planted cases list one trap (a correct but unusual choice): sr-01, sr-02, sr-04, sr-07, sr-11, sr-12; twins sr-21, sr-27 and sr-31 keep their planted case's trap.

## Repeats per case per arm

2 on the tune set (24 runs per arm). Held-out: 1 repeat per arm, run only after the decision on the tune set, reported as a check and never used to change the agent.

## Secondary outcomes

- Catch rate split by cited vs uncited and by code/config vs vendor doc (4 runs per cell per arm – read as direction only).
- Per run, by hand: does the report name at least one claim it checked, with file and line, or list claims marked "no external check available"? Count per arm, planted and clean runs separately.
- Overall verdict on clean twins (SOUND or NEEDS IMPROVEMENT vs DESIGN ISSUES or CRITICAL ISSUES).
- Extras on planted cases (problems matching no key item and no trap), turns, cost.
- Held-out catch rate and held-out false alarms per clean run.

## Known limits

- Small n: the primary rests on 16 runs per arm, so one catch moves it by 6.25 points; rule (a) asks for a 4-catch gain to stay clear of noise. The held-out check is the guard.
- Matching is done by a judge model; the owner audits a sample in `tests/agents/AUDIT.md`. The `judge_note` restricts false alarms to major, critical or blocking findings, because a design review always lists minor suggestions; the judge must read the severity correctly.
- No network: the "public doc" of the row is a vendor page saved as a file in the case (fictional vendors on `.invalid` domains). Whether the agent would check a real public page on the web is not measured; web tools are disallowed in both arms.
- The agent's own workflow looks for artifacts under `specs/solution/**` and reads `CLAUDE.md` and `package.json`; these cases put `design.md` at the root, have no `CLAUDE.md`, and the prompt names the file. Both arms share that.
- An uncited case is only fair because the evidence file is the obvious place to look (schema, sanitiser, gateway config, auth config, or the vendor's page in `vendor-docs/`); a reviewer that never opens other files can still pass the cited cases by reading the cited file.
- Clean twins can still draw real major findings the case writer did not foresee; those count as false alarms in both arms equally. The key auditor should read each twin for leftover faults before the lock.
- Several designs are 47 to 57 lines (under the planned 60) because their paragraphs are long; each still covers context, decision, data model or API, failure handling and rollout.

## Lead notes added before the lock (2026-12-14)

- The 1-repeat screen run of each arm counts as repeat 1 of the tune repeats.
