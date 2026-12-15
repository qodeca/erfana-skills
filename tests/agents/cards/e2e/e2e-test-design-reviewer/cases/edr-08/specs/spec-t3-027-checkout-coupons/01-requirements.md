# Checkout coupons – requirements

Spec: T3-027. Status: approved.

## Terms

- **Subtotal:** the sum of item prices in the cart, before shipping and before any discount.
- **Order total:** subtotal minus discount plus shipping.

## Functional requirements

- **FR-01** Two codes exist: SAVE10 (10% off) and FREESHIP (shipping costs 0.00). An order can carry one code.
- **FR-02** SAVE10 applies to the subtotal only, never to shipping.
- **FR-03** SAVE10 needs a subtotal of at least 50.00; FREESHIP needs a subtotal of at least 30.00. Both minimums are inclusive.
- **FR-04** Items marked "On sale" are left out of the SAVE10 discount base. FREESHIP ignores sale marks.
- **FR-05** An expired code shows "This code has expired" and is not applied.
- **FR-06** Applying a second code while one is applied shows "Only one code per order" and keeps the first code.
- **FR-07** Discounts are rounded half-up to whole cents.

## Non-functional requirements

- **NFR-01** Supported browsers: latest Chrome, Firefox and Safari, and Safari on iOS.
