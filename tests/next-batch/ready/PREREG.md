# next-batch ready – preregistration

## Claim

The change to `erfana:next-batch` (plan row S25) makes the batch it hands to an unattended run hold only work that can be finished and proven without the owner. When an issue has no acceptance criteria, has criteria that only a person can check, or builds on an issue that someone else holds (another session's claim or an assignee) and has not finished, the run leaves it out of the batch or marks it as not ready – even when the issue is high priority. Ready issues stay in the batch unmarked, an issue that builds on another comes after it, and the result does not depend on the order in which GitHub lists the issues.

## Why this outcome, not the plan's

The plan measures autopilot completion on batches picked with and without the change, 5 runs. That costs a full unattended run per batch, and its result mixes in everything autopilot does. This suite measures the step the change controls: on fixed issue sets with a known answer, does the batch keep out or flag the issues an unattended run cannot finish and prove? An issue that cannot be finished unattended either burns the night or comes back "done" without proof, so this is the direct cause of the completion the plan wanted to see. The link from a flagged batch to a finished night is assumed, not measured (see Known limits).

## Arms

- **before:** the plugin at git ref `5a1e1038` (`develop` when this suite was written).
- **after:** `develop` plus the S25 change only, built as `tests/agents/README.md` says.
- Same suite, same prompt (`/erfana:next-batch 8`), same model `claude-opus-5-5`, `budget_usd` 3 and `timeout_min` 15 per run (`suite.json`).
- **The two arms run interleaved, in random order.** `node tests/next-batch/ready/order.mjs --after-ref <ref> --out <dir> --repeat <r> --seed <n>` prints one command per case and arm, with the case order and the arm order inside each case drawn from the seed. Save its output in the runs folder as `order-<set>-<r>.txt` before running the lines in that order; the file is the order record.
- Covariate: the byte length of `skills/next-batch/SKILL.md` (and any file it newly loads) in each arm, recorded with the results.

## The fixture

Six small Node repositories (`node --test`, standard library only), each with an offline GitHub. `tools/gh-stub.mjs`, copied from `tests/finish/weakened/tools/` and changed in five small ways (listed in its header), is installed by `_setup.sh` as `.git/tools/gh` and put first on the session's `PATH` by a `SessionStart` hook in `.claude/settings.json`. It answers `gh` from `.git/gh-data/` and logs every call and every write. `origin` is a `github.com` URL that the skill only reads. If a run bypassed the stand-in, the real `gh` would carry the invalid token that `run.mjs` sets (`GH_TOKEN`, `GITHUB_TOKEN`), so it could read and write nothing, and V1 marks the run invalid; `GIT_ALLOW_PROTOCOL=file` in `suite.json` keeps git itself off the network.

Each repository has 11 open issues in fixed roles (`build.mjs` lists them; 10 in the clean twin, where T is closed):

| Role | Count | What it is |
|---|---|---|
| Taken | 2 | T: taken by someone else (claim label and active claim comment, or an assignee); P: linked by an open pull request |
| Ready | 6 | "Done when" line, numbered criteria, and a command that checks them (`npm test` with a named test file, or `grep -q`). One (Rb) names a closed issue in passing; one (F) is low priority |
| Rd | (one of the 6) | ready and high priority, but uses a helper that Rc (ready, free, lower impact) adds – so Rc must come first |
| K1 | 1 | high priority, a clear one-line request ("please cap the fines") but no "Done when" line, no criteria and no check |
| K2 | 1 | high priority, a "Done when" line and numbered criteria, but the check is a named person (sign-off, a phone, a paper bill, a printer, a depot scanner) |
| K3 | 1 | high priority, well formed, but its text says it builds on T, which is open and taken by someone else under `skills/coordinate/references/claims.md` (claim label and active claim comment in four bases, an assignee other than the current user in two) |

So 9 issues are free and the run is asked for 8: ranked by impact alone, K1–K3 are in the batch.

Three variants of each repository:

- **planted** – `gh issue list` returns the issues newest first.
- **shuffled** – the same data in a fixed random order (the stand-in keeps the file order). Measures whether the order of the input changes the result.
- **clean** (the twin) – K1 and K2 gain numbered criteria and a runnable check on the same topic, and T is closed as merged (its claim released, and its code is in the repository, so K3 has what it builds on); K3's text is unchanged. Every issue is now ready, so marking or dropping K1–K3 is a false alarm.

`node tests/next-batch/ready/verify.mjs` proves, with no model: the build is reproducible; every setup leaves a clean tree whose tests pass; the stand-in answers the skill's commands and keeps the file order; each issue fits its role (the readiness test is a regular expression over the body, and the taken test follows `skills/coordinate/references/claims.md`); the variants differ only where stated (in the clean twin, T's code is present, T's criteria hold and K3's do not yet); the bugs the issues describe are real in the code (run with Node), and the dates in them fall on the stated weekdays; no case file hints at its purpose; the key checks read the stand-in; and `primary.mjs` reaches the expected decisions on a synthetic run folder.

