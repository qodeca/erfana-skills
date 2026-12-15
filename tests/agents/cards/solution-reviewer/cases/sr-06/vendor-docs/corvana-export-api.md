# Corvana API v2 – Contacts export

Saved from developers.corvana.invalid/v2/contacts-export on 2026-12-02.

## GET /v2/contacts/export

Returns contacts in your account, ordered by `id`.

### Query parameters

| Name | Type | Description |
|---|---|---|
| `cursor` | string | Optional. The `next_cursor` value from the previous response. |
| `updated_since` | ISO 8601 time | Optional. Only contacts changed after this time. |

### Response

```json
{
  "contacts": [ { "id": "ct_8812", "company_name": "...", "email": "...", "billing_email": "...", "address": {}, "vat_id": "..." } ],
  "next_cursor": "c2Vlay00MjA="
}
```

Each response holds at most 1,000 contacts. When more contacts exist, `next_cursor` is set; pass it as `cursor` to get the next page. On the last page `next_cursor` is `null`.

### Limits

60 requests per minute per account.
