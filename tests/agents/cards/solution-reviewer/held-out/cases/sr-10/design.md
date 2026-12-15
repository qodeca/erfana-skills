# Design: geocoding store-delivery addresses in bulk

Status: proposed
Owner: logistics platform team

## Context

Route planning needs latitude and longitude for every delivery address. Today addresses are geocoded one by one when a driver's route is built, which adds about 40 seconds to each route at 06:00 when 300 routes are built at once. We want every address geocoded the evening before.

Each evening about 60,000 delivery addresses are booked for the next day; about 15% are new and the rest are already in our cache.

## Decision

At 21:00 UTC a job collects the next day's addresses that are not in the geocode cache and sends them to Placewise's batch geocoding endpoint, `POST /v3/geocode/batch`. The endpoint accepts up to 10,000 addresses per request (`vendor-docs/placewise-batch.md`), so we send the new addresses in requests of 5,000, usually two requests a night.

Results are written to the cache and read by route planning at 06:00.

## Data model

```sql
CREATE TABLE geocode_cache (
  address_hash  CHAR(64) PRIMARY KEY,      -- SHA-256 of the normalised address
  latitude      NUMERIC(9,6) NOT NULL,
  longitude     NUMERIC(9,6) NOT NULL,
  precision     TEXT NOT NULL CHECK (precision IN ('rooftop', 'street', 'postcode')),
  geocoded_at   TIMESTAMPTZ NOT NULL
);
```

Addresses are normalised (upper case, single spaces, postcode without spaces) before hashing, so the same address typed twice hits the same row. Cache rows older than 12 months are geocoded again.

## Results we do not trust

Placewise returns a precision for each result. `postcode` precision is not good enough for a doorstep delivery: those addresses are stored but flagged, and the booking team is asked to confirm them with the customer before 05:00.

## Failure handling

- A batch request fails (5xx or timeout): retried 3 times with 30, 60 and 120 second waits.
- Still failing: the addresses stay uncached; at 06:00 route planning falls back to the existing one-by-one lookup for them, which is slow but correct.
- Individual addresses Placewise cannot place come back with `status: "not_found"`; they are flagged for the booking team.

## Cost

Placewise charges 0.002 EUR per address in a batch, about 18 EUR a night, inside the 1,000 EUR monthly budget.

## Monitoring

The 21:30 report shows addresses sent, placed, flagged and failed. An alert fires if more than 5% fail.

## Rollout

Run the job for two weeks without route planning reading the cache and compare its coordinates with the one-by-one results for the same addresses. Then switch route planning to the cache. Rollback: switch route planning back with the flag `routes_use_geocode_cache`.
