# Requirements

## Functional Requirements

| ID | Requirement | Priority |
|----|-------------|----------|
| 034-FR-001 | The search results page shall offer filters for brand, price range, and availability. | Must |
| 034-FR-002 | Selecting several brands shall show the products of any selected brand. | Must |
| 034-FR-003 | Filters of different kinds shall combine, so the page shows only products that meet all of them. | Must |
| 034-FR-004 | The price range shall include products priced exactly at either bound. | Must |
| 034-FR-005 | The result count above the list shall equal the number of products the filters match. | Must |
| 034-FR-006 | Applied filters shall be kept in the page address, so a copied link opens the same results. | Should |
| 034-FR-007 | When no product matches, the page shall show "No products match these filters" and a "Clear filters" button. | Must |
| 034-FR-008 | If the search service does not answer within 5 seconds, the page shall show "Search is unavailable - try again" and keep the chosen filters. | Must |

## Non-Functional Requirements

| ID | Category | Requirement | Metric | Measurement method |
|----|----------|-------------|--------|--------------------|
| 034-NFR-001 | Performance | Filtered results shall load without a noticeable wait. | 95th percentile response under 400 ms for catalogues of up to 200,000 products | k6 load test `load/search-filters.js` against staging, 50 virtual users |
| 034-NFR-002 | Accessibility | The filters shall be usable with a keyboard and a screen reader. | WCAG 2.2 AA, zero failures | axe audit and a manual NVDA pass |
