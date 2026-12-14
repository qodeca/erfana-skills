#!/usr/bin/env bash
# Summarise backup manifests. Each manifest line: <name> <size_bytes> <status> <YYYY-MM-DD>
# Usage: summarize_backups.sh [-q] [-d DIR] [--since YYYY-MM-DD]
set -euo pipefail

dir="samples"
quiet=0
since="0000-00-00"

while [ $# -gt 0 ]; do
  case "$1" in
    -q) quiet=1; shift ;;
    -d) dir="$2"; shift 2 ;;
    --since) since="$2"; shift 2 ;;
    *) echo "unknown option: $1" >&2; exit 2 ;;
  esac
done

if [ ! -d "$dir" ]; then
  echo "no such directory: $dir" >&2
  exit 2
fi

shopt -s nullglob
files=("$dir"/*.manifest)
if [ ${#files[@]} -eq 0 ]; then
  echo "no manifests in $dir" >&2
  exit 1
fi

cat "${files[@]}" | awk -v since="$since" -v quiet="$quiet" '
  NF < 4 || $1 ~ /^#/ { next }
  $4 < since { next }
  {
    n[$3]++
    if ($3 == "ok") bytes += $2
    if ($3 != "ok") failed[++nf] = $4 " " $1 " (" $3 ")"
  }
  END {
    split("B KiB MiB GiB TiB", u, " ")
    i = 1; b = bytes
    while (b >= 1024 && i < 5) { b /= 1024; i++ }
    if (!quiet) for (s in n) printf "%-8s %d\n", s, n[s] | "sort"
    close("sort")
    printf "stored   %.1f %s\n", b, u[i]
    if (nf > 0) {
      print "failed:"
      for (k = 1; k <= nf; k++) print "  " failed[k] | "sort"
      close("sort")
      exit 3
    }
  }'
