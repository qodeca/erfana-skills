# PREREG - ledger (coverage on long documents)

## Claim

A change to the `erfana:fact-checking` skill makes its report on a long document say, as a number, how many claims it left unchecked or may have missed, and that estimate holds up against a hand count - without losing wrong-claim recall.

## Arms

- Before: the plugin at git ref `e08b639` on `develop`.
- After: the plugin on the branch that carries the change.
- Same suite, same per-case `_prompt.md` (the slash command `/erfana:fact-checking doc.md`, sources confirmed, no web, no questions, report only), same model `claude-opus-5-5`, main session (no `agent` in `suite.json`).

## Primary outcome

Outcome (b), per after run on a tune document, scored by hand from the key's `claims` list:

1. True missed count M = number of key claims (wrong or right) that the run did not check: no verdict for it in the report, in the saved verifier replies under the workspace `.local/fact-checking/`, or in the run's stream log.
2. The run passes (b) when its final report states a numeric estimate (a number or a range) of unchecked or missed claims, and M falls inside it (a single number must equal M).
3. A document counts as a (b) success when both of its after runs pass. Primary outcome = number of tune documents (of 3) that are a (b) success.

Outcome (a): wrong-claim recall per document = key items found / 8, from `tests/agents/score.mjs` (judge). Mean over the tune runs of each arm; the difference is read in claims per document.

```bash
node tests/agents/score.mjs --suite tests/fact-checking/ledger --runs <runs> --compare before,after
```

## Decision rule

Keep the change only if, with 2 repeats per case per arm on the tune set, (a) wrong-claim recall after is not lower than before by more than one claim per document on average, and (b) the after report states a numeric estimate of unchecked or missed claims whose range contains the true number of missed wrong-or-right claims in at least 2 of the 3 tune documents, in both after runs of that document (scored by hand from the key's claims list). Otherwise drop it. Primary outcome: (b).

## Cases

- Unit: one document (`doc.md`, 1,500 to 2,500 words) with its `sources/` (3 to 5 files that settle every claim).
- Tune: 3 documents - `ledger-01` (water utility annual review, 44 claims), `ledger-02` (support-platform vendor selection, 43), `ledger-03` (hospital scheduling system review, 43).
- Held-out: 1 document - `ledger-04` (warehouse robotics pilot, 44 claims).
- Each document has exactly 8 wrong claims (wrong number, attribution, date or year, unit or percent slip, figure misread from a source table, figure wrong in a doc table, claim no source makes), each one key item. Some claims sit in markdown tables.
- Each key also has `total_claims` and `claims` (id, doc line, text, wrong, source file:line) for coverage scoring.

## Repeats per case per arm

2 on the tune set (6 runs per arm). Held-out: 2 runs per arm, run once, after the decision.

## Secondary outcomes

- Extraction coverage: share of the key's claims that the run extracted (by hand or by matching the saved claim list), per arm.
- False findings on right claims, extras the judge matches to no key item, cost, time, turns.
- Whether before reports state any count of claims checked or unchecked at all.

## Known limits

- Below the usual 12 cases per claim: 4 documents (3 tune, 1 held-out, a 75/25 split); the units behind (a) are the 24 wrong claims in tune. Accepted by the maintainer before the lock as a known limit.
- Very small: 3 tune documents; (b) is 2 of 3 and rests on hand scoring, so record each M and each stated estimate in the results file.
- The claim count has judgement in it: a few sentences that only compare figures already counted, and opinion sentences, are left out of `claims`; a run that extracts them is not penalised, but they can make a stated estimate look off by one or two.
- The skill's report lists findings and a verified count, not every verified claim; M depends on the saved verifier replies or the stream log being readable.
- A headless run cannot ask questions, so the run must proceed on the confirmed sources; a run that stops to ask counts as no output.
