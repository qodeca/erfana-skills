#!/usr/bin/env bash
# SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
# SPDX-License-Identifier: GPL-3.0-only
# Summary: When Claude says work is done but nothing has run since its last file change, asks it once to run the check that proves it.
# Stop hook: nudge the agent back to verification when it claims success
# without having checked its work.
#
# The success-claim phrases below are the TRIGGER only. Whether the claim is
# backed is read from the session log, as prove-it-guard does: after the last
# file edit, some tool or shell result must follow - a test run, a build, a
# script, an agent, a browser check. Reading or searching files does not count,
# and neither do the words the agent wrote about its checks. When the log is
# missing or cannot be read, the hook falls back to the older test: a phrase
# that cites evidence ("tests pass", "exit 0", "ALL GATES PASSED") lets the
# stop through.
#
# Returns exit 0 with `{"decision":"block"}` to ask the agent to keep
# working (Stop hook protocol). Hard exit 2 is reserved for PreToolUse.
# One nudge per edit: stop_hook_active ends the retry, and the block reason
# carries a tag that is found in the log afterwards.
#
# Code blocks and quoted lines are stripped before the claim regexes run, so
# quoted test output ("expected: tests pass") does not register as the agent's
# own claim.

set -euo pipefail

# An internal failure must not look like a decision: awk exits 2 on an error,
# and both hosts read exit 2 as a block. Any error ends in a silent pass.
trap 'exit 0' ERR
set -E

INPUT=$(cat)

STOP_HOOK_ACTIVE=$(echo "$INPUT" | jq -r '.stop_hook_active // false' 2>/dev/null || echo "false")
if [ "$STOP_HOOK_ACTIVE" = "true" ]; then
  exit 0
fi

LAST_MSG=$(echo "$INPUT" | jq -r '.last_assistant_message // empty' 2>/dev/null || true)

if [ -z "$LAST_MSG" ]; then
  exit 0
fi

# Strip fenced code blocks and indented blockquotes before matching, so
# quoted test output ("expected: tests pass") does not register as the
# agent's own claim. If the message has an odd number of opening fences
# (an unclosed code block), the AWK strip would silently swallow everything
# after the unclosed fence – including success claims. In that case fall
# back to the raw body so the heuristics still see the full text.
FENCE_COUNT=$(printf '%s\n' "$LAST_MSG" | grep -c '^```' || true)
if [ $((FENCE_COUNT % 2)) -ne 0 ]; then
  SCRUBBED="$LAST_MSG"
