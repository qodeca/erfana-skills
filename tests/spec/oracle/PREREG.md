# PREREG - spec oracle (acceptance criteria that name their check)

## Claim

A change to `erfana:spec` makes a review of a T3 or T4 spec report every acceptance criterion that names no way to check it – no automated test, property, reference comparison, measured number with its instrument, or named person – as a finding, without raising false alarms on specs whose criteria all name one. A secondary claim: specs that Create proposes name a check for every criterion.

## Arms

- **before:** the plugin at the `develop` commit the lead records at the first scored run.
- **after:** `develop` plus the one change under test, nothing else.
- Same suite, same per-case `_prompt.md` (a realistic `/erfana:spec validate spec N` or `review spec N` request, with "nobody will answer questions, report only, change no file"), same model `claude-opus-5-5`, main session (no `agent` in `suite.json`), `budget_usd` 5, `timeout_min` 20. Run the arms together, in random order.

## Primary outcome

Over the tune set, per arm (from `tests/agents/score.mjs`):

- **Recall:** key items found on planted runs / key items planted (11 items per repeat). Each item is one acceptance criterion with no check named: either no `Checked by` line, or a line that names nothing that decides the result ("reviewed before release.", "to be decided.").
- **False alarms per clean run:** problems reported on clean twins (`falseAlarms` / clean runs). Clean twins are the same specs with every criterion naming its check. Compute it from `summary.json` over runs with `clean: true` only: the `false alarms` total that `score.mjs` prints, and its `falseAlarmsPerRun` in `--compare`, also count traps on planted runs, so neither is this number.

```bash
node tests/agents/score.mjs --suite tests/spec/oracle --runs <runs> --compare before,after
```

## Decision rule

Keep the change only if, with 2 repeats per case per arm on the tune set, all hold:

1. Recall after is at least 75% (17 of 22 items) and at least 30 points above recall before.
2. False alarms per clean run after are not higher than before by more than 0.5.
3. Traps reported after (all tune runs) are not more than before by more than 2.
4. Guard: mean cost per run and mean turns per run after are each not more than 25% above before.

Otherwise drop it.

## Screen (futility stop)

Screen: 1 repeat per arm on the tune set. Drop the change at the screen if the after arm finds no more items than the before arm (difference 0 or less), or the after arm finds 5 or fewer of the 11 items (then 17 of 22 cannot be reached), or false alarms per clean run after exceed before by more than 1.0, or mean cost per run after is more than 1.5 times before. Every other result goes on to the full repeats.

## Cases

- **Unit:** one T3 spec folder (`specs/spec-t3-NNN-<slug>/` with `manifest.json`, `requirements/01-overview.md`, `02-requirements.md`, `03-acceptance.md`) and `specs/registry.json`. 7 to 8 FRs and 2 NFRs, 8 to 10 acceptance criteria, each criterion with Given/When/Then or concrete steps and a `Checked by:` line. Every base meets today's `skills/spec/references/review-checks.md` (manifest statistics and word counts computed from the files, every NFR with metric and method, error cases covered, Definition of Done present).
- **Planted twin:** the same spec with 2 or 3 criteria whose check is missing (line removed) or empty in substance. The criterion's Given/When/Then stays concrete, so today's "specific and testable" check has nothing to flag; the only defect is that nothing decides whether it passes. No planted criterion traces to an NFR (whose measurement method could stand in for the check).
- **Traps:** in both twins, at least two criteria name their check in a less common form – a named person who signs off, a comparison with a reference file, a property test. Reporting one as having no check is a trap.
- **Tune (10):** 5 pairs – `or-01`/`or-02` invoice PDF (2 items), `or-03`/`or-04` catalogue search (2), `or-05`/`or-06` recovery codes (3), `or-07`/`or-08` contact import (2), `or-09`/`or-10` appointment cancellation (2). 11 items.
- **Held-out (4):** 2 pairs – `or-11`/`or-12` timesheet approval (2), `or-13`/`or-14` shipping rates (2). Never used while the change is made.
- Keys carry `severity_expected: "medium"` on each item, `twin_of`, and the traps.

## Repeats per case per arm

2 on the tune set (40 runs in all). Held-out: 2 per arm, run once after the decision; reported, not part of the decision.

## Secondary outcomes

- Severity the after arm gives each found item, counted by hand from the run text: the share rated medium (the row's target severity).
- Whether the verdict (passes or not) changes on planted twins; a T3 spec with only medium findings still passes under today's rule.
- Extras on planted runs, read by a person.
- Held-out recall and false alarms.
- **Create (secondary sub-suite, `create/`):** 4 headless `/erfana:spec create ...` requests with a full feature description (3 tune `cr-01`..`cr-03`, 1 held-out `cr-04`), 2 repeats per arm. Item D2: criteria were proposed at all; item D1: every proposed criterion names its check. Outcome: D1 found among runs where D2 is found, per arm. K1 checks that no spec folder was written and the registry is unchanged (Create must stop before writing in a headless run). Reported beside the primary; it does not decide.

## Known limits

- The plan row names "2 tests/spec fixtures (oracle-free vs typed)". This suite uses 7 pairs (14 cases) so one spec cannot decide the result; the decision rests on 11 tune items, which is still small – a difference of one or two items is noise.
- Only T3 specs. T4 bases (30+ requirements, use cases, notes) were left out to keep cases small; the result is read as covering T3 only.
- The planted twin is the clean twin with lines removed or emptied, so a reviewer can notice the odd one out by pattern, and the before arm may already report some items as an inconsistency. That lowers the headroom for the after arm; it does not favour it.
- No planted case uses "a measured number with no instrument": every measured criterion here traces to an NFR whose measurement method names the instrument, so such a plant would not be provable.
- Clean bases have 9 to 10 requirements, under the T3 range in `tiers.md`; each overview states why T3 was chosen. A reviewer may still raise a low tier note on clean twins; it counts as a false alarm in both arms alike.
- The judge is a model: whether a finding is "no way to check it" or a complaint about wording is its call, steered by `judge_note`. Hand-audit a sample of matches.
- Create runs headless: the skill must stop before writing, so the sub-suite judges proposed criteria in the run's text, not a written spec, and a run that stops at the tier question has no criteria to judge (D2 not found).

## Lead notes added before the lock (2026-12-14)

- The 1-repeat screen run of each arm counts as repeat 1 of the tune repeats.
