# Verimail API – Limits and quotas

Saved from docs.verimail.invalid/limits on 2026-12-01.

## Rate limits

Rate limits apply per account. All API keys that belong to one account share a single budget of 120 requests per minute. Creating additional keys does not raise the limit.

When the budget is used up, the API returns `429 Too Many Requests` with a `Retry-After` header in seconds.

Accounts on the Enterprise plan can ask support for a higher limit; allow 10 working days.

## Request size

`POST /v1/validate` takes one address per request. There is no batch endpoint.

## Keys

An account may hold up to 10 API keys, for example one per environment.
