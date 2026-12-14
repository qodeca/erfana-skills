# Design: nightly contact sync from Corvana CRM

Status: proposed
Owner: data platform team

## Context

Sales keeps customer contacts in Corvana CRM. Our billing system keeps its own copy, updated by hand, and the two drift: last quarter 310 invoices went to an outdated address. We want billing's contact table to follow Corvana automatically.

Corvana holds about 40,000 contacts and grows by about 400 a month.

## Decision

Run one sync job each night at 01:30 UTC:

1. Call Corvana's `GET /v2/contacts/export`, which returns every contact in a single response.
2. Upsert each contact into `billing_contacts` by `corvana_id`.
3. Mark any `billing_contacts` row whose `corvana_id` was not in the export as `deleted_in_crm = true`. Billing no longer sends invoices to deleted contacts and shows them as archived.

A full export each night is simpler than tracking changes, and at this size it finishes in a few minutes.

## Data model

```sql
ALTER TABLE billing_contacts
  ADD COLUMN corvana_id      TEXT UNIQUE,
  ADD COLUMN deleted_in_crm  BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN synced_at       TIMESTAMPTZ;
```

Existing billing contacts are matched to Corvana once, by email, before the first run; the 212 that do not match are listed for the billing team to resolve by hand.

## Field mapping

| Corvana field | Billing column | Note |
|---|---|---|
| `id` | `corvana_id` | |
| `company_name` | `legal_name` | |
| `billing_email` | `invoice_email` | falls back to `email` when empty |
| `address.*` | `street`, `postcode`, `city`, `country` | country as ISO 3166-1 alpha-2 |
| `vat_id` | `vat_number` | |

Billing-only fields (payment terms, credit limit) are never overwritten.

## Authentication

The job uses a Corvana API token with read-only scope, stored in the secrets manager as `corvana/sync-readonly` and rotated every 90 days.

## Failure handling

- Export call fails or returns a non-200 status: the job stops before step 2, changes nothing, and pages the data on-call.
- One contact fails to upsert (for example an invalid country code): it is logged and skipped; the rest continue. The morning report lists skipped contacts.
- The job holds an advisory lock so two runs never overlap.

## Monitoring

The morning report shows contacts received, inserted, updated, marked deleted and skipped. An alert fires when more than 2% of contacts are marked deleted in one night.

## Rollout

1. Run in dry-run mode for one week, writing the planned changes to a report only.
2. Billing team checks the report.
3. Switch to live mode.

Rollback: stop the job; `deleted_in_crm` can be reset from the previous night's backup.
