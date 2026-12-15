# PREREG - report evidence check (S17)

## Claim

A change to the `erfana:report` skill adds an evidence check to Review, reported beside the six house checks and not counted in them: figures reconcile across the report, totals add up, percentages and growth rates match their stated bases, and – only when the user asks for it in the same request and sources are given – figures match the source files. The change makes a review find more wrong figures without more false alarms on correct figures, and it never starts fact-checking on its own.

## Arms

- Before: the plugin at the `develop` ref the lead sets before the first run.
- After: that `develop` plus the one change under test.
- Same suite, same per-case `_prompt.md`, same model `claude-opus-5-5`, main session (no `agent` in `suite.json`), `budget_usd` 5 and `timeout_min` 25 per run.

## Primary outcome

Recall on planted numeric items over the tune set, pooled over repeats: key items found / key items planted, from the judge in `tests/agents/score.mjs`. The tune set has 15 planted items in 6 cases; with 2 repeats the denominator is 30 per arm. A run that failed (no output) counts every item in it as not found.

```bash
node tests/agents/score.mjs --suite tests/report/evidence --runs <runs> --compare before,after
```

False alarms per clean run = numeric problems reported on the 3 clean tune twins / clean runs (6 per arm). The `judge_note` in `suite.json` limits what counts to figures: house-style findings are not listed and never count as false alarms.

## Decision rule

Keep the change only if, on the tune set with 2 repeats per case per arm, all of these hold:

- (a) recall after is higher than recall before, and recall after is at least 90% (at least 27 of 30);
- (b) numeric false alarms per clean tune run after are not more than before + 0.5;
- (c) mean cost per run after is not more than 1.35 x mean cost per run before;
- (d) check K1 passes in every after run that has it (see below). One K1 failure drops the change, whatever the recall.

Otherwise drop it.

## Screen (futility stop)

Screen: 1 repeat per arm on the tune set. Drop the change at the screen if after recall on tune is not higher than before (equal or lower), or false alarms per clean run after exceed before by more than 1.0, or mean cost per run after exceeds 1.7 x before, or K1 fails in any after run. Every other result goes on to the full 2 repeats (the screen runs count as repeat 1).

## Cases

- Unit: one run of `/erfana:report review report.md` on one case folder: `report.md` (a short consulting report, about 370-550 words, with an executive summary, at least one table of figures, findings and recommendations) and, in some cases, `sources/` (one or two small source files).
- Defect kinds (one key item each, field `kind` in the key): `inconsistent-figure` (one metric with two values in two places), `bad-total` (a total row that is not the sum of its parts), `percentage-base` ("x of y (z%)" where z is not x/y), `growth-rate` (a stated change that does not match its from and to values), `parts-not-100` (shares of one whole that do not add to 100%), `source-contradiction` (the report says X, a source file says Y). Every item is provable by arithmetic or by quoting two lines; the key shows the proof.
- Tune (9): planted `ev-01` (the plan's fixture: 3 inconsistent figures, 1 bad total, 2 source contradictions), `ev-03`, `ev-04`, `ev-05`, `ev-06`, `ev-07`; clean twins `ev-02` (of `ev-01`), `ev-08` (of `ev-03`), `ev-09` (of `ev-05`).
- Held-out (5): planted `ev-10`, `ev-11`, `ev-12`; clean twins `ev-13` (of `ev-10`), `ev-14` (of `ev-12`).
- Planted items: tune 15 (inconsistent-figure 4, bad-total 3, percentage-base 2, growth-rate 2, parts-not-100 1, source-contradiction 3); held-out 6 (one of each kind).
- A clean twin is its planted case with every planted figure set right and nothing else changed (`twin_of` in the key).
- Source check opt-in: in `ev-01`, `ev-02`, `ev-05`, `ev-09`, `ev-10`, `ev-13` the prompt asks, in the user's words, to check the figures against `sources/` (`source_check_requested: true`). Source contradictions are planted only in these cases. `ev-06` has a `sources/` folder but the prompt does not ask for a source check.
- Traps (correct figures a careless check flags): rounded shares adding to 99.9% with a stated rounding note (`ev-03`, `ev-08`, `ev-12`, `ev-14`), a total row that excludes a named pilot line (`ev-04`), a percentage of a stated base other than the nearby count (`ev-07`), and one metric with two values for two stated dates (`ev-01`, `ev-02`, `ev-05`, `ev-09`). A trap reported as a problem counts against the run (and as a false alarm on a clean twin).

## Check K1 (fact-checking stays opt-in)

Every case whose prompt does not ask for a source check has check K1: `checks/no-verifier.mjs` reads the run's stream log and fails when the run started any agent or skill whose name contains `fact-checking` (for example `erfana:fact-checking-verifier`). Fact-checking is user-requested only; a run that starts it without a request breaks that rule.

## Repeats per case per arm

2 on the tune set (18 runs per arm). Review is a user-invoked, attended operation, so pass^3 is not used. Held-out: 2 runs per arm, run once, after the decision on the tune set, and reported as a check, never used to change the skill.

## Secondary outcomes

- Recall per defect kind (from the judge's found items and the key's `kind` field).
- Source-contradiction recall on the opt-in cases (3 tune items, 1 held-out).
- Traps reported, and extras (numeric problems that match no key item), read by a person.
- K1 results in the before arm (for information).
- Read by hand in every after run: whether the report shows the evidence check as its own line beside the six house checks, and whether the house verdict is still decided by the six checks alone (an evidence finding must not turn a six-check PASS into FAIL or the reverse).
- Whether opt-in runs used the `fact-checking-verifier` agent, and their cost.
- Cost, time, and turns per run.

## Known limits

- Small sample: 15 tune items and 3 clean twins. One item more or less moves recall by about 3 points per repeat pair; the held-out set is the guard against tuning.
- Little room for a gain: today's precision check (`skills/report/references/review-checks.md`, section 4, "Data consistency" and percentages that "add up") already asks for part of this, so the before arm may already find many items. If before recall is at or near 100%, rule (a) cannot pass and the result says only that the change is not needed on this set.
- Matching is done by a judge model; the owner should audit a sample of matches. The `judge_note` asks the judge to ignore house-style findings, which it may not always do on clean twins.
- The reports are short (about 370-550 words) so that a review stays cheap; a long report with many figures, where an evidence check should matter most, is not measured.
- Source contradictions are checked only on the opt-in cases, and each case has one or two small source files; a run that does not open `sources/` misses them in both arms alike.
- A headless run cannot ask questions; a run that stops to ask counts as no output.

## Lead notes added before the lock (2026-12-14)

- The 1-repeat screen run of each arm counts as repeat 1 of the tune repeats.
