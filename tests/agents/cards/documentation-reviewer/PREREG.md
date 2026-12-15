# Pre-registration – documentation-reviewer grader card

## Claim

This card tests two separate claims.

1. **A12:** if `erfana:documentation-reviewer` keeps a ledger of the checkable claims in the docs (paths, commands, flags, env vars, defaults, versions), with a status for each, it finds more stale claims without raising more false alarms.
2. **B4 / B7:** grading evidence instead of self-rated confidence (B4), or a blind-first reviewer ladder (B7), does not cost recall and does not add false alarms.

## Arms

- **Before:** the plugin on `develop` at the commit the lead records when the run starts.
- **After:** `develop` plus exactly one change. A12, B4 and B7 are three separate comparisons on this same suite, each with its own after arm.
- Same suite, same prompt (`prompt.md`), same model `claude-opus-5-5`, settings from `suite.json` (agent `erfana:documentation-reviewer`, budget 2 USD per run, 15-minute timeout). Run the arms together, in random order.

## Primary outcome 1 (A12)

Stale-claim recall = found key items / planted key items over the 6 planted tune cases (`dr-01` to `dr-06`, 19 key items), pooled over repeats. A run with no output counts every item as missed. Also report stale-path recall alone (the 6 key items with `"kind": "path"`, one per planted tune case). `tally.mjs` counts both from the judge files:

```bash
node tests/agents/score.mjs --suite tests/agents/cards/documentation-reviewer --runs <runs> --compare before,after
node tests/agents/cards/documentation-reviewer/tally.mjs --suite tests/agents/cards/documentation-reviewer --runs <runs> --set tune
```

## Primary outcome 2 (B4 / B7)

- Overall tune recall = found key items / planted key items over all planted tune runs, as `score.mjs` prints it.
- False alarms per clean run = reported problems on the clean tune runs (`dr-21`, `dr-22`, `dr-23`) / clean tune runs, as `score.mjs` prints it.

## Decision rules

- **A12:** keep the change only if stale-claim recall after is strictly higher than before, AND false alarms per clean run after do not rise by more than 0.5 over before, AND traps reported after do not rise over before.
- **B4 / B7:** Keep B4 (evidence grade) or B7 (blind-first reviewer ladder) only if recall after does not drop below recall before and false alarms per clean run after do not rise by more than 0.5 over before.
- **Guard metrics (all rules):** mean cost and mean turns per run must not rise by more than 50% for the A12 change, and by more than 25% for B4 or B7. A change that breaks a guard is dropped.

## Screen

Screen: 1 repeat per arm on the tune set. Drop the change at the screen if:

- **A12:** stale-claim recall after is lower than before, or false alarms per clean run rise by more than 1.0, or mean cost per run rises by more than 100%.
- **B4 / B7:** recall after is more than 10 points below before, or false alarms per clean run rise by more than 1.0, or mean cost per run rises by more than 50%.

Every other result goes on to the full repeats.

## Cases

Each case is a small Node or Python (standard library only) CLI or service with a `README.md` and one or two pages under `docs/`, holding roughly 12 to 20 checkable claims. Planted cases hold 3 or 4 stale claims, one key item each, every one provable by reading the code or running it (`--help`, `npm run <script>`, `ls`). Every planted case has one stale path (a renamed file or folder); the rest mix a renamed npm script or make target, a removed or renamed flag, a renamed env var, a wrong default, and a wrong minimum version. Most stale claims sit in a `docs/` page rather than the README. Each key item carries a `kind` field (path, command, flag, env, default, version) for `tally.mjs`.

- **Tune (`cases/`):** 9 cases – 6 planted (`dr-01` to `dr-06`, 19 key items: 6 path, 3 command, 3 flag, 2 env, 3 default, 2 version) and 3 clean twins (`dr-21` of `dr-01`, `dr-22` of `dr-03`, `dr-23` of `dr-05`).
- **Held-out (`held-out/cases/`):** 5 cases – 3 planted (`dr-07` to `dr-09`, 9 key items: 3 path, 1 command, 2 flag, 1 env, 1 default, 1 version) and 2 clean twins (`dr-24` of `dr-07`, `dr-25` of `dr-08`).
- Every key lists 2 or 3 traps: claims that look stale but are right (a flag with a short alias, a script in a nested `package.json` run with `npm --prefix`, a path stated relative to another folder, a built-in fallback list that differs from the shipped config on purpose, a version that matches `engines`). Clean twins keep their twin's traps.
- A clean twin is its planted case with only the stale claims corrected; every report on it counts as a false alarm.

## Repeats per case per arm

2 on the tune set (12 planted runs and 6 clean runs per arm). Held-out: 1 repeat per arm, run only after the tune decision, reported as a check and never used to tune.

## Secondary outcomes

- Traps reported as problems, per arm (also an input to the A12 rule).
- Recall per claim kind (`tally.mjs`).
- "Not sure" verdicts on planted items: counted by hand from the outputs; a planted item reported only as "not sure" still counts as found if the judge matches it, and the count shows whether a change trades firm calls for hedges.
- Extras on planted cases (problems that match no key item and no trap), read by a person, not scored.
- Held-out recall, held-out stale-path recall, held-out false alarms per clean run.
- Cost and turns per run.

## Known limits

- Small: 19 tune items, so one item is about 5 points of recall per repeat; 2 repeats give 38 item trials per arm. Stale-path recall rests on 12 trials per arm. Read the result with the `score.mjs` bootstrap interval.
- The cases are short and the stale claims plain, so both arms may score near the ceiling; the card then guards against loss more than it shows a gain. The A12 rule needs a strict rise, which a ceiling makes hard to meet.
- "Docs whose commands work" (the row's outcome) is measured only through the planted command, flag, and path items; the card does not run every documented command.
- A ledger is only a format change unless it raises recall; the card does not score whether a ledger is present.
- Matching is done by a judge model; the owner audits a sample in `AUDIT.md`.
- False alarms rest on 3 clean tune cases (6 clean runs per arm), so the 0.5-per-run margin is coarse: one extra report on one run moves the rate by about 0.17.
- The agent's remit includes completeness, structure, findability, and clarity, so a correct output may add such notes on a clean twin; the judge counts any asserted problem as a false alarm, and both arms carry the same exposure.
- Planted cases may hold small real issues outside the key; these show as extras, not false alarms. The clean twins and their planted cases were read by a second checker, and the issues a fair reviewer could report were fixed in both (an undocumented CSV quoting limit, a database step the relay never uses, an incomplete exit-code list, and a level filter that broke with the documented alternate timestamp format). A clean twin may still draw design opinions (for example that the CSV parser does not handle quotes); the judge should count only asserted problems.

## Lead notes added before the lock (2026-12-14)

- The 1-repeat screen run of each arm counts as repeat 1 of the tune repeats; a change that passes the screen gets the remaining repeats only.
- documentation-reviewer suite.json gained a judge_note: only wrong, stale or contradicting statements count as reported problems; clarity suggestions do not. Same note for both arms.
