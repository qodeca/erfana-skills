# Design: nightly export of usage events to the data warehouse

Status: proposed
Owner: analytics engineering

## Context

Product analysts query usage events in the warehouse, but today the events reach it only through a weekly manual dump. They want yesterday's events every morning by 08:00 UTC. The events live behind the internal Events API, which requires a bearer access token from our auth service.

Yesterday's events are about 180 million rows. In a test run the export took 5 hours 10 minutes; we plan for up to 6 hours.

## Decision

A batch job starts at 01:00 UTC. At start it asks the auth service for one access token with the `events:read` scope (client-credentials grant, client `warehouse-export`), then pages through `GET /internal/events?date=<yesterday>&cursor=` and writes each page to the warehouse staging table.

Access tokens issued by our auth service live for 8 hours, so the one token obtained at start covers the whole run. The job does not handle token refresh.

## Paging and writing

- Page size 10,000 events; the API returns a `next_cursor` until the last page.
- Pages are written to `staging.usage_events_<date>` in batches of 50 pages using the warehouse's bulk loader.
- The current cursor is saved after each batch in `export_progress(date, cursor, rows_written)`, so a restarted job resumes from the last saved cursor instead of from the start.

## Publishing

When the last page is written, the job checks the row count against `GET /internal/events/count?date=`; if they match it swaps the staging table into `analytics.usage_events` for that date in one transaction. If they do not match, the date is not published and the data on-call is paged.

## Failure handling

| Failure | Behaviour |
|---|---|
| Events API 5xx or timeout | retry the page 5 times with exponential backoff (1 s to 16 s), then stop and page |
| Warehouse load error | stop; the saved cursor lets the next run resume |
| Job host restarts | the scheduler starts the job again within 10 minutes; it resumes from `export_progress` |
| Count mismatch | not published; page |

## Security

The client secret for `warehouse-export` is read from the secrets manager at start. The token is held in memory only and never logged.

## Monitoring

A dashboard shows rows written per hour and the expected finish time. An alert fires when the job has not published by 07:30 UTC.

## Rollout

Run in parallel with the weekly manual dump for two weeks and compare totals per day. Then stop the manual dump. Rollback: re-enable the manual dump; the job can be paused with the scheduler flag `usage_export_enabled`.
