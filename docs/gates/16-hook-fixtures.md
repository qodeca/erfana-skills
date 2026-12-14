# Gate 16 – hook fixtures + sentinel symmetry (v4.2.9+; explain family added v4.2.14+; grill family added v6.2.0+; ms-grill family added v6.4.0)

Validates the `verify-completion` Stop hook and the plugin-root `grill-guard` and `ms-grill-guard` Stop hooks against a corpus of replay fixtures, and asserts that all five sentinel literals stay in sync across the files that emit them and the hook implementations that match them. v4.2.14+ extends the symmetry check from one family (status) to two (status plus explain). v4.2.20+ routes the fixtures through `dispatch.sh` so the gate exercises the OS-native implementation (`.sh` on macOS/Linux, `.ps1` on Windows) and adds `verify-completion.ps1` to the sentinel-symmetry lists. v6.2.0+ adds the `grill-guard` hook with its own fixture family and the grill sentinel family. v6.4.0 adds the `ms-grill-guard` hook (skill requirements interview) with its own fixture family, the ms-grill sentinel family, and a guard-drift check asserting the two guards share identical machinery. v7.1.0 moves both guards from SKILL.md `hooks:` frontmatter into `hooks/hooks.json` (Qwen Code does not extract that frontmatter, so a skill-scoped registration was dead on one of the two supported hosts) and their scripts from `skills/*/hooks/` to `hooks/`.

## What it checks

