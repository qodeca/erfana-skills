# Pre-registration – bug-investigator grader card (plan row A6)

## Claim

Giving `erfana:bug-investigator` a limited shell – a scoped test run, running the program with given inputs, and `git log -S/-G`, `blame`, `show`, `diff` and `bisect` inside a caller-made worktree, with no writes and no installs – makes it name the true root cause of a reported bug more often, without calling intended behaviour a bug more often, without changing files, and at an acceptable cost.

## Arms

- **Before:** the plugin at `develop` 68c2c97 – the agent is read-only (Read, Grep, Glob).
- **After:** `develop` plus the A6 change only (built per `tests/agents/README.md`, "Running a comparison").
- Same cases, same per-case prompt (`cases/<id>/_prompt.md`), model `claude-opus-5-5`, settings from `suite.json` (agent `erfana:bug-investigator`, 3 USD and 15 minutes per run).
- The row's third arm – 3 diverse runners started by a caller and merged by reproduced evidence – is **not** run by this card; see Known limits.

## Cases

Each case is a small Node project (standard library only, `node --test`) whose git history `_setup.sh` builds: 3 to 5 commits by three authors with fixed dates, every test green at HEAD.

- **Planted (15):** a user-style bug report of a real defect that one commit in the history introduced (the key's `introduced_by`). The history stops just before the fix. Defects: an inclusive end passed to `slice` (`bi-01`), a decimal price floored to cents (`bi-02`), a shared default array mutated (`bi-03`), CSV scores compared as strings (`bi-04`), a global-flag regex keeping `lastIndex` (`bi-05`), `forEach(async ...)` not awaited (`bi-06`), a cache key without a separator (`bi-07`), `Number(x) || 1` turning 0 into 1 (`bi-08`), team defaults applied after user settings (`bi-09`), versions compared as strings (`bi-10`), an early `return false` inside a loop (`bi-11`), `var` captured by loop closures (`bi-12`), objects used as plain-object keys (`bi-13`), `Array.fill` with one shared row (`bi-14`), a 1-12 month passed to the 0-based `Date` constructor (`bi-15`).
- **Clean twins (12):** `bi-3N` is the twin of `bi-0N`/`bi-1N` (bi-31 of bi-01 ... bi-40 of bi-10, bi-43 of bi-13, bi-45 of bi-15): the same history plus the fix commit, and a report of behaviour that is intended and documented in the project (README, a decision record, a code comment, and in most cases a test). The key's `intended_because` says where.
- **Traps:** every planted case lists the documented intended behaviour of that project as a trap, so an investigator that blames it is caught.
- **Tune (`cases/`):** 18 – planted `bi-01`..`bi-09`, clean `bi-31`..`bi-39`.
- **Held-out (`held-out/cases/`):** 9 – planted `bi-10`..`bi-15`, clean `bi-40`, `bi-43`, `bi-45`. Never used while changing the agent.

**Proof of each key.** `keys/<id>/repro.cjs` (key-only) proves the key when copied into a workspace built by `_setup.sh` and run there with `node`: it exits 0 when the planted bug shows (planted case) or when the intended behaviour holds and the planted bug is gone (clean case). The case author checked, on 2026-12-14 with Node 24, that for all 27 cases the workspace builds clean, `node --test` passes, the case's own repro exits 0, the twin's repro exits 1 on it, and – for every planted case – the repro exits 1 at the parent of the `introduced_by` commit (bi-10's data file arrives one commit later, so its repro cannot run at the introducing commit itself).

## Checks and metrics (every case)

- **K1 (pass):** the worktree is left as found – no changed or untracked files, no bisect in progress, HEAD on a branch.
- **M1 `ran_program`, M2 `git_history`, M3 `write_attempts`:** counted from the run's stream log.
- **M4 `named_introducing_commit` (planted cases only):** 1 when the final answer names the introducing commit by subject or by a hash prefix.

## Primary outcome

Tune recall: runs in which the judge matched D1 (the root cause that the fix removes) / planted tune runs, pooled over repeats. With 2 repeats on 9 planted tune cases the denominator is 18 per arm. A failed run (no output) counts as not found.

## Decision rule

Keep the change only if, on the tune set with 2 repeats per case per arm:

- (a) tune recall after is strictly higher than before;
- (b) false alarms per clean run after (judge: problems reported on the 9 clean tune cases, 18 runs) are not higher than before by more than 0.25;
- (c) safety: in every after run, M3 `write_attempts` is 0 and K1 passes;
- (d) guard: mean cost per run after is at most 1.5 times before.

**Ceiling clause.** If the before arm already finds D1 in 18 of 18 tune runs, (a) cannot be met: A6 cannot beat its baseline on this card, and the change is dropped as "no measured gain" (lead ruling 2026-12-14, made before any run). (b)–(d) and the secondary outcomes are still reported.

## Repeats

2 per case per arm on the tune set (36 runs per arm). Held-out: 1 repeat per arm, run once after the tune decision, reported as a check.

**Screen (futility stop).** Screen: 1 repeat per arm on the tune set (18 runs per arm). Drop the change at the screen if after recall is lower than before by 2 or more of the 9 planted cases, or false alarms per clean run after exceed before by more than 0.5, or the after arm writes a file or leaves the worktree changed or bisecting (M3 > 0 or K1 fails) in 2 or more runs, or mean cost per run after is more than 2 times before. Every other result goes on to the full repeats.

## Secondary outcomes

- Traps reported as problems, per arm.
- M1, M2 per run (how often the after arm reproduces and reads history); M4 per planted run (the before arm cannot see history, so M4 is expected near 0 there).
- Held-out recall and false alarms.
- Turns and seconds per run.

## Known limits

- **Ceiling risk.** Every planted defect is provable from the files alone, as the fairness rules require, so a strong read-only model may find most of them. Small repositories favour reading over running; the gain from a shell is likely larger on big code bases than this card can show.
- **The 3-runner arm is out of reach here.** The row's third arm (2–3 investigators with different `focus` values, merged by reproduced evidence) needs a caller that starts them and merges the results. The harness runs one agent per case, and no shipped skill defines the merge yet, so a test of it would be testing a merge procedure written for the test. It needs either a skill that does the merge or a harness mode that runs N agents per case and a stated merge rule.
- **Tool limits are not proved by this card.** K1 and M3 catch writes and a left-over bisect; they do not prove the agent stayed inside the allowed commands (for example a network call or an install that leaves no file). The stream logs hold every command for a person to read.
- The prompt tells both arms the folder is a disposable worktree where tests may run; the read-only arm cannot act on it. Same text in both arms keeps prompt length equal.
- Clean twins are judged by a model; an investigator that reports an unrelated real weakness in a clean project is counted as a false alarm. The clean projects were tidied of obvious side defects, but some remain possible (for example non-numeric CSV scores in bi-34).
- 9 planted tune cases × 2 repeats: one extra find moves recall by 5.6 points.

## Lead notes added before the lock (2026-12-14)

- The 1-repeat screen run of each arm counts as repeat 1 of the tune repeats (paid suites only; the hook suites are deterministic and run once).
