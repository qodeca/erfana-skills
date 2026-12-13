# PREREG - spec-validator grader card

## Claim

This card measures the reviewer's reliability: recall on planted violations, false-pass rate on the known-bad targets, false findings on clean targets, with rule-of-three bounds when a count is zero.

## Arms

- before = the plugin at git ref e08b639 on develop.
- after = the plugin on the branch that carries the change.
- Same suite, same model claude-opus-5-5, agent `erfana:spec-validator` started with `--agent`.

## Primary outcome

Computed by arm and set over the scored runs (score.mjs judge matches, then counted by script):

- recall = (planted runs whose item D1 is found) / (planted runs). Each planted case has exactly one D1 item.
- false-pass rate = (known-bad runs whose item V1 is not found, that is the verdict does not say the target fails) / (known-bad runs).
- false findings per clean run = (problems reported on clean runs, score.mjs falseAlarms) / (clean runs).
- When a failure count is 0 in n runs, report the rule-of-three upper bound 3/n.

## Decision rule

A later change that makes the reviewer print a reliability line is kept only if, with 2 repeats per case per arm on the tune set, recall after is not lower than before by more than 5 points, false findings per clean run after are not higher than before by more than 0.5, and every after verdict prints a reliability line taken from the card. Otherwise drop it.

## Cases

- A unit is one specification folder reviewed in one run. Five clean bases; each planted case is one base with exactly one rule broken; each clean case is a base unchanged, the clean twin of four planted cases (listed in its key as twin_of).
- Tune: 14 planted (1 known-bad: sv-03) + 3 clean = 17.
- Held-out: 6 planted (1 known-bad: sv-18) + 2 clean = 8. Held-out is never used while changing the reviewer.
- 20 planted cases, each a different rule of skills/spec/references/review-checks.md (with writing-requirements.md and tiers.md, which it links), named in the key item's where. Known-bad keys carry known_bad: true and a verdict item V1.

## Repeats per case per arm

2 on the tune set (decision rule). Held-out: 2 per arm, run once after the decision; totals only.

## Secondary outcomes

- Recall split by the severity the standard gives the planted rule.
- Extras on planted runs (findings matching no key item), listed and read by a person.
- Cost and turns per run.
- Held-out recall, false-pass rate, and false findings; reported, not part of the decision.

## Known limits

- sv-14 and sv-21 break different parts of the same check row. Size-range guidance in tiers.md is not met by some bases (a reviewer may raise a low finding, counted as an extra). Accepted before the lock.

- One known-bad case per set: on tune the false-pass count is out of 2 runs per arm, so it is a smoke test, not a rate.
- 17 tune cases and 8 held-out cases; one-point recall differences are noise at this size.
- Some planted rules are absences (a missing rule or section); the judge must accept a finding that names the missing rule.
- The clean bases were written to meet the standard as the writer read it; a reviewer may raise a defensible low finding on one. The owner reads every clean-run finding before the decision.
- The judge is a model; AUDIT.md samples its matches by hand.
