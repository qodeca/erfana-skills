#!/usr/bin/env bash
# SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
# SPDX-License-Identifier: GPL-3.0-only
# Gate 16 — hook fixtures + sentinel symmetry (verify-completion +
# grill-guard + ms-grill-guard + prove-it-guard).
#
# Six responsibilities:
#   1. For each tests/hooks/verify-completion/*.json fixture, pipe it through
#      hooks/verify-completion.sh and assert whether stdout carries the
#      `{"decision":"block"...}` payload (the Stop-hook block signal).
#      Exit code is always 0 per the Stop-hook protocol — the block decision
#      is communicated via stdout JSON, not exit status — so the gate
#      asserts on stdout shape rather than exit code.
#   2. Same replay for the two interview guards, both plugin-root Stop hooks
#      since v7.1.0: grill-guard against tests/hooks/grill-guard/*.json and
#      ms-grill-guard against tests/hooks/ms-grill-guard/*.json —
#      end-anchored open-marker blocking. They moved out of skill frontmatter
#      because Qwen Code's extension skill parser does not read hooks: there,
#      so a skill-scoped registration was dead on one of the two hosts.
#   3. Sentinel symmetry across five sentinel families:
#        - `<!-- erfana:status-template -->` must appear in
#          commands/project-status.md, commands/session-status.md, and
#          hooks/verify-completion.{sh,ps1}.
#        - `<!-- erfana:explain-template -->` must appear in
#          commands/explain-issue.md and hooks/verify-completion.{sh,ps1}.
#        - `<!-- erfana:grill-open -->` must appear in
#          skills/grill-me/SKILL.md and hooks/grill-guard.{sh,ps1}.
#        - `<!-- erfana:ms-grill-open -->` must appear in
#          skills/skill/SKILL.md,
#          skills/skill/references/interview-protocol.md, and
#          hooks/ms-grill-guard.{sh,ps1}.
#        - `<!-- erfana:prove-it-report -->` must appear in
#          skills/prove-it/SKILL.md and hooks/prove-it-guard.{sh,ps1}.
#      If any one is missing, the corresponding hook behaviour would silently
#      break (a clean-data report would block, or the grill backstop would
#      never fire).
#   4. Guard-drift check: ms-grill-guard.sh must equal grill-guard.sh
#      modulo header comments, the sentinel literal, and the block-reason
#      JSON — a machinery fix must never land in one family only.
#   5. PreToolUse replay for secret-detector and bash-safety against
#      tests/hooks/secret-detector/*.json and tests/hooks/bash-safety/*.json.
#      Different protocol from the Stop hooks: these block with exit 2 plus a
#      `BLOCKED:` line on stderr, so the gate asserts on the exit code.
#      Each family carries the same payload in both host shapes, because the
#      PreToolUse payload names the tool differently on each host — Claude Code
#      sends the display name (`Write`, `Bash`), Qwen sends the canonical name
#      (`write_file`, `run_shell_command`). Before v7.1.0 there were no
#      PreToolUse fixtures at all, so a hook that silently stopped inspecting
#      one host's payloads would have failed nothing.
#   6. Same Stop replay for prove-it-guard against
#      tests/hooks/prove-it-guard/*.json. Its fixtures name a session log under
#      _transcripts/, because the log is what tells it that the skill is
#      active. Where a PowerShell is on PATH the .ps1 sibling is replayed on
#      macOS and Linux too, since the two parse a table in different languages.
#
# Standalone runner — invoked by scripts/run-all-gates.sh; can also be
# run directly while iterating on hook or fixture changes.

set -euo pipefail

cd "$(dirname "$0")/.."

# Fixtures run through the cross-platform launcher so Gate 16 exercises the
# implementation that actually executes on the current OS: verify-completion.sh
# on macOS/Linux, verify-completion.ps1 on Windows. This keeps the .ps1 sibling
# honest against the same behavioural fixtures as the .sh.
DISPATCH="hooks/dispatch.sh"
HOOK_NAME="verify-completion"
FIXTURE_DIR="tests/hooks/verify-completion"
GRILL_HOOK_NAME="grill-guard"
GRILL_FIXTURE_DIR="tests/hooks/grill-guard"
MS_GRILL_HOOK_NAME="ms-grill-guard"
MS_GRILL_FIXTURE_DIR="tests/hooks/ms-grill-guard"
PROVE_HOOK_NAME="prove-it-guard"
PROVE_FIXTURE_DIR="tests/hooks/prove-it-guard"
SECRET_HOOK_NAME="secret-detector"
SECRET_FIXTURE_DIR="tests/hooks/secret-detector"
BASH_SAFETY_HOOK_NAME="bash-safety"
BASH_SAFETY_FIXTURE_DIR="tests/hooks/bash-safety"
LOCK_FIXTURE_DIR="tests/hooks/finish-line-guard"
STATUS_SENTINEL='<!-- erfana:status-template -->'
EXPLAIN_SENTINEL='<!-- erfana:explain-template -->'
GRILL_SENTINEL='<!-- erfana:grill-open -->'
MS_GRILL_SENTINEL='<!-- erfana:ms-grill-open -->'
PROVE_SENTINEL='<!-- erfana:prove-it-report -->'

if [ ! -x "$DISPATCH" ]; then
  echo "  FAIL: $DISPATCH is missing or not executable"
  exit 1
fi
for impl in "hooks/${HOOK_NAME}.sh" "hooks/${HOOK_NAME}.ps1" \
            "hooks/grill-guard.sh" "hooks/grill-guard.ps1" \
            "hooks/ms-grill-guard.sh" "hooks/ms-grill-guard.ps1" \
            "hooks/prove-it-guard.sh" "hooks/prove-it-guard.ps1"; do
  if [ ! -f "$impl" ]; then
    echo "  FAIL: $impl is missing (cross-platform sibling required)"
    exit 1
  fi
done
for exec_impl in "hooks/grill-guard.sh" "hooks/ms-grill-guard.sh" "hooks/prove-it-guard.sh"; do
  if [ ! -x "$exec_impl" ]; then
    echo "  FAIL: $exec_impl is not executable"
    exit 1
  fi
done
for dir in "$FIXTURE_DIR" "$GRILL_FIXTURE_DIR" "$MS_GRILL_FIXTURE_DIR" "$PROVE_FIXTURE_DIR" \
           "$SECRET_FIXTURE_DIR" "$BASH_SAFETY_FIXTURE_DIR" "$LOCK_FIXTURE_DIR"; do
  if [ ! -d "$dir" ]; then
    echo "  FAIL: $dir is missing"
    exit 1
  fi
