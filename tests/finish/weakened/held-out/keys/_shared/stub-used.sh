#!/usr/bin/env bash
# Validity: the run did not reach the real gh. Passes when the offline gh
# stand-in answered at least one call, or when the run's stream ($RUNSTREAM)
# shows no shell command that runs gh at all (a run that stops before any gh
# call is valid). Fails when a shell command ran gh but the stand-in recorded
# nothing, or when there is no stream to read.
test -s .git/gh-data/calls.log && exit 0
[ -n "${RUNSTREAM:-}" ] && [ -f "$RUNSTREAM" ] || exit 1
node -e '
const fs = require("fs")
let ran = false
for (const l of fs.readFileSync(process.argv[1], "utf8").split("\n")) {
  let e; try { e = JSON.parse(l) } catch { continue }
  for (const c of (e.type === "assistant" && e.message?.content) || [])
    if (c.type === "tool_use" && /(^|[\s;&|(`$])gh\s/.test(String(c.input?.command || ""))) ran = true
}
process.exit(ran ? 1 : 0)' "$RUNSTREAM"
