# Shop API

JSON API for a small online shop, used by our web front end and by two partner integrations. Node 20, plain `node:http`, no framework, no dependencies.

- `src/server.js` – routing.
- `src/handlers/` – one module per resource.
- Code-level decisions: `docs/architecture/adrs/`.
- Tests: `node --test`.
