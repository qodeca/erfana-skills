# Signature of partner requests

Every request carries two headers:

| Header | Value |
|---|---|
| `x-halden-time` | Unix time in whole seconds |
| `x-halden-signature` | Hex HMAC-SHA256 of `<x-halden-time>.<body>` with the partner's secret |

The partner computes the same signature over the raw body and compares. To stop old requests from being replayed, partners answer 401 when `x-halden-time` is more than 5 minutes away from their own clock.