1. **Fixture replays.** For each `tests/hooks/verify-completion/*.json` file, pipe the payload through `bash hooks/dispatch.sh verify-completion` (v4.2.20+) – the OS-native implementation – and assert whether stdout carries the `{"decision":"block"...}` payload (the Stop-hook block signal). Routing through the launcher means the gate validates the PowerShell port against the exact same behavioural corpus as the bash version. Exit code is always 0 per the Stop-hook protocol – the block decision is communicated via stdout JSON, not exit status – so the gate asserts on stdout shape.

   The verify-completion catalogue has ten phrase scenarios, which carry no session log and so exercise the fallback path, plus fourteen `log-*` and `missing-log-*` cases whose logs under `tests/hooks/verify-completion/_transcripts/` decide the outcome: a session with no file edit passes, a check after the last edit passes, none (or only a read, a check before the edit, or a request copy) blocks, the nudge tag passes once per edit, both hosts' log shapes, and an unreadable log falling back to the phrase test. Where `pwsh` is on `PATH` on macOS or Linux, the same cases also run against `verify-completion.ps1` directly. The phrase scenarios:

   | Fixture | Expectation | What it proves |
   | --- | --- | --- |
   | `status-with-sentinel.json` | pass | status report carrying the sentinel bypasses the success-claim check |
   | `status-without-sentinel.json` | pass | status body that follows the prose rule has no triggers and passes |
   | `explain-with-sentinel.json` | pass | explain-issue brief carrying `<!-- erfana:explain-template -->` bypasses the success-claim check even when the body contains "ready for merge" + "the implementation is complete" (v4.2.14+) |
   | `paraphrased-template-bypass.json` | block | three bullet labels mid-prose + ready-to-ship without the sentinel must block (Reviewer 2's bypass scenario) |
   | `unverified-success.json` | block | implementation-complete + ready-to-ship without verification must block |
   | `verified-success.json` | pass | implementation-complete + ALL GATES PASSED is verified and passes |
   | `bare-no-issues.json` | block | bare `no issues.` is a success claim and must block |
   | `inventory-no-issues.json` | block | inventory `no issues currently assigned` must still block (the v4.2.9 working-tree exemption was removed) |
   | `unclosed-fence.json` | block | odd-count code fence cannot hide a success claim (fallback path) |
   | `stop-hook-active.json` | pass | `stop_hook_active: true` skips the check unconditionally |

2. **Grill-guard fixture replays** (v6.2.0+). Same protocol for each `tests/hooks/grill-guard/*.json` file, piped through `bash hooks/dispatch.sh grill-guard`. The catalogue covers eight scenarios:

   | Fixture | Expectation | What it proves |
   | --- | --- | --- |
   | `open-blocks.json` | block | end-anchored open marker on a mid-interview message blocks the stop |
   | `no-marker-passes.json` | pass | wrap-up message without the marker passes – omission is the close signal |
   | `open-quoted-mid-prose.json` | pass | marker quoted mid-prose is not end-anchored and never misfires |
   | `open-inside-trailing-code-fence.json` | pass | marker inside a balanced trailing fence is stripped before matching |
   | `stop-hook-active.json` | pass | `stop_hook_active: true` skips the check unconditionally |
   | `open-inside-indented-code-fence.json` | pass | a fence indented under a list item is still a fence - anchoring on a bare backtick fence false-blocked it |
   | `open-inside-tilde-code-fence.json` | pass | a `~~~` fence is a fence too, and was unknown to the scrub |
   | `open-mentioned-in-inline-code.json` | pass | a backticked prose mention is prose. The block reason tells the model to remove the trailing marker, so a model that complied and said so re-triggered the guard on its own report |

   **ms-grill-guard replays** (v6.4.0). The same eight scenarios replay from `tests/hooks/ms-grill-guard/*.json` through `bash hooks/dispatch.sh ms-grill-guard`, with the `<!-- erfana:ms-grill-open -->` literal.

   **prove-it-guard replays.** Each `tests/hooks/prove-it-guard/*.json` fixture names a session log under `_transcripts/`, because the log tells this guard whether `erfana:prove-it` is active. The 29 cases cover both hosts' log shapes and a Windows path, a missing table or marker, empty and bare-word proof cells, a table inside a code fence, sessions where the skill is not active, a report already delivered, a skill started again, the one-block limit, and a running reviewer. Where `pwsh` is on `PATH` on macOS or Linux, the same cases also run against `prove-it-guard.ps1` directly.

3. **Sentinel symmetry – five families** (v4.2.14+ two, v6.2.0+ three, v6.4.0 four):
   - **Status family.** `<!-- erfana:status-template -->` must appear in `commands/project-status.md`, `commands/session-status.md`, `hooks/verify-completion.sh`, and `hooks/verify-completion.ps1` (v4.2.20+). If any one is missing, the status allowlist would silently break and every clean-tree status report would block.
   - **Explain family.** `<!-- erfana:explain-template -->` must appear in `commands/explain-issue.md`, `hooks/verify-completion.sh`, and `hooks/verify-completion.ps1` (v4.2.20+). Both implementations check the sentinel (bash `grep -qF`, PowerShell `.Contains`) – if either emitter or either implementation drifts, the corresponding family's reports block silently. Future `explain-*` siblings (e.g. `explain-pr`) reuse this sentinel and will be added to the explain family's symmetry list.
   - **Grill family** (v6.2.0+). `<!-- erfana:grill-open -->` must appear in `skills/grill-me/SKILL.md` (the emitter), `hooks/grill-guard.sh`, and `hooks/grill-guard.ps1` (the matchers). If the emitter drifts, the backstop never fires; if a matcher drifts, one platform silently loses the block.
   - **Ms-grill family** (v6.4.0). `<!-- erfana:ms-grill-open -->` must appear in `skills/skill/SKILL.md` (invocation prose), `skills/skill/references/interview-protocol.md` (the emitter's governing protocol), and `hooks/ms-grill-guard.{sh,ps1}` (the matchers).
   - **Prove-it family.** `<!-- erfana:prove-it-report -->` must appear in `skills/prove-it/SKILL.md` (the emitter) and `hooks/prove-it-guard.{sh,ps1}` (the matchers).

   All checks use `grep -qF` (no regex escaping required).

4. **Guard-drift check** (v6.4.0). `ms-grill-guard.sh` is a copy of `grill-guard.sh` differing only in header comments, the sentinel literal, and the block-reason JSON. The gate normalizes both (comments and reason stripped, sentinel unified) and FAILs on any remaining diff, so a fence-stripping or anchoring fix can never land in one guard family only.

   **Coverage note.** The fixture replay exercises the OS-native implementation. On macOS and Linux that is the `.sh` hook. CI also has a `powershell` job (`windows-latest`, not a required check) that runs this script under Git Bash: there `dispatch.sh` takes its Windows branch, so every fixture replays through the `.ps1` hooks. The launcher-guarantee checks (section 1b below – the watchdog and the jq probe) are skipped on that runner, because Git Bash does not put the hook in its own process group, so the Windows launcher bounds only the hook process.

## Implementation

The gate is a standalone script:

```bash
bash scripts/gate-16-hook-fixtures.sh
```

It is invoked from `scripts/run-all-gates.sh` directly after Gate 14 (`hooks valid`) so all hook-related gates run consecutively.

## Pass criteria

`PASS: <N> fixture(s) + <M> sentinel symmetry check(s)` where `<N>` is the sum of the script's `CASES` (10), `GRILL_CASES` (8), `MS_GRILL_CASES` (8), `SECRET_CASES` (9), and `BASH_SAFETY_CASES` (47) arrays, currently 82, and `<M>` is the sum of status-family files (4), explain-family files (3), grill-family files (3), and ms-grill-family files (4), currently 14. The guard-drift check adds one more PASS/FAIL line outside these counts. (Note: before v6.2.0 this section undercounted `<M>` as 5 – the v4.2.20 `.ps1` additions were never reflected here; the script itself always counted correctly.) Any per-fixture or per-symmetry failure tags the run as a failure and increments the failure counter; the script then exits non-zero with a summary line.

## Adding a new fixture

1. Drop a JSON file under `tests/hooks/verify-completion/<name>.json` (or `tests/hooks/grill-guard/<name>.json` / `tests/hooks/ms-grill-guard/<name>.json` for the two interview guards) containing the Stop-hook payload (`stop_hook_active` and `last_assistant_message`).
2. Add a corresponding row to the `CASES` (or `GRILL_CASES` / `MS_GRILL_CASES`) array in `scripts/gate-16-hook-fixtures.sh`:

   ```bash
   "<name>|<block|pass>|<short description>"
   ```

   The pipe-separated columns are: fixture basename (no extension), expected outcome (`block` if stdout must carry the block JSON; `pass` if stdout must be empty), and a description used in the gate output line.
3. Run `bash scripts/gate-16-hook-fixtures.sh` to confirm the fixture asserts what you intended.

## Renaming a sentinel

If any sentinel literal changes:

**Status family** (`<!-- erfana:status-template -->`):

1. Update the `STATUS_SENTINEL=` constant at the top of `scripts/gate-16-hook-fixtures.sh`.
2. Update the line in `commands/project-status.md` output template.
3. Update the matching line in `commands/session-status.md`.
4. Update the corresponding `grep -qF` call in `hooks/verify-completion.sh`.
5. Re-run `bash scripts/run-all-gates.sh`. Gate 16 catches any of the four sites being missed.

**Explain family** (`<!-- erfana:explain-template -->`, v4.2.14+):

1. Update the `EXPLAIN_SENTINEL=` constant at the top of `scripts/gate-16-hook-fixtures.sh`.
2. Update the line in `commands/explain-issue.md` output template (and any future `explain-*` sibling).
3. Update the corresponding `grep -qF` call in `hooks/verify-completion.sh`.
4. Update `tests/hooks/verify-completion/explain-with-sentinel.json` so the fixture body still contains the (new) literal.
5. Re-run `bash scripts/run-all-gates.sh`. Gate 16 catches any of the sites being missed.

**Grill family** (`<!-- erfana:grill-open -->`, v6.2.0+):

1. Update the `GRILL_SENTINEL=` constant at the top of `scripts/gate-16-hook-fixtures.sh`.
2. Update the marker literal in `skills/grill-me/SKILL.md` (Sentinel section).
3. Update the match in `hooks/grill-guard.sh` (`grep -qF`) and `grill-guard.ps1` (`.Contains`).
4. Update every `tests/hooks/grill-guard/*.json` fixture that embeds the literal (7 today – `no-marker-passes.json` does not).
5. Re-run `bash scripts/run-all-gates.sh`. Gate 16 catches any of the sites being missed.

**Ms-grill family** (`<!-- erfana:ms-grill-open -->`, v6.4.0):

1. Update the `MS_GRILL_SENTINEL=` constant at the top of `scripts/gate-16-hook-fixtures.sh`.
2. Update the marker literal in `skills/skill/SKILL.md` ("The interview") and `skills/skill/references/interview-protocol.md` (Sentinel section).
3. Update the match in `hooks/ms-grill-guard.sh` (`grep -qF`) and `ms-grill-guard.ps1` (`.Contains`) – the guard-drift normalizer's `sed` mapping in the gate script must track the new literal too.
4. Update every `tests/hooks/ms-grill-guard/*.json` fixture that embeds the literal (7 today – `no-marker-passes.json` does not).
5. Re-run `bash scripts/run-all-gates.sh`. Gate 16 catches any of the sites being missed.

## PreToolUse fixtures and launcher guarantees (v7.1.0)

Before v7.1.0 `tests/hooks/` was Stop-hook only, so nothing failed if `secret-detector`'s `write_file` arm were deleted again. Two new families close that:

- `tests/hooks/secret-detector/*.json` and `tests/hooks/bash-safety/*.json`, each in a Claude-shaped variant (`"Write"`, `"Bash"`) and a Qwen-shaped one (`"write_file"`, `"edit"`, `"run_shell_command"`). PreToolUse hooks block with **exit 2 plus stderr**, not with stdout JSON, so they replay through `run_pre_cases()` rather than `run_cases()`. Since v9.1.0 the `bash-safety` family also pins the false positives found in a week of real sessions – safe `rm -rf` in project and temp folders, downloads piped into a parser, heredoc file content – as expect-allow cases, next to expect-block cases for the dangerous neighbours of each, so the hook cannot drift looser or stricter unnoticed.
- **Compaction pointer.** In a throwaway repository with an active `.local/autopilot.md`, `post-compact-reminder` must print the path and the fixed re-read line but never the file's text, and must print no pointer once the file is tracked by git.
- Three new guard fixtures per guard covering the shapes that used to false-block: a fence indented under a list item, a `~~~` fence, and a backticked prose mention of the marker. The last one matters because the block reason literally tells the model to remove the trailing marker – a model that complied and said so re-triggered the guard on its own report.

**finish-line-guard replays.** `tests/hooks/finish-line-guard/*.json` name two placeholders: `@ROOT@`, a throwaway project the gate builds with a lock file (`.local/t.lock` locking `tests/locked.test.js` and `config/`) and a symlink to the locked file, and `@BARE@`, a project with no lock. The gate rewrites them into scratch copies and replays the file-tool cases through `finish-line-guard` and the shell cases through `bash-safety`, which hands them over – so the hand-over is under test too. The cases cover every file tool name on both hosts, a new file in a locked folder, the lock file itself, `..` and letter case, a symlink, the shell forms the guard reads (redirects, `tee`, `sed -i` after `cd`, `cp` into the folder and `cp -t`, `mv` away, `ln -sf`, `rm -rf` of a locked folder, `git checkout`, a variable target), and the allowed neighbours (a read, the release `rm` of the lock file, a test log written elsewhere). Where `pwsh` is on `PATH` on macOS or Linux, the same cases also run against the `.ps1` siblings directly.

Section 1b proves the launcher's behaviour rather than the presence of a string:

- **Watchdog.** `tests/hooks/_fixtures/slow-hook.sh` wedges on purpose, holding stdout open through a background child. The gate asserts a non-zero exit within ten seconds. An upper bound, not an equality – a wall-clock equality check is flaky on a loaded runner. The fixture lives under `tests/`, not `hooks/`, so it does not inflate Gate 15's hook count.
- **jq probe, both directions.** With `jq` masked off `PATH`, `secret-detector` must exit 0 with a `jq not found` diagnostic (it parses its payload with `jq`, and without it the parse yields an empty string and the hook silently allows). In the same masked environment `post-compact-reminder` must still **run** – it reads no stdin and calls no `jq`, so a blanket probe would replace a working hook with nothing on exactly the stock-macOS box the probe was written for.
