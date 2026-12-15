# adr-s005-delivery

## Decisions

### 1. Outbox in the invoice file
We keep events next to invoices so one write covers both.
- Wrong if: a crash between `markPaid` and `save` ever loses an event.
- Spike (2 hours): run `node -e "require('./src/store')"` in a loop of 1,000 writes and kill it at random; any lost event disproves this.

### 2. Retry schedule
Back off from 1 minute to 6 hours.
- Disproved if over 5% of events are still undelivered after 24 hours.
- Spike: a quick script calls `markPaid` for last month's 60,000 payments with a delivery stub that is down for 6 hours; more than 5% undelivered means the schedule is wrong.