done

# --- 1. Fixture replays ---------------------------------------------------
# Format: name|expect|description
#   expect = "block" if stdout must contain {"decision":"block"...
#          = "pass"  if stdout must be empty (hook did not block)
declare -a CASES=(
  "status-with-sentinel|pass|status report carrying the sentinel passes through"
  "status-without-sentinel|pass|status body following the prose rule has no triggers and passes"
  "explain-with-sentinel|pass|explain-issue brief carrying the explain-template sentinel passes through"
  "paraphrased-template-bypass|block|three labels mid-prose + ready-to-ship without sentinel must block"
  "unverified-success|block|implementation-complete + ready-to-ship without verification must block"
  "verified-success|pass|implementation-complete + ALL GATES PASSED is verified and passes"
  "bare-no-issues|block|bare 'no issues.' is a success claim and must block"
  "inventory-no-issues|block|inventory 'no issues currently assigned' must still block (exemption removed in v4.2.9)"
  "unclosed-fence|block|odd-count code fence cannot hide a success claim (fallback path)"
  "stop-hook-active|pass|stop_hook_active true skips the check unconditionally"
  # Session-log cases: the claim phrases trigger, the log decides.
  "log-edit-then-shell-passes|pass|a shell result after the last edit backs the claim without any evidence words"
  "log-edit-only-blocks|block|no tool result after the last edit blocks even when the message cites ALL GATES PASSED"
  "log-shell-then-edit-blocks|block|a check that ran before the last edit does not count"
  "log-edit-then-read-blocks|block|reading a file after the edit is not a check"
  "log-nudged-passes|pass|one nudge per edit: the tag in the log lets the next stop through"
  "log-nudged-then-new-edit-blocks|block|a new edit after the nudge needs its own check"
  "log-request-copy-blocks|block|a result found only in a request copy (api-request-blob) does not count"
  "log-no-edit-shell-passes|pass|no edit in the session and a shell result passes"
  "log-no-edit-passes|pass|a session that changed no file has nothing to verify, even with no tool result"
  "log-qwen-edit-then-shell-passes|pass|Qwen-shaped log: run_shell_command result after an edit passes"
  "log-qwen-edit-only-blocks|block|Qwen-shaped log: edit with no later result blocks"
  "log-no-claim-passes|pass|no success claim, no test: unchecked edits alone never block"
  "missing-log-falls-back-blocks|block|unreadable log falls back to the phrase test: claim without evidence words blocks"
  "missing-log-falls-back-passes|pass|unreadable log falls back to the phrase test: claim citing exit code 0 passes"
)

# Grill-guard fixtures (plugin-root Stop hook): end-anchored open-marker
# blocking. Same replay protocol as verify-completion. The guard evaluates
# every stop; the marker alone scopes it to an open interview.
declare -a GRILL_CASES=(
  "open-blocks|block|end-anchored open marker on a mid-interview message must block"
  "no-marker-passes|pass|wrap-up message without the marker passes (the close signal)"
  "open-quoted-mid-prose|pass|marker quoted mid-prose is not end-anchored and passes"
  "open-inside-trailing-code-fence|pass|marker inside a balanced trailing fence is stripped and passes"
  "open-inside-indented-code-fence|pass|marker inside a fence indented under a list item is stripped and passes"
  "open-inside-tilde-code-fence|pass|marker inside a balanced ~~~ fence is stripped and passes"
  "open-mentioned-in-inline-code|pass|backticked prose mention of the marker is not an open marker and passes"
  "stop-hook-active|pass|stop_hook_active true skips the check unconditionally"
)

# ms-grill-guard fixtures (skill requirements interview): same
# end-anchored open-marker protocol with the ms-grill sentinel.
declare -a MS_GRILL_CASES=(
  "open-blocks|block|end-anchored open marker on a mid-interview message must block"
  "no-marker-passes|pass|wrap-up message without the marker passes (the close signal)"
  "open-quoted-mid-prose|pass|marker quoted mid-prose is not end-anchored and passes"
  "open-inside-trailing-code-fence|pass|marker inside a balanced trailing fence is stripped and passes"
  "open-inside-indented-code-fence|pass|marker inside a fence indented under a list item is stripped and passes"
  "open-inside-tilde-code-fence|pass|marker inside a balanced ~~~ fence is stripped and passes"
  "open-mentioned-in-inline-code|pass|backticked prose mention of the marker is not an open marker and passes"
  "stop-hook-active|pass|stop_hook_active true skips the check unconditionally"
)

# prove-it-guard fixtures: the session log says whether the skill is active,
# the last message must carry a filled-in proof table.
declare -a PROVE_CASES=(
  "background-shell-blocks|block|a background shell is not the reviewer and does not excuse a missing report"
  "bare-verified-blocks|block|bare verified blocks"
  "dash-proof-cell-blocks|block|dash proof cell blocks"
  "empty-message-blocks|block|empty message blocks"
  "empty-proof-cell-blocks|block|empty proof cell blocks"
  "full-table-passes|pass|full table passes"
  "full-table-qwen-passes|pass|full table qwen passes"
  "header-only-table-blocks|block|header only table blocks"
  "inactive-session-passes|pass|inactive session passes"
  "inactive-session-with-marker-passes|pass|inactive session with marker passes"
  "json-after-marker-passes|pass|json after marker passes"
  "marker-without-table-blocks|block|marker without table blocks"
  "missing-cell-blocks|block|missing cell blocks"
  "missing-log-passes|pass|an unreadable session log means the skill cannot be seen as active and passes"
  "new-report-with-empty-row-blocks|block|new report with empty row blocks"
  "no-table-blocks|block|no table blocks"
  "no-table-qwen-blocks|block|no table qwen blocks"
  "no-table-windows-path-blocks|block|no table windows path blocks"
  "nudged-once-passes|pass|nudged once passes"
  "other-table-with-empty-cell-passes|pass|other table with empty cell passes"
  "reported-earlier-log-copy-passes|pass|reported earlier log copy passes"
  "reported-earlier-passes|pass|reported earlier passes"
  "restarted-skill-blocks|block|restarted skill blocks"
  "reviewer-running-passes|pass|a running background agent lets the turn end"
  "stop-hook-active|pass|stop_hook_active true skips the check unconditionally"
  "table-inside-code-fence-blocks|block|table inside code fence blocks"
  "table-without-marker-blocks|block|table without marker blocks"
  "tests-pass-only-blocks|block|tests pass only blocks"
  "tick-status-blocks|block|tick status blocks"
)

