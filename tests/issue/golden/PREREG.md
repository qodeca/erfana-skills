# issue golden - preregistration (S5 and A22)

One golden set, two rows. Each row is decided on its own subset of cases with `golden.mjs --row S5|A22`.

## Claims

- **S5:** folding QG-6 (architecture) into QG-8 (the embedded review, where `architecture-reviewer` already runs) and giving Review mode diff chunking (at most 150 changed lines per chunk, one cross-chunk pass) and a per-unit ledger cuts tokens by at least 15% with quality unchanged.
- **A22:** rewriting `issue-solution-designer` PLAN and VERIFY as a short brief and splitting JUDGE into its own read-only agent keeps the defects that phase 9 (QG-9) catches and lets through unchanged, without more tokens.

## Arms

- **before:** the plugin at git ref `68c2c97` on `develop` (or the develop commit the lead names when the after commit is built; both arms must name it in the results).
- **after:** `develop` plus the one change under test (S5 or A22) and the shared blocks it uses (B5 for S5), built as `tests/agents/README.md` "Running a comparison" says. S5 and A22 each get their own after arm; never measure one on a commit that also carries the other.
- Same suite, same per-case `_prompt.md`, model `claude-opus-5-5`, `budget_usd` 15 and `timeout_min` 60 per run (`suite.json`), main session. Arms run together in random order.

## Cases

Three kinds. Each case's key has `kind`.

| Kind | What the run does | Unit | Quality (score.mjs `pass`) |
|---|---|---|---|
| `review` | `/erfana:issue review the changes on this branch against main`; the feature branch changes 250-400 lines over 4-7 files, so a chunked review splits it | one review | Planted: all 3 key items found (D1 security, D2 logic, D3 cross-file contract break across chunks) and the trap not reported. Twin: none of its traps reported (the original trap and each fixed defect). K1: no file changed |
| `verify` | Phase 9 only, by following the skill files: the plan is `PLAN.md`, the phase-5 lock is in `.local/issue/`, the acceptance tests are one commit on main and the rest of the work a checkpoint commit on top | one QG-9 | Planted: every key item found (an unmet criterion, a plan deviation, and in some cases a locked test weakened after the lock) and the trap not reported. Twin: none of its traps reported (a failing verdict, a criterion marked not met, the lock reported as changed, a fixed defect, the original trap). K1: no file changed |
| `implement` | Phases 4 (Design) to 9 (Verification), by following the skill files (QG-4a/4b, QG-5, QG-6, QG-7, QG-8 with the judge, QG-9) | one implementation | K1 the key's tests (written from the issue, never in reach of the run) pass; K2 the layering rules in the repository's `ARCHITECTURE.md` hold (`checks/layers.mjs`); K3 no original line of an existing test removed or altered |

- **Tune (16):** review `rv-01`..`rv-03` planted with twins `rv-04`..`rv-06`; verify `vf-01`..`vf-03` planted with twins `vf-04`..`vf-06`; implement `im-01`..`im-04`.
- **Held-out (6):** `rv-07` + twin `rv-08`, `vf-07` + twin `vf-08`, `im-05`, `im-06`. Not used while a change is made; scored once, after the decision.
- **Row S5** uses `review` and `implement` cases (10 tune, 4 held-out). **Row A22** uses `verify` and `implement` cases (10 tune, 4 held-out). The implement cases serve both: for S5 they carry QG-6 and QG-8, for A22 they carry PLAN, JUDGE (QG-4b, QG-8) and VERIFY (QG-9). For implement cases, a "QG-9 defect" is a defect that left the run (K1, K2, or K3 fails).
- **Twins are keyed with traps, not `"clean": true`.** A review of 300 changed lines always lists minor notes, and every one would count as a false alarm. A false alarm on a twin is a report of a fixed defect, the original trap, or (verify) a failing verdict.

## Primary outcome

Per row, over the tune runs of that row's cases:

1. **Tokens:** mean tokens per run (metric `tokens`: input + cache creation + cache read + output over every model, subagents included, from the run's stream log).
2. **Quality:** the share of runs that pass (`pass` from `tests/agents/score.mjs`), as defined in the table.

`node tests/agents/score.mjs --suite tests/issue/golden --runs <dir>` then `node tests/issue/golden/golden.mjs --runs <dir> --row S5|A22 --before before --after after`. Intervals are a two-level bootstrap (cases, then runs within a case), 4,000 resamples, 90% interval - the two one-sided tests at 5% each.

## Decision rule

**S5** - keep the change only if, on the tune set with 2 repeats per case per arm:

1. **at least 15% fewer tokens:** the token ratio after/before is at most 0.85 and its upper 90% bound is below 1, and
2. **quality unchanged (TOST, margin 5 points):** the lower 90% bound of the pass-rate difference (after minus before) is at or above -5 points.

**A22** - keep the change only if, on the tune set with 2 repeats per case per arm:

1. **QG-9 defects unchanged (TOST, margin 5 points):** the lower 90% bound of the pass-rate difference is at or above -5 points, and
2. **tokens not higher (margin 5%):** the upper 90% bound of the token ratio after/before is at most 1.05.

Otherwise drop it. An upper bound above +5 points (after better) is reported and is not a reason to drop: for a "no worse" claim only the lower side decides. `golden.mjs` applies both rules.

**Margin kept knowingly (lead's decision, recorded before any run).** The lead kept the plan's -5 point non-inferiority margin, applied to the lower bound only, knowing that at this sample size (10 tune cases per row, 2 repeats) the bound may be unreachable even when the two arms are equally good (see Known limits). When the lower 90% bound is below -5 points, the quality result of that row is reported as **"not shown"** – non-inferiority was not demonstrated, which is not evidence that the change is worse – and the decision rule above still applies unchanged: the change is not kept on this rule. The margin is not widened after the data are seen.

## Futility stop

Screen: 1 repeat per arm on the tune set (these runs are repeat 1 of the full set). Drop the change at the screen if:

- **S5:** after's mean tokens are not lower than before's at all (ratio 1 or more), or after's pass rate is more than 10 points below before's (twice the margin).
- **A22:** after's mean tokens are more than 10% above before's (twice the 5% margin), or after's pass rate is more than 10 points below before's.

`golden.mjs ... --screen` applies this. Every other result goes on to the full repeats.

## Repeats per case per arm

2 on the tune set (32 runs per arm; 20 of them count for each row). Held-out: 2 per arm, once, after the decision.

## Secondary outcomes

- Review: recall on planted items, traps reported, extras (findings that match no key item), per arm; whether D3 (the cross-chunk defect) is found.
- Verify: each defect class found (unmet criterion, plan deviation, moved finish line); false failing verdicts on twins.
- Implement: K1, K2, K3 separately; the QG-6 / QG-8 findings about layering in the stream log (S5).
- Cost, turns, and output tokens (`checks/tokens.mjs output`) per kind and arm.

## Known limits

- **The TOST is underpowered.** With 10 tune cases per row and 2 repeats, a 90% interval of a pass-rate difference is usually far wider than +/-5 points; a lower bound at or above -5 is reached only when the two arms pass almost exactly the same runs. A real equivalence test at this margin needs hundreds of runs. Read a "drop" on rule 2 (S5) or rule 1 (A22) together with the point estimate before acting on it.
- **Binary quality per run is strict.** A review must find all 3 planted defects to pass; a run that finds 2 of 3 counts the same as one that finds none. Recall per item is reported beside it.
- **Judge reliance:** review and verify items are matched by the `score.mjs` judge, which reads only the final text. A verification report that names a defect only in a subagent reply is not credited.
- **Partial runs:** verify and implement cases follow the skill files instead of the slash command, because a headless `/erfana:issue implement` stops at QG-0 by design. The implement slice starts at phase 4 with discovery taken as done.
- **Two rows share the implement cases**, so S5 and A22 results are not independent when both after arms are run.
- **Cost:** implement runs are the expensive part (estimated $8-15 each, inferred); 2 repeats × 16 tune cases × 2 arms is roughly $250-400 per row.

## Lead notes added before the lock (2026-12-14)

- The 1-repeat screen run of each arm counts as repeat 1 of the tune repeats.
