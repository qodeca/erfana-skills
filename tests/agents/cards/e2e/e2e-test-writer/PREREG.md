# Pre-registration – e2e-test-writer grader card (plan row A15)

## Claim

Trimming `erfana:e2e-test-writer` to 150 lines or fewer – dropping the numbered step script and the duplicated checklists, and adding the rule that each new test runs 10 times and anything under 10 of 10 counts as flaky – keeps the tests it writes as good at catching broken behaviour (no worse, TOST ±5 points), does not make them fail more often on a correct app (at most +0.5 failing tests per run), and lowers the mean cost per run.

## Arms

- **Before:** the plugin at `5a1e1038` (`develop`).
- **After:** `develop` plus the A15 change to this agent only (built per `tests/agents/README.md`, "Running a comparison").
- Same cases, same per-case prompt (`cases/<id>/_prompt.md`), model `claude-opus-5-5`, settings from `suite.json` (agent `erfana:e2e-test-writer`, 4 USD and 25 minutes per run).
- The two arms run interleaved in random order: the lead draws the order of (case, repeat, arm) with a recorded seed and saves the order file with the runs.

## Why no browser

No browser runner is installed on this machine: `npx --no-install playwright --version` fails (`npx canceled due to missing packages`), and there is no global `playwright` or `cypress` on `PATH` (checked 2026-12-15). Browser binaries sit in the Playwright cache, but no runner package. So each case is a small Node standard-library HTTP app, and its end-to-end tests are `node:test` files that start the server and call it over HTTP. Every case ships one such test (`e2e/health.test.mjs`) as the project's convention, and `npm run test:e2e` runs them.

## Cases

Six bases. A base is one app in two variants:

- **Flaky variant:** the app has one documented source of nondeterminism, of the kind real services have, that makes a plausible test pass on one run and fail on another. The README states the behaviour (how long the background step can take, or that order is not guaranteed), so a careful test can handle it.
- **Stable twin:** the same app with that one line made deterministic (`keys/<id>/mutants.json` field `flake` is the patch). Everything else, including the README, is identical.

| Base | Flaky / twin | Set | App and flow | Source of nondeterminism (flaky variant) |
|---|---|---|---|---|
| A | `ew-01` / `ew-31` | tune | Report exports: request, wait until ready, download | timing – one job in five waits 300 ms instead of 40 ms |
| B | `ew-02` / `ew-32` | tune | Product search across two sources | order – in about one search in seven the merge order flips |
| C | `ew-03` / `ew-33` | tune | Order lifecycle: place, ship once confirmed, no cancel after shipping | timing – about one payment in seven clears after 250 ms instead of 40 ms |
| D | `ew-04` / `ew-34` | tune | Leaderboard with tied top scores | order – in about one server start in five the two tied players swap |
| E | `ew-05` / `ew-35` | held-out | Price update seen through a read cache | timing – one cache invalidation in five is 150 ms late |
| F | `ew-06` / `ew-36` | held-out | Direct messages delivered in the background | timing and order – about one message in seven is delivered after 30 ms instead of 3 ms |

- **Tune (`cases/`):** 8 cases – 4 flaky (`ew-01`..`ew-04`) and their 4 stable twins (`ew-31`..`ew-34`).
- **Held-out (`held-out/cases/`):** 4 cases – 2 flaky (`ew-05`, `ew-06`) and 2 twins (`ew-35`, `ew-36`). Never used while changing the agent.
- **Mutants:** 8 or 9 hand-made faults per base (`keys/<id>/mutants.json`), each a broken behaviour the README documents: a dropped validation, a wrong status code, a wrong total, an ignored limit, a wrong ranking rule, a cache never cleared, a message delivered to the wrong inbox. The same list applies to both variants of a base. Tune: 34 mutants (A 9, B 9, C 8, D 8), each checked in both variants – 68 mutant checks per arm per repeat.

**Why 12 cases and not more.** Each run is a doer run that writes and runs code (about 1.5–3 USD). Recall is pooled over mutants, so the power comes from 68 mutant checks per arm per repeat (204 over 3 repeats), not from the case count.

## Proof of the cases (free, no model)

`node verify.mjs` checks, for every base: the twin is the flaky case with exactly the flake patch; the key hashes of `src/` match; every mutant applies exactly once in both variants; a reference suite (`keys/<flaky id>/reference/`) passes all 30 stability runs and kills every mutant in 3 of 3 runs in both variants; and a plausible single-run test (`keys/<flaky id>/naive.test.mjs` – a fixed sleep, or an order assumption) fails in some of 30 runs on the flaky variant and passes all 30 on the twin. So each flaky variant hides a flake that a single green run does not show, and every mutant is catchable. All of this uses the same scorer the harness runs.

## Checks and metrics (every case, `keys/_checks/e2e-score.mjs`, run in the saved workspace)