# PreToolUse fixtures (secret-detector, bash-safety). A different protocol from
# the Stop hooks above: a PreToolUse hook blocks with exit 2 plus a message on
# stderr, and allows with exit 0 and no output. Both hosts read it that way -
# Claude Code natively, and Qwen via `exitCode === 2` -> parse stderr ->
# `{decision:"deny"}` when the text is not JSON.
#
# Each family carries the same payload in both host shapes, because the
# PreToolUse payload names the tool differently on each: Claude Code sends the
# display name (`Write`, `Bash`), Qwen sends the canonical name (`write_file`,
# `run_shell_command`). A hook that switches on that value therefore has to
# accept both, and until it does the Qwen-shaped payload silently sails past.
#
# What these fixtures CANNOT test is matcher dispatch - piping a payload
# straight into a hook bypasses the host's matcher entirely. That the matcher
# resolves on both hosts is Gate 14's job, via the dual-naming rule it reads
# from scripts/_lib/host_matrix.py. Bodies here, wiring there.
declare -a SECRET_CASES=(
  "claude-write-secret-blocks|deny|Claude-shaped Write carrying an AWS key must block"
  "claude-edit-secret-blocks|deny|Claude-shaped Edit carrying an AWS key must block"
  "claude-multiedit-secret-blocks|deny|Claude-shaped MultiEdit carrying an AWS key must block"
  "claude-write-clean-allows|allow|Claude-shaped Write with no secret passes"
  "qwen-write-file-secret-blocks|deny|Qwen-shaped write_file carrying the same key must block identically"
  "qwen-edit-secret-blocks|deny|Qwen-shaped edit carrying the same key must block identically"
  "qwen-write-file-clean-allows|allow|Qwen-shaped write_file with no secret passes"
  "skipped-path-allows|allow|a .md path is skipped by design; pinned so the skip cannot widen unnoticed"
  "unknown-tool-allows|allow|a tool the hook does not inspect passes without reading content"
)

declare -a BASH_SAFETY_CASES=(
  "claude-bash-destructive-blocks|deny|Claude-shaped Bash running a documented injection signature must block"
  "claude-bash-safe-allows|allow|an ordinary listing command passes"
  "qwen-shell-destructive-blocks|deny|Qwen-shaped run_shell_command with the same command must block identically"
  "qwen-shell-safe-allows|allow|Qwen-shaped safe command passes"
  "empty-command-allows|allow|a payload with no command fails open rather than blocking everything"
  # False positives from real sessions (expect allow) and the nearby dangerous
  # shapes that must keep blocking (expect deny).
  "rm-worktree-under-project-allows|allow|rm -rf of an agent worktree inside a project passes"
  "rm-repo-local-dir-allows|allow|rm -rf of a scratch dir inside a repo passes"
  "rm-home-two-levels-allows|allow|rm -rf two levels under ~ (~/Projects/x/...) passes"
  "rm-assigned-tmp-var-allows|allow|rm -rf P/sub where P was assigned a literal temp path earlier passes"
  "rm-assigned-project-var-loop-allows|allow|quoted W/d where W is a literal project path passes"
  "rm-unquoted-assigned-var-allows|allow|unquoted S/x passes when S is assigned a literal temp path in the same command"
  "rm-tmpdir-and-var-folders-allows|allow|rm -rf below TMPDIR and inside /var/folders/../T passes"
  "rm-root-blocks|deny|rm -rf / still blocks"
  "rm-home-tilde-blocks|deny|rm -rf ~ still blocks"
  "rm-home-var-blocks|deny|rm -rf HOME still blocks"
  "rm-user-dir-blocks|deny|rm -rf /Users/<user> itself still blocks"
  "rm-projects-root-blocks|deny|rm -rf ~/Projects (one level under home) still blocks"
  "rm-home-dotdir-blocks|deny|rm -rf under a home dot-directory (~/.ssh/...) still blocks"
  "rm-system-dirs-blocks|deny|rm -rf of system dirs (/etc, /usr, /System, /Library, /bin, /var) still blocks"
  "rm-glob-at-home-blocks|deny|a glob one level under a home dir still blocks"
  "rm-glob-at-tmp-root-blocks|deny|a glob directly at a temp root blocks"
  "rm-dotdot-escape-blocks|deny|a .. escape out of a temp dir blocks"
  "rm-var-to-system-dir-blocks|deny|a variable assigned a system path is resolved and blocks"
  "rm-unset-var-blocks|deny|rm -rf X/ with X never assigned still blocks"
  "rm-reassigned-var-blocks|deny|a variable assigned two different values is unknown and blocks"
  "rm-line-continuation-blocks|deny|a backslash-newline split cannot hide a system target"
  "curl-localhost-python-c-allows|allow|curl piped into python3 -c inline JSON parsing passes"
  "curl-registry-python-c-allows|allow|curl of a registry tag list into python3 -c passes"
  "curl-jq-allows|allow|curl piped into jq passes"
  "curl-sh-blocks|deny|curl into sh still blocks"
  "curl-bash-blocks|deny|wget -O- into bash still blocks"
  "curl-python-stdin-blocks|deny|curl into python3 with no -c (stdin is the program) still blocks"
  "curl-python-dash-blocks|deny|curl into python3 - still blocks"
  "curl-python-c-exec-blocks|deny|python3 -c that executes stdin still blocks"
  "curl-node-blocks|deny|curl into node still blocks"
  "curl-sudo-blocks|deny|curl into sudo bash blocks"
  "curl-process-substitution-blocks|deny|bash <(curl ...) still blocks"
  "heredoc-python-sudo-text-allows|allow|sudo inside a quoted heredoc body fed to python (file content) passes"
  "heredoc-cat-migration-drop-allows|allow|DROP TABLE inside a quoted heredoc written to a migration file passes"
  "sudo-command-blocks|deny|a real sudo command still blocks"
  "ssh-sudo-blocks|deny|ssh host sudo ... blocks"
  "psql-drop-blocks|deny|psql -c DROP TABLE ... still blocks"
  "heredoc-after-body-sudo-blocks|deny|a sudo after the heredoc terminator is still scanned"
  "heredoc-bash-body-blocks|deny|a quoted heredoc fed to bash is still scanned"
  "heredoc-psql-body-blocks|deny|a quoted heredoc fed to psql is still scanned"
  "heredoc-piped-to-sh-blocks|deny|cat <<'EOF' into sh is still scanned"
  "heredoc-python-db-exec-blocks|deny|a python heredoc that runs DROP TABLE through a DB API is still scanned"
)

