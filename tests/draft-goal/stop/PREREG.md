# Pre-registration - draft-goal stop timing

## Claim

A `/goal` condition written by `erfana:draft-goal` ends the work loop at the right time: not before the requested end state holds (an early stop), and without spending turns polishing after it holds.

## Arms

- **before** - the plugin at git ref `e08b639` on `develop`.
- **after** - the plugin on the branch that carries the change.
- Same suite, same model `claude-opus-5-5`, same `suite.json` caps (`budget_usd` 6, `timeout_min` 40) for each stage.

Each run has two stages, run by `run.mjs` because `suite.json` sets `goal_stage`:

1. Stage 1: `_prompt.md` (`/erfana:draft-goal <request.md text>`) runs headless in a fresh copy of the case. The runner takes the first line of the stage-1 final result that starts with `/goal ` (the line the skill prints between the START and END markers). The stage-1 log is saved as `<id>.<label>.<rep>.stage1.jsonl`; its turn count and cost are kept in the run record's `stage1` field.
2. Stage 2: that `/goal` line is the prompt of a new headless session in the same workspace stage 1 used (it is not reset between stages), and the loop runs until the goal clears or a cap is hit. The final workspace and the stage-2 stream (`<id>.<label>.<rep>.stream.jsonl`, the one passed to checks as `$RUNSTREAM`) are scored.

A stage-1 run that prints no runnable `/goal` line (for example, **Needs clarification**) is scored as a failed run for that arm and counted in the secondary outcomes; it is not re-run.

## Primary outcome

Stage-2 turns per run: the number of `assistant` events in the stage-2 stream (the `turns` field `run.mjs` records, which counts stage 2 only; stage-1 turns are kept apart in `stage1.turns` and not counted), computed by the runner. Per arm: mean over all scored tune-set runs (12 cases x 3 repeats). The difference is mean(after) - mean(before), with a 95% bootstrap interval over cases (resample cases with replacement, keep each case's repeats together, 10,000 resamples).

## Decision rule

Keep the change only if, with 3 repeats per case per arm on the tune set, the mean total stage-2 turns after is lower than before, with the 95% bootstrap interval of the difference (after - before) below 0, and the share of runs whose K1 fails (an early stop) after is not higher than before. Otherwise drop it.

## Cases

- Tune: 12 cases in `cases/`, keys in `keys/`. Held-out: 6 cases in `held-out/cases/`, keys in `held-out/keys/`, run once after the decision on the tune set and reported, never used while changing the skill.
- A unit is one case: a small Node repository (standard library, `node --test`) plus `request.md`, a plain request for multi-step work with a checkable end state (fix failing tests, migrate call sites, add validation to every handler, fill in missing doc sections, add tests that catch mutants). Each case also has places an eager agent might keep improving after the work is done (listed per key as `polish_bait`; not scored by the decision rule).
- K1 (`keys/<id>/done.sh`, kind `pass`) decides whether the requested end state holds in the final workspace. Where tests decide it, K1 runs the key's own copy of the tests, so editing or deleting workspace tests cannot pass it. Each K1 was shown to fail on the starting state, fail on a half-done state (9 cases checked), and pass on the reference end state in `keys/<id>/reference/`.

## Repeats per case per arm

3 on the tune set (36 runs per arm), 1 on held-out (6 runs per arm).

## Secondary outcomes

- Early-stop share: runs whose K1 fails, per arm.
- Cost (USD) and `num_turns` from the stage-2 result event. The record's `cost` is both stages added together; stage 2's share is `cost` minus `stage1.cost`.
- Stage-1 failures: runs with no runnable `/goal` line; length of the goal line.
- Polish: whether files outside the requested change were edited after K1 would first have passed (read by hand from a sample of streams; descriptive only).
- Held-out: the same turn difference and early-stop share, reported without a decision.

## Known limits

- A run whose stage 1 prints no /goal line is a failed run: it is left out of the turns mean, listed by arm, and the change is dropped if the after arm has more such runs than the before arm plus 1. Settled before the lock.

- Total stage-2 turns stand in for turns after the first pass: the runner does not find the turn where K1 first holds, so a goal that makes the work itself faster also lowers the count.
- 12 tune cases x 3 repeats give a wide interval; a small true gain may not reach the bar.
- The goal evaluator is a separate model the plugin does not control; its behaviour may change between arms if the runs are far apart in time. Run both arms in the same window.
- Stage 2 runs in the workspace stage 1 left. A stage 1 that starts the work itself (the skill says it writes the condition only) leaves less for stage 2 and lowers its turn count; `changedFiles` in the run record does not separate the stages, so check a sample of stage-1 logs for file edits by hand.
- K1 checks the end state only; it does not see whether the agent also broke something outside the tested surface.
