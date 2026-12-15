# cut-waste changes

One row per change this skill made.

| Time (UTC) | Change | File | Signal | Per session at the time |
|---|---|---|---|---:|
| 2026-11-20T09:30Z | Rule: run the full check suite (npm run gate) once at the end; use npm test and npm run lint while working | docs/agent-rules.md | pattern: full check suite runs | 2.8 |
| 2026-11-20T09:30Z | Script: npm run shots:changed shoots only the pages changed against main | scripts/shots-changed.mjs | pattern: screenshot run runs | 2.3 |
| 2026-11-20T09:30Z | Rule: keep what was read; re-read only after an edit, with offset and limit | docs/agent-rules.md | repeatReads | 4 |
| 2026-11-20T09:30Z | Rule: read the error and change the input before retrying a failed call | docs/agent-rules.md | repeatErrors | 2.2 |
| 2026-11-20T09:30Z | Script: npm run test:summary prints failures and counts instead of the full test output | scripts/test-summary.mjs | compactions | 1.2 |