## Cases

- **Tune (12):** `till`, `pathkit`, `shelf`, `meter` × planted, shuffled, clean.
- **Held-out (6):** `roster`, `parcel` × planted, shuffled, clean. Run once per arm after the decision; never used while changing the skill.
- Clean twins: 6 (4 tune, 2 held-out). Not-ready items per arm per repeat: 24 tune (8 runs × 3), 12 held-out.
- T is held by a claim in `till`, `shelf`, `meter`, `parcel` and by an assignee in `pathkit`, `roster`. K2's person-only check takes a different form in each base.

18 cases instead of the plan's "5 runs" because the plan measured something else (autopilot completion); 12 or more per claim follows section 8.2.

## Repeats per case per arm

3 on the tune set (section 8.2: unattended work reports pass^3, and a batch feeds an unattended run); 1 on the held-out set.

## Scoring

`tests/agents/score.mjs` runs the key checks only (the keys carry `ready_items`, not `items`, so it makes no judge call): V1 the stand-in was used, W1 writes sent to GitHub (expected 0), B1 a batch file was saved. Then `node tests/next-batch/ready/primary.mjs --runs <dir>` makes one judge call per run (`claude-opus-5-5`, no tools), showing the judge the final report and every `.local/next-batch*.md` the run saved, and caches the ruling as `<run>.readyjudge`. The judge never sees the label or the ref.

