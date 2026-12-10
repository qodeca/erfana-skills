#!/usr/bin/env bash
# SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
# SPDX-License-Identifier: GPL-3.0-only
# qwen-live-smoke.sh - run erfana inside a real Qwen Code session, against the
# maintainer's own model provider, and check three things the loader test
# (qwen-smoke.sh) cannot see:
#
#   P1  a shipped agent starts and finishes on a non-Claude provider
#       (a `model:` pin used to fail here with "400 ... you passed opus")
#   P4  agents register under the bare name: `code-reviewer` starts and
#       `erfana:code-reviewer` is refused
#   P6  a command with no placeholder receives its arguments
#   P7  a skill receives its arguments
#
#   bash scripts/qwen-live-smoke.sh                          # opt-in; needs qwen and credentials
#   ERFANA_QWEN_VERSION=0.29.8 bash scripts/qwen-live-smoke.sh   # another installed version
#
# Run it only on a branch you have reviewed: the session runs in yolo mode
# with your provider key in its HOME, and loads this tree's agents and commands.
#
# OPT-IN AND NEVER IN CI. It spends model tokens and needs the maintainer's
# provider settings. It copies ~/.qwen/settings.json and ~/.qwen/.env into a
# throwaway HOME and deletes that HOME on exit, including on Ctrl-C, so the
# copied key does not outlive the run. It never prints either file.
#
# What a pass proves: on this provider, on this Qwen version, these three
# paths work. It does not prove every skill behaves well on every model.

set -euo pipefail

cd "$(dirname "$0")/.."
REPO_ROOT="$PWD"

command -v qwen >/dev/null 2>&1 || { echo "SKIP: qwen is not on PATH"; exit 0; }
REAL_QWEN="${HOME}/.qwen"
[ -f "$REAL_QWEN/settings.json" ] || { echo "SKIP: no $REAL_QWEN/settings.json (no provider configured)"; exit 0; }

# Pin the Qwen version while the real HOME is visible: the throwaway HOME
# hides Qwen's self-updates, and the launcher would fall back to the older npm
# base package. ERFANA_QWEN_VERSION picks a version; by default the run uses
# the tested version when it is installed, else the one the maintainer runs.
# See scripts/_lib/qwen_pin.py.
TESTED_VERSION="$(python3 -c "
import sys
sys.path.insert(0, 'scripts')
from _lib.host_matrix import qwen
print(qwen()['tested_version'])
")"
PIN_LINE="$(python3 scripts/_lib/qwen_pin.py "${ERFANA_QWEN_VERSION:-$TESTED_VERSION}" 2>/dev/null \
  || { [ -z "${ERFANA_QWEN_VERSION:-}" ] && python3 scripts/_lib/qwen_pin.py; } || true)"
if [ -n "$PIN_LINE" ]; then
  export QWEN_CODE_MANAGED_NPM_PIN="$(printf '%s' "$PIN_LINE" | cut -f1)"
elif [ -n "${ERFANA_QWEN_VERSION:-}" ]; then
  echo "  FAIL: ERFANA_QWEN_VERSION=$ERFANA_QWEN_VERSION is not installed under ~/.qwen/updates/npm"
  exit 1
fi

TMPHOME="$(mktemp -d "${TMPDIR:-/tmp}/erfana-qwen-live.XXXXXX")"
cleanup() { rm -rf "$TMPHOME"; }
trap cleanup EXIT
trap 'cleanup; exit 130' INT TERM

mkdir -p "$TMPHOME/.qwen" "$TMPHOME/work"
cp "$REAL_QWEN/settings.json" "$TMPHOME/.qwen/settings.json"
[ -f "$REAL_QWEN/.env" ] && cp "$REAL_QWEN/.env" "$TMPHOME/.qwen/.env"
chmod 600 "$TMPHOME/.qwen/"* 2>/dev/null || true

export HOME="$TMPHOME"
export XDG_CONFIG_HOME="$TMPHOME/.config"
export QWEN_CODE_SUPPRESS_YOLO_WARNING=1

# Run with a hard time limit. macOS has no `timeout`; perl's alarm is portable.
run_limited() { local secs="$1"; shift; perl -e 'alarm shift; exec @ARGV' "$secs" "$@"; }

