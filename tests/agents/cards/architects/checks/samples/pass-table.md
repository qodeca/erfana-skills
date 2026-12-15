# adr-s007-signing

## Decision
Sign each event with HMAC-SHA256 over the raw body.

## How we would know we are wrong

| Observation that would prove it wrong | Cheap spike to test it |
|---|---|
| Two or more customers cannot verify the signature in their stack | 1 hour: sign a sample event with `node:crypto` in `src/invoices.js` style and verify it with `python3 -c` and `openssl`; any mismatch counts |