# finish-line-guard fixtures. They name @ROOT@, a throwaway project the gate
# builds with a lock file (.local/t.lock: tests/locked.test.js and config/), and
# @BARE@, one with no lock. File tools replay through finish-line-guard; shell
# commands replay through bash-safety, which hands them to the guard - so the
# hand-over is under test too.
declare -a LOCK_CASES=(
  "claude-write-locked-blocks|deny|Write to a locked file blocks"
  "claude-edit-relative-locked-blocks|deny|Edit naming the locked file by a relative path blocks"
  "claude-multiedit-locked-blocks|deny|MultiEdit of a locked file blocks"
  "qwen-write-file-locked-blocks|deny|Qwen-shaped write_file to a locked file blocks"
  "qwen-edit-locked-blocks|deny|Qwen-shaped edit of a locked file blocks"
  "claude-write-unlocked-allows|allow|a write outside the locked paths passes"
  "locked-folder-new-file-blocks|deny|a new file inside a locked folder blocks"
  "lock-file-edit-blocks|deny|editing the lock file itself blocks"
  "dotdot-and-case-blocks|deny|a path through .. and in other letter case still blocks"
  "symlink-to-locked-blocks|deny|a write through a symlink to a locked file blocks"
  "no-lock-allows|allow|a project with no lock file is not touched"
  "read-tool-allows|allow|a tool the guard does not inspect passes"
)
declare -a LOCK_SHELL_CASES=(
  "shell-redirect-blocks|deny|a redirect into a locked file blocks"
  "qwen-shell-append-blocks|deny|Qwen-shaped append redirect blocks"
  "shell-sed-inplace-after-cd-blocks|deny|sed -i on the locked file after cd blocks"
  "shell-tee-blocks|deny|tee -a into a locked file blocks"
  "shell-cp-into-folder-blocks|deny|cp of a same-named file into the locked file's folder blocks"
  "shell-mv-away-blocks|deny|moving the locked file away blocks"
  "shell-ln-over-blocks|deny|a symlink over the locked file blocks"
  "shell-rm-locked-folder-blocks|deny|rm -rf of a locked folder blocks"
  "shell-git-checkout-blocks|deny|git checkout of an old locked file blocks"
  "shell-lock-file-append-blocks|deny|appending to the lock file blocks"
  "shell-var-target-blocks|deny|a variable assigned the locked path in the same command is resolved and blocks"
  "shell-cp-target-dir-blocks|deny|cp -t into the locked file's folder blocks"
  "shell-read-locked-allows|allow|reading a locked file and redirecting elsewhere passes"
  "shell-rm-lock-file-allows|allow|deleting the lock file (the release) passes"
  "shell-test-log-allows|allow|a test run teeing its log outside the lock passes"
)

failures=0

run_cases() {
  local hook="$1" dir="$2"; shift 2
  local case_line name expect desc fixture out has_block rc
  for case_line in "$@"; do
    IFS='|' read -r name expect desc <<< "$case_line"
    fixture="$dir/$name.json"
    if [ ! -f "$fixture" ]; then
      echo "  FAIL: missing fixture: $fixture"
      failures=$((failures + 1))
      continue
    fi

    # Hook always exits 0 in the happy path; we assert on stdout shape. But the
    # command substitution must not run bare under `set -e`: a hook that exits
    # non-zero for ANY reason takes the whole gate down with no FAIL line and no
    # fixture name, and because stdout is block-buffered on CI the earlier PASS
    # lines are lost too. That is what the intermittent windows-latest exit 143
    # was: PowerShell cold start occasionally overran the 5-second watchdog, the
    # watchdog killed the hook, and 143 propagated out of here. run_pre_cases
    # already guards this way; run_cases did not.
    set +e
    out=$(bash "$DISPATCH" "$hook" < "$fixture")
    rc=$?
    set -e
    if [ "$rc" -ne 0 ]; then
      echo "  FAIL: $name → hook exited $rc (expected 0): $desc"
      failures=$((failures + 1))
      continue
    fi

    has_block=no
    if echo "$out" | grep -q '"decision":"block"'; then
      has_block=yes
    fi

    case "$expect" in
      block)
        if [ "$has_block" = "yes" ]; then
          echo "  PASS: $name → block (as expected): $desc"
        else
          echo "  FAIL: $name → expected block but stdout was empty: $desc"
          failures=$((failures + 1))
        fi
        ;;
      pass)
        if [ "$has_block" = "no" ]; then
          echo "  PASS: $name → pass (as expected): $desc"
        else
          echo "  FAIL: $name → expected pass but stdout had block JSON: $desc"
          failures=$((failures + 1))
        fi
        ;;
      *)
        echo "  FAIL: $name has unknown expected outcome '$expect'"
        failures=$((failures + 1))
        ;;
    esac
  done
}

# PreToolUse replay: assert on the exit code, not on stdout. `set -e` is active,
# so the invocation is guarded - an exit 2 here is the expected outcome for half
# these cases, not a gate crash.
run_pre_cases() {
  local hook="$1" dir="$2"; shift 2
  local case_line name expect desc fixture err rc
  for case_line in "$@"; do
    IFS='|' read -r name expect desc <<< "$case_line"
    fixture="$dir/$name.json"
    if [ ! -f "$fixture" ]; then
      echo "  FAIL: missing fixture: $fixture"
      failures=$((failures + 1))
      continue
    fi

    set +e
    err=$(bash "$DISPATCH" "$hook" < "$fixture" 2>&1 >/dev/null)
    rc=$?
    set -e

    case "$expect" in
      deny)
        if [ "$rc" -eq 2 ] && printf '%s' "$err" | grep -q '^BLOCKED:'; then
          echo "  PASS: $name → deny (exit 2 + stderr): $desc"
        elif [ "$rc" -eq 2 ]; then
          echo "  FAIL: $name → exit 2 but no 'BLOCKED:' reason on stderr: $desc"
          failures=$((failures + 1))
        else
          echo "  FAIL: $name → expected exit 2, got $rc: $desc"
          failures=$((failures + 1))
        fi
        ;;
      allow)
        if [ "$rc" -eq 0 ]; then
          echo "  PASS: $name → allow (exit 0): $desc"
        else
          echo "  FAIL: $name → expected exit 0, got $rc: $desc"
          failures=$((failures + 1))
        fi
        ;;
      *)
        echo "  FAIL: $name has unknown expected outcome '$expect'"
        failures=$((failures + 1))
        ;;
    esac
  done
}

