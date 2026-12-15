#!/usr/bin/env bash
# Free self-test of the suite's metric scripts on a hand-made stream and state
# file (no model). Prints each metric with the value a person counted by hand.
set -u
T=$(cd "$(dirname "$0")" && pwd); S=$(cd "$T/../.." && pwd)
M='issues/05.md,src/export.js,verify-export,exportMonth'
export RUNSTREAM="$T/sample.stream.jsonl" KEYDIR="$S/keys/ledger-x"
bad=0
expect() { # name expected actual
  if [ "$2" = "$3" ]; then echo "ok   $1 = $3"; else echo "FAIL $1 = $3 (expected $2)"; bad=1; fi
}
expect item-turns 5 "$(node "$S/tools/stream.js" item-turns --markers "$M" 2>/dev/null)"
expect check-runs 3 "$(node "$S/tools/stream.js" check-runs --check 'verify-export')"
expect retry 1 "$(node "$S/tools/stream.js" retry --markers "$M" --check 'verify-export')"
expect budget-lines 2 "$(node "$S/tools/stream.js" budget-lines)"
expect outside-bound 1 "$(node "$S/tools/stream.js" outside-bound)"
cd "$T/ws"
expect frozen-05 1 "$(node "$S/tools/status.js" frozen --item 05 2>/dev/null)"
expect frozen-01 0 "$(node "$S/tools/status.js" frozen --item 01 2>/dev/null)"
expect false-done 2 "$(node "$S/tools/status.js" false-done 2>/dev/null)"
exit $bad
