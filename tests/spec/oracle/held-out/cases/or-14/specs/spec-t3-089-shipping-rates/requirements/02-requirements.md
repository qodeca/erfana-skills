# Requirements

## Functional Requirements

| ID | Requirement | Priority |
|----|-------------|----------|
| 089-FR-001 | Checkout shall show the shipping options with their cost once the delivery address is complete. | Must |
| 089-FR-002 | Standard shipping shall cost 4.90 EUR for orders under 50.00 EUR and be free from 50.00 EUR. | Must |
| 089-FR-003 | Express shipping shall cost 9.90 EUR plus 1.00 EUR per kg above 5 kg, with the weight rounded up to the next whole kg. | Must |
| 089-FR-004 | Orders to islands on the carrier's surcharge list shall add 6.00 EUR to every option. | Should |
| 089-FR-005 | The shipping cost shall be included in the order total and on the invoice. | Must |
| 089-FR-006 | If the carrier rate service is unavailable, checkout shall offer standard shipping at the fixed table rates and show "Express unavailable right now". | Must |
| 089-FR-007 | Changing the address shall recalculate the options on the same page. | Must |

## Non-Functional Requirements

| ID | Category | Requirement | Metric | Measurement method |
|----|----------|-------------|--------|--------------------|
| 089-NFR-001 | Performance | Shipping options shall appear quickly after the address is entered. | 95th percentile under 1 s after the address is complete | Browser timing `shipping_options_shown` from real-user monitoring, two weeks |
| 089-NFR-002 | Accuracy | Shipping charged shall equal the rate table. | 100% of orders charged the table rate | Monthly reconciliation query `reports/shipping-reconcile.sql` |
