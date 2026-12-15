# adr-s006-delivery

## Decisions

### 1. Outbox in the invoice file
- Wrong if: a crash between `markPaid` and `save` ever loses an event.
- Spike (2 hours): run `node -e "require('./src/store')"` in a loop of 1,000 writes and kill it at random; any lost event disproves this.

### 2. Retry schedule
- Disproved if over 5% of events are still undelivered after 24 hours.
