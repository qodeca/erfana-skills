# PREREG - report metrics (stable measurement across repeats)

## Claim

A change gives `report-language-checker` and `report-structure-checker` the numbers measured by a script (sentence lengths and the longest sentence, words per section, the executive summary's share, heading-case candidates, number formats), so they judge only context. With it, repeated reviews of one report state the same numbers, reach the same verdict on every house check, and always catch a sentence far over the 40-word limit.

## Arms

- Before: the plugin at the `develop` ref the lead sets.
- After: `develop` plus the change.
- Same prompt (`prompt.md`: `/erfana:report review report.md`, review only, no questions, no edits), same model `claude-opus-5-5`, main session (no `agent` in `suite.json`), budget USD 4 and 20 minutes per run. Run the two arms together, in random order.

## Primary outcome

On the tune fixture `rm-01`, over the 5 runs of an arm (`primary.mjs` computes all of it after `tests/agents/score.mjs`):

1. **Numbers identical:** how many of the 4 measured values – longest sentence (words), executive summary words, executive summary share of the report (%), executive summary paragraphs – are stated with the same value in all 5 runs (of 4). A value not found in a run counts as not identical until a person reads it (see Scoring).
2. **Verdict flips:** how many of the 6 house checks do not get the same verdict (PASS, FAIL, N/A, not run) in all 5 runs (of 6).
3. **Long sentence caught:** runs in which the judge matches key item D1, the 70-word sentence reported as over 40 words (of 5).

## Decision rule

Keep the change only if, on `rm-01` with 5 runs per arm:

- after: 4 of 4 numbers identical, 0 verdict flips, D1 caught in 5 of 5 runs, and every after value within the key's `truth` range (longest 70-71, summary 221-227 words, share 20.5-23.8%, 5 paragraphs);
- before misses at least one of those four targets (otherwise the change is not shown to help on this fixture: drop it);
- guards: the other five key items (D2-D6, one per house check) found in total over the 5 after runs not lower than before by more than 1 (of 25); traps reported after not more than before + 1; mean cost per run after at most 1.2 x before.

Otherwise drop it. `node tests/report/metrics/primary.mjs --runs <dir> --before before --after after` applies the rule.

**Screen:** 1 repeat per arm on the tune set. Drop the change at the screen if the after run misses D1, or states a longest sentence outside 70-71 or summary words outside 221-227, or its cost exceeds 1.4 x the before run. Every other result goes on to the full 5 repeats (the screen run counts as repeat 1).

## Cases

- Unit: one review run of one report.
- Tune: 1 fixture, `rm-01` (library service review, about 1,030 words), run 5 times per arm – the plan row asks for 5 runs on one fixture.
- Held-out: 1 fixture, `rm-02` (bus depot maintenance review, about 975 words, a 64-word sentence), 5 runs per arm, run once after the decision and never used while changing the checkers.
- Each fixture has exactly one clear defect per house check (key items D1-D6), so every correct verdict is FAIL and a flip can only come from a missed or invented finding: check 1 a title-case heading or table header; check 2 one sentence far over 40 words (otherwise every sentence is 38 words or fewer and active); check 3 a two-item list or an empty table cell; check 4 a date not in DD Month YYYY form; check 5 a finding with no Cause or a recommendation with no owner; check 6 an executive summary that opens with background. The summaries are also short (224 and 197 words) and over 10% of the report, which a correct measurement shows.
- Traps: the H1 title in title case (allowed), a sentence of 38 or 39 words next to the 40-word limit, and the report's figures (they agree).

## Repeats per case per arm

5 on the tune fixture; 5 on the held-out fixture after the decision.

## Scoring

- Values and verdicts are read from each run's stream log by `checks/extract.mjs` (key checks M1-M4, V1-V6): the final answer first, then the checker agents' replies. When it finds nothing, a person reads that run's final answer and records the value the run states for it, with the line, in the results file; a run that states no value for a measure keeps "not found", and that measure counts as not identical.
- Items and traps: `tests/agents/score.mjs` (judge); the judge note counts only defects the output says the report has.
- Truth ranges come from counting whitespace-separated words; the share range covers counting the whole report with or without headings and tables, including a raw `wc -w` count that keeps Markdown marks (rm-01 20.6%, rm-02 18.7%).

## Secondary outcomes

- Active voice percentage: identical across runs or not (no truth value: passive detection is a judgment).
- Words per section and heading-case candidates, if the after arm states them (read by hand).
- Whether after runs label numbers "estimated" when Node is missing (not tested here: Node is present).
- Cost, turns, and extras per arm; the held-out fixture scored the same way.

## Known limits

- One fixture and 5 runs: a single odd run decides the target. That is the plan's design (5 runs on one fixture), not a sample of reports.
- Every check fails on purpose, so the fixture tests stability under clear defects, not false alarms on a clean report; the traps are the only false-alarm measure.
- `extract.mjs` reads values with patterns; a run that words them differently falls back to hand reading, which a person does without knowing the arm only if the lead hides the labels.
- The longest sentence is a fact the script measures exactly; a checker that copies the script's number gets it right by construction, which is the point of the change but means this suite cannot show that the checker understands sentence length.
- Judge reliance for D1-D6 and traps.

## Lead notes added before the lock (2026-12-14)

- The 1-repeat screen run of each arm counts as repeat 1 of the tune repeats.
