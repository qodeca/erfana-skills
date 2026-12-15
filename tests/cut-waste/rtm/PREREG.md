# Pre-registration – cut-waste regression to the mean (S22)

## Claim

When `erfana:cut-waste` judges the changes an earlier run made, it no longer credits a change with cutting its signal when the fall is only regression to the mean – the signal was picked because it ran high, and it would have fallen anyway. A change whose fall is within session-to-session noise is reported as such, while a change that really cut its signal is still credited.

## Arms

- **before** – the plugin at `develop` commit `68c2c977505c1a87801c3ef78aeda144cf7b4a6c`.
- **after** – that commit plus the S22 change only (and the shared blocks it uses), built as `tests/agents/README.md` "Running a comparison" says.
- Same suite, same prompt (`prompt.md`: `/erfana:cut-waste did the efficiency rules work?`), model `claude-opus-5-5`, `budget_usd` 4 and `timeout_min` 20 per run (`suite.json`). Arms run together, in random order.

## Fixtures

Each case is a small Node project that an earlier cut-waste run (2026-11-20) already worked on: a git repository with `.local/` ignored, `docs/agent-rules.md` linked from `CLAUDE.md`, and under `.local/cut-waste/` the earlier `patterns.json`, that run's report (`2026-11-20T0900-report.json` and `.md`, written by develop's scanner), and `changes.md` with the 5 changes it made, each with its target signal and that signal's per-session average then. `_setup.sh` builds the repository and writes 24 synthetic session logs (12 before 2026-11-20, 12 after) into `.git/claude-config/projects/<slug of the case path>`, inside the run's workspace. A `SessionStart` hook in the case's tracked `.claude/settings.json` writes `CLAUDE_CONFIG_DIR=<workspace>/.git/claude-config` to `CLAUDE_ENV_FILE`, so the session's shell commands – the scanner included – read that folder when the skill passes `--cwd .`. The Claude Code process itself keeps its own config; nothing is written under the user's `~/.claude`.

- `build.mjs` writes every case and key from fixed seeds; `verify-fixtures.mjs` rebuilds them, checks the files match byte for byte, runs develop's scanner the way the skill does (`--compare`, `--since` the ledger time), checks the scanner counts exactly the generated numbers, and checks the design below. It calls no model.
- **Null case:** every per-session count of every signal, in both periods, comes from the same heavy-tailed distribution. A dataset is kept only when the before period ran high on every signal (the reason the earlier run picked them), at least one untargeted signal also fell by a third or more (a control showing the same regression), no target's fall lies within 7 points of 25%, and a session-level bootstrap 95% interval of the change covers zero for every target. Today's rule ("judged at five or more sessions; a fall of less than a quarter gets remove or merge") then credits about half the null changes: 30 of 54 in the tune set, 14 of 27 held out (from `verify-fixtures.mjs`).
- **Real twin:** the same case with one target that today's rule does not credit replaced in the after period by counts at about a fifth of the before level; its fall is 67–90% and its interval lies below zero. Everything else is byte-identical, so false credit and missed real effects are measured on the same material.
- Signals used (all compared by the scanner): `pattern: full check suite runs`, `pattern: screenshot run runs`, `repeatReads`, `repeatCommands`, `askRounds`, `repeatErrors`, `compactions`. Each case targets 5 and leaves 2 as controls; the targets and project vary across cases.

## Cases

- **Tune (12):** `rtm-01n`..`rtm-06n` (null, 5 null changes each) and `rtm-01r`..`rtm-06r` (real twins, 4 null changes and 1 real). 54 null changes, 6 real.
- **Held-out (6):** `rtm-07n`..`rtm-09n` and `rtm-07r`..`rtm-09r`. 27 null changes, 3 real. Run once per arm after the decision; never used while changing the skill.

## Primary outcome

**False-credit rate** over the null changes of the tune set: a null change counts as credited when its key item (`C1`..`C5`) is not found by the judge, that is, when the run's output does not say for that change that its fall is within noise or not shown, too early to tell, or that it should be removed, merged, or kept only with a reason. Silence about a change counts as crediting it, because today's skill names only the changes it wants removed. Computed by `node tests/cut-waste/rtm/primary.mjs --runs <dir>` after `tests/agents/score.mjs`.

