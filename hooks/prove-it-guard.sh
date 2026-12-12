#!/usr/bin/env bash
# SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
# SPDX-License-Identifier: GPL-3.0-only
# Summary: Keeps an erfana:prove-it check from ending once without a filled-in proof table.
# Plugin-root Stop hook backing erfana:prove-it. Registered in
# hooks/hooks.json, so it evaluates EVERY stop in every session; the session
# log is what scopes it. Both hosts pass transcript_path and both write
# "Base directory for this skill: <dir>/prove-it" into that log when the skill
# loads. No such line, or no readable log: stay silent.
#
# While the skill is active it blocks ONE stop when the last message has no
# report marker, no proof table, or a table row with an empty cell. A bare
# "verified" or "tests pass" counts as empty: verify-completion.sh accepts the
# bare word, so this guard must not. It checks that the table is filled in. It
# cannot check that the table is true.
#
# It is a nudge, not a lock. stop_hook_active ends the retry, the block reason
# carries a tag that is found in the log afterwards, and a delivered report
# ends the active state until the skill is started again. A running background
# agent (the separate reviewer) also lets the turn end.
#
# Stop-hook protocol: exit 0 always; a block is signalled via stdout JSON.

set -euo pipefail

# An internal failure must not look like a decision: awk exits 2 on an error,
# and both hosts read exit 2 as a block. Any error ends in a silent pass.
trap 'exit 0' ERR
set -E

INPUT=$(cat)

STOP_HOOK_ACTIVE=$(printf '%s' "$INPUT" | jq -r '.stop_hook_active // false' 2>/dev/null || echo "false")
if [ "$STOP_HOOK_ACTIVE" = "true" ]; then
  exit 0
fi

TRANSCRIPT=$(printf '%s' "$INPUT" | jq -r '.transcript_path // empty' 2>/dev/null || true)
if [ -z "$TRANSCRIPT" ] || [ ! -r "$TRANSCRIPT" ]; then
  exit 0
fi

# States after the last start of the skill: active, reported, or nudged. The
# quote before "Base directory" is a real JSON quote only in the host's own
# skill record; text that merely quotes the line has it escaped. Claude Code
# also logs request copies (api-request-blob), which repeat old messages.
STATE=$({ LC_ALL=C grep -F 'prove-it' "$TRANSCRIPT" || true; } | LC_ALL=C awk '
  /"type":"api-request-blob"/ { next }
  /"(text|output|content)":"Base directory for this skill: [^"]*[\/\\]prove-it\\n/ && /erfana:prove-it/ { s = "active"; next }
  s == "" { next }
  /erfana:prove-it-guard/ { s = "nudged"; next }
  s == "active" && /erfana:prove-it-report/ && /"(role|type)":"(assistant|model)"/ { s = "reported" }
  END { print s }
')
case "$STATE" in
  active|reported) ;;
  *) exit 0 ;;
esac

LAST_MSG=$(printf '%s' "$INPUT" | jq -r '.last_assistant_message // empty' 2>/dev/null || true)

# Strip balanced fenced code blocks, then replace inline code spans by a word:
# a quoted marker is not a report, and a command in a cell may hold a pipe. An
# unclosed fence falls back to the raw body (mirrors grill-guard.sh).
FENCE_COUNT=$(printf '%s\n' "$LAST_MSG" | grep -cE '^ ?[ ]?[ ]?(```|~~~)' || true)
if [ $((FENCE_COUNT % 2)) -ne 0 ]; then
  SCRUBBED="$LAST_MSG"
else
  SCRUBBED=$(printf '%s\n' "$LAST_MSG" | awk '
    /^ ?[ ]?[ ]?(```|~~~)/ { in_fence = 1 - in_fence; next }
    in_fence == 1 { next }
    { print }
  ')
fi
SCRUBBED=$(printf '%s\n' "$SCRUBBED" | sed -e 's/`[^`]*`/CODE/g' -e 's/\\|/ /g')

HAS_MARKER=no
if printf '%s\n' "$SCRUBBED" | grep -qF '<!-- erfana:prove-it-report -->'; then
  HAS_MARKER=yes
fi

# The report was delivered in an earlier message: later turns are ordinary.
if [ "$STATE" = "reported" ] && [ "$HAS_MARKER" = "no" ]; then
  exit 0
fi

# ok | missing | empty. A proof table is any table whose header names
# requirement, status, and proof; every one of them must be filled in.
TABLE=$(printf '%s\n' "$SCRUBBED" | awk '
  function trim(x) { gsub(/^[ \t\r*_]+|[ \t\r*_]+$/, "", x); return x }
  function blank(x) {
    x = tolower(trim(x))
    gsub(/[.!]+$/, "", x)
    return x == "" || x ~ /^(-+|–|—|[?]+|…|n\/a|none|tbd|todo|pending)$/
  }
  function bare(x) {
    x = tolower(trim(x))
    gsub(/[.!]+$/, "", x)
    return x ~ /^(✓|✔|✅|yes|ok|okay|done|pass|passes|passed|proven|verified|checked|confirmed|tested|complete|completed|correct|(all )?tests? (pass|passes|passed)|works|it works|looks good)$/
  }
  !/^[ \t]*\|/ { in_table = 0; next }
  {
    line = $0
    sub(/^[ \t]*\|/, "", line); sub(/\|[ \t\r]*$/, "", line)
    n = split(line, c, "|")
    if (!in_table) {
      r = s = p = 0
      for (i = 1; i <= n; i++) {
        h = tolower(trim(c[i]))
        if (h ~ /^requirement/) r = i
        if (h ~ /^status/) s = i
        if (h ~ /^proof/) p = i
      }
      in_table = 1; proof = (r && s && p); width = n; sep = 0
      next
    }
    if (!proof) next
    if (!sep) { sep = 1; if (line ~ /^[ \t:|-]+$/) next }
    rows++
    st = tolower(trim(c[s]))
    if (n < width || blank(c[r]) || blank(c[p]) || bare(c[p]) || st !~ /^(not proven|needs the owner|proven)$/) bad++
  }
  END { print (rows == 0 ? "missing" : (bad ? "empty" : "ok")) }
')

if [ "$HAS_MARKER" = "yes" ] && [ "$TABLE" = "ok" ]; then
  exit 0
fi

# The separate reviewer may still be running in the background; the host wakes
# the session when it ends.
RUNNING=$(printf '%s' "$INPUT" | jq -r '[.background_tasks[]? | select((.status // "running") == "running" and ((.type // "") | test("agent"; "i")))] | length' 2>/dev/null || echo 0)
if [ "$HAS_MARKER" = "no" ] && [ "${RUNNING:-0}" != "0" ]; then
  exit 0
fi

if [ "$HAS_MARKER" = "yes" ] && [ "$TABLE" = "empty" ]; then
  cat <<'JSON'
{"decision":"block","reason":"[erfana:prove-it-guard] The proof table has a row that is not filled in. Each row needs a requirement, a status (not proven, needs the owner, or proven), and a proof: what was run or read and what it showed. A bare word such as verified is not a proof. Fill each such row from a check you really made, or set it to not proven and say what would settle it. Then send the whole report again."}
JSON
  exit 0
fi

cat <<'JSON'
{"decision":"block","reason":"[erfana:prove-it-guard] erfana:prove-it is active and this message has no finished report. Finish the check and send the report from section 4 of the skill: the proof table with the columns Requirement, Status, and Proof, a row for every requirement, and the report marker. List what you could not check as not proven. If you are waiting for the user, or the user ended the check, say so in one line and stop again."}
JSON
exit 0
