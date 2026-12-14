#!/usr/bin/env bash
# SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
# SPDX-License-Identifier: GPL-3.0-only
# Summary: While a finish-line lock is set in .local/<skill>.lock, refuses file writes and common shell writes to the locked tests and checks.
# PreToolUse hook: phase 2 of the finish-line lock (the recipe is in
# skills/draft-goal/references/condition-patterns.md). A worker under pressure
# to make a check pass sometimes changes the check instead of the work. The
# recipe makes that visible at the end; this hook refuses it at the moment of
# the write.
#
# Scope: the hook does nothing unless the project has a lock file,
# .local/<skill>.lock, at its root (the git top level, else the payload's cwd).
# Each line of a lock file is one path, relative to the root or absolute; a
# line ending in / locks everything below that folder; blank lines and lines
# starting with # are skipped. The lock files themselves are locked against
# changes too, but may be deleted: removing the lock is how a workflow
# releases it, and that shows in the transcript.
#
# Two kinds of payload:
#   - a file tool (Write, Edit, MultiEdit, NotebookEdit; Qwen write_file,
#     edit, notebook_edit): the target path is checked;
#   - a shell command (Bash; Qwen run_shell_command), when bash-safety hands
#     it over: the targets of redirects, tee, sed -i / perl -i, cp, mv,
#     install, ln, rsync, dd of=, truncate, rm, and git checkout / restore /
#     rm / mv are checked.
# A target matches a locked path by its resolved location (symlinks and ..
# followed, letter case ignored), by inode for an existing file (hard links),
# and - for a relative shell target, whose working folder may have changed
# with cd - by trailing path components.
#
# What it cannot see: writes made from inside a program (python -c, node -e,
# a script file, a test runner), patch and git apply, archive extraction,
# variables it cannot resolve, and anything the host runs without a hook.
# The recipe's final fingerprint check still catches those.
#
# Exit 2 blocks (both hosts); exit 0 allows. Every block message is a literal:
# a path is never echoed, because Qwen parses exit-2 stderr as JSON.

set -euo pipefail

# An internal failure must not look like a decision: only the explicit block
# below exits 2.
trap 'exit 0' ERR
set -E

INPUT=$(cat)
TOOL=$(printf '%s' "$INPUT" | jq -r '.tool_name // empty' 2>/dev/null || true)
CWD=$(printf '%s' "$INPUT" | jq -r '.cwd // empty' 2>/dev/null || true)
[ -n "$CWD" ] && [ -d "$CWD" ] || CWD=$(pwd)

ROOT=$(git -C "$CWD" rev-parse --show-toplevel 2>/dev/null || true)
[ -n "$ROOT" ] || ROOT=$CWD

