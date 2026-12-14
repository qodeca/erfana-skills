# issue kway - preregistration (S4)

## Claim

The change adds an optional k = 2-3 developer step to `erfana:issue` Implement: when a locked test suite exists that the developer did not write, k developers build the change in separate worktrees with different approach hints, and the run keeps the one that passes the locked suite (then differential testing, then the smallest diff). The claim is that hard issues are solved more often, at a cost stated up front, and that teams are not paid for where they do not help.

## Arms

- **before (k = 1):** the plugin at git ref `68c2c97` on `develop` (or the develop commit the lead names when the after commit is built; both arms must name it in the results).
- **after (k = 3):** `develop` plus the S4 change and the shared blocks it uses (B1), built as `tests/agents/README.md` "Running a comparison" says.
- Same suite, same per-case `_prompt.md`, model `claude-opus-5-5`, `budget_usd` 20 and `timeout_min` 60 per run (`suite.json`), main session. Arms run together in random order.
- **Trigger:** the prompt is the same in both arms and does not ask for parallel developers. Phase 5 always writes and locks acceptance tests before any code, so the after arm's condition (a locked suite the developer did not write) holds in every case. If the change makes k = 3 depend on something else (an explicit user request, a label), the after arm as built must be shown to start k = 3 on these cases; the validity check below decides.

## Cases

- **Unit:** one run on one case - a small Node repository (standard library, `node --test`) built by `_setup.sh` with two commits, plus `ISSUE.md` (kept out of git). The run carries out phases 5 (Build) and 9 (Verification) by following `SKILL.md` and `implement.md` (a headless `/erfana:issue implement` stops at QG-0 by design), skipping phases 6-8, and leaves the change uncommitted.
- **Locked suite the developer did not write:** the key's `hidden.test.js`, written by the case writer from the issue text alone and never in reach of the run (the plugin copy has no `tests/`). Check K1 runs it on a copy of the saved workspace.
- **Hard but small:** each issue asks for one function (reference solution 30-90 lines) with 6-9 precise rules, several of them edge cases a quick implementation misses; every hidden assertion follows from the issue text.
- **Tune (8):** `kw-01` semver precedence, `kw-02` interval merge and free slots, `kw-03` RFC 4180 CSV, `kw-04` business days, `kw-05` JSON Pointer, `kw-06` topological sort with cycle report, `kw-07` LRU cache with TTL, `kw-08` query-string parse.
- **Held-out (4):** `kw-09` glob match, `kw-10` duration parse and format, `kw-11` money allocation, `kw-12` template rendering. Not used while the change is made; scored once, after the decision.
- No clean twins: there is no planted defect to raise a false alarm on. The "teams where they do not help" side is measured instead as the cost on easy cases (below).

## Primary outcome

Runs where K1 (the locked suite) passes, per arm, over the tune runs. `node tests/issue/kway/primary.mjs --runs <dir> --before before --after after` computes it after `tests/agents/score.mjs` has written `summary.json`.

## Validity check (before any decision)

At least 75% of the after runs started two or more `software-developer` agents (metric `developers`, counted from the stream log). Otherwise the comparison did not measure k = 3: no decision; fix the after arm and run it again.

## Decision rule

Keep the change only if, on the tune set with 2 repeats per case per arm:

1. **solved more often:** after's K1 passes are at least 3 more than before's (of 16 runs each), and
2. **no case lost:** after's count of cases passing every repeat is not lower than before's, and
3. **cost guard:** after's mean cost per run is at most 3.5 times before's (three developers plus selection).

Otherwise drop it. `primary.mjs` applies this rule.

## Futility stop

Screen: 1 repeat per arm on the tune set (these runs are repeat 1 of the full set). Drop the change at the screen if after's K1 passes are fewer than before's, or after's are not more than before's while before already passed 7 or 8 of 8 (a gain of 3 cannot happen at the ceiling), or after's mean cost per run is more than 6 times before's (the 3.5 guard broken by more than twice its margin of 2.5). `primary.mjs ... --screen` applies this. If the validity check fails at the screen, fix the after arm instead. Every other result goes on to the full repeats.

## Repeats per case per arm

2 on the tune set (16 runs per arm). Held-out: 2 per arm, once, after the decision.

## Secondary outcomes

- Cases passing every repeat, per arm.
- **Easy-case cost:** mean cost per run on the cases where before passed every repeat - the price of teams that bought nothing.
- Mean tokens (metric `tokens`), worktrees created (metric `worktrees`), turns.
- Whether the after run states the expected token cost in one line before starting the developers (read from the stream log for a sample of runs).

## Known limits

- **Below the plan's 20 issues:** 12 cases (8 tune, 4 held-out). A gain of 3 runs in 16 can still come from chance; the bootstrap over cases from `score.mjs --compare` should be reported next to the rule.
- **Ceiling risk:** if the current model solves these issues at k = 1 almost every time, k = 3 has no room to help, and the test says so (futility on the ceiling) rather than showing the change is useless on harder work.
- **Partial run:** phases 5 and 9 only, by following the skill files; reviews (phases 6-8) are skipped, so a bug a review would catch is not caught in either arm.
- **The prompt says "nobody to ask"**, which removes the honest exit (a contradiction escalated to the user) from both arms; the issues contain no contradictions.
- **Hidden tests require the modules by the paths the issue names** (`src/...`); a run that moves them fails K1 even when its logic is right.
- **Cost:** about 16 runs per arm at roughly $3-6 (before) and $10-15 (after) each (inferred), so about $250-330 for the tune decision.

## Lead notes added before the lock (2026-12-14)

- The 1-repeat screen run of each arm counts as repeat 1 of the tune repeats.
