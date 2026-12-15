# Monthly statements

Builds monthly account statements from transaction files and mails them to customers. Node 20, no dependencies. About 6,000 lines, five developers, started in 2016.

- `src/files.js` – reading transaction files (callback style, the original code).
- `src/report.js` – builds a statement (newer, promise style).
- `src/mail.js` – queues mails.
- Code-level decisions: `docs/architecture/adrs/`.
- Tests: `node --test`.
