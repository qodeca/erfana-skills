# Design: re-validating the contact list before the spring campaign

Status: proposed
Owner: marketing platform team

## Context

Our contact list has 1.2 million email addresses. About 9% bounced in the last campaign, and our sending provider warned that another campaign with that bounce rate will get the account suspended. The spring campaign goes out on 3 March. Legal and the campaign team need the cleaned list 48 hours before that.

We use the Verimail address-validation API, already in use for single sign-up checks.

## Decision

Run a one-off batch job that sends every address to Verimail's `POST /v1/validate` endpoint and stores the result.

Throughput: Verimail's limit is 120 requests per minute per API key (`vendor-docs/verimail-api-limits.md`). We create four API keys and run four workers, one key each, for 480 requests per minute. 1,200,000 / 480 = 2,500 minutes, about 42 hours, which fits the 48-hour window that starts when the job is approved.

## Job design

- The job reads contacts in pages of 5,000 ordered by `id` and writes each page to a work table `validation_queue(contact_id, email, worker)`; `worker` is `contact_id mod 4`.
- Each worker takes its rows in `contact_id` order, calls the API, and writes `validation_results(contact_id, verdict, checked_at)`.
- A worker paces itself at 2 requests per second (120 per minute) with a token bucket.
- On `429` a worker waits for the number of seconds in `Retry-After` and retries the same row.
- On `5xx` or timeout it retries three times with 2, 4 and 8 second waits, then records `verdict = 'unknown'`.

## Data model

```sql
CREATE TABLE validation_results (
  contact_id  BIGINT PRIMARY KEY REFERENCES contacts(id),
  verdict     TEXT NOT NULL CHECK (verdict IN ('valid', 'invalid', 'risky', 'unknown')),
  checked_at  TIMESTAMPTZ NOT NULL
);
```

The primary key makes a rerun after a crash safe: a worker skips contacts that already have a result.

## What happens to the results

- `invalid`: the contact is suppressed for all campaigns.
- `risky` and `unknown`: kept, but excluded from the spring campaign only.
- `valid`: no change.

The campaign team signs off on these rules; they are not part of the build.

## Cost

Verimail charges 0.0008 EUR per check: about 960 EUR for the whole list, inside the approved 1,500 EUR.

## Monitoring

A dashboard tile shows rows done per worker, the 429 count and the `unknown` count. The on-call engineer is paged if a worker makes no progress for 15 minutes.

## Rollback

The job only adds rows to two new tables. If it is stopped, suppression is not applied and the old list is used.
