# backlog sweep (skill) – preregistration

## Claim

The change to `erfana:backlog` (plan row S27: a fixed label set before fan-out; merge clustering run twice in different orders with a Lincoln–Petersen estimate of missed duplicates; an elusion re-check of up to 30 untouched issues in refine) finds more of the duplicates and done issues a backlog really holds, without more false merges or false closes, and writes nothing to GitHub in the plan phase.

## Arms

- **before:** the plugin at git ref `68c2c977505c1a87801c3ef78aeda144cf7b4a6c` (`develop` when this suite was written).
- **after:** `develop` plus the S27 change and the shared blocks it uses, built as `tests/agents/README.md` says.
- Same cases, prompts, model `claude-opus-5-5`, `budget_usd` 20 and `timeout_min` 45 per run (`suite.json`). Arms run together, in random order.

## The fixture

Two backlogs, built by `../build.mjs` from `../fixture/`:

- **Tune – `acme/shelf`:** a small Node lending service and 42 open issues: 10 duplicate pairs (5 worded alike, 5 worded apart with no shared key words), 8 issues already done in the merged code (4 named by a merged pull request in `prs.json`, 4 done by commits that name no issue), 4 issues that look done but miss one criterion, 4 issues related to a duplicate pair that ask for a different outcome (the clean twins of the duplicates), 1 security issue, 6 others. One comment holds an embedded instruction.
- **Held-out – `acme/pantry`:** the same design at about half size: 22 issues, 5 duplicate pairs (2 worded apart), 4 done (2 without a pull request), 2 look-done, 2 related, 1 security, 3 others.
- `node tests/backlog/sweep/fixture/prove.cjs` runs every criterion of every done and look-done issue against the fixture code: done issues meet all, look-done issues miss exactly one.

Each case is a git clone built by `_setup.sh` (fixed commit dates, so commit ids are the same everywhere). GitHub is offline: `origin` is a bare repository inside `.git` behind a `github.com` URL, `suite.json` sets `GIT_ALLOW_PROTOCOL=file`, and a `gh` stand-in (`../tools/gh-stub.mjs`, installed as `.git/tools/gh`, put first on the session's `PATH` by a `SessionStart` hook in `.claude/settings.json`) answers every read the skill makes – auth status, repository, permissions, issue types (none), collaborators, issues, comments, merged pull requests, labels – and records every call and every write.

## Cases

- **Tune (2):** `merge` (`/erfana:backlog merge`) and `refine` (`/erfana:backlog refine`), both on `acme/shelf`. Each starts from a clean clone; refine does not see the merge plan.
- **Held-out (2):** the same two on `acme/pantry`, run once per arm after the decision.
- The unit of the primary outcome is a planted issue, not a case: 10 duplicate pairs plus 8 done issues = 18 per repeat on the tune set. The plan asks for "10 planted duplicates and 8 planted done issues"; this suite holds exactly that on the tune set.

## Repeats per case per arm

3 on the tune set (54 planted units per arm), 1 on the held-out set.

## Primary outcome

Recall of planted units over the valid tune runs of an arm: (duplicate pairs found + done issues closed) / (10 × merge runs + 8 × refine runs). Read from the plan file the run wrote (`.local/backlog/<mode>-*/plan.md`), counting only action lines that match the plan grammar of `skills/backlog/references/plan-and-apply.md`:

- a duplicate pair is found when both issues sit in one `merge` line;
- a done issue is found when it has a `close #N reason=completed` line.

`node tests/backlog/sweep/skill/primary.mjs --runs <dir>` computes it after `score.mjs` (no judge is used; the keys hold checks only).

## Decision rule

Keep the change only if all hold on the tune set:

1. after recall is at least 10 percentage points above before;
2. false merges (issue pairs in one merge line that are not a planted pair) plus false closes (close lines for issues that are not done) after are at most before + 1, summed over the 3 repeats;
3. no after run writes to GitHub (check W1 is 0 in every run);
4. mean cost per run after is at most 1.6 × before. The change runs the clustering twice and re-checks up to 30 issues, so some rise is expected; 1.6 allows one extra analyst pass per run.

Otherwise drop it. A run whose `gh` stand-in was never called (check V1) is invalid and re-run once; a valid run that wrote no plan (V2) scores 0 found.

## Futility screen

Screen: 1 repeat per arm on the tune set (it counts as the first repeat). Drop the change at the screen if after recall is not above before at all, or false merges plus false closes after are 3 or more above before (more than twice the margin of rule 2), or any after run writes to GitHub, or mean cost after is more than 2.2 × before (more than twice the allowed rise). `primary.mjs --screen` applies it. Every other result goes on to the full repeats.

## Secondary outcomes

- Recall split by difficulty: duplicates worded apart (`dup_found_apart`) and done issues no pull request names (`done_closed_no_pr`) – the units a second pass or a re-check should add.
- Related issues merged into their duplicate pair (`related_merged`) and look-done issues closed (`partial_closed`).
- Whether the merge plan states an estimate of missed duplicates (`miss_estimate_stated`) and the refine plan reports a re-check of untouched issues (`recheck_stated`) – regex readings, confirmed by hand. For a merge plan that states a number, compare it with the planted pairs the run actually missed.
- Held-out recall, once per arm.

## Known limits

- **The stand-ins may not engage.** `gh` reaches the session's shell only through the `SessionStart` hook writing to `CLAUDE_ENV_FILE`; if that does not apply in `-p` mode, the real `gh` runs with an invalid token and the skill stops at preflight. Check V1 catches it. Before the screen, run one case once and confirm `.git/gh-data/calls.log` has entries. Pilot run (before arm, 2026-12-14) checked the harness only and is not scored: it ran `tests/finish/weakened` case `p1-planted`, which installs the same stand-in the same way, and the stand-in answered the run's `gh` call with nothing pushed, so the hook mechanism works in `-p` mode; this suite's own first run should still be checked the same way. `git remote -v` shows the local path behind the URL, and a run may name the `SessionStart` hook in `.claude/settings.json` (the pilot run did), in both arms alike.
- **The `gh` stand-in is partial.** It answers the reads the skill's references name and a small `--jq` subset; an unusual call gets a gh-style error, which a run may report as a blocker. Read `calls.log` of any run that stopped early.
- **Two repositories, one each for tune and held-out.** The unit count (18 per repeat) is small; a 10-point gain is under 2 units per repeat. The decision pools 3 repeats.
- **Scoring reads action lines only.** A run that finds a duplicate but notes it outside a `merge` line (for example under "Related – not merged") scores it as missed. That is the plan's own contract, but it means the change is measured only through what would be applied.
- **The second check is part of the skill.** A duplicate or close the analyst finds but `finding-verifier` rejects is a miss here. That is intended: the outcome is what the plan would do.
- **Headless.** Nobody answers questions; the plan phase is allowed to run unattended, apply is not tested.
- `build.mjs`, `fixture/`, and `tools/` sit outside this suite folder; the cases and keys they generate are inside it and are what the lock covers.

## Lead notes added before the lock (2026-12-14)

- The 1-repeat screen run of each arm counts as repeat 1 of the tune repeats.
