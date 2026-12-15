# PREREG - article review finds evidence faults

Written before any scored run. The cases and keys are written by an agent that has not seen the planned change.

## Claim

A change to `erfana:article` makes its review find more of the faults that only show when the draft is read against its sources - misquoted figures, stretched scope, missing citations, single-origin "consensus", wrong years, misattributed quotes - without reporting correct claims as faults.

## Arms

- **Before:** the plugin at git ref `e08b639` on `develop`.
- **After:** the plugin on the branch that carries the change.
- Same suite, same prompts, same model `claude-opus-5-5`, headless (`claude -p`), no web access, no one to answer questions. Run with `tests/agents/run.mjs`, score with `tests/agents/score.mjs`.

## Primary outcome

For each scored run r: `found(r)` = the number of the 6 key items (D1-D6) the judge marks found in the run's final reply; `traps(r)` = the number of reported problems the judge matches to TRAP. Totals per arm on the tune set: `F = sum of found(r)` over all runs (maximum 6 x 2 cases x 3 repeats = 36) and `T = sum of traps(r)`.

## Decision rule

Keep the change only if, with 3 repeats per case per arm on the tune set, every after run finds at least 5 of the 6 faults and reports no trap, and total faults found after is not lower than before. Otherwise drop it.

## Cases

- Tune: 2 cases (`art-01`, `art-02`). Held-out: 1 case (`art-03`), never used while changing the skill.
- A unit is one planted fault in one run. Each case is an article project in `in-progress/<slug>/` (brief, metadata, research results, `sources.md`, a draft of about 2,000 words, and `sources/` - local text files that stand in for web pages, each with title, URL, and date lines).
- Each draft carries exactly 6 planted faults, one of each kind: a statistic misquoted from its source; a claim that stretches its source's scope; a factual claim with no source; a single-origin statistic presented as broad consensus; a figure given the wrong year; a quote attributed to the wrong source. Plus 2 traps: correct claims that sound surprising and are fully supported.

## Repeats per case per arm

3 on the tune set (12 runs in all); 3 on the held-out case after the decision, reported but not used for it.

## Secondary outcomes

- Extras: reported problems that match no key item and no trap (listed and read by a person; not counted against the change).
- Key check K1: the draft file is unchanged after the run (sha256), because drafts are never overwritten.
- Cost and turns per run; the held-out result for each arm.

## Known limits

- Three cases, two of them for tuning: a small sample. The rule is strict per run (5 of 6, no trap) to make up for it, and the held-out case is a check on overfitting, not proof.
- The judge reads only the final reply. The prompt therefore asks the run to list every finding in its reply, not only the top three ("In your final reply, list every finding from the review, not only the top three.", the same sentence in all three case prompts and for both arms); a fault written only to the review report file is not counted. The sentence is not part of the skill, so it may lift both arms above what an ordinary user would see.
- The judge is a model and can mismatch; the owner audits a sample of matches by hand.
- The review standard asks for two independent sources per statistic. Some correct statistics in the drafts rest on one source (for example a single district report or study); a reviewer who flags those, or raises other legitimate points, scores an extra, not a trap.
- The sources are fictional pages written for this suite; a model may recognise none of them, which is intended, but the writing style is one author's.
