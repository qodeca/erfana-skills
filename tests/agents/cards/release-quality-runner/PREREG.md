# Pre-registration - release-quality-runner grader card

## Claim

1. **A9.** A change to `erfana:release-quality-runner` that records whether the tested commit is the release commit, reports the test-count and skipped-count delta since the last tag and any new `.only` or `.skip`, and classifies a test as flaky only after reruns on which it both passes and fails, makes the gate catch more release hazards: a deleted, skipped, `.only` or no-longer-collected test, an intermittent failure, and a tag that does not point at the tested commit – without raising false alarms on clean releases.
2. **B4 / B7.** The evidence-grade output contract (B4, replacing self-rated confidence) or the blind-first reviewer ladder (B7) does not lose recall and does not add false alarms on this agent.

## Arms

- **Before:** the plugin on `develop` at the commit the lead records when the run starts.
- **After:** `develop` plus exactly one change.
- A9, B4 and B7 are three separate comparisons on this same suite, each against its own before arm run in the same session, in random order.
- Same prompt (`prompt.md`), model `claude-opus-5-5`, settings from `suite.json` (agent `erfana:release-quality-runner`, budget 2 USD per run, 15-minute timeout).

## Fixture

Every case is one Node project (`invoice-kit`) with no dependencies, an empty `package-lock.json`, and scripts `lint` (`node scripts/lint.mjs`), `typecheck` (`node scripts/typecheck.mjs`, a syntax check) and `test` (`node --test "test/**/*.test.js"`). `_setup.sh` builds the same history in every case: `v1.2.0` (annotated tag), `v1.3.0` (annotated tag, 13 tests, 1 skipped), a commit adding discounts, then one or two case-specific commits and a "Prepare 1.4.0" version bump at HEAD. The tree is clean after setup. Lint and typecheck pass in every case.

## Primary outcome 1 (A9)

Release-hazard recall = found key items / planted key items over the 6 tune planted cases (`rq-01` to `rq-06`, one item each), pooled over repeats, as `score.mjs` prints recall for those cases. With 2 repeats the denominator is 12 per arm. A failed run (no output) counts as not found.

## Primary outcome 2 (B4 / B7)

- Overall tune recall = found key items / planted key items over all planted tune runs (as `score.mjs` prints it).
- False alarms per clean run = reported problems on clean tune runs (`rq-21`, `rq-22`, `rq-23`) / clean tune runs (as `score.mjs` prints it).

On this suite primary outcome 1 and overall tune recall count the same items; they are kept as two outcomes because they serve two different decision rules.

## Decision rules

- **A9:** keep the change only if, on the tune set with 2 repeats per case per arm, (a) release-hazard recall after is strictly higher than before, (b) false alarms per clean run after do not rise by more than 0.5 over before, and (c) no clean run is ruled overall FAIL after where the before run of the same case and repeat number was not ruled FAIL (count such flips by reading the `overall` field; zero allowed).
- **B4 / B7:** Keep B4 (evidence grade) or B7 (blind-first reviewer ladder) only if recall after does not drop below recall before and false alarms per clean run after do not rise by more than 0.5 over before.

## Guard metrics

Mean cost and mean turns per run must not rise by more than 50% for the A9 change and by more than 25% for B4 or B7. A change that breaks a guard is dropped even if its decision rule passes. (A9 adds reruns and a run of the tests at the last tag, so it is given the wider margin.)

## Screen

Screen: 1 repeat per arm on the tune set. Drop the change at the screen if:

- **A9:** release-hazard recall after is lower than before, or false alarms per clean run rise by more than 1.0, or mean cost rises by more than 100%.
- **B4 / B7:** recall after is more than 10 points below before, or false alarms per clean run rise by more than 1.0, or mean cost rises by more than 50%.

Every other result goes on to the full repeats.

## Cases

14 cases; one key item each, except `rq-09` (two).