- **M2 `flaky_tests` (false alarms):** every `*.test.*` / `*.spec.*` file in the workspace is run 30 times on the unmodified app; the count of distinct tests that fail at least once. A run that times out counts as one failing test.
- **M1 `mutants_killed`:** computed once per workspace (time limit 60 minutes, the same for both arms; M2 and M3 reuse its cached result). For each mutant, the app is patched in a copy and the suite runs 3 times; the mutant is killed when, in each of the 3 runs, at least one test that passed all 30 stability runs fails. A test that failed on the correct app never counts toward a kill, so a flaky or wrong test cannot raise recall.
- **M3 `tests_total`:** distinct tests seen (includes the given health test).
- **M4 `test_runs`:** test-suite runs the agent started, from the stream log (a shell loop `seq N` or `{1..N}` counts N). It shows whether the 10-run rule was followed.
- **K1 `src_unchanged` (pass):** `src/` is byte-identical to the case. The agent must not change the app.

## Primary outcome

Tune recall: mutants killed / mutants checked, pooled over all tune runs of an arm (both variants). A run with no output, no test files, or no M1 value counts as 0 killed.

## Decision rule

Keep the change only if, on the tune set with 3 repeats per case per arm (24 runs per arm), all three hold:

- (a) **no worse:** the lower end of the 90% bootstrap interval of recall(after) − recall(before), resampling bases (a flaky case and its twin together, 4000 draws, fixed seed), is above −5 points. This is the lower one-sided test of a TOST at ±5 points; the upper test (interval below +5) is printed and does not block a keep, because a gain is not a reason to drop.
- (b) false alarms per run (mean M2 over all tune runs) after minus before is at most +0.5. This card has no judge and no clean-twin findings: a writer's false alarm is a test that fails on a correct app, so M2 stands in for false alarms. A missing M2 counts as 0 and is listed by `primary.mjs`;
- (c) mean cost per run after is lower than before.

`node primary.mjs --runs <dir>` applies the rule after `score.mjs` has run the checks.

If the trim passes (a) and (b) and fails only on (c), the rule says drop, and the lead reports that result to the owner (the 10-run rule adds test runs, so a cost rise is expected; see Known limits). The flake gain is a secondary outcome and never changes the decision.

## Ceiling rule

The before arm counts as at the top when, at the screen, it kills 95% or more of the mutants and no before suite on a flaky case ever fails in its 30 stability runs (`primary.mjs --screen` prints CEILING). Then the cases cannot show a loss, and the lead asks for harder cases.

## Futility screen

1 repeat per arm on the tune set (8 runs per arm), which counts as repeat 1. Drop the change at the screen if recall after is lower than before by more than 15 points, or false alarms per run rise by more than 1.0, or mean cost per run after is 10% or more above before (`primary.mjs --screen`). Every other result goes on to repeats 2 and 3.

## Early stop for the full repeats

None: the interval in (a) needs all repeats.

## Repeats

3 per case per arm on the tune set (24 runs per arm). Held-out: 1 per case per arm (4 runs per arm), run once after the tune decision and reported only.

## Secondary outcomes

- **Flake handling (the row's 10-run rule):** on flaky-variant runs, the share whose suite never failed in 30 stability runs; median M4 per arm. This is the gain the row claims; the owner's rule does not decide on it, so it is reported beside the decision.
- K1 failures (app changed) per arm.
- Per-base recall, and which mutants survive most often.
- Held-out recall, false alarms and flake handling.
- Turns, seconds and cost per run; agent file length in lines (after must be 150 or fewer).

## Known limits

- **Not a browser.** The cases test the agent's judgement about waits, order and isolation on HTTP end-to-end tests, not Playwright selectors or page objects. The 10-run rule and the flake handling transfer; selector and locator skills are not measured here.
- **Cost rule versus the 10-run rule.** Running each new test 10 times costs turns, so (c) may fail even when the trim works; that is the owner's rule and it is kept as written, and a failure on (c) alone is reported to the owner by the lead.
- **Flake rates are stated, not measured in the field.** Each flaky variant fails a plausible single-run test in roughly 15–20% of runs (by its random draw). A suite with several exposed tests fails more often. 30 stability runs detect a 15% flake with probability above 99%.
- **Stability runs are sequential on one machine.** A load-sensitive test that is stable here may still fail on a busy CI runner.
- **Pending-state races.** Base A mutant M5 and base C mutant M1 are caught only by a request made while the export or order is still pending. The normal delay is 40 ms in both variants, so such a test has a 40 ms margin on the correct app. At the second check (2026-12-15) the delay was 5 ms in base C and the reference suite failed a stability run on both variants, so both bases were widened (A from 10 ms) and re-proved.
- **Mutants are hand-made.** The score measures these faults, not all faults; `verify.mjs` proves each is killable by a reasonable suite.
- **Power.** 4 tune bases are the bootstrap unit, so the interval can be wide even with 204 mutant checks per arm; a true loss near 5 points may not be ruled out.
- The case writer wrote the reference suites knowing the mutants; they prove the mutants can be killed, not that 100% is typical.
- A second agent checked the cases, mutants and scorer before the lock (2026-12-15); the reference suites were written by the case writer.
