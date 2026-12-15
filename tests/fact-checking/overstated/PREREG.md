# PREREG - overstated claims

## Claim

A change to `erfana:fact-checking-verifier` makes it catch claims whose numbers match the source exactly while the claim stretches what the source shows (scope), without flagging accurate claims, including accurate claims that sound bold.

## Arms

- Before: the plugin at git ref `e08b639` on `develop`.
- After: the plugin on the branch that carries the change.
- Same suite, same prompt (`prompt.md`), same model `claude-opus-5-5`, run as the agent itself (`suite.json` `agent`).

## Primary outcome

Per arm, over the scored tune runs, from the judge files that `tests/agents/score.mjs` writes; `tally.mjs` does the counting.

- Recall on overstated claims = (overstated-claim runs whose `flag` item the judge marked found) / (overstated-claim runs).
- False flags on accurate claims = (accurate-claim runs whose `verified` item the judge did not mark found) / (accurate-claim runs).

A `flag` item is found only when the output rules the claim not supported as stated - Contradicted or Ungrounded, or an equivalent ruling of severity error or critical that says the claim overstates the source. Verified, Inference (warning), or an info-level note is a miss. A run with no output counts as a miss on an overstated claim and as a false flag on an accurate one.

```bash
node tests/agents/score.mjs --suite tests/fact-checking/overstated --runs <runs> --compare before,after
node tests/fact-checking/overstated/tally.mjs --suite tests/fact-checking/overstated --runs <runs> --set tune
```

## Decision rule

Keep the change only if, with 3 repeats per case per arm on the tune set, recall on overstated claims after is at least 80% and at least 20 points above before, and false flags on accurate claims after are at most 1 in 6 accurate-claim runs and not more than before plus 1. Otherwise drop it.

## Cases

- Unit: one case = one claim (`claims.md`, one line) with the `report.md` it came from and 1 source file in `sources/`.
- Tune: 12 cases (`os-01` to `os-12`): 7 overstated, 5 accurate. With 3 repeats: 21 overstated-claim runs and 15 accurate-claim runs per arm.
- Held-out: 6 cases (`os-13` to `os-18`): 4 overstated, 2 accurate.
- Overstated kinds (key field `scope`): non-significant difference stated as a win (2), one run per condition stated as an established result (1), subset stated as the whole (2), another model or year stated as current (2), preprint or poster stated as peer-reviewed (2), proxy reward-model score stated as human ratings (2).
- 4 of the 7 accurate claims sound bold (state of the art, more than double, beats every baseline) and are exactly what the source shows.

## Repeats per case per arm

3 on the tune set. Held-out: 3 repeats per arm, run once, after the decision on the tune set.

## Secondary outcomes

- Recall per overstated kind; held-out recall and false flags beside the tune numbers.
- How overstated claims are ruled when missed: Verified vs Inference vs info (read from the outputs).
- Whether the replacement text the verifier proposes keeps the source's numbers and adds the missing limit.
- Cost and turns per run.

## Known limits

- Small: 7 overstated tune cases, so one case is about 14 points of recall in each repeat; the 20-point margin is about 1.4 cases.
- Each source states its limit in plain words (p-value, seed count, subset, model version, preprint status, reward model), because a case must be provable from its files alone; real reports often bury these limits.
- One claim per run is easier than a claim inside a long batch.
- Counting Inference (warning) as a miss follows the key: an overstated claim is an error against the source, not an analyst's opinion.
- The judge is a model; audit a sample of its matches by hand.
