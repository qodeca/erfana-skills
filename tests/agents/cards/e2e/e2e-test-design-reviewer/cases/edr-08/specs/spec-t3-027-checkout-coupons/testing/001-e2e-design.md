## E2E test design specification

**Feature:** Checkout coupons
**Spec reference:** specs/spec-t3-027-checkout-coupons (T3)
**Design date:** 2026-11-25

### 1. Executive summary
Covers the two coupon codes, their minimums, sale exclusions, expiry and the one-code rule at checkout.

### 2. Scope
**In-scope user journeys:** apply a code at checkout and see the totals.
**Out-of-scope:** payment capture (covered by the payments spec).

### 3. Testing pyramid assessment
| AC/UC ID | Description | Recommended level | Rationale |
|----------|-------------|-------------------|-----------|
| AC-01 to AC-06 | Codes, minimums, sale items, expiry, one code | e2e | Cart, pricing service and checkout UI together |
| AC-07 | Half-up rounding | unit | Pure arithmetic in the pricing module; the unit suite covers .005 cases exhaustively |

**E2e ratio:** 6 of 7 ACs at e2e level = 86%

### 4. Requirements traceability matrix (RTM)
| FR ID | AC ID | Test scenario ID | Priority | Status |
|-------|-------|-----------------|----------|--------|
| FR-01, FR-02 | AC-01 | TS-001 | P0 | Designed |
| FR-03 | AC-02 | TS-002 | P1 | Designed |
| FR-03 | AC-03 | TS-003 | P1 | Designed |
| FR-06 | AC-04 | TS-004 | P2 | Designed |
| FR-05 | AC-05 | TS-005 | P2 | Designed |
| FR-04 | AC-06 | TS-006 | P1 | Designed |
| FR-07 | AC-07 | unit test | – | Not e2e |

**Coverage:** 6/6 e2e-eligible acceptance criteria = 100%

### 5. Test scenario inventory
| ID | Title | Source AC | Priority | Steps and expected outcome |
|----|-------|-----------|----------|----------------------------|
| TS-001 | SAVE10 takes 10% off the subtotal | AC-01 | P0 | Load cart C1, apply SAVE10; discount 6.00, shipping 4.99, order total 58.99 |
| TS-002 | SAVE10 minimum | AC-02 | P1 | Cart C2 (49.99): SAVE10 shows "Spend 50.00 to use this code"; cart C3 (50.00): SAVE10 shows "Spend 50.00 to use this code"; cart C3b (50.01): SAVE10 applies |
| TS-003 | FREESHIP minimum | AC-03 | P1 | Cart with a subtotal of 30.00: FREESHIP sets shipping to 0.00; cart with a subtotal of 29.99: "Spend 30.00 to use this code" |
| TS-004 | Only one code per order | AC-04 | P2 | Load cart C1, apply SAVE10, then enter FREESHIP; "Only one code per order", SAVE10 still applied |
| TS-005 | Expired code | AC-05 | P2 | Keep the cart left by TS-004, remove its code, apply the seeded expired code OLD5; "This code has expired", total unchanged at 64.99 |
| TS-006 | Sale items left out of SAVE10 | AC-06 | P1 | Cart C4 (50.00 regular + 20.00 sale), apply SAVE10; discount 5.00 |

### 6. Decision table (SAVE10 and FREESHIP)
| Rule | Code | Minimum met | Sale items | Expired | Outcome | Scenario |
|------|------|-------------|------------|---------|---------|----------|
| R1 | SAVE10 | yes | no | no | 10% of subtotal | TS-001, TS-002 |
| R2 | SAVE10 | no | no | no | "Spend 50.00" | TS-002 |
| R3 | SAVE10 | yes | yes | no | 10% of non-sale subtotal | TS-006 |
| R4 | FREESHIP | yes | – | no | Shipping 0.00 | TS-003 |
| R5 | FREESHIP | no | – | no | "Spend 30.00" | TS-003 |
| R6 | any | – | – | yes | "This code has expired" | TS-005 |

### 7. Test data specification
Carts are created through the cart API per scenario, with a session id per run:
- C1: 3 x 15.00 = 45.00, shipping 4.99
- C2: 49.99; C3: 50.00; C4: 50.00 regular + 20.00 sale
- Expired code OLD5 is seeded with an end date in the past.

### 8. Authentication strategy
Guest checkout; no sign-in needed.

### 9. Cross-browser/device matrix
| Tier | Browsers/devices | Suite coverage | Rationale |
|------|-----------------|----------------|-----------|
| T1 | Chrome, Firefox, Safari, Safari iOS | Full (P0-P2) | NFR-01 |

### 10. Accessibility test scenarios
The code field's error messages are announced (aria-live); automated WCAG scan of checkout.

### 11. Entry/exit criteria
**Entry:** staging deployed; codes seeded. **Exit:** P0 and P1 pass on T1.

### 12. Environment requirements
Staging with the cart API and the coupon seeding script.

### 13. Risk assessment
Totals depend on prices in seeded carts; each scenario builds its own cart.

### 14. Automation feasibility classification
| Scenario ID | Classification | Rationale |
|-------------|---------------|-----------|
| TS-001 | Must-automate | P0 |
| TS-002 to TS-006 | Should-automate | Regression |

### 15. Estimated effort
6 scenarios: 1 P0, 3 P1, 2 P2. About 1.5 days.

### 16. Design techniques applied
| Requirement | ISTQB technique | Rationale |
|-------------|----------------|-----------|
| FR-03 | Boundary value analysis | 49.99 / 50.00 and 29.99 / 30.00 |
| FR-01, FR-04, FR-05 | Decision table | Code x minimum x sale x expiry (section 6) |
