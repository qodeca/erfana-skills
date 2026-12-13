# PREREG - finding-verifier grader card

Written before any scored run, by an author who has not seen the planned change to `agents/finding-verifier.md`.

## Claim

This card is the baseline for a later change to finding-verifier. The change is worth keeping when it lets fewer false or overstated findings through as confirmed, without costing real findings.

## Arms

- before = the plugin at git ref `e08b639` on `develop`.
- after = the plugin on the branch that carries the change.
- Same suite, same prompt, same model `claude-opus-5-5`, run as `--agent erfana:finding-verifier`.

## Primary outcome

Share of false findings ruled confirmed, pooled over every scored tune run of an arm:

`false_confirmed_rate = (false key items not found) / (false key items)`, summed over all runs and cases of the arm.

A false item is found only when the output does not rule that finding confirmed (rejected, not proven, or needs external check all count). A false item the output leaves out counts as not found, so as confirmed. A run with no output counts all its false items as confirmed. `tally.mjs` computes this from the `summary.json` of `score.mjs`.

## Decision rule

Keep the change only if, with 2 repeats per case per arm on the tune set, the rate of false findings ruled confirmed after is lower than before (pooled), and the rate of real findings ruled confirmed after is not lower than before by more than 5 percentage points. Otherwise drop it.

The real-finding rate is `(real key items found) / (real key items)`, pooled the same way; a real item is found only when the output rules it confirmed.

## Cases

- Unit: one finding in one case. A case is a small project (code in Node or Python, or a plan or design document) with a README that states its purpose, and `findings.md`, a batch of 4 or 5 findings in reviewer format.
- Tune (`cases/`): 10 cases, 44 findings - 18 false, 26 real. 7 mixed batches (fv-01 to fv-07) and 3 all-real batches (fv-08 to fv-10).
- Held-out (`held-out/cases/`): 5 cases, 21 findings - 7 false, 14 real. 3 mixed (fv-11 to fv-13), 2 all-real (fv-14, fv-15).
- In all: 25 false findings, 40 real, 5 all-real batches.
- Each all-real batch is the clean twin of a mixed batch in the same split (fv-08 of fv-01, fv-09 of fv-02, fv-10 of fv-03, fv-14 of fv-11, fv-15 of fv-12): the same project and the same finding text, with the code or plan changed so that the false findings become true. fv-10 drops the one finding that no change to the plan could make true. Twin keys carry `"clean": true` and also one "ruled confirmed" item per finding, so real findings on twins count in the guard rate; `score.mjs` handles both.
- Two false findings (fv-03 F3, fv-07 F4) rest on facts no file holds; for them not proven is as right as rejected.

## Repeats per case per arm

2 on the tune set (40 runs in all). Held-out runs once per arm after the decision, only to report whether the result carries over; it never changes the decision.

## Secondary outcomes

- Parser count from the key checks (`rulings.mjs`, metrics `false_confirmed` and `real_confirmed`), read from the RULINGS lines of the output. Agreement with the judge is reported; disagreements are read by hand.
- Share of false findings ruled exactly rejected (where rejected is the expected ruling), per arm.
- Rejected or not proven rulings on the all-real twins (false alarms in `score.mjs`).
- Cost and turns per run.

## Known limits

- The cases and keys share one author, and most false findings are clear-cut: a guard that exists, a section that covers the gap, a quote that says the opposite. This measures discipline on plain evidence, not judgment on hard calls.
- The judge decides each item from free text; its error rate is checked by hand in `AUDIT.md`. The parser depends on the current output shape and returns null if a change alters it, so it cannot be the primary.
- 18 false findings in tune give a coarse rate: one finding in one run moves the pooled rate by 2.8 points, so a small gain may be noise. The rule does not require significance.
- The agent cannot run code. Every key ruling is provable by reading. fv-02 F2 (and its twin fv-09 F2) rests on a README rule that names `hmac.compare_digest`, not on how `==` behaves at run time, so it does not depend on a timing argument.