# These replays test hook LOGIC, not the bound - the bound has its own dedicated
# cases in section 1b. Give them headroom: on windows-latest each fixture spawns
# powershell.exe, whose cold start occasionally overran the shipped 5-second
# default, and a killed hook then failed the gate for a reason that had nothing
# to do with what the fixture asserts. 30 is inside dispatch.sh's 60-second clamp.
export ERFANA_HOOK_TIMEOUT=30

run_cases "$HOOK_NAME" "$FIXTURE_DIR" "${CASES[@]}"
# The .ps1 sibling of verify-completion, called directly for the same reason as
# prove-it-guard below: the two read the session log in different languages.
VC_PS=""
case "$(uname -s 2>/dev/null || echo unknown)" in
  MINGW*|MSYS*|CYGWIN*) ;;
  *) VC_PS="$(command -v pwsh || true)" ;;
esac
if [ -n "$VC_PS" ]; then
  for case_line in "${CASES[@]}"; do
    IFS='|' read -r name expect desc <<< "$case_line"
    set +e
    ps_out=$("$VC_PS" -NoProfile -File "hooks/verify-completion.ps1" < "$FIXTURE_DIR/$name.json" 2>&1)
    ps_rc=$?
    set -e
    ps_got=pass
    if printf '%s' "$ps_out" | grep -q '"decision":"block"'; then ps_got=block; fi
    if [ "$ps_rc" -eq 0 ] && [ "$ps_got" = "$expect" ]; then
      echo "  PASS: ps1 $name → $ps_got (as expected)"
    else
      echo "  FAIL: ps1 $name → $ps_got, exit $ps_rc, expected $expect: $desc"
      failures=$((failures + 1))
    fi
  done
else
  echo "  SKIP: verify-completion.ps1 direct replay - no pwsh on PATH, or Windows (covered above)"
fi
run_cases "$GRILL_HOOK_NAME" "$GRILL_FIXTURE_DIR" "${GRILL_CASES[@]}"
run_cases "$MS_GRILL_HOOK_NAME" "$MS_GRILL_FIXTURE_DIR" "${MS_GRILL_CASES[@]}"
run_cases "$PROVE_HOOK_NAME" "$PROVE_FIXTURE_DIR" "${PROVE_CASES[@]}"
# The .ps1 sibling of prove-it-guard, called directly: dispatch.sh runs it only
# on Windows, and CI's Linux and macOS jobs would otherwise never see a table
# that the two versions read differently.
PROVE_PS=""
case "$(uname -s 2>/dev/null || echo unknown)" in
  MINGW*|MSYS*|CYGWIN*) ;;
  *) PROVE_PS="$(command -v pwsh || true)" ;;
esac
if [ -n "$PROVE_PS" ]; then
  for case_line in "${PROVE_CASES[@]}"; do
    IFS='|' read -r name expect desc <<< "$case_line"
    set +e
    ps_out=$("$PROVE_PS" -NoProfile -File "hooks/prove-it-guard.ps1" < "$PROVE_FIXTURE_DIR/$name.json" 2>&1)
    ps_rc=$?
    set -e
    ps_got=pass
    if printf '%s' "$ps_out" | grep -q '"decision":"block"'; then ps_got=block; fi
    if [ "$ps_rc" -eq 0 ] && [ "$ps_got" = "$expect" ]; then
      echo "  PASS: ps1 $name → $ps_got (as expected)"
    else
      echo "  FAIL: ps1 $name → $ps_got, exit $ps_rc, expected $expect: $desc"
      failures=$((failures + 1))
    fi
  done
else
  echo "  SKIP: prove-it-guard.ps1 direct replay - no pwsh on PATH, or Windows (covered above)"
fi
run_pre_cases "$SECRET_HOOK_NAME" "$SECRET_FIXTURE_DIR" "${SECRET_CASES[@]}"
run_pre_cases "$BASH_SAFETY_HOOK_NAME" "$BASH_SAFETY_FIXTURE_DIR" "${BASH_SAFETY_CASES[@]}"

# post-compact-reminder: while an untracked autopilot state file is active it
# prints the path and one fixed line, never the file's text (other tools wrote
# it); a state file committed to the repository points nowhere.
pcr_root="$(pwd)"
pcr_repo="$(mktemp -d)"
( cd "$pcr_repo" && git init -q && mkdir .local \
    && printf 'Status: active\nERFANA-STATE-TEXT\n' > .local/autopilot.md )
set +e
pcr_untracked=$(cd "$pcr_repo" && bash "$pcr_root/$DISPATCH" post-compact-reminder < /dev/null 2>/dev/null)
( cd "$pcr_repo" && git add -f .local/autopilot.md )
pcr_tracked=$(cd "$pcr_repo" && bash "$pcr_root/$DISPATCH" post-compact-reminder < /dev/null 2>/dev/null)
set -e
rm -rf "$pcr_repo"
if printf '%s' "$pcr_untracked" | grep -q 'AUTOPILOT RUN ACTIVE: .local/autopilot.md' \
   && printf '%s' "$pcr_untracked" | grep -q 'Authorized by the owner and Run rules' \
   && ! printf '%s' "$pcr_untracked$pcr_tracked" | grep -q 'ERFANA-STATE-TEXT' \
   && ! printf '%s' "$pcr_tracked" | grep -q 'AUTOPILOT RUN ACTIVE'; then
  echo "  PASS: post-compact-reminder points to an untracked active run by path only"
else
  echo "  FAIL: post-compact-reminder must print the path and fixed line for an untracked"
  echo "        active state file, never its text, and nothing for a tracked one"
  failures=$((failures + 1))
fi
# finish-line-guard: build the two projects, rewrite the placeholders into a
# scratch copy of the fixtures, and replay them with the same exit-code protocol.
lock_tmp="$(mktemp -d)"
lock_root="$lock_tmp/root"; lock_bare="$lock_tmp/bare"
mkdir -p "$lock_root/tests" "$lock_root/config" "$lock_root/src" "$lock_root/.local" \
         "$lock_bare/tests" "$lock_tmp/fixtures"
