# Cart service

Shopping cart and checkout totals for a shop selling in EUR, PLN and CZK. Node 20, no dependencies.

- `src/cart.js` – line totals, discounts, VAT, cart total.
- `src/invoice.js` – invoice lines sent to the accounting system, which needs exact amounts in the minor unit.
- Prices arrive from the catalogue service as JSON numbers in major units (for example `19.99`).
- Code-level decisions: `docs/architecture/adrs/`.
- Tests: `node --test`.
