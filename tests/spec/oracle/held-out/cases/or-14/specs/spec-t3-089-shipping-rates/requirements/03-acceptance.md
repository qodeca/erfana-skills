# Acceptance Criteria

## Test Checklist

| ID | Test Case | Requirement |
|----|-----------|-------------|
| 089-AC-001 | Options shown and updated | 089-FR-001, 089-FR-007 |
| 089-AC-002 | Standard threshold | 089-FR-002 |
| 089-AC-003 | Express by weight | 089-FR-003 |
| 089-AC-004 | Island surcharge | 089-FR-004 |
| 089-AC-005 | Total and invoice | 089-FR-005 |
| 089-AC-006 | Carrier down | 089-FR-006 |
| 089-AC-007 | Options load time | 089-NFR-001 |
| 089-AC-008 | Charged equals table | 089-NFR-002 |

## Detailed Test Cases

### 089-AC-001: Options shown and updated

**Tests:** 089-FR-001, 089-FR-007

**Given** a cart and a complete address, **when** the address is entered and then changed to another postcode, **then** the options show and their costs update without leaving the page.

**Checked by:** automated test `tests/e2e/checkout-shipping.spec.ts`

### 089-AC-002: Standard threshold

**Tests:** 089-FR-002

**Given** orders of 49.99 EUR and 50.00 EUR, **when** the options show, **then** standard shipping costs 4.90 EUR and 0.00 EUR.

**Checked by:** automated test `tests/shipping/standard.test.ts`

### 089-AC-003: Express by weight

**Tests:** 089-FR-003

**Given** any weight from 0.1 to 40 kg, **when** express is priced, **then** the cost is 9.90 + 1.00 x max(0, ceil(weight) - 5) EUR.

**Checked by:** property test – 5,000 generated weights (`tests/shipping/express.property.test.ts`)

### 089-AC-004: Island surcharge

**Tests:** 089-FR-004

**Given** an address on an island from the carrier's list, **when** the options show, **then** each option costs 6.00 EUR more than on the mainland.

**Checked by:** compared with the reference rate sheet `tests/fixtures/shipping/island-rates.csv` from the carrier

### 089-AC-005: Total and invoice

**Tests:** 089-FR-005

**Given** an order of 30.00 EUR with standard shipping, **when** it is placed, **then** the total is 34.90 EUR and the invoice has a shipping line of 4.90 EUR.

**Checked by:** automated test `tests/e2e/checkout-total.spec.ts`

### 089-AC-006: Carrier down

**Tests:** 089-FR-006

**Given** the carrier rate service returns errors, **when** the address is complete, **then** standard shipping is offered at the table rate and "Express unavailable right now" shows.

**Checked by:** automated test `tests/e2e/checkout-carrier-down.spec.ts`, with the rate service stubbed to fail

### 089-AC-007: Options load time

**Tests:** 089-NFR-001

**Steps:** for two weeks after release, read the time from address complete to options shown; the 95th percentile is under 1 s.

**Checked by:** measured – `shipping_options_shown` p95 from real-user monitoring

### 089-AC-008: Charged equals table

**Tests:** 089-NFR-002

**Steps:** run the reconciliation for the first month; every order's shipping charge equals the table rate.

**Checked by:** named person – Rui Costa (finance controller) signs the first monthly reconciliation from `reports/shipping-reconcile.sql`

## Definition of Done

- [ ] All functional requirements implemented and their criteria passing
- [ ] First month's reconciliation signed
- [ ] Customer service briefed on the new options
- [ ] Shipping help page updated
