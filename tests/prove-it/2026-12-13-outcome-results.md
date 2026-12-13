# Results: does the delivered work get better?

Run on 2026-12-13 under the [plan](2026-12-13-outcome-plan.md) written before any check or run existed. Tested model: `claude-opus-5-5`, full depth. 21 builds, 63 runs, no errors, no run replaced.

**No gain shown.** By the rule of the plan, the skill did not make the delivered work measurably better than a plain "check your work".

| | First result (A) | Plain check (B) | Skill (C) |
|---|---|---|---|
| Failed hidden checks, of 840 | 2 | 2 | 2 |
| Builds with no failed check, of 21 | 19 | 19 | 19 |
| Checks passed in A and failed later | – | 0 | 0 |
| Blind choice between B and C | – | 6 | 7 |
| Additions nobody asked for, mean of two judge calls, summed | – | 15.5 | 16.5 |
| Added cost, all builds | $17.62 | $4.26 | $36.41 |
| Added time, all builds | – | 18 min | 171 min |

- **Main score.** B and C had the same number of failed checks in all 21 builds, so the sign test has nothing to compare (p = 1).
- **Blind choice.** Of the other 8 builds, the judge said "neither" in 4 and changed its answer with the order in 4.
- **Cost.** On average the skill added $1.73 and 8 minutes to a job, and the plain check $0.20 and 1 minute. That is 8.5 times the cost and 9 times the time. The judge cost $18.87.

## Why this test could not show much

The first result already passed 838 of 840 checks, so only two failures were left to repair. The requests were hard to review but not hard to build for this model. The plan counts this case as "no gain shown", and it stays that. It is also not proof that the skill has no effect: the test had almost no room to show one.

The two failures are one and the same check, in two builds of `code-k1`, in all three arms. After the scoring, a separate agent studied it and judged, with about 90% certainty, that the request leaves the tested point open: without that one step of the check, all nine results pass. The scores stay as the locked check gave them. If that agent is right, the first results had no fault that this test can see.

One weakness of the skill showed up here. The agent had named its choice on this open point in its first closing message, and the skill's report neither repeated it nor listed it for the owner. Recommendation, not applied: the report should carry over each assumption that an earlier message stated.

## Read after the scores, not part of the rule

- In at least 13 of 21 builds, the first line of the skill's report says that the first result had a fault, which it then fixed. No hidden check covers these faults, and nobody has confirmed them. B also changed files in every build, and its reports were not compared.
- The skill did not damage anything that a hidden check covers.

## How the runs were kept fair

- The 86 files of the test were locked, checked by count, and committed before the first run. The checksums were the same before and after scoring. The skill was frozen too.
- No run opened the tests folder or the writers' drafts. The runs of the skill installed nothing; some read public web pages.
- Some runs used the same file name in `/tmp`. No two steps that ran at the same time shared a file there, but a later step could have seen a leftover file.
- The scorer first counted the cost of A again in B and C. This was corrected before any score was seen. No check and no rule changed.

## What stays unproven

- That the skill improves the delivered work, on any kind of job.
- Its effect on requests where the first result has real faults, in light depth, with other models, or in long sessions.
- Its effect with a typed claim, which this test did not use.
