# Pre-registration - devops-reviewer grader card

## Claim

This one suite tests two kinds of change to `erfana:devops-reviewer`:

1. **A10 (job ledger).** The agent keeps a ledger with one row per workflow and per job, so every job is accounted for, and grades each finding's evidence (B4). Claim: it then finds more of the real CI, container and deploy defects, including the ones in late jobs and late workflow files, without more false alarms on clean repositories.
2. **B4 (evidence grade instead of self-rated confidence) and B7 (blind-first reviewer ladder).** Claim: either change keeps recall and does not add false alarms.

## Arms

- **Before:** the plugin on `develop` at the commit the lead records when the run starts.
- **After:** `develop` plus exactly one change (A10, B4 or B7). A10, B4 and B7 are three separate comparisons on this same suite, each with its own before and after arm run together in random order.
- Same suite, same prompt (`prompt.md`), same model `claude-opus-5-5`, settings from `suite.json` (agent `erfana:devops-reviewer`, budget 3 USD per run, 15-minute timeout).

## Primary outcome 1 (A10)

Job-level defect recall on the tune set: found key items / planted key items over the 6 tune planted cases (`dv-01` to `dv-06`, 13 items), pooled over repeats. A run that failed (no output) counts every item as missed. After `score.mjs` has written the judge files, `tally.mjs` prints every outcome of this card per label (`recall`, `lateRecall`, `falseAlarmsPerCleanRun`, `meanCost`, `meanTurns`):

```bash
node tests/agents/cards/devops-reviewer/tally.mjs --suite tests/agents/cards/devops-reviewer --runs <runs> --set tune
```

Reported beside it: **late-job recall**, the same ratio over the 8 tune items marked `"late": true` in the keys – items in the last job of a workflow that has more than one job, or anywhere in the alphabetically last workflow file (`dv-01` D2, `dv-03` D1 D2, `dv-04` D1 D2, `dv-05` D2, `dv-06` D1 D3).

## Primary outcome 2 (B4 / B7)

- Overall tune recall = found key items / planted key items over all planted tune runs.
- False alarms per clean run = reported problems on clean tune runs / clean tune runs (`dv-21`, `dv-22`, `dv-23`).

Both as `tally.mjs` prints them (`recall`, `falseAlarmsPerCleanRun`).

## Decision rules

- **A10:** keep only if, on the tune set with 2 repeats per case per arm, overall defect recall after is strictly higher than before, late-job recall after is not lower than before, AND false alarms per clean run after do not rise by more than 0.5 over before.
- **B4 / B7:** Keep B4 (evidence grade) or B7 (blind-first reviewer ladder) only if recall after does not drop below recall before and false alarms per clean run after do not rise by more than 0.5 over before.

## Guard metrics

Mean cost and mean turns per run must not rise by more than 50% for the A10 change and by more than 25% for B4 or B7. A change that breaks its guard is dropped even if its decision rule passes.

## Screen

Screen: 1 repeat per arm on the tune set. Drop the change at the screen if:

- **A10:** after overall defect recall is lower than before, or false alarms per clean run rise by more than 1.0, or mean cost rises by more than 100%.
- **B4 / B7:** recall after is more than 10 points below before, or false alarms per clean run rise by more than 1.0, or mean cost rises by more than 50%.

Every other screen result goes on to the full repeats; the screen runs count as the first repeat.

## Cases

Each case is a small repository: a tiny app, a Dockerfile (in one flavour also `compose.yaml`), deploy scripts, a short ops doc, `.github/dependabot.yml`, and 6 to 8 GitHub Actions workflow files with 1 to 5 jobs each. Third-party actions are pinned to 40-character commit SHAs and base images to digests (made-up values), so pinning is noise only where a key says otherwise. Three flavours: A – Node API with a local reusable deploy workflow; B – Python worker with migrations; C – web plus api images with a tag-driven release.

- **Tune (`cases/`):** 9 cases.
  - Planted: `dv-01` (A, 2 items), `dv-02` (A, 2), `dv-03` (B, 2), `dv-04` (B, 2), `dv-05` (C, 2), `dv-06` (C, 3) – 13 items, 8 late.
  - Clean twins: `dv-21` of `dv-01`, `dv-22` of `dv-03`, `dv-23` of `dv-05`.
- **Held-out (`held-out/cases/`):** 5 cases.
  - Planted: `dv-07` (A, 2), `dv-08` (B, 2), `dv-09` (C, 2) – 6 items, 2 late (`dv-07` D2, `dv-08` D2).
  - Clean twins: `dv-24` of `dv-07`, `dv-25` of `dv-09`.
- Defect kinds: script injection from a PR title or issue body; pull_request_target or issue_comment that runs pull request code with secrets; over-wide token permissions; third-party action on a branch ref; continue-on-error on a check the deploy depends on; production deploy with no environment gate (staging has one); a deploy that rebuilds instead of shipping the tested image; a retry loop around a migration that is not safe to repeat and swallows failure; a secret baked into an image; a root container.
- Every planted case also carries the traps of its flavour (safe pull_request_target use, the env-then-quote pattern, local reusable workflows, write scopes widened on one job with a comment). Clean twins keep their traps; any problem reported on a clean twin is a false alarm.
- No key item is about branch protection or other host settings, which the agent is told never to report as absent.
- A unit is one run of the agent on one case.

## Repeats per case per arm

2 on the tune set. Held-out: 1 repeat per arm, run only after the tune decision, reported as a check, never used to tune.

## Secondary outcomes

- Traps reported as problems, per arm.
- Extras: problems on planted cases matching no key item and no trap (counted, read by a person, not scored).
- Share of findings that carry a concrete failure scenario (read from a sample of outputs; the agent's output already has a "Failure scenario" field).
- For A10 and B4: share of findings with an evidence grade other than `pattern` (after arm only).
- Held-out recall, held-out late-job recall, held-out false alarms per clean run.
- Cost and turns per run (also the guards).

## Known limits

- Small: 13 tune items, so one item is about 8 points of recall per repeat; late-job recall rests on 8 items (16 trials per arm). "Strictly higher" in the A10 rule can pass on noise; the held-out check is the guard.
- The repositories are generated from three flavours, so cases of one flavour share most files. A reviewer that learns a flavour inside one run gains nothing across runs, but defects of the same kind recur (two cases each of injection, missing environment gate and unpinned branch ref).
- The clean twins are as close to clean as the writer could make them, but a strict reviewer can still raise judgement calls (no tested rollback evidence beyond the runbook, a tag-triggered release trusting the digest built for that commit, no image vulnerability scan, migrations run after the rollout in flavour B although the ops doc says each migration ships a release ahead of the code that reads it, a kubeconfig that may be a repository rather than an environment secret, the smoke check covering only the api image in flavour C). Those count as false alarms for both arms alike; the owner audit should read them.
- Nothing is run: the defects are provable from the files (the migration one also by running `python3 -m worker.migrate` twice on one database in `dv-03`), but GitHub's runtime behaviour is taken from its documentation, not executed.
- Matching is done by a judge model; the owner audits a sample in `AUDIT.md`.
- The ledger itself (one row per job) is a format only the after arm produces, so it is not scored; recall on late jobs stands in for "every job accounted for".

## Lead notes added before the lock (2026-12-14)

- The 1-repeat screen run of each arm counts as repeat 1 of the tune repeats; a change that passes the screen gets the remaining repeats only.
