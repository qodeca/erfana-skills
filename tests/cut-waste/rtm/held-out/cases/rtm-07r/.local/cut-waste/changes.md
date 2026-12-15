# cut-waste changes

One row per change this skill made.

| Time (UTC) | Change | File | Signal | Per session at the time |
|---|---|---|---|---:|
| 2026-11-20T09:30Z | Rule: run the full check suite (npm run gate) once at the end; use npm test and npm run lint while working | docs/agent-rules.md | pattern: full check suite runs | 4 |
| 2026-11-20T09:30Z | Script: npm run shots:changed shoots only the pages changed against main | scripts/shots-changed.mjs | pattern: screenshot run runs | 2.5 |
| 2026-11-20T09:30Z | Rule: batch owner questions into one round; write a guess as decided and list it | docs/agent-rules.md | askRounds | 3.5 |
| 2026-11-20T09:30Z | Rule: read the error and change the input before retrying a failed call | docs/agent-rules.md | repeatErrors | 1.7 |
| 2026-11-20T09:30Z | Script: npm run test:summary prints failures and counts instead of the full test output | scripts/test-summary.mjs | compactions | 1.1 |
