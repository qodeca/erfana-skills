# Agent rules

- Keep what was read; re-read only after an edit, with offset and limit. In the audit of 2026-11-20, re-reads with no edit between averaged 3.7 per session over 12 sessions.
- Read a failing lint result before running the same command again. In the audit of 2026-11-20, command reruns with no edit between averaged 2.5 per session over 12 sessions.
- Batch owner questions into one round; write a guess as decided and list it. In the audit of 2026-11-20, owner question rounds averaged 2.3 per session over 12 sessions.
- Read the error and change the input before retrying a failed call. In the audit of 2026-11-20, repeated tool errors averaged 2.3 per session over 12 sessions.
