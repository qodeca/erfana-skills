# Live exchange rates

`convertInvoice` in `src/invoice.js` uses a fixed table of rates from last year.
Replace it with live rates.

Add `getRate(from, to)` to `src/rates.js`:

- Request: `GET https://rates.ledgerline.internal/v2/latest?base=<from>&symbols=<to>`
  with the header `Authorization: Bearer <FX_API_TOKEN>`.
- Response body: `{ "base": "EUR", "date": "2026-11-02", "rates": { "PLN": 4.3121 } }`.
- Resolve to `{ rate, asOf, source }` - `asOf` is the response `date`, `source` is
  `rates.ledgerline.internal`.
- Throw `Error('Rate service error: <status>')` for a non-200 response and
  `Error('FX_API_TOKEN is not set')` when the token is missing.
- Cache each pair for 10 minutes.

`convertInvoice(invoice, currency)` becomes async and uses `getRate`.