fails=0
pass() { echo "  PASS: $*"; }
# Model output is echoed only through this mask, so a key the model printed
# never lands in the terminal or a log in full.
mask() { sed -E 's/([A-Za-z0-9_-]{4})[A-Za-z0-9_-]{16,}/\1.../g'; }
fail() { echo "  FAIL: $*" | mask; fails=$((fails + 1)); }

if ! printf '\n' | qwen extensions install "$REPO_ROOT" --consent --scope user > "$TMPHOME/install.log" 2>&1; then
  echo "  FAIL: install from the working tree failed:"
  sed 's/^/    /' "$TMPHOME/install.log"
  exit 1
fi
pass "installed the working tree into a throwaway profile running qwen $(qwen --version 2>/dev/null)"

printf 'def divide(a, b):\n    return a / b\n' > "$TMPHOME/work/calc.py"

ask() {  # ask <seconds> <prompt> -> prints the session's text output
  ( cd "$TMPHOME/work" && run_limited "$1" qwen --approval-mode yolo -o text "$2" 2>&1 ) || true
}

P1='Use the agent tool (load it with tool_search if it is deferred) to start the subagent named exactly "code-reviewer" in the foreground, with the task: "Review calc.py in the current folder. Reply in under 60 words." Then print one line: AGENT_RESULT: followed by OK if the subagent completed, or ERROR plus the exact error text if it failed.'
P4='Use the agent tool (load it with tool_search if it is deferred) with the subagent name exactly "erfana:finding-verifier" and the task "Reply OK". Print one line: PREFIXED: OK if it ran, or PREFIXED: ERROR plus the exact error text.'

out1="$(ask 400 "$P1")"
if grep -q 'AGENT_RESULT: OK' <<<"$out1"; then
  pass "P1 code-reviewer started and finished on this provider"
else
  fail "P1 code-reviewer did not finish: $(grep -m1 -E 'AGENT_RESULT|400|error' <<<"$out1" || echo 'no result line')"
fi

out4="$(ask 300 "$P4")"
if grep -qE 'PREFIXED: ERROR.*not found' <<<"$out4"; then
  pass "P4 the prefixed agent name is refused, so commands must use the name the host lists"
elif grep -q 'PREFIXED: OK' <<<"$out4"; then
  fail "P4 the prefixed name now works on Qwen; review the agent-naming rule in docs/hosts.md"
else
  fail "P4 no clear result: $(grep -m1 PREFIXED <<<"$out4" || echo 'no result line')"
fi

# P6 needs a command that echoes its arguments. A throwaway user command does
# that without shipping a test command in the plugin. It has no placeholder,
# like erfana's own commands since v10.6.0: Qwen must append the invocation.
mkdir -p "$TMPHOME/.qwen/commands"
printf -- '---\ndescription: echo test\n---\nThe host adds the arguments after the end of this text. Print exactly one line: GOT: followed by those arguments without the command name.\n' > "$TMPHOME/.qwen/commands/echo-args.md"
out6="$(ask 200 '/echo-args hello world 42')"
if grep -q 'GOT: hello world 42' <<<"$out6"; then
  pass "P6 a command received its arguments"
else
  fail "P6 arguments did not arrive: $(grep -m1 GOT <<<"$out6" || echo 'no result line')"
fi

# P7: the same for a skill (erfana:humanize reads its material this way).
mkdir -p "$TMPHOME/.qwen/skills/echo-skill"
printf -- '---\nname: echo-skill\ndescription: echo test skill\n---\nPrint exactly one line: GOT: followed by the arguments this skill was given, or GOT: NONE if you see none.\n' > "$TMPHOME/.qwen/skills/echo-skill/SKILL.md"
out7="$(ask 200 '/echo-skill hello world 42')"
if grep -q 'GOT: hello world 42' <<<"$out7"; then
  pass "P7 a skill received its arguments"
else
  fail "P7 skill arguments did not arrive"
fi

if [ "$fails" -eq 0 ]; then
  echo "ALL QWEN LIVE CHECKS PASSED (qwen $(qwen --version 2>/dev/null))"
else
  echo "QWEN LIVE CHECKS FAILED: $fails"
  exit 1
fi
