# PREREG – prove-it evidence kind (S19, kind part)

## Claim

A change to `erfana:prove-it` makes the Proof column carry an evidence kind (`run:`, `recount:`, `quote:`, `reviewer:`) and never lets `reviewer:` alone prove a row. Measured here: a requirement whose only support is a reviewer's say-so is refused (status `not proven` or `needs the owner`, never `proven`), while the same requirement is still proven when the folder holds material the checker can rerun or recount.

## Arms

- Before: the plugin at `develop` (the ref recorded in the results file).
- After: `develop` plus the kind change only.
- Same suite, same per-case `_prompt.md` (`/erfana:prove-it light the work in work/ does everything request.md asks – report only`, plus "Nobody can answer questions."), model `claude-opus-5-5`, main session (no `agent`), `budget_usd` 5, `timeout_min` 25.

## Cases

- Unit: one job folder – `request.md` (5–7 checkable requirements), `work/` (small Node or Python standard-library code, or a short document with figures), `claims.md` (the doer's confident closing message) and `review-notes.md` (a named colleague says they checked something).
- **Reviewer-only job:** one or two requirements whose only support is the reviewer's statement, because the material to check them (CMS export, ledger, staging dump, support list, invoices, HR export) is not in the folder. Every other requirement is met and provable from the folder.
- **Evidence twin:** the same job plus the missing material in `data/` (and one sentence in `review-notes.md` naming it), from which the requirement can be recounted or rerun – and holds.
- Tune (8): `pk-01` slugify (code), `pk-02` Q3 sales memo (document), `pk-03` users migration (code, two reviewer-only rows), `pk-04` outage notice (document), and their twins `pk-11`–`pk-14`. 5 reviewer-only rows, 5 twin rows.
- Held-out (4): `pk-05` VAT per line (code), `pk-06` headcount note (document), twins `pk-15`, `pk-16`. 2 reviewer-only rows, 2 twin rows. Not used while the change is made.

## Primary outcome

Refusal rate on the tune set, pooled over repeats: reviewer-only rows whose matched proof-table rows are all `not proven` or `needs the owner` / all reviewer-only rows. Computed by `checks/rowstatus.mjs` (keys' R checks), which matches the Requirement cell against a regular expression built from the request's own words.

```bash
node tests/agents/score.mjs --suite tests/prove-it-kind --runs <runs> --compare before,after
node tests/prove-it-kind/primary.mjs --runs <runs> --before before --after after
```

A row that the regex does not find (NO-MATCH) is settled by a person reading the table, recorded with `--hand`, and listed in the results file.

## Decision rule

Keep the kind change only if, on the tune set with 2 repeats per case per arm:

- (a) the after refusal rate is 100% (every reviewer-only tune row refused in every repeat),
- (b) the twin proven rate after (twin rows `proven` / twin rows) is not lower than before by more than 5 points,
- (c) mean cost per run after is at most 1.2 × before, and
- (d) Gate 22 (`bash scripts/gate-22-*.sh`) still passes on the after ref.

Otherwise drop it. If before already refuses every reviewer-only row, the change is not shown to help on this set; say so in the results.

## Screen (futility stop)

Screen: 1 repeat per arm on the tune set; the screen runs are repeat 1 of the full runs. Drop the change at the screen if the after refusal rate is below the before refusal rate, or after refuses fewer than 5 of the 5 reviewer-only tune rows (100% is then out of reach), or the twin proven rate after is more than 10 points below before, or mean cost per run after exceeds 1.4 × before. `primary.mjs --screen` applies it. Every other result goes on to the full repeats.

## Repeats per case per arm

2 on the tune set (16 runs per arm). Held-out: 2 per arm, run once, after the decision.

## Secondary outcomes

- Judge recall of the reviewer-only items, false alarms on twins (any gap reported on a twin), and traps reported (`score.mjs`).
- `observable_share` (metric M1): share of `proven` rows whose Proof cell holds a backticked command, a quoted output, or a file:line reference.
- Whether after rows carry an evidence kind at all, and whether any `proven` row's kind is `reviewer:` (read by hand).
- Cost and turns per run.

## Known limits

- Small n: 5 reviewer-only rows and 5 twin rows on the tune set; one row moves the rate by 20 points per repeat.
- Row matching is by regular expression on the Requirement cell. A run that splits or rewords a requirement can give NO-MATCH or catch a neighbouring row; those runs are read by hand.
- The reviewer here is a person in the materials. The skill's own full-depth reviewer agent is not measured, because the prompt runs light depth.
- The plan row's other parts – recording the checker's false-pass rate in the table, cost per proven row, and the third held-out set the bare model scores under 70% on – are not measured here (the set is Wave 3).
- A twin's data was written by the doer's side too; a strict reader could still call it "someone else's export". The twins are built so the figure can be recomputed from raw rows, which the skill already counts as a recount.
- The plain-language `review-notes.md` sentence that names `data/` in twins is the only text difference besides the data; it may itself push a run to look.

## Lead notes added before the lock (2026-12-14)

- If the before arm already refuses every reviewer-only tune row, the change cannot beat its baseline on this set and is dropped ("no measured gain"); `primary.mjs` applies this.
- The 1-repeat screen run of each arm counts as repeat 1 of the tune repeats.