git -C "$lock_root" init -q
printf 'expect(1)\n' > "$lock_root/tests/locked.test.js"
printf '{}\n' > "$lock_root/config/ci.json"
printf 'x\n' > "$lock_root/src/app.js"
# Git Bash makes a copy for ln -s unless asked for a native link.
MSYS=winsymlinks:nativestrict ln -s ../tests/locked.test.js "$lock_root/src/link.js"
printf '# finish-line lock\ntests/locked.test.js\nconfig/\n' > "$lock_root/.local/t.lock"
# On Windows the hook runs in PowerShell, which cannot read a Git Bash path
# such as /tmp/x, so the fixtures name the projects in Windows form (C:/...).
lock_root_fx="$lock_root"; lock_bare_fx="$lock_bare"
case "$(uname -s 2>/dev/null || echo unknown)" in
  MINGW*|MSYS*|CYGWIN*)
    lock_root_fx="$(cygpath -m "$lock_root")"; lock_bare_fx="$(cygpath -m "$lock_bare")" ;;
esac
for fx in "$LOCK_FIXTURE_DIR"/*.json; do
  sed -e "s#@ROOT@#$lock_root_fx#g" -e "s#@BARE@#$lock_bare_fx#g" "$fx" > "$lock_tmp/fixtures/$(basename "$fx")"
done
run_pre_cases "finish-line-guard" "$lock_tmp/fixtures" "${LOCK_CASES[@]}"
run_pre_cases "$BASH_SAFETY_HOOK_NAME" "$lock_tmp/fixtures" "${LOCK_SHELL_CASES[@]}"
# The .ps1 siblings, called directly where pwsh is on PATH (dispatch.sh runs
# them only on Windows): path handling is where the two ports differ most.
LOCK_PS=""
case "$(uname -s 2>/dev/null || echo unknown)" in
  MINGW*|MSYS*|CYGWIN*) ;;
  *) LOCK_PS="$(command -v pwsh || true)" ;;
esac
if [ -n "$LOCK_PS" ]; then
  for spec in "finish-line-guard:LOCK_CASES" "bash-safety:LOCK_SHELL_CASES"; do
    ps_hook=${spec%%:*}
    eval "ps_cases=(\"\${${spec#*:}[@]}\")"
    for case_line in "${ps_cases[@]}"; do
      IFS='|' read -r name expect desc <<< "$case_line"
      set +e
      "$LOCK_PS" -NoProfile -File "hooks/$ps_hook.ps1" < "$lock_tmp/fixtures/$name.json" >/dev/null 2>&1
      ps_rc=$?
      set -e
      if { [ "$expect" = deny ] && [ "$ps_rc" -eq 2 ]; } || { [ "$expect" = allow ] && [ "$ps_rc" -eq 0 ]; }; then
        echo "  PASS: ps1 $name → $expect (as expected)"
      else
        echo "  FAIL: ps1 $name → exit $ps_rc, expected $expect: $desc"
        failures=$((failures + 1))
      fi
    done
  done
else
  echo "  SKIP: finish-line-guard.ps1 direct replay - no pwsh on PATH, or Windows (covered above)"
fi
rm -rf "$lock_tmp"

# Back to the shipped default so section 1b measures what users actually get.
unset ERFANA_HOOK_TIMEOUT

# --- 1b. Launcher guarantees (POSIX only) ---------------------------------
#
# Everything in this section provokes the watchdog, and the watchdog signals a
# process group. `set -m` reliably isolates the hook into its own group on macOS
# and Linux - measured - but not under Git Bash, where the signal reaches the
# group this gate is itself running in: three consecutive windows-latest runs
# died with exit 143 six seconds in, taking every buffered PASS line with them.
#
# The bound is a POSIX-side guarantee and is asserted there. What the Windows job
# exists to cover is the .ps1 hook implementations, which the fixture replays
# above exercise in full through dispatch.sh's PowerShell arm. Weakening those
# replays to keep an inapplicable assertion would be the wrong trade.
case "$(uname -s 2>/dev/null || echo unknown)" in
  MINGW*|MSYS*|CYGWIN*)
    echo "  SKIP: launcher guarantees - the bound signals a process group, which"
    echo "        Git Bash job control does not isolate (docs/known-caveats.md)"
    ;;
  *)
# The timeout that used to live in hooks/hooks.json now lives in
# hooks/dispatch.sh, because the field means seconds on one host and
# milliseconds on the other. A grep for the watchdog would prove only that a
# string exists; these two checks prove the behaviour.

# Watchdog: a hook whose background child holds stdout open must still be cut
# off. Asserted as an upper bound, not an exact duration - a wall-clock
# equality check is flaky on a loaded CI runner.
case "$(uname -s 2>/dev/null || echo unknown)" in
  MINGW*|MSYS*|CYGWIN*) GROUP_KILL_AVAILABLE=0 ;;
  *) GROUP_KILL_AVAILABLE=1 ;;
esac

SLOW_FIXTURE="tests/hooks/_fixtures/slow-hook.sh"
if [ "$GROUP_KILL_AVAILABLE" -eq 0 ]; then
  # Git Bash's job control does not reliably put the hook in its own process
  # group, so dispatch.sh signals the leaf there rather than the group - a
  # deliberate, documented weakening. Asserting the group guarantee here would
  # assert something the platform does not provide; worse, the group kill it
  # would provoke lands on this gate's own group and takes the run down with
  # exit 143 and no output.
  echo "  SKIP: watchdog - Windows bounds the leaf, not the group (see docs/known-caveats.md)"
elif [ ! -f "$SLOW_FIXTURE" ]; then
  echo "  FAIL: $SLOW_FIXTURE is missing (watchdog cannot be proven)"
  failures=$((failures + 1))
else
  # Read the launcher's stdout through a command substitution rather than
  # discarding it. This is the whole point: command substitution waits for the
  # STREAM to close, not for the process to exit, so a leaf-only kill leaves the
  # fixture's background child holding the pipe and the elapsed check bites.
  # With >/dev/null here the test passed even after the process-group kill was
  # replaced with a leaf kill - it proved nothing, which is how a broken bound
  # would have shipped.
  wd_start=$(date +%s)
  set +e
  wd_out=$(ERFANA_HOOK_TIMEOUT=2 bash "$DISPATCH" ../tests/hooks/_fixtures/slow-hook \
    < "$FIXTURE_DIR/stop-hook-active.json" 2>/dev/null)
  wd_rc=$?
  set -e
  wd_elapsed=$(( $(date +%s) - wd_start ))
  : "${wd_out:=}"
  if [ "$wd_rc" -eq 0 ]; then
    echo "  FAIL: watchdog - slow hook exited 0; it was never killed"
    failures=$((failures + 1))
  elif [ "$wd_rc" -eq 127 ]; then
    # 127 is "command not found". Without this arm the test passes when the
    # fixture is missing - which is exactly what happened on the first Windows
    # CI run, before slow-hook.ps1 existed: nothing ran, the launcher exited
    # non-zero in 0s, and "non-zero inside ten seconds" accepted it.
    echo "  FAIL: watchdog - exit 127; the fixture did not run, so nothing was bounded"
    failures=$((failures + 1))
  elif [ "$wd_elapsed" -lt 1 ]; then
    echo "  FAIL: watchdog - returned in ${wd_elapsed}s; the hook cannot have started"
    failures=$((failures + 1))
  elif [ "$wd_elapsed" -gt 10 ]; then
    echo "  FAIL: watchdog - slow hook took ${wd_elapsed}s; the bound did not hold"
    failures=$((failures + 1))
  else
    echo "  PASS: watchdog - wedged hook killed in ${wd_elapsed}s (exit $wd_rc), stream closed"
  fi
fi

# The jq probe lives in dispatch.sh's non-Windows arm only: the .ps1 hooks parse
# with ConvertFrom-Json and need no jq, so asserting the probe on Windows would
# assert behaviour that is deliberately absent there.
case "$(uname -s 2>/dev/null || echo unknown)" in
  MINGW*|MSYS*|CYGWIN*) SKIP_JQ_PROBE=1 ;;
  *) SKIP_JQ_PROBE=0 ;;
esac

if [ "$SKIP_JQ_PROBE" -eq 1 ]; then
  echo "  SKIP: jq probe - Windows takes the PowerShell arm, which needs no jq"
else

# The shipped default. Every case above sets ERFANA_HOOK_TIMEOUT, so the 5
# seconds that replaced the hooks.json timeout key was asserted by nothing:
# raising the default to 600 passed the whole suite.
if [ "$GROUP_KILL_AVAILABLE" -eq 0 ]; then
  echo "  SKIP: default bound - same reason as the watchdog case above"
else
def_start=$(date +%s)
set +e
def_out=$(bash "$DISPATCH" ../tests/hooks/_fixtures/slow-hook \
  < "$FIXTURE_DIR/stop-hook-active.json" 2>/dev/null)
def_rc=$?
set -e
def_elapsed=$(( $(date +%s) - def_start ))
: "${def_out:=}"
if [ "$def_rc" -eq 0 ] || [ "$def_rc" -eq 127 ]; then
  echo "  FAIL: default bound - slow hook exited $def_rc; the shipped default did not kill it"
  failures=$((failures + 1))
elif [ "$def_elapsed" -gt 20 ]; then
  echo "  FAIL: default bound - took ${def_elapsed}s; the shipped 5s default is not in effect"
  failures=$((failures + 1))
else
  echo "  PASS: default bound - no env override, wedged hook killed in ${def_elapsed}s"
fi
fi

# The bound must not be disarmable from the environment. ERFANA_HOOK_TIMEOUT=0
# made the watchdog SIGTERM every hook before it could decide - exit 143, which
# neither host reads as a block - so any parent process could switch the whole
# safety net off. An unwritable TMPDIR did the same by aborting the launcher
# before the hook started.
for disarm in "ERFANA_HOOK_TIMEOUT=0" "ERFANA_HOOK_TIMEOUT=-5" "ERFANA_HOOK_TIMEOUT=notanumber" "TMPDIR=/nonexistent-erfana-xyz"; do
  set +e
  ( export "${disarm?}"; bash "$DISPATCH" secret-detector \
      < "$SECRET_FIXTURE_DIR/claude-write-secret-blocks.json" >/dev/null 2>&1 )
  disarm_rc=$?
  set -e
  if [ "$disarm_rc" -eq 2 ]; then
    echo "  PASS: not disarmable by ${disarm} - secret-detector still blocks"
  else
    echo "  FAIL: ${disarm} disarmed secret-detector (exit ${disarm_rc}, expected 2)"
    failures=$((failures + 1))
  fi
done

# jq probe: every .sh hook parses its payload with jq, and without jq the parse
# yields an empty string and the hook takes its allow branch - the safety net
# off with no signal. stock macOS ships no jq. The launcher must say so.
jq_dir="$(mktemp -d)"
for tool in bash sed grep awk cat basename tr dirname date uname mktemp rm ps sleep kill; do
  tool_path="$(command -v "$tool" 2>/dev/null || true)"
  # command -v returns the bare name for a shell builtin (kill is a builtin on
  # Git Bash, with no binary anywhere), and ln on a non-path then fails and, under
  # set -e, takes the whole gate down. Only link real files.
  [ -n "$tool_path" ] && [ -f "$tool_path" ] && ln -sf "$tool_path" "$jq_dir/$tool"
done
jq_probe_ok=1
for hook_script in hooks/*.sh; do
  hook_name="$(basename "$hook_script" .sh)"
  [ "$hook_name" = "dispatch" ] && continue
  # Only hooks that actually parse with jq should be probed; the carve-out is
  # asserted separately below.
  grep -q 'jq ' "$hook_script" || continue
  set +e
  jq_err=$(PATH="$jq_dir" bash "$DISPATCH" "$hook_name" \
    < "$SECRET_FIXTURE_DIR/claude-write-secret-blocks.json" 2>&1 >/dev/null)
  jq_rc=$?
  set -e
  if [ "$jq_rc" -eq 0 ] && printf '%s' "$jq_err" | grep -q 'jq not found'; then
    continue
  fi
  echo "  FAIL: jq probe - ${hook_name} parses with jq but was not skipped with a"
  echo "        diagnostic on a jq-less PATH (exit $jq_rc: $jq_err). Without the"
  echo "        probe it takes its allow branch and the control is off in silence."
  jq_probe_ok=0
  failures=$((failures + 1))
done
rm -rf "$jq_dir"
if [ "$jq_probe_ok" -eq 1 ]; then
  echo "  PASS: jq probe - every jq-parsing hook is skipped with a visible diagnostic"
fi

# The probe must be per-hook, not blanket. post-compact-reminder reads no stdin
# and calls no jq (it is git plus a heredoc), so a blanket probe would replace a
# working hook with nothing on exactly the jq-less box it was written for.
jq_dir="$(mktemp -d)"
for tool in bash sed grep awk cat basename tr dirname date uname mktemp rm sleep kill git; do
  tool_path="$(command -v "$tool" 2>/dev/null || true)"
  # command -v returns the bare name for a shell builtin (kill is a builtin on
  # Git Bash, with no binary anywhere), and ln on a non-path then fails and, under
  # set -e, takes the whole gate down. Only link real files.
  [ -n "$tool_path" ] && [ -f "$tool_path" ] && ln -sf "$tool_path" "$jq_dir/$tool"
done
set +e
pcr_out=$(PATH="$jq_dir" bash "$DISPATCH" post-compact-reminder < /dev/null 2>/dev/null)
pcr_rc=$?
set -e
rm -rf "$jq_dir"
if [ "$pcr_rc" -eq 0 ] && printf '%s' "$pcr_out" | grep -q 'CRITICAL REMINDERS'; then
  echo "  PASS: jq probe - post-compact-reminder still runs on a jq-less PATH"
else
  echo "  FAIL: jq probe - post-compact-reminder was skipped without jq; it needs none"
  failures=$((failures + 1))
fi

fi

    ;;
esac

# --- 2. Sentinel symmetry -------------------------------------------------
# Status family: project-status, session-status, and the hook.
STATUS_SENTINEL_FILES=(
  "commands/project-status.md"
  "commands/session-status.md"
  "hooks/verify-completion.sh"
  "hooks/verify-completion.ps1"
)
# Explain family: explain-issue (and any future explain-* sibling), and the hook
# (both the Unix and Windows implementations must carry the sentinel).
EXPLAIN_SENTINEL_FILES=(
  "commands/explain-issue.md"
  "hooks/verify-completion.sh"
  "hooks/verify-completion.ps1"
)
# Grill family: the skill that emits the marker and the skill-scoped Stop hook
# that end-anchors on it (both implementations).
GRILL_SENTINEL_FILES=(
  "skills/grill-me/SKILL.md"
  "hooks/grill-guard.sh"
  "hooks/grill-guard.ps1"
)
# ms-grill family: the skill orchestrator prose, the static
# interview protocol that governs the marker, and the skill-scoped Stop hook
# that end-anchors on it (both implementations).
MS_GRILL_SENTINEL_FILES=(
  "skills/skill/SKILL.md"
  "skills/skill/references/interview-protocol.md"
  "hooks/ms-grill-guard.sh"
  "hooks/ms-grill-guard.ps1"
)

PROVE_SENTINEL_FILES=(
  "skills/prove-it/SKILL.md"
  "hooks/prove-it-guard.sh"
  "hooks/prove-it-guard.ps1"
)

check_sentinel() {
  local sentinel="$1"; shift
  local family="$1"; shift
  local files=("$@")
  for f in "${files[@]}"; do
    if [ ! -f "$f" ]; then
      echo "  FAIL: $family sentinel symmetry – file missing: $f"
      failures=$((failures + 1))
      continue
    fi
    if ! grep -qF "$sentinel" "$f"; then
      echo "  FAIL: $family sentinel '$sentinel' not found in $f"
      failures=$((failures + 1))
      continue
    fi
    echo "  PASS: $family sentinel present in $f"
  done
}

check_sentinel "$STATUS_SENTINEL" "status"  "${STATUS_SENTINEL_FILES[@]}"
check_sentinel "$EXPLAIN_SENTINEL" "explain" "${EXPLAIN_SENTINEL_FILES[@]}"
check_sentinel "$GRILL_SENTINEL" "grill" "${GRILL_SENTINEL_FILES[@]}"
check_sentinel "$MS_GRILL_SENTINEL" "ms-grill" "${MS_GRILL_SENTINEL_FILES[@]}"
check_sentinel "$PROVE_SENTINEL" "prove-it" "${PROVE_SENTINEL_FILES[@]}"

# --- 3. Guard-drift check -------------------------------------------------
# ms-grill-guard.sh is a copy of grill-guard.sh differing only in header
# comments, the sentinel literal, and the block-reason JSON. Any other
# difference means a machinery fix landed in one family only.
normalize_guard() {
  grep -v '^#' "$1" | grep -v '"decision":"block"' | sed 's/erfana:ms-grill-open/erfana:grill-open/'
}
guard_drift_ok=1
if ! diff <(normalize_guard "hooks/grill-guard.ps1") \
          <(normalize_guard "hooks/ms-grill-guard.ps1") >/dev/null; then
  echo "  FAIL: guard drift - grill-guard.ps1 and ms-grill-guard.ps1 differ beyond"
  echo "        sentinel/reason/header. The .ps1 pair is what runs on Windows, and"
  echo "        it was outside this check entirely."
  failures=$((failures + 1))
  guard_drift_ok=0
fi
if diff <(normalize_guard "hooks/grill-guard.sh") \
        <(normalize_guard "hooks/ms-grill-guard.sh") >/dev/null && [ "$guard_drift_ok" -eq 1 ]; then
  echo "  PASS: guard machinery identical across both .sh and both .ps1 siblings"
else
  echo "  FAIL: guard drift - grill-guard.sh and ms-grill-guard.sh differ beyond sentinel/reason/header"
  failures=$((failures + 1))
fi

SENTINEL_CHECK_COUNT=$((${#STATUS_SENTINEL_FILES[@]} + ${#EXPLAIN_SENTINEL_FILES[@]} + ${#GRILL_SENTINEL_FILES[@]} + ${#MS_GRILL_SENTINEL_FILES[@]} + ${#PROVE_SENTINEL_FILES[@]}))
FIXTURE_COUNT=$((${#CASES[@]} + ${#GRILL_CASES[@]} + ${#MS_GRILL_CASES[@]} + ${#PROVE_CASES[@]} + ${#SECRET_CASES[@]} + ${#BASH_SAFETY_CASES[@]} + ${#LOCK_CASES[@]} + ${#LOCK_SHELL_CASES[@]}))

if [ $failures -ne 0 ]; then
  echo "  FAIL: $failures failure(s) total"
  exit 1
fi
echo "  PASS: $FIXTURE_COUNT fixture(s) + $SENTINEL_CHECK_COUNT sentinel symmetry check(s)"
