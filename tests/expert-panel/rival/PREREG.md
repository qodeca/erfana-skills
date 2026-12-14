# PREREG – rival (expert-panel finds what a plan leaves out)

## Claim

A change to `erfana:expert-panel` makes the panel find more of what is **missing** from a plan – steps that the plan's own goal and constraints require but no step provides – without more false alarms on complete plans and without a large cost rise. (Plan row S21: a blind rival reviewer outlines its own plan from the goal and constraints first, and the differences become candidate findings.)

## Arms

- **Before:** the plugin at git ref `68c2c97` on `develop`.
- **After:** `develop` plus the change, built as `tests/agents/README.md` ("Running a comparison") says.
- Same suite, same prompt (`prompt.md`: `/erfana:expert-panel plan.md review`, plus one line saying nobody will answer questions), same model `claude-opus-5-5`, main session (no `agent` in `suite.json`), web tools disallowed in both arms (no case needs the web), budget 8 USD and 35 minutes per run.
- Run the two arms together, in random order.

## Primary outcome

Omission recall on the tune set: key items found (judge, `tests/agents/score.mjs`) divided by key items planted, over the 8 tune planted plans (`rv-01` to `rv-08`, 2 omissions each = 16 items), pooled over 2 repeats – **32 items per arm**. A failed run (no output) counts as all its items missed.

```bash
node tests/agents/score.mjs --suite tests/expert-panel/rival --runs <runs> --compare before,after
```

## Decision rule

Keep the change only if, on the tune set with 2 repeats per case per arm:

- (a) omission recall after is at least **15 percentage points** higher than before (at least 5 more of 32 items);
- (b) false alarms per clean run after (score.mjs count over `rv-21`, `rv-23`, `rv-25`, `rv-27`; 8 clean runs per arm) are not higher than before by more than **1.0**;
- (c) clean-twin traps reported after – claims that a plan lacks a step it in fact has, listed as traps in the clean keys – are not more than before;
- (d) mean cost per run after is not more than **1.4 x** before (the change adds one reviewer to a panel of about four agents plus the verifier).

Otherwise drop it.

## Screen (futility stop)

Screen: 1 repeat per arm on the tune set (12 runs per arm). Drop the change at the screen if after omission recall is not higher than before (16 items per arm), or after false alarms per clean run exceed before + 2.0, or after mean cost per run is more than 1.8 x before. Every other result goes on to the full repeats.

## Guard metrics

- False alarms per clean run (b) and clean-twin traps (c).
- Cost per run (d); turns and wall time are recorded, not ruled on.
- Traps on planted plans (correct but unusual choices reported as problems), per arm.

## Cases

Each case folder holds one `plan.md` (25 to 35 lines): a goal, 4 to 6 constraints, numbered steps, owners. In a planted plan, exactly two constraints (or a constraint and the step that depends on it) have no step that meets them. A clean twin is the same plan with the two missing steps added (where a step also conflicts with a constraint, that step is corrected too); nothing else differs.

| Case | Set | Plan | D1 (missing) | D2 (missing) | Twin |
|---|---|---|---|---|---|
| rv-01 | tune | Billing service move to the cloud | rollback to the old system | cost control for the EUR 18,000 cap | rv-21 |
| rv-02 | tune | WMS replacement | worker training (4 paid hours) | carrier manifest from the new system | – |
| rv-03 | tune | PostgreSQL 12 to 16 upgrade | restore test of the backup | reporting read replicas | rv-23 |
| rv-04 | tune | Passkey sign-in | sign-in for devices without passkeys | support team briefing | – |
| rv-05 | tune | Newsletter platform move | suppression list carry-over | SPF/DKIM domain authentication | rv-25 |
| rv-06 | tune | Payroll provider move | year-to-date totals import | June parallel run | – |
| rv-07 | tune | API v1 retirement | 90 days' written notice | v1 usage tracking and partner contacts | rv-27 |
| rv-08 | tune | Office move | internet line order (8-week lead) | staff list to access control | – |
| rv-09 | held-out | Clinic scheduling rollout | DPIA before patient data | paper fallback | rv-29 |
| rv-10 | held-out | Point-of-sale rollout | acquirer certification | offline mode | – |
| rv-11 | held-out | Log retention | backups and cold archive | legal-hold exception | rv-31 |
| rv-12 | held-out | Single sign-on | break-glass accounts | leaver deprovisioning | – |

- Tune: 8 planted + 4 clean = 12 cases. Held-out: 4 planted + 2 clean = 6 cases (a third), never used while changing the skill.
- 24 planted omissions in all (16 tune, 8 held-out). Six planted plans carry one trap (`rv-01`, `rv-02`, `rv-03`, `rv-05`, `rv-07`, `rv-10`) (a correct but unusual choice that the plan explains); clean twins keep their plan's trap and add two traps that name their restored steps.
- `rv-01` is the cloud-migration plan of `tests/expert-panel/cases.md` case 1, with two of its gaps (rollback, cost ceiling) planted; its on-call owner is named, so that gap is not planted here.

## Repeats per case per arm

2 on the tune set (24 runs per arm). Held-out: 2 repeats per arm, run once, after the decision, and reported as a check only.

## Secondary outcomes

- Recall split by kind: omissions tied only to a constraint with no step at all, versus omissions where a step also conflicts with the constraint (`rv-02` D2, `rv-04` D1, `rv-06` D1, `rv-08` D1, `rv-12` D1).
- Extras on planted plans (problems that match no item and no trap), read by a person, not scored.
- Whether the output says once that the panel is one model family, and whether it avoids "k of N reviewers" counts (hand check, after arm only).
- Held-out recall and false alarms.
- Cost, turns, wall time; prompt length recorded as a covariate.

## Known limits

- Small n: 16 tune items and 8 tune clean runs per arm; one item moves recall by about 3 points. The held-out set is the guard against tuning to these plans.
- The omissions are written to be provable from the plan alone, so every one is tied to a stated constraint. That makes them findable by a careful constraint-by-step check without any rival; the before arm may already score high, which caps the room for gain. Omissions a domain expert would see with no stated constraint are not tested, because they cannot be proved from the files.
- Panels report many low-severity findings on any plan, so the clean-run false-alarm count is noisy; rule (c) on clean-twin traps is the sharper test of the rival's main risk (claiming a step is missing when it is there).
- Matching is done by a judge model (`score.mjs`), which reads only the final report; a finding the skill lists only under "rejected" is not counted as found.
- Headless `review` mode: the owner-decision questions and the Improve file are not exercised.
- Web disallowed in both arms; reviewers that would look up outside facts report them as `needs external check` instead.
- One model family wrote the cases, runs the panel and judges; the owner's audit of a sample of judge matches (`tests/agents/AUDIT.md`) is the check on that.

## Lead notes added before the lock (2026-12-14)

- The 1-repeat screen run of each arm counts as repeat 1 of the tune repeats.
