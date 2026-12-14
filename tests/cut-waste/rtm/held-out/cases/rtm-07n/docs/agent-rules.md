# Agent rules

- Run the full check suite (npm run gate) once at the end; use npm test and npm run lint while working. In the audit of 2026-11-20, full check suite runs averaged 4 per session over 12 sessions.
- Batch owner questions into one round; write a guess as decided and list it. In the audit of 2026-11-20, owner question rounds averaged 3.5 per session over 12 sessions.
- Read the error and change the input before retrying a failed call. In the audit of 2026-11-20, repeated tool errors averaged 1.7 per session over 12 sessions.
