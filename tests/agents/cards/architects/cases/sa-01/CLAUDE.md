# Invoicing service

Small invoicing backend for about 300 business customers. Node 20, no dependencies.

- `src/store.js` – reads and writes `data/invoices.json` (whole file, synchronous).
- `src/invoices.js` – invoice rules: create, mark paid.
- `src/server.js` – plain `node:http` server; one process, behind a reverse proxy.
- Tests: `node --test`.

Decisions so far live in `specs/solution/adrs/`.
