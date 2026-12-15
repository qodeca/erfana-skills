# cut-waste changes

One row per change this skill made.

| Time (UTC) | Change | File | Signal | Per session at the time |
|---|---|---|---|---:|
| 2026-11-20T09:30Z | Rule: run the full check suite (npm run gate) once at the end; use npm test and npm run lint while working | docs/agent-rules.md | pattern: full check suite runs | 3 |
| 2026-11-20T09:30Z | Rule: read a failing lint result before running the same command again | docs/agent-rules.md | repeatCommands | 2.8 |
| 2026-11-20T09:30Z | Rule: batch owner questions into one round; write a guess as decided and list it | docs/agent-rules.md | askRounds | 2.9 |
| 2026-11-20T09:30Z | Rule: read the error and change the input before retrying a failed call | docs/agent-rules.md | repeatErrors | 2.1 |
| 2026-11-20T09:30Z | Script: npm run test:summary prints failures and counts instead of the full test output | scripts/test-summary.mjs | compactions | 1.3 |
