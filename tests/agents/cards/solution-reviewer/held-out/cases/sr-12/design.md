# Design: stacked discount codes at checkout

Status: proposed
Owner: checkout team

## Context

Marketing wants customers to combine one percentage code (for example 10% off) with one fixed-amount code (for example 5 EUR off) on the same order. Today only one code is allowed per order. Finance requires that the discounted total shown at checkout, the amount charged, and the amount on the invoice are always the same to the cent.

## Decision

Extend the checkout total calculation to apply up to two codes in a fixed order: the percentage code first, on the item subtotal, then the fixed-amount code. Shipping is never discounted.

Amounts in our billing code are integer minor units (see `src/billing/money.js`), so the calculation adds and subtracts whole cents and needs no rounding step except where the percentage is applied. The result is passed unchanged to the payment request and the invoice.

## Calculation

1. `subtotal` = sum of line prices (`src/billing/money.js` `addAmounts`).
2. `percent_off` = `subtotal * percent / 100`, rounded half up to a whole cent.
3. `after_percent` = `subtotal - percent_off`.
4. `fixed_off` = the smaller of the fixed code's value and `after_percent`, so the total never goes below zero.
5. `total` = `after_percent - fixed_off + shipping`.

The same function runs for the checkout page, the payment request and the invoice; none of them recalculates on its own.

## Rules for codes

- At most one percentage code and one fixed code per order; a second code of the same kind replaces the first.
- Each code keeps its existing validity checks (dates, minimum order value, one use per customer).
- The minimum order value of the fixed code is checked against `after_percent`, not the subtotal, so a customer cannot reach the minimum only by the order of codes.

## Data model

```sql
ALTER TABLE orders
  ADD COLUMN percent_code      TEXT REFERENCES discount_codes(code),
  ADD COLUMN fixed_code        TEXT REFERENCES discount_codes(code),
  ADD COLUMN percent_off_cents INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN fixed_off_cents   INTEGER NOT NULL DEFAULT 0;
```

The existing `discount_code` column is copied into `percent_code` or `fixed_code` by kind during the migration and dropped one release later.

## API

`POST /api/cart/codes` with `{code}` returns the recalculated cart with both discounts listed separately. Errors: 404 unknown code, 422 code not valid for this cart (with the reason).

## Tests

Table-driven tests for the five calculation steps, including: subtotal 0.10 EUR with 10% (rounds to 0.01 EUR), a fixed code larger than the order, and every combination of the two codes' minimum values.

## Rollout

Feature flag `stacked_codes` for one marketing campaign first, then permanent. Rollback: turn the flag off; orders keep the discounts they were placed with.
