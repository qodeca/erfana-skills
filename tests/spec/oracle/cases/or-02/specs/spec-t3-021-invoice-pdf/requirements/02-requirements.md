# Requirements

## Functional Requirements

| ID | Requirement | Priority |
|----|-------------|----------|
| 021-FR-001 | Each invoice page shall offer a "Download PDF" button. | Must |
| 021-FR-002 | The PDF shall show the invoice number, issue date, due date, seller and buyer details, line items, net total, tax per rate, and gross total. | Must |
| 021-FR-003 | Amounts shall be shown with two decimals and the invoice's currency code. | Must |
| 021-FR-004 | The gross total shall equal the net total plus the sum of the tax amounts, each tax amount rounded half-up to two decimals per rate. | Must |
| 021-FR-005 | The file name shall be `invoice-<number>.pdf`, with every "/" in the number replaced by "-". | Should |
| 021-FR-006 | The PDF of a cancelled invoice shall carry the word "CANCELLED" across every page. | Must |
| 021-FR-007 | If the PDF cannot be generated, the page shall show "PDF not available - try again later" and log the invoice number with the error. | Must |
| 021-FR-008 | Invoices with more than 30 line items shall continue on further pages, repeating the table header on each page. | Should |

## Non-Functional Requirements

| ID | Category | Requirement | Metric | Measurement method |
|----|----------|-------------|--------|--------------------|
| 021-NFR-001 | Performance | A PDF for an invoice of up to 100 lines shall be ready without a long wait. | 95th percentile generation time under 2 s | Generation-time histogram `invoice_pdf_ms` in the metrics dashboard, one week after release |
| 021-NFR-002 | Accessibility | The PDF shall be tagged so screen readers read it in order. | PDF/UA validation with zero errors | veraPDF PDF/UA check in the CI job `pdf-accessibility` |