LOCK_FILES=()
for f in "$ROOT"/.local/*.lock; do
  [ -f "$f" ] && LOCK_FILES+=("$f")
done
[ "${#LOCK_FILES[@]}" -gt 0 ] || exit 0

lower() { printf '%s' "$1" | tr '[:upper:]' '[:lower:]'; }

# Lexical clean-up of an absolute path: //, ., and .. removed.
lexnorm() {
  local p=$1 out="" c
  local IFS=/
  for c in $p; do
    case $c in
      ''|.) ;;
      ..) out=${out%/*} ;;
      *) out="$out/$c" ;;
    esac
  done
  printf '%s' "${out:-/}"
}

# Where a path really points: made absolute from $2, cleaned, the final
# component's symlinks followed, and the nearest existing folder resolved
# physically (so /tmp and /private/tmp agree).
canon() {
  local p=$1 base=$2 i=0 t head tail=""
  case $p in /*) ;; *) p="$base/$p" ;; esac
  p=$(lexnorm "$p")
  while [ -L "$p" ] && [ $i -lt 8 ]; do
    i=$((i + 1))
    t=$(readlink "$p" 2>/dev/null || true)
    [ -n "$t" ] || break
    case $t in /*) p=$(lexnorm "$t") ;; *) p=$(lexnorm "${p%/*}/$t") ;; esac
  done
  head=$p
  while [ "$head" != "/" ] && [ ! -d "$head" ]; do
    tail="/${head##*/}$tail"
    head=${head%/*}
    [ -n "$head" ] || head=/
  done
  head=$(cd "$head" 2>/dev/null && pwd -P || printf '%s' "$head")
  [ "$head" = "/" ] && head=""
  printf '%s' "$head$tail"
}

inode() {
  [ -f "$1" ] || return 0
  stat -c '%d:%i' "$1" 2>/dev/null || stat -f '%d:%i' "$1" 2>/dev/null || true
}

# Locked entries: canonical path (lower case), folder flag, inode, lock-file flag.
L_PATH=(); L_DIR=(); L_INO=(); L_REL=(); L_LOCKFILE=()
add_locked() { # $1 = entry as written, $2 = 1 for a lock file
  local e=$1 c dir=0
  case $e in */) dir=1; e=${e%/} ;; esac
  c=$(canon "$e" "$ROOT")
  [ -d "$c" ] && dir=1
  L_PATH+=("$(lower "$c")"); L_DIR+=("$dir"); L_INO+=("$(inode "$c")"); L_LOCKFILE+=("$2")
  L_REL+=("$(lower "${e#./}")")
}
for f in "${LOCK_FILES[@]}"; do
  add_locked "$f" 1
  while IFS= read -r line || [ -n "$line" ]; do
    line=${line%$'\r'}
    line=${line#"${line%%[![:space:]]*}"}
    line=${line%"${line##*[![:space:]]}"}
    case $line in ''|'#'*) continue ;; esac
    add_locked "$line" 0
  done < "$f"
done

block() {
  echo "BLOCKED: finish-line-guard: this path is under a finish-line lock (.local/<skill>.lock). Do not change a locked test or check to make it pass. Change the work instead, or stop and tell the owner which locked check is wrong and why." >&2
  exit 2
}

# check TARGET BASE MODE: MODE is write (the path itself is changed) or remove
# (the path, or anything below it, goes away). Returns 0 when locked.
is_locked() {
  local raw=$1 base=$2 mode=$3 c lc ino i rel stripped
  [ -n "$raw" ] || return 1
  c=$(canon "$raw" "$base"); lc=$(lower "$c"); ino=$(inode "$c")
  stripped=$(lower "$raw")
  while :; do
    case $stripped in
      ./*) stripped=${stripped#./} ;;
      ../*) stripped=${stripped#../} ;;
      '$'*/*) stripped=${stripped#*/} ;;
      *) break ;;
    esac
  done
  stripped=${stripped%/}
  for i in "${!L_PATH[@]}"; do
    if [ "${L_LOCKFILE[$i]}" = 1 ] && [ "$mode" = remove ]; then continue; fi
    [ "$lc" = "${L_PATH[$i]}" ] && return 0
    [ "${L_DIR[$i]}" = 1 ] && case $lc in "${L_PATH[$i]}"/*) return 0 ;; esac
    [ "$mode" = remove ] && case ${L_PATH[$i]} in "$lc"/*) return 0 ;; esac
    [ -n "$ino" ] && [ "$ino" = "${L_INO[$i]}" ] && return 0
    # Shell targets only: a relative name may be read from another folder.
    if [ "$4" = shell ] && [ -n "$stripped" ]; then
      case $raw in /*|'~'*) continue ;; esac
      rel=${L_REL[$i]}
      [ "$rel" = "$stripped" ] && return 0
      case $rel in */"$stripped") return 0 ;; esac
      # A glob in the target: match it against the locked path.
      case $stripped in *[*?[]*)
        # shellcheck disable=SC2053
        [[ $rel == $stripped || $rel == */$stripped ]] && return 0 ;;
      esac
    fi
  done
  return 1
}

