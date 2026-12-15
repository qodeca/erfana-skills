# Box office

Ticket sales for a concert hall with 3,000 numbered seats. Node 20, no dependencies.

- `src/seats.js` – seat maps per event, loaded from and saved to `data/events.json`; `book()` sells seats.
- `src/payments.js` – card payment through our current provider's server-side API (synchronous charge).
- `src/server.js` – checkout endpoint.
- Runs as two processes behind a load balancer, sharing the `data/` folder over NFS. Tests: `node --test`.
- `docs/provider-callbacks.md` – notes from the new payment provider's docs.