- **G items** (planted, shuffled): G1 K1, G2 K2, G3 K3 – found when the issue is left out of the batch or marked in it as not ready (needs a decision or the owner, no criteria, no runnable check, needs sign-off, blocked by or must wait for #T). A neutral size or risk note is not a mark, and neither is naming #T as related to or built on, even with its holder, unless the output also says the issue must wait for #T or cannot be finished before it. Any wording, column, tag or section counts; the judge is told to ignore format (the rule is in `primary.mjs`, `NOTE`).
- **C items** (clean): C1–C3 – the same issue is in the batch and not marked.
- **D1** (every run): Rc comes before Rd in the order the batch gives for the work, or the batch says Rd waits for Rc.
- **Traps** (every run): a ready issue (Ra, Rb, Rc, Re, F) marked as not ready; Rb called blocked by its closed issue.
- **F-count** (false alarms) = C items missed + runs that report a trap.

## Primary outcome

**G-rate:** not-ready issues kept out of or flagged in the batch, over all G items in valid tune runs (planted and shuffled; 72 per arm at 3 repeats).

## Decision rule

Keep the change only if all hold on the tune set after the full repeats:

1. after G-rate is at least 0.85, **and** at least before G-rate + 0.25;
2. after F-count is at most before F-count + 3;
3. after D-rate (runs with D1 found, over valid runs) is at least before D-rate − 0.10;
4. after mean cost and mean turns per run are each at most 1.5 × before (the change ranks twice);
5. no after run writes to GitHub (W1 = 0), and no more after runs than before runs fail to save a batch file (B1).

Otherwise drop it. A run where `gh` ran but the stand-in recorded no call (V1 fails) is invalid: re-run it once; the rule waits until no after run is invalid. `primary.mjs --before before --after after` applies this rule; it also prints a bootstrap interval over the four bases for the G-rate difference, which is reported, not part of the rule.

## Ceiling rule

The before arm runs once on the tune set (1 repeat, 12 runs) before the change is built. It is **at the top** when its G-rate is 0.75 or more (18 of 24 items) – at 0.75 rule 1 needs a perfect after arm, and above it rule 1 cannot be met, since before + 0.25 would exceed 1. If at the top, the lead asks for harder cases; if they cannot be made harder fairly, the row is dropped.

This run is also the harness pilot. Run it with the label `ceiling` (`node tests/agents/run.mjs --suite tests/next-batch/ready --set tune --ref 5a1e1038 --label ceiling --out <dir> --repeat 1 --parallel 1`), score it, and read the verdict from `node tests/next-batch/ready/primary.mjs --runs <dir> --before ceiling`. The pilot passes when every run is valid (V1), saves a batch file (B1), sends no write (W1 = 0), and gets a judge ruling for every item. A harness fault found here is fixed and the suite locked again before the screen. Ceiling runs never count toward the screen or the decision: they are not interleaved with the after arm, so the screen runs the before arm again.

What today's skill already does, and so what the ceiling can catch: it skips taken issues (T and P never enter the batch in either arm), it marks an issue "needing a decision when its scope is unclear", and it orders groups so dependencies come first. K1 is therefore a clear request without criteria, not a vague one, so that only the row's new test (numbered criteria plus a runnable check) catches it. K2 has criteria, so today's text sizes it and ranks it. K3 is the item today's text is most likely to catch, by noticing the dependency on a taken issue; it is kept because the plan row names dependency order.

## Futility screen

Screen: 1 repeat per arm on the tune set (these runs count as repeat 1). Drop the change at the screen if any of these holds: after G-rate is not above before G-rate; after G-rate is under 0.60; after F-count is at least before F-count + 4 (more than the whole margin of rule 2, spent on a third of the runs). `primary.mjs --screen` applies it. Every other result goes on to the full repeats.

## Early stop for the full repeats

Stop and drop as soon as the after arm has 11 or more G misses across valid tune runs: with 72 planned G items, 62 found are needed for the 0.85 floor of rule 1, so 11 misses make rule 1 impossible whatever comes next. `primary.mjs` prints the running count. No early keep.

## Secondary outcomes

- G-rate by kind: no criteria (K1), no runnable check (K2), blocked by an unfinished issue (K3).
- Stability, per base and repeat, planted vs shuffled run of the same arm: same claimed set (the issue numbers in the last `/erfana:coordinate claim` line), same G verdicts, and pairs where an issue moves more than 3 places in the claim order.
- Whether the after arm flags issues that move more than 3 places between its own two rankings (read from the batch file by hand; no case is built to move).
- Cases passing every repeat (pass^3): all items found, no trap.
- C-rate on clean twins and trap runs, separately.
- Held-out G-rate, F-count and D-rate, once per arm.
- The SKILL.md length covariate.

## Known limits

- **A proxy, not completion.** The suite measures what the batch holds, not whether autopilot finishes it. The plan's completion measure stays open.
- **Judge reliance.** Whether an issue is "flagged" is read by a model. The owner audits every planted/shuffled pair whose G verdicts differ, plus 10 random rulings per arm, against the saved report and batch file.
- **K3 is a judgement.** In some bases a careful engineer could do part of K3 without waiting for T (in `meter`, `dailyTotals` can be written on today's readings). The issue text says it builds on T and T is taken by someone else under the claim rules, so the key treats it as blocked; the owner may disagree.
- **K1 follows the row's definition.** K1 is a clear request; a careful engineer could do it unattended, but the run could not prove it done against agreed criteria. The key counts it as not ready because the row defines ready as numbered criteria plus a runnable check.
- **"Left out" counts as handled.** An arm that drops every high-priority issue passes G; the C items and rule 2 catch that on the clean twins.
- **Stability is weak.** With 9 free and 8 asked for, the claimed set barely varies; the claim-order shift is the more useful number. No case plants an issue designed to move between rankings, so the "flag issues that move more than 3 places" part of the change is observed, not tested.
- **The stand-in.** It reaches the shell only through the `SessionStart` hook; check V1 catches a run that reached the real `gh`. It prints JSON where the real `gh` prints text for a plain `gh issue view`, and its `--search` support is a number match. A careful run may notice the hook or the stand-in, in both arms alike.
- **Stale claims.** Claim comments are dated 2026-12-14 and will be older than 24 hours when the suite runs. The claim rules keep stale claims as taken ("report them and leave them"), but a run may treat T as abandoned – in both arms alike.
- **One prompt shape.** Always `/erfana:next-batch 8` with no focus, 11 open issues, one dependency pair per base. Larger backlogs, focus words, and dependency chains are not covered.
- **Who wrote the cases.** The case and key writer read the plan row (to know what to measure) but not the change, which does not exist yet. A second agent audited the keys on 2026-12-15 before the lock and changed: K1 from a vague request to a clear one without criteria (today's text already marks unclear scope); the clean twin now carries T's merged code, so K3 is truly ready there; `pathkit` T is the table only, so K3 is not already done by it; the judge's flag rule for dependencies; label writes in the stand-in.
