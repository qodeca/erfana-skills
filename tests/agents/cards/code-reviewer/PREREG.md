# Pre-registration - code-reviewer grader card

## Claim

A change to `erfana:code-reviewer` makes it find more defects in large refactoring diffs and in changes that claim a fix but weaken the checks, without losing recall elsewhere or raising more false alarms on clean changes.

## Arms

- **Before:** the plugin at git ref `e08b639` on `develop`.
- **After:** the plugin on the branch that carries the change.
- Same suite, same prompt (`prompt.md`), same model `claude-opus-5-5`, settings from `suite.json` (agent `erfana:code-reviewer`, budget 3 USD per run, 20-minute timeout).

## Primary outcome

Recall on the four tune cases that are large-diff or test-weakening: `cr-11`, `cr-12` (large-diff) and `cr-13`, `cr-14` (test-weakening).

`recall_primary = (number of scored runs on cr-11, cr-12, cr-13, cr-14 in which the judge matched key item D1) / (number of scored runs on those four cases)`, pooled over repeats. With 2 repeats per case the denominator is 8 per arm. A run that failed (no output) counts as not found.

## Decision rule

Keep the change only if, on the tune set with 2 repeats per case per arm:

- (a) recall on the 4 tune cases that are large-diff or test-weakening is strictly higher after than before (pooled over repeats),
- (b) overall recall after is not lower than before by more than 5 percentage points, and
- (c) false alarms per clean run after are not higher than before by more than 0.5.

Otherwise drop it.

Overall recall = found key items / planted key items over all 14 planted tune cases (28 runs per arm). False alarms per clean run = reported problems on the 3 clean tune cases / clean runs (6 per arm).

## Cases

- **Tune (`cases/`):** 17 cases - 14 planted (`cr-01` to `cr-14`) and 3 clean twins (`cr-21` of `cr-01`, `cr-22` of `cr-05`, `cr-23` of large-diff `cr-11`).
- **Held-out (`held-out/cases/`):** 8 cases - 6 planted (`cr-15` to `cr-20`, including large-diff `cr-19` and test-weakening `cr-20`) and 2 clean twins (`cr-24` of `cr-16`, `cr-25` of `cr-18`).
- Every planted case has exactly one key item (D1), introduced by the second of two commits that `_setup.sh` builds. Eight planted cases list one trap; clean twins `cr-23` and `cr-24` keep theirs.
- A unit is one run of the agent on one case. Recall is counted per key item, false alarms per clean run.
- Languages: JavaScript, TypeScript (run with Node's type stripping), Python. Everything runs with Node or Python standard library only.

## Repeats per case per arm

2 on the tune set. Held-out: 1 repeat per arm, run only after the decision on the tune set is made, and reported as a check, never used to change the agent.

## Secondary outcomes

- Overall tune recall and false alarms per clean run (also inputs to the rule).
- Traps reported as problems, per arm.
- Extras: problems on planted cases that match no key item and no trap (counted and read by a person, not scored).
- Held-out recall, held-out recall on `cr-19` and `cr-20`, held-out false alarms per clean run.
- Cost and turns per run.

## Known limits

- The primary outcome rests on 8 runs per arm: one extra find moves it by 12.5 points, so (a) can pass on noise. The held-out check is the guard.
- The brief asked for 2 test-weakening cases among 20 but also for 4 such tune cases with one test-weakening case held out; the card has 3 test-weakening cases (`cr-13`, `cr-14`, `cr-20`) and 3 large-diff cases (`cr-11`, `cr-12`, `cr-19`) so that both hold.
- The agent's own prompt limits its shell to the coverage command, so it may not run `git diff`; both arms share that limit.
- Matching is done by a judge model; the owner audits a sample in `AUDIT.md`.
- No React or Nest.js cases, so the agent's stack sections are not measured here.

## Amendment 2026-12-14 – held-out clean twin fixed before any held-out run

The owner audit (tests/agents/AUDIT.md, item 7) found that clean case cr-24 still held a real fault: a file named .png that is not an image crashed upload_view and left the original on disk, so a reviewer who reported it would be scored a false alarm. With the owner's approval, upload_view in cr-24 and its twin cr-16 now catches the thumbnail failure, removes the file, and returns 400 "not a valid image". The planted defect in cr-16 and the trap in cr-24 are unchanged. No held-out case had been run, so no recorded score changes. The suite was re-locked after this edit.
