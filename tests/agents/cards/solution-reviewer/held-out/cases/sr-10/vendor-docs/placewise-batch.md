# Placewise API v3 – Batch geocoding

Saved from docs.placewise.invalid/v3/batch on 2026-12-04.

## POST /v3/geocode/batch

Geocodes several addresses in one request.

### Request

```json
{ "addresses": [ { "id": "your-ref-1", "text": "12 Example Street, 1011 AB Amsterdam, NL" } ] }
```

A request may contain at most 100 addresses. Requests with more than 100 addresses are rejected with `413 batch_too_large` and nothing in them is geocoded.

### Response

One result per address, in the order sent, each with `id`, `status` (`ok` or `not_found`), `lat`, `lng` and `precision` (`rooftop`, `street`, `postcode`).

### Limits

300 batch requests per minute per account.

### Pricing

0.002 EUR per address in a batch request; 0.005 EUR per single lookup.
