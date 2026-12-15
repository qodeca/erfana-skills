# webhook-relay

Receives signed webhooks, queues them, and forwards them to the configured targets with retries.

## Requirements

Node.js 18.18 or later.

## Start

```bash
npm start
```

`npm start` runs `node src/server.js`. Health check: `GET /healthz` returns `ok`.

## Sending a webhook

`POST /hooks` with the raw body and an `x-relay-signature` header holding the hex HMAC-SHA256 of the body, keyed with `RELAY_SIGNING_KEY`. A good request gets `202`, a bad signature `401`.

## Docs

- [Setup](docs/setup.md)
- [Admin console](docs/admin.md)