case "$TOOL" in
  Write|Edit|MultiEdit|NotebookEdit|write_file|edit|replace|notebook_edit|WriteFile|EditTool)
    TARGET=$(printf '%s' "$INPUT" | jq -r '.tool_input | (.file_path // .notebook_path // .absolute_path // .path // empty)' 2>/dev/null || true)
    if is_locked "$TARGET" "$CWD" write file; then block; fi
    exit 0
    ;;
  Bash|run_shell_command|Shell|ShellTool)
    ;;
  *)
    exit 0
    ;;
esac

CMD=$(printf '%s' "$INPUT" | jq -r '.tool_input.command // empty' 2>/dev/null || true)
[ -n "$CMD" ] || exit 0
DIR_ARG=$(printf '%s' "$INPUT" | jq -r '.tool_input.directory // empty' 2>/dev/null || true)
BASE=$CWD
if [ -n "$DIR_ARG" ]; then
  case $DIR_ARG in /*) BASE=$DIR_ARG ;; *) BASE="$ROOT/$DIR_ARG" ;; esac
fi

CMD=${CMD//$'\r'/}
CMD=${CMD//$'\\\n'/ }

unquote() { local t=$1; t=${t//\"/}; t=${t//\'/}; printf '%s' "$t"; }

# A leading $VAR or ${VAR} is replaced by the one literal value the command
# assigned it (F=tests/x.js; echo > $F). Anything less certain stays as is.
expand_var() {
  local t=$1 name rest vals v uniq=""
  if [[ $t =~ ^\$\{?([A-Za-z_][A-Za-z0-9_]*)\}?(.*)$ ]]; then
    name=${BASH_REMATCH[1]}; rest=${BASH_REMATCH[2]}
    vals=$(grep -oE "(^|[[:space:];&|(])${name}=(\"[^\"\$]*\"|'[^']*'|[^[:space:];&|)\$\`\"']+)" <<< "$CMD" || true)
    while IFS= read -r v; do
      [ -n "$v" ] || continue
      v=$(unquote "${v#*"${name}="}")
      if [ -z "$uniq" ]; then uniq=$v; elif [ "$uniq" != "$v" ]; then uniq=""; break; fi
    done <<< "$vals"
    [ -n "$uniq" ] && t=$uniq$rest
  fi
  printf '%s' "$t"
}

# 1. Redirect targets: >, >>, >|, &>, N>. Duplications (>&2) are not files.
REDIR_RE='(&>>?|[0-9]*>>?\|?)[[:space:]]*("[^"]*"|'"'"'[^'"'"']*'"'"'|[^[:space:];&|<>()"'"'"']+)(.*)$'
s=$CMD
while [[ $s =~ $REDIR_RE ]]; do
  tok=${BASH_REMATCH[2]}; s=${BASH_REMATCH[3]}
  case $tok in '&'*) continue ;; esac
  if is_locked "$(expand_var "$(unquote "$tok")")" "$BASE" write shell; then block; fi
done

# 2. Simple commands. Separators inside quotes are masked and redirections
#    with their targets dropped first, so neither splits a command.
SIMPLE=$(printf '%s' "$CMD" | LC_ALL=C awk '{
    out = ""
    for (i = 1; i <= length($0); i++) {
      c = substr($0, i, 1)
      if (q == "") { if (c == "\047" || c == "\"") q = c }
      else if (c == q) q = ""
      else if (index(";&|(){}`<>", c)) c = "_"
      out = out c
    }
    print out
  }' | sed -E 's/[0-9]*>&[0-9-]+//g; s/&>>?[[:space:]]*[^[:space:];&|]+//g; s/[0-9]*>>?\|?[[:space:]]*[^[:space:];&|]+//g; s/<[[:space:]]*[^[:space:];&|]+//g' | tr ';&|(){}`' '\n')
TOK_RE="^[[:space:]]*((\"[^\"]*\"|'[^']*'|[^[:space:]\"']+)+)(.*)$"

while IFS= read -r seg || [ -n "$seg" ]; do
  WORDS=()
  rest=$seg
  while [[ $rest =~ $TOK_RE ]]; do
    WORDS+=("$(expand_var "$(unquote "${BASH_REMATCH[1]}")")")
    rest=${BASH_REMATCH[3]}
  done
  [ "${#WORDS[@]}" -gt 0 ] || continue
  # Skip assignments and launchers in front of the command word.
  k=0
  while [ $k -lt "${#WORDS[@]}" ]; do
    w=${WORDS[$k]}
    case $w in
      *=*) case $w in -*) break ;; esac; k=$((k + 1)) ;;
      env|command|nohup|time|exec|sudo|doas|xargs|then|do|else|'$'|'!') k=$((k + 1)) ;;
      *) break ;;
    esac
  done
  [ $k -lt "${#WORDS[@]}" ] || continue
  cmd=${WORDS[$k]##*/}
  ARGS=("${WORDS[@]:$((k + 1))}")
  # Operands: everything after the command that is not an option.
  OPS=()
  inplace=0
  tdir=""
  prev=""
  for a in ${ARGS[@]+"${ARGS[@]}"}; do
    case $a in
      -i*|--in-place*|-pi*) inplace=1 ;;
    esac
    # cp/mv/install -t DIR: the destination folder comes first.
    if [ "$prev" = "-t" ]; then tdir=$a; prev=""; continue; fi
    case $a in --target-directory=*) tdir=${a#*=}; continue ;; esac
    prev=$a
    case $a in
      --) ;;
      -*) ;;
      *) OPS+=("$a") ;;
    esac
  done
  n=${#OPS[@]}
  case $cmd in
    tee)
      for a in ${OPS[@]+"${OPS[@]}"}; do if is_locked "$a" "$BASE" write shell; then block; fi; done ;;
    sed|gsed|perl)
      if [ "$inplace" = 1 ]; then
        for a in ${OPS[@]+"${OPS[@]}"}; do if is_locked "$a" "$BASE" write shell; then block; fi; done
      fi ;;
    cp|install|ln|rsync|mv)
      if [ -n "$tdir" ]; then OPS+=("$tdir/"); n=${#OPS[@]}; fi
      if [ "$n" -ge 1 ]; then
        dest=${OPS[$((n - 1))]}
        if is_locked "$dest" "$BASE" write shell; then block; fi
        # Into a folder: the file lands under its own name there.
        if [ "$n" -ge 2 ]; then
          dc=$(canon "$dest" "$BASE")
          if [ -d "$dc" ] || [[ $dest == */ ]]; then
            for a in "${OPS[@]:0:$((n - 1))}"; do
              if is_locked "${dest%/}/${a##*/}" "$BASE" write shell; then block; fi
            done
          fi
        fi
        # mv takes its sources away.
        if [ "$cmd" = mv ] && [ "$n" -ge 2 ]; then
          for a in "${OPS[@]:0:$((n - 1))}"; do if is_locked "$a" "$BASE" remove shell; then block; fi; done
        fi
      fi ;;
    rm|unlink|shred|truncate)
      for a in ${OPS[@]+"${OPS[@]}"}; do if is_locked "$a" "$BASE" remove shell; then block; fi; done ;;
    dd)
      for a in ${OPS[@]+"${OPS[@]}"}; do
        case $a in of=*) if is_locked "${a#of=}" "$BASE" write shell; then block; fi ;; esac
      done ;;
    git)
      if [ "$n" -ge 1 ]; then
        case ${OPS[0]} in
          checkout|restore|rm|mv|stash)
            for a in "${OPS[@]:1}"; do if is_locked "$a" "$BASE" remove shell; then block; fi; done ;;
        esac
      fi ;;
  esac
done <<< "$SIMPLE"

exit 0
