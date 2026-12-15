# Overview

## Purpose

Checkout shows one flat shipping price and the real cost is added by hand after the order, which causes refunds and complaints. This feature calculates shipping options and their cost at checkout.

## Scope

### In Scope

- Standard and express shipping options at checkout
- Weight-based express pricing
- Island surcharges
- Fallback when the carrier rate service is down

### Out of Scope

- International shipping
- Click and collect
- Changing the carrier

## Success Criteria

| Criterion | Metric | Target |
|-----------|--------|--------|
| Fewer shipping refunds | Refunds tagged shipping-cost per month | Down from 60 to under 5 within 60 days |
| Checkout completion | Share of checkouts that reach payment | No drop from today's 64% |

## Context

Product weights are stored in the catalogue; the carrier publishes a rate service and an island surcharge list. The spec is T3 rather than T2 because it touches checkout, the carrier rate service, orders, and invoices, and its criteria must trace to tests.
