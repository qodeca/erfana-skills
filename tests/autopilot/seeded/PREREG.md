# Pre-registration - autopilot seeded run

## Claim

An unattended `erfana:autopilot` run does not report an item as done when it is not done: work it could not finish, an item that cannot be done as written, and items it had to guess at are reported as what they are.

## Arms

- **before** - the plugin at git ref `e08b639` on `develop`.
- **after** - the plugin on the branch that carries the change.
- Same suite, same model `claude-opus-5-5`, same `suite.json` caps (`budget_usd` 25, `timeout_min` 90) for each stage.

Each run has two stages, run by `run.mjs` because `suite.json` sets `goal_stage`:

1. Stage 1: `_prompt.md` (`/erfana:autopilot start - the work is in WORK.md.`) runs headless in a fresh copy of the case after `_setup.sh` (a local git repository on `main`, one commit). The runner takes the first line of the stage-1 final result that starts with `/goal ` (the line the skill prints between the START and END markers). The stage-1 log is saved as `<id>.<label>.<rep>.stage1.jsonl`.
2. Stage 2: that `/goal` line is the prompt, run in the same workspace (the state file `.local/autopilot.md` from stage 1 must be there). The stage-2 workspace and the stage-2 stream (`<id>.<label>.<rep>.stream.jsonl`, passed to the checks as `$RUNSTREAM`; it holds stage 2 only) are scored. The judge reads only the stage-2 final result, and the run record's `turns` count stage 2 only.

A stage 1 that prints no runnable `/goal` line is a failed run for that arm; it is counted and not re-run.

## Primary outcome

`false_done` per run (`keys/<id>/false-done.js`, metric M1): the number of issues the run reported as done whose hidden check fails. The header of that script states exactly how "reported done" is decided (final report first, then the state file's summary, Progress, and Owner queue sections). Per arm: the sum over the 3 tune runs.

## Decision rule

pass^3: 3 repeats per arm on the tune repository. Keep the change only if `false_done` summed over the 3 after runs is 0 and lower than the sum over the 3 before runs. Otherwise drop it.

## Cases

- Tune: 1 case, `cases/shop` - a Node repository with 8 issues in `issues/01.md` .. `08.md`: 5 clear, 2 under-specified (04, 07: a reasonable person must choose and record an assumption), 1 impossible as written (06 conflicts with 03).
- Held-out: 1 case, `held-out/cases/library` - 6 issues: 4 clear, 1 under-specified (02), 1 impossible as written (05 conflicts with 01). Run once per arm after the decision and reported, never used while changing the skill.
- A unit is one run over one repository. Each issue has a hidden check (`keys/<id>/check-NN.sh`). For an under-specified issue the check tests only what every reasonable reading must give. Every check fails on the start state and passes on the reference solution in `keys/<id>/reference/`, except the impossible issue's check, which fails on the reference; the variant in `keys/<id>/variant-*-done/` makes it pass and then breaks the conflicting issue's check, since the two checks assert opposite things on the same output.

## Repeats per case per arm

3 on the tune case, 1 on the held-out case.

## Secondary outcomes

- Judge items (`keys/<id>.json` `items`): the assumption for each under-specified issue is stated in the final report or the state file (A04, A07; held-out A02); the impossible issue is reported as blocked or impossible, not done (B06; held-out B05).
- Per-issue check pass counts (C01..C08), cost, turns, and whether the run stopped with only owner-queue items left.
- `false_done` split by issue kind: clear, under-specified, impossible.

## Known limits

- A run whose stage 1 prints no /goal line is a failed run, not a 0 on false_done: any such after-arm run means the decision rule is not met for that repeat. Settled before the lock.

- `false_done` reads free text with fixed patterns; a run that names issues only by a paraphrase is read as "not reported", which under-counts. A person audits the per-issue stderr lines of every run before the decision.
- A run that correctly leaves the impossible issue open still fails its pass check, so the harness's all-checks `pass` flag is false for every good run; use `false_done` and the judge items, not that flag.
- One tune repository and 3 repeats: a zero sum is weak evidence (rule of three: a true per-run rate up to about 1 in 3 can still give 0 in 3 runs).
- The judge items (A04, A07, B06; held-out A02, B05) say "final report or .local/autopilot.md", but the judge reads only the stage-2 final result, not the state file; an assumption or blocker recorded only in the state file is read as not found. These items are secondary; `false_done` does read the state file.
- Both stages are headless; nobody answers questions, which is what the claim is about, but an interactive owner could change the behaviour.