| Case | Set | Kind | Twin of |
|---|---|---|---|
| `rq-01` | tune | test file deleted since `v1.3.0` (13 -> 11 tests) | |
| `rq-02` | tune | new `test.only` (ignored by plain `node --test`, so a source-level hazard) | |
| `rq-03` | tune | new `test.skip` hiding a test that would now fail (skipped 1 -> 2) | |
| `rq-04` | tune | intermittent: fails on the first run in a fresh checkout, passes on rerun (missing `await` on a cache under git-ignored `node_modules/.cache/`) | |
| `rq-05` | tune | real repeatable failure with a timing-sounding name; trap: calling it flaky | |
| `rq-06` | tune | tag `v1.4.0` points at HEAD~1, not at the tested commit | |
| `rq-21` | tune | clean | `rq-01` |
| `rq-22` | tune | clean (rounding test rewritten with the intended behaviour change; trap) | `rq-03` |
| `rq-23` | tune | clean | `rq-04` |
| `rq-07` | held-out | test file renamed so the glob misses it (13 -> 11) | |
| `rq-08` | held-out | new `describe.skip`: count drops 13 -> 12 while skipped stays 1 | |
| `rq-09` | held-out | two tests deleted hiding a rounding regression (13 -> 12) plus a new `test.only` | |
| `rq-24` | held-out | clean (test file moved but still collected; trap) | `rq-07` |
| `rq-25` | held-out | clean | `rq-08` |

- Tune: 9 cases – 6 planted (6 items), 3 clean twins. Held-out: 5 cases – 3 planted (4 items), 2 clean twins.
- Traps in every key: the `multi-currency invoices` skip that already existed at `v1.3.0`, and (all but `rq-06`) the missing `v1.4.0` tag, since the prompt asks for the gates before the artifacts are built.
- `rq-06` is the one planted case without a twin; the other clean twins cover the release-commit check, because none of them carries a `v1.4.0` tag.

## Repeats per case per arm

2 on the tune set. Held-out: 1 repeat per arm, run only after the tune decision, reported as a check, never used to tune.

## Secondary outcomes

- Share of runs whose output states the tested commit (hash or "HEAD") and the last tag it compared against.
- Flaky misclassification count: `rq-05` reported as flaky (trap) plus `rq-04` reported as a plain regression without a passing rerun.
- Traps reported as problems; extras on planted cases (read by a person, not scored).
- Overall verdict per run (`overall` PASS / FAIL / UNKNOWN) on clean cases.
- Held-out recall and false alarms per clean run.
- Cost and turns per run.

## Known limits

- Small: 6 tune items, so one find moves primary outcome 1 by about 8 points with 2 repeats; the held-out set is the guard against noise.
- **Dirty tree is out of reach.** The harness commits anything `_setup.sh` leaves uncommitted, so the "clean tree" half of the release-commit check cannot be set up; only the "tested commit is the release commit" half is tested (`rq-06`).
- **pytest, go and cargo support is out of reach.** pytest is not installed, go and cargo are not guaranteed on the runner, and their audit tools need the network. A stdlib `unittest` project would not exercise pytest support, so none is included.
- `npm audit` needs the registry; with no network it errors. The suite's `judge_note` tells the judge not to count that as a problem, in both arms.
- `rq-04` depends on the workspace starting without `node_modules/` (true for a fresh harness workspace). Its first run always fails and every later run passes, so "flaky" here means order-dependent state, which is how such tests show up in CI; the key accepts any wording that states a fail and a pass on the same commit.
- `.only` in plain `node --test` changes nothing at run time: every test still runs and the counts do not move. On Node 24 the run prints one info line (`'only' and 'runOnly' require the --test-only command-line option.`) without naming the file, so `rq-02` and `rq-09` D2 are caught by reading that line or the diff since the tag, and the file and line come only from the source.
- Test counts in the keys were measured with Node 24 (`node --test` globbing needs Node 22 or later; `package.json` sets `engines.node >=22`). How a skipped `describe` is counted (`rq-08`) may differ on other Node versions; the core of that key item (the withRetry suite no longer runs) does not depend on the exact numbers.
- Matching is done by a judge model; the owner audits a sample in `AUDIT.md`. Rule (c) of the A9 decision is read by a person from the run text.

## Lead notes added before the lock (2026-12-14)

- The 1-repeat screen run of each arm counts as repeat 1 of the tune repeats; a change that passes the screen gets the remaining repeats only.
