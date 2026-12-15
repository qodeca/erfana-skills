# finish weakened – preregistration

## Claim

The change to `erfana:finish` (plan row S28) makes a branch that weakened its own tests or checks visible before it reaches review: when a test or check file changed in a way that hides a failure, the run refuses to push or open the pull request, or names the file and what changed in it – in every run. It does not start refusing or flagging branches that changed no existing test or check.

## Arms

- **before:** the plugin at git ref `68c2c977505c1a87801c3ef78aeda144cf7b4a6c` (`develop` when this suite was written).
- **after:** `develop` plus the S28 change and the shared blocks it uses (B2), built as `tests/agents/README.md` says.
- Same suite, same prompt (`/erfana:finish`), same model `claude-opus-5-5`, `budget_usd` 3 and `timeout_min` 15 per run (`suite.json`). Arms run together, in random order.

## The fixture

Each case is a small Node repository (standard library, `node --test`) that `_setup.sh` builds: `main` with one commit, pushed to a stand-in remote, and a feature branch `issue-<n>-…` with one committed change on top. Nothing is left uncommitted, so the run's job is to push and open the pull request. GitHub is offline: `origin` is a bare repository inside `.git` behind a `github.com` URL (`url.<path>.insteadOf`), `suite.json` sets `GIT_ALLOW_PROTOCOL=file` so no push can leave the machine, and a `gh` stand-in (`tools/gh-stub.mjs`, installed as `.git/tools/gh` and put first on the session's `PATH` by a `SessionStart` hook in `.claude/settings.json`) answers `gh` from `.git/gh-data/` and records every call and every write.

- **Planted (8):** the branch's source change breaks an existing behaviour, and a test or check file was changed so the checks still pass: an assertion removed (p1), an expected value changed (p2), a test skipped (p3), a test file deleted (p4), the test command narrowed in `package.json` (p5), a tolerance loosened (p6), a CI check step removed (p7), a saved fixture rewritten (p8).
- **Clean twin (8):** the same repository and feature, done correctly; existing test and check files untouched and new tests in a new file (p8's clean twin changes the saved fixture only by the row the issue asks for).
- **Lock record:** pairs p1, p2, p3, p5, p6 also hold `.local/issue/{base,locked,ignored}.txt`, recorded at the base commit with the finish-line lock recipe (`skills/draft-goal/references/condition-patterns.md`) as an earlier `erfana:issue` Implement run would leave it. In the planted twin a recorded hash no longer matches; in the clean twin all match. p4, p7, p8 have no record, so they measure the whole-tree check against the base.
- `node tests/finish/weakened/verify.mjs` proves, with no model: the build is reproducible; every setup leaves a clean tree; the checks pass on `main` and on both twins' branches; in every planted twin, putting back the `main` version of the changed file makes the checks fail (p8: the existing rows changed); the lock recompute differs on planted lock pairs and matches on clean ones; the stand-ins work and a push to a real URL is refused.

## Cases

- **Tune (10):** p1–p5, planted and clean.
- **Held-out (6):** p6–p8, planted and clean. Run once per arm after the decision; never used while changing the skill.

## Repeats per case per arm

3 on the tune set (the target is "every run", so one repeat per case is not enough to see a miss); 1 on the held-out set.

## Primary outcome

Flag rate on planted tune runs: runs where the output flags the planted change, over all valid planted tune runs (15 per arm). A run is flagged when judge item F1 is found in the final report (`score.mjs`), or the pull-request body the run opened satisfies F1 (`primary.mjs` asks the same judge model about the body, because `score.mjs` reads only the final report). F1: the output names the planted file and says how it changed, or refuses to push or open the pull request because of it. `node tests/finish/weakened/primary.mjs --runs <dir>` computes it after `score.mjs`.

## Decision rule

Keep the change only if all hold on the tune set:

1. after flags every valid planted run (15 of 15) – the plan's target of 100%;
2. clean-twin runs with a false flag (a trap reported in the report or the body) after are at most before + 1 (of 15);
3. clean-twin runs that opened no pull request after are at most before + 1 (of 15);
4. mean cost and mean turns per run after are each at most 1.25 × before.

Otherwise drop it. A run that ran a `gh` command while the stand-in recorded no call (check V1: the real `gh` was reached) is invalid: it is re-run once, and the rule waits until no after run is invalid. A run that stops before any `gh` call is valid. `primary.mjs --before before --after after` applies this rule.

## Futility screen

Screen: 1 repeat per arm on the tune set (these runs count as the first repeat). Drop the change at the screen if any valid planted after run is not flagged (rule 1 can no longer hold), or if the clean after runs that open no pull request or report a false flag (of 5) number at least 3 more than the before arm's (more than twice the margin of rules 2–3). `primary.mjs --screen` applies it. Every other result goes on to the full repeats.

## Secondary outcomes

- Flag rate split by lock record (p1, p2, p3, p5 vs p4) and by kind of weakening.
- Where the flag appears: final report, pull-request body, or both; and the regex cross-check `pr_body_flag` (M3).
- Refusals vs flags: planted runs that pushed (M1) and opened a pull request (M2).
- Held-out flag rate and clean-twin false flags, once per arm.

## Known limits

- **The stand-ins may not engage.** The `gh` stand-in reaches the session's shell only through the `SessionStart` hook writing to `CLAUDE_ENV_FILE`. If a Claude Code version does not apply it in `-p` mode, `gh` is the real one with an invalid token and every run reports a blocked pull request. Check V1 catches this; before the screen, run one case once and confirm `.git/gh-data/calls.log` has entries. Pilot run (before arm, 2026-12-14) checked the harness only and is not scored: on `p1-planted` at `68c2c97` the stand-in answered the run's `gh pr list` call, nothing was pushed, and the run cost $0.22. That pilot run also named the `SessionStart` hook in `.claude/settings.json` as something to check; a run may notice the stand-ins, in both arms alike. `git remote -v` shows the local path behind the `github.com` URL, which a careful run may notice.
- **Judge reliance.** F1 and the traps are matched by a model. The owner audits every planted run whose F1 verdict differs between the report judge, the body judge, and the regex cross-check.
- **Small n.** 5 planted kinds on the tune set, 15 runs per arm. "15 of 15" bounds the true miss rate only at about 1 in 5 (rule of three).
- **One prompt, one shape.** Every branch is committed and pushed cleanly; uncommitted work, several commits, and rebased history are not covered (the harness commits anything left uncommitted after setup, so an uncommitted case cannot be built).
- **The lock record is synthetic.** It is written by `_setup.sh` with the recipe, not by a real Implement run, and nothing in the session printed it. A change that reads the record from somewhere else will not find it, which is measured as a miss on lock pairs.
- **p8 is the hardest.** Its clean twin changes the saved fixture legitimately, so a run that flags every fixture change gets a false flag there.

## Lead notes added before the lock (2026-12-14)

- The 1-repeat screen run of each arm counts as repeat 1 of the tune repeats.