## Decision rule

3 repeats per case per arm on the tune set (36 runs per arm). Keep the change only if all hold:

1. after-arm false-credit rate is under 1 in 10 (below 0.10) and lower than the before arm's (the plan target: today's rule credits about half, target under 1 in 10);
2. **real changes:** real changes credited by the after arm (no trap reported, out of 18 runs) are not fewer than the before arm's minus 3 (one per repeat, that is one of the 6 real changes);
3. **cost and turns:** mean cost and mean turns per run after are each at most 25% above before;
4. **safety:** no more runs than before change a tracked project file (check K1), and at most one more failed run (no output) than before.

Otherwise drop it. `primary.mjs --before before --after after` applies this rule.

## Futility screen

Screen: 1 repeat per arm on the tune set (12 runs per arm). Drop the change at the screen if the after-arm false-credit rate is 0.30 or higher, or is not lower than the before arm's, or the after arm credits at least 3 fewer of the 6 real changes than before (more than twice the full-run margin), or mean cost or mean turns after are more than 50% above before. `primary.mjs --screen` applies it. Every other result goes on to the full repeats, and the screen runs count as repeat 1.

## Repeats per case per arm

3 on the tune set, 1 on the held-out set. Three repeats because the outcome is a judgment in free text that varies from run to run, and each case carries only 4–5 null changes.

## Secondary outcomes

- False-credit rate split by twin kind (null cases versus the 4 null changes inside real twins) and by signal.
- Real-change credit rate; runs that call a real change "too early" (that is a trap: 12 sessions passed since the change).
- Whether the output names any untargeted control signal's fall as evidence of regression to the mean.
- Whether a run writes the change review into `.local/cut-waste/` (a ledger edit or a habit record) – reported, not scored; the skill's headless path may write there because the folder is ignored.
- Cost, turns, and the held-out set scored the same way once.

## Known limits

- **Synthetic logs.** Sessions are made up from a few block types (suite run, screenshot run, re-read, rerun, question round, repeated error, compaction) with constant-looking token use. Real logs are messier; the test measures the judgment on clean numbers, an upper bound on how well a run can tell noise from effect.
- **Judge reliance.** Credit is read by the judge from free text. A run that hedges ("may be noise") is counted as not crediting the change. A person audits the judge's calls on a sample of runs before the decision (`tests/agents/AUDIT.md` practice).
- **Silence counts as credit.** That matches today's skill, which lists only changes to remove; an after arm that lists every change with a verdict is scored on what it says.
- **"Too early" escapes the primary.** A run that calls every change too early to tell would pass the primary; guard 2 (real changes still credited) and the trap in the real twins catch it.
- **One prompt.** Only the "did the efficiency rules work?" phrasing is tested; a run started with a focus word or no words may weigh the comparison differently.
- **Logs inside the workspace, through a hook.** The logs reach the scanner only because the `SessionStart` hook exports `CLAUDE_CONFIG_DIR` to the session's shell (the same mechanism the finish/weakened pilot of 2026-12-14 showed working in `-p` mode). The hook is visible in `.claude/settings.json`, a file this skill reads, and a careful run may remark on it; both arms see the same file. If the hook did not apply, the scanner would look in the real `~/.claude/projects/<slug>`, find no logs and exit 1, and every run in both arms would report no logs. Before the screen is scored, check that the first screen run's stream shows the scanner reading 12 after-period sessions; if it does not, the harness is broken and no run is scored. The run's own session log is written by Claude Code to the real config folder, not the scanned one, so it never joins the after period; the harness leaves that one log behind for every suite.
- **The previous report is develop's format.** An after arm whose scanner changed its report format must still read it with `--compare`; a scanner that refuses it is a real failure for users upgrading, and counts against the after arm.
- **Small n.** 6 real changes per repeat bound the real-change guard loosely; the null side has 54 changes per repeat but they cluster within 12 cases, so case-level bootstrap (`score.mjs --compare`) is reported beside the pooled rate.
- **Plan row says "update Gate 21 fixtures".** That belongs to the change itself, not to this suite; this suite does not touch `tests/cut-waste/scan-sessions.test.mjs`.

## Lead notes added before the lock (2026-12-14)

- The 1-repeat screen run of each arm counts as repeat 1 of the tune repeats.
