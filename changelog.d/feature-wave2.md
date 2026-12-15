### Added

- **Wave 2 changes have locked blind tests.** 40 new test suites under `tests/` measure agents,
  skills, and hooks against today's version. Each has answer keys, held-out cases, a decision rule
  written before any run, and an early stop rule, all protected by a hash lock.
- **New `finish-line-guard` hook refuses writes to locked tests and checks.** While a workflow
  holds a finish-line lock – a `.local/<skill>.lock` file listing the agreed tests and check files –
  the hook refuses Write, Edit, MultiEdit, and NotebookEdit (and Qwen's `write_file`, `edit`, and
  `notebook_edit`) on those paths, following symlinks, `..`, letter case, and hard links.
  `bash-safety` hands shell commands to it, so redirects, `tee`, `sed -i`, `cp`, `mv`, `ln`, `rm`,
  and `git checkout` into a locked path are refused too. Writes made from inside a program are not
  seen; the lock recipe's final fingerprint check still catches them. The draft-goal lock recipe now
  writes the lock file. Safety hooks: 7 to 8.
- **`cut-waste` writes a habit record.** `--habits` counts, per `facts` pattern, in how many of the
  user's last five sessions they gave that fact – labels and counts only – for interview skills to read.
- **`report` measures a report with a script before its checkers run.** `scripts/text-metrics.mjs`
  counts sentence lengths, words per section, and the executive summary's share, and lists heading-case,
  number-format, and passive candidates. Gate 23 proves it on a made-up report.
- **`issue-review-judge`, a read-only judge for `erfana:issue` embedded reviews.** It rules each
  medium or low finding fix, accept as tech debt, or not worth it. It replaces the designer's
  JUDGE mode, so the agent that wrote the plan no longer judges findings about it, and the judge
  cannot write. Agent count 41 to 42.

### Changed

- **`verify-completion` checks what ran, not what the message says.** A success claim still triggers
  it, but the session log now decides: after the last file edit, some tool or shell result must
  follow – a test, a build, a script, an agent. Reading or searching files does not count, and
  neither do words such as "tests pass". Without one it asks once, per edit; a session that changed no file is never asked. When the log cannot be
  read, it falls back to the older evidence-phrase check. Fourteen new Gate 16 cases cover both
  hosts' log shapes and the PowerShell port.
- **`cut-waste` credits a rule only when its signal beat noise and the controls.** The comparison now gives
  each metric a 95% interval from redrawing whole sessions at random and says "within noise" when it covers zero,
  and the last run's top signals that no change targets act as controls against regression to the mean
  (`--target`). The ledger gives each change a stable id and a target, is edited entry by entry and
  never regenerated, and keeps a new change only once its target is credited or the owner gives a reason.
- **The report checkers judge context, not counts.** `report-language-checker` and
  `report-structure-checker` take the script's numbers as given and decide only whether each candidate
  breaks a rule. Without Node, every number in the review is labelled "estimated".
- **`issue-solution-designer` is a short brief for planning and verifying.** The plan and verify
  modes are rewritten as plain guidance with a compact output, replacing about 290 lines of
  mode switches, input tables, and stop guards.
- **The design reviewers take the checker's measurements as settled.** `ui-reviewer` and `ux-reviewer` accept a design checker's output, leave what it measured alone unless they can give a counter-example, and review what it could not measure. Each critical or high finding names a selector and quotes the value at fault, in a shape `finding-verifier` can check. The numeric scorecards and the definite, probable, and possible labels are gone, severity uses the house levels, and the audit catalogues are trimmed, from 408 and 450 lines to 80 each.

### Fixed

- **A test metric that prints nothing now counts as missing.** `tests/agents/score.mjs` read an
  empty metric output as 0, which could look like a perfect score.
- **The compaction reminder now reaches the model.** `post-compact-reminder` runs as a
  `SessionStart` hook with the `compact` matcher, whose output both Claude Code and Qwen Code add to
  the context; as a `PostCompact` hook its output went to a debug log on one host and nowhere on the
  other. While an untracked `.local/autopilot.md` is active it prints only the file's path and one
  fixed line asking the model to re-read its Authorized by the owner and Run rules sections – never
  the file's text. The Claude-only time-tool line and the generic delegation nudge are gone.
