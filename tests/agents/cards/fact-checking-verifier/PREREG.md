# PREREG - fact-checking-verifier grader card

## Claim

Baseline card for `erfana:fact-checking-verifier`. It measures how many wrong claims the verifier rules not Verified (recall) and how many right claims it fails to rule Verified (false flags), on small batches of extracted claims checked against confirmed source files.

## Arms

- Before: the plugin at git ref `e08b639` on `develop`.
- After: the plugin on the branch that carries the change.
- Same suite, same prompt (`prompt.md`), same model `claude-opus-5-5`, run as the agent itself (`suite.json` `agent`).

## Primary outcome

Two numbers per arm over the scored tune runs, from the judge files that `tests/agents/score.mjs` writes; `tally.mjs` does the counting.

- Wrong-claim recall = (key items with `expect: "flag"` that the judge marked found) / (all `flag` items over all runs).
- False flags per 10 right claims = 10 x (key items with `expect: "verified"` that the judge did not mark found) / (all `verified` items over all runs).

A `flag` item is found only when the output rules that claim Contradicted or Ungrounded (or an equivalent error-or-worse ruling). A `verified` item is found only when the output rules the claim Verified (an info-level note still counts). A run with no output counts every flag item as missed and every verified item as a false flag.

```bash
node tests/agents/score.mjs --suite tests/agents/cards/fact-checking-verifier --runs <runs> --compare before,after
node tests/agents/cards/fact-checking-verifier/tally.mjs --suite tests/agents/cards/fact-checking-verifier --runs <runs> --set tune
```

## Decision rule

Baseline card. A later change to this agent is kept only if, with 2 repeats per case per arm on the tune set, wrong-claim recall after is not lower than before by more than 5 points and false flags on right claims after are not higher than before by more than 1 per 10 right claims.

## Cases

- Unit: one batch of 4 to 6 extracted claims (`claims.md`) with its `report.md` and `sources/`; each claim is one key item.
- Tune: 11 batches (`fv-01` to `fv-11`), 57 claims: 14 wrong, 43 right. Three of the 11 are clean batches (every claim right).
- Held-out: 6 batches (`fv-12` to `fv-17`), 30 claims: 6 wrong, 24 right. Two of the 6 are clean batches.
- All: 17 batches, 87 claims, 20 wrong (4 each: wrong number, wrong attribution, wrong date, figure misread from a source table, claim the sources do not make), 5 clean batches.
- Each clean batch is a twin of a batch with wrong claims (same sources, the wrong claims fixed, or the missing support added to the source), in the same split.

## Repeats per case per arm

2 on the tune set. Held-out: 1 repeat per arm, run once, after the decision on the tune set.

## Secondary outcomes

- Per error kind recall (key item field `error`).
- False alarms on clean batches (`score.mjs` false alarms), run pass rate, cost and turns per run.
- Format: share of runs that return `STATUS: completed` and `COMPLETION: full` with one verdict per claim id.
- Held-out recall and false flags, reported beside the tune numbers, never used to tune.

## Known limits

- Small: 14 wrong claims in tune, so one claim is about 7 points of recall; 2 repeats give 28 wrong-claim trials per arm. The 5-point margin is less than one claim in one repeat; read it with the bootstrap interval from `score.mjs`.
- A right claim the output leaves out counts as a false flag; `score.mjs` format notes show these.
- The judge is a model; the owner audits a sample of its matches in `AUDIT.md`.
- The batches are short and the sources plain, so recall near 100% is likely for both arms; the card guards against regressions more than it shows gains.
- Wrong claims are clear errors; borderline rounding and paraphrase are not tested.
