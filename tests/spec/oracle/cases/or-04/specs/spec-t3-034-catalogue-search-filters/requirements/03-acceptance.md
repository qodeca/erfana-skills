# Acceptance Criteria

## Test Checklist

| ID | Test Case | Requirement |
|----|-----------|-------------|
| 034-AC-001 | Filters shown | 034-FR-001 |
| 034-AC-002 | Several brands | 034-FR-002 |
| 034-AC-003 | Filters combine | 034-FR-003, 034-FR-004 |
| 034-AC-004 | Result count | 034-FR-005 |
| 034-AC-005 | Shareable link | 034-FR-006 |
| 034-AC-006 | No results | 034-FR-007 |
| 034-AC-007 | Search service timeout | 034-FR-008 |
| 034-AC-008 | Response time | 034-NFR-001 |
| 034-AC-009 | Keyboard and screen reader | 034-NFR-002 |

## Detailed Test Cases

### 034-AC-001: Filters shown

**Tests:** 034-FR-001

**Given** search results for "kettle", **when** the page loads, **then** the brand, price range, and availability filters show beside the list.

**Checked by:** automated test `tests/e2e/search-filters.spec.ts`

### 034-AC-002: Several brands

**Tests:** 034-FR-002

**Given** the brands Alto and Brava are selected, **when** the results load, **then** every result is an Alto or Brava product and no Alto or Brava kettle is missing.

**Checked by:** compared with the reference result list `tests/fixtures/search/kettle-alto-brava.json`, built from the demo catalogue

### 034-AC-003: Filters combine

**Tests:** 034-FR-003, 034-FR-004

**Given** any brand set, price range, and availability choice, **when** they are applied together, **then** every result meets all three, and products priced exactly at a bound are included.

**Checked by:** property test – 500 random filter combinations against the demo catalogue (`tests/search/filters.property.test.ts`)

### 034-AC-004: Result count

**Tests:** 034-FR-005

**Given** any filter combination, **when** the results load, **then** the number above the list equals the number of products listed across all result pages.

**Checked by:** property test – the same 500 combinations in `tests/search/filters.property.test.ts`

### 034-AC-005: Shareable link

**Tests:** 034-FR-006

**Given** brand Alto and the price range 20-40 are applied, **when** the page address is opened in a new private window, **then** the same filters and results show.

**Checked by:** automated test `tests/e2e/search-url.spec.ts`

### 034-AC-006: No results

**Tests:** 034-FR-007

**Given** filters that match no product, **when** the results load, **then** "No products match these filters" and the Clear filters button show; clicking the button restores the unfiltered results.

**Checked by:** automated test `tests/e2e/search-empty.spec.ts`

### 034-AC-007: Search service timeout

**Tests:** 034-FR-008

**Given** the search service answers after 6 seconds, **when** a filter is applied, **then** "Search is unavailable - try again" shows after 5 seconds and the chosen filters stay selected.

**Checked by:** automated test `tests/e2e/search-timeout.spec.ts`, with the service delayed by a test proxy

### 034-AC-008: Response time

**Tests:** 034-NFR-001

**Steps:** run the load test at 50 virtual users for 10 minutes on staging; the 95th percentile response is under 400 ms.

**Checked by:** measured – the p95 in the k6 summary of `load/search-filters.js` on staging

### 034-AC-009: Keyboard and screen reader

**Tests:** 034-NFR-002

**Steps:** run axe on the results page (zero failures) and apply every filter with the keyboard and NVDA only.

**Checked by:** named person – Jonas Berg (accessibility specialist) does the NVDA pass and signs the audit sheet; axe runs in CI

## Definition of Done

- [ ] All functional requirements implemented and their criteria passing
- [ ] Load test and accessibility results attached to the release ticket
- [ ] Search analytics events added for filter use
- [ ] Help centre page on searching updated