else
  SCRUBBED=$(echo "$LAST_MSG" | awk '
    BEGIN { in_fence = 0 }
    /^```/ { in_fence = 1 - in_fence; next }
    in_fence == 1 { next }
    /^>/ { next }
    { print }
  ')
fi

# Allowlist: two slash-command families emit a unique sentinel comment at the
# end of their output template, and the hook treats those messages as
# structured reports rather than generic completion claims:
#
#   - `*-status` family (project-status, session-status) → erfana:status-template
#   - `explain-*` family (explain-issue, future explain-pr) → erfana:explain-template
#
# Both sentinels are invisible in rendered markdown but visible to the hook;
# the literal strings must match exactly in every command file and this hook
# (Gate 16 enforces symmetry across all three command files plus this hook
# to prevent silent drift).
if echo "$SCRUBBED" | grep -qF '<!-- erfana:status-template -->'; then
  exit 0
fi
if echo "$SCRUBBED" | grep -qF '<!-- erfana:explain-template -->'; then
  exit 0
fi

HAS_SUCCESS_CLAIM=false
HAS_VERIFICATION=false

# --- Success-claim phrases (expanded for false-negative coverage) ---
if echo "$SCRUBBED" | grep -qiE '(all (tests|checks) pass|successfully (implemented|completed|fixed)|everything works|the (fix|change|implementation) is (done|complete)|ready (to commit|to ship|for review|for merge|for production))'; then
  HAS_SUCCESS_CLAIM=true
fi
if echo "$SCRUBBED" | grep -qiE '\b(all|we'"'"'?re|that'"'"'?s)\s+done\b'; then
  HAS_SUCCESS_CLAIM=true
fi
if echo "$SCRUBBED" | grep -qiE '\blooks?\s+good\b|\bLGTM\b'; then
  HAS_SUCCESS_CLAIM=true
fi
if echo "$SCRUBBED" | grep -qiE '\bworks?\s+as\s+(expected|intended)\b'; then
  HAS_SUCCESS_CLAIM=true
fi
if echo "$SCRUBBED" | grep -qiE '\bshould\s+(work|be\s+working)\b'; then
  HAS_SUCCESS_CLAIM=true
fi
if echo "$SCRUBBED" | grep -qiE '\b(implementation|feature|migration|refactor)\s+(is\s+)?complete\b'; then
  HAS_SUCCESS_CLAIM=true
fi
if echo "$SCRUBBED" | grep -qiE '\bno\s+(issues|errors|problems)\b'; then
  HAS_SUCCESS_CLAIM=true
fi
if echo "$SCRUBBED" | grep -qiE '\b(task|objective)\s+(accomplished|met|achieved)\b'; then
  HAS_SUCCESS_CLAIM=true
fi

if [ "$HAS_SUCCESS_CLAIM" = "false" ]; then
  exit 0
fi

# --- Session-log test: did anything run after the last file edit? ---
# Emits one event per line, in log order: "call <id> <name>", "result <id>",
# or "nudge" (this hook's own earlier block reason, as the host logged it).
# Claude Code logs tool_use / tool_result blocks in message.content; Qwen Code
# logs functionCall / functionResponse parts in message.parts. Request copies
# (api-request-blob) and sub-agent side chains repeat or belong elsewhere.
TRANSCRIPT=$(printf '%s' "$INPUT" | jq -r '.transcript_path // empty' 2>/dev/null || true)
LOG_STATE=""
if [ -n "$TRANSCRIPT" ] && [ -r "$TRANSCRIPT" ] && [ -f "$TRANSCRIPT" ]; then
  # Only the last 16 MB: a long session's log runs to gigabytes, and the hook has
  # five seconds. An edit older than that window is not seen, so the test then
  # asks for any check inside the window.
  LOG_STATE=$({ tail -c 16000000 "$TRANSCRIPT" | LC_ALL=C grep -F -e '"tool_use"' -e '"tool_result"' -e '"functionCall"' -e '"functionResponse"' -e 'erfana:verify-completion' || true; } | jq -R -r '
    . as $raw | (fromjson? // empty) | select(type == "object")
    | select(.type != "api-request-blob" and (.isSidechain // false) != true)
    | . as $d
    | if ($raw | contains("[erfana:verify-completion]")) and (($d.message.role // $d.type) | tostring | test("^(assistant|model)$") | not)
      then "nudge" else empty end,
      ( (($d.message.content? // []) | if type == "array" then .[] else empty end),
        (($d.message.parts? // []) | if type == "array" then .[] else empty end)
        | if type != "object" then empty
          elif .type == "tool_use" then "call \(.id // "-") \(.name // "-")"
          elif .type == "tool_result" then "result \(.tool_use_id // "-")"
          elif .functionCall then
            (.functionCall as $f | if $f.name == "tool_call" and ($f.args.name? // null) != null
              then "call \($f.id // "-") \($f.args.name)" else "call \($f.id // "-") \($f.name // "-")" end)
          elif .functionResponse then "result \(.functionResponse.id // "-")"
          else empty end )
  ' 2>/dev/null | LC_ALL=C awk '
    function is_edit(n) { return n ~ /^(Write|Edit|MultiEdit|NotebookEdit|write_file|edit|replace|notebook_edit)$/ }
    # Tools whose result proves nothing about the change: reading, searching,
    # and bookkeeping. Every other tool - a shell, an agent, an MCP tool - counts.
    function is_quiet(n) { return is_edit(n) || n ~ /^(Read|Grep|Glob|LS|read_file|read_many_files|grep_search|glob|list_directory|TodoWrite|todo_write|TaskCreate|TaskUpdate|TaskList|TaskGet|ToolSearch|AskUserQuestion|ask_user_question|ExitPlanMode|exit_plan_mode|EnterPlanMode|Skill|skill|save_memory)$/ }
    BEGIN { n = 0; last_edit = 0; checked = 0; nudged = 0 }
    # A session that changed no file has nothing to verify.
    $1 == "call" { n++; name[$2] = $3; seq[$2] = n; if (is_edit($3)) { last_edit = n; checked = 0; nudged = 0 }; next }
    $1 == "result" { if (($2 in seq) && seq[$2] > last_edit && !is_quiet(name[$2])) checked = 1; next }
    $1 == "nudge" { nudged = 1; next }
    END { print (last_edit == 0 ? "noedit" : (checked ? "checked" : (nudged ? "nudged" : "unchecked"))) }
  ') || LOG_STATE=""
fi

case "$LOG_STATE" in
  checked|nudged|noedit)
    exit 0
    ;;
  unchecked)
    cat <<'JSON'
{"decision":"block","reason":"[erfana:verify-completion] This message says the work is done, but the session log shows no check run since the last file change - no test, build, script, or other tool result after it. Run the check that proves the claim and report what it showed, or say plainly which part is not verified. This reminder is sent once."}
JSON
    exit 0
    ;;
esac

# --- Fallback when the log cannot be read: the older phrase test ---
# Word boundary on \bverified\b prevents "unverified" / "unverifiable" / etc.
# from falsely satisfying the verification check.
if echo "$SCRUBBED" | grep -qiE '(test.*pass|lint.*pass|typecheck.*pass|\bverified\b|ran.*test|screenshot|confirmed.*works|output shows|gates? \d+(-\d+)? pass|gates? pass)'; then
  HAS_VERIFICATION=true
fi
if echo "$SCRUBBED" | grep -qiE '\bexit\s+code\s+0\b|\bexit\s+0\b'; then
  HAS_VERIFICATION=true
fi
if echo "$SCRUBBED" | grep -qiE '\b(playwright|vitest|jest|pytest|rspec|mocha|cypress|deno test|cargo test|go test)\b.*\b(pass|green|ok)\b'; then
  HAS_VERIFICATION=true
fi
if echo "$SCRUBBED" | grep -qiE '\bclaude\s+plugin\s+validate\b.*\b(pass|valid|success)\b'; then
  HAS_VERIFICATION=true
fi
if echo "$SCRUBBED" | grep -qiE '\brun-all-gates\.sh\b|\bALL\s+GATES\s+PASSED\b'; then
  HAS_VERIFICATION=true
fi

if [ "$HAS_VERIFICATION" = "false" ]; then
  cat <<'JSON'
{"decision":"block","reason":"Success claim without verification evidence. Per project conventions, never assert completion without citing executed tests, lint, typecheck, screenshots, gate output, exit code, or comparable proof. Run the verification commands and quote their result before stopping."}
JSON
  exit 0
fi

exit 0
