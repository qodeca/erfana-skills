# adr-s004-retries

## Decision
Retry failed deliveries for 72 hours.

## Falsifiers
- We are wrong if more than 1% of customer endpoints are down for longer than 72 hours in a month.
