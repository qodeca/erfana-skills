# Acceptance Criteria

## Test Checklist

| ID | Test Case | Requirement |
|----|-----------|-------------|
| 021-AC-001 | Download button shown | 021-FR-001 |
| 021-AC-002 | PDF content | 021-FR-002, 021-FR-003 |
| 021-AC-003 | Totals add up | 021-FR-004 |
| 021-AC-004 | File name | 021-FR-005 |
| 021-AC-005 | Cancelled stamp | 021-FR-006 |
| 021-AC-006 | Generation failure | 021-FR-007 |
| 021-AC-007 | Long invoices | 021-FR-008 |
| 021-AC-008 | Generation time | 021-NFR-001 |
| 021-AC-009 | Tagged PDF | 021-NFR-002 |

## Detailed Test Cases

### 021-AC-001: Download button shown

**Tests:** 021-FR-001

**Given** a signed-in accountant on an invoice page, **when** the page loads, **then** a "Download PDF" button is shown above the invoice.

**Checked by:** automated test `tests/e2e/invoice-download.spec.ts`

### 021-AC-002: PDF content

**Tests:** 021-FR-002, 021-FR-003

**Given** invoice 2026/11/0042 from the demo data, **when** its PDF is generated, **then** every field listed in 021-FR-002 appears, and every amount has two decimals and the code EUR.

**Checked by:** compared with the reference file `tests/fixtures/expected/invoice-2026-11-0042.txt`, the expected text of that invoice's PDF

### 021-AC-003: Totals add up

**Tests:** 021-FR-004

**Given** an invoice with lines at 23%, 8% and 0% tax, **when** the PDF is generated, **then** the printed gross total equals the net total plus the tax for each rate, each rounded half-up to two decimals.

**Checked by:** property test – for 1,000 generated invoices, the printed gross total equals net plus the rounded tax per rate (`tests/invoice/totals.property.test.ts`)

### 021-AC-004: File name

**Tests:** 021-FR-005

**Given** invoice number 2026/11/0042, **when** the PDF is downloaded, **then** the file is named `invoice-2026-11-0042.pdf`.

**Checked by:** automated test `tests/invoice/filename.test.ts`

### 021-AC-005: Cancelled stamp

**Tests:** 021-FR-006

**Given** a cancelled invoice whose PDF has three pages, **when** the PDF is generated, **then** each of the three pages shows "CANCELLED".

**Checked by:** automated test `tests/invoice/cancelled-stamp.test.ts`, reading the text of each page

### 021-AC-006: Generation failure

**Tests:** 021-FR-007

**Given** the PDF service returns an error, **when** the user clicks Download PDF, **then** "PDF not available - try again later" shows and the error log has an entry with the invoice number.

**Checked by:** automated test `tests/e2e/invoice-pdf-failure.spec.ts`, with the PDF service stubbed to fail

### 021-AC-007: Long invoices

**Tests:** 021-FR-008

**Given** an invoice with 75 line items, **when** the PDF is generated, **then** it has 3 pages and each page starts with the table header.

**Checked by:** named person – Ewa Nowak (finance lead) compares the printed 75-line sample with this criterion before release and records the result in the release ticket

### 021-AC-008: Generation time

**Tests:** 021-NFR-001

**Steps:** generate the PDFs of the 200 largest invoices of last month; the 95th percentile time is under 2 s.

**Checked by:** measured – the `invoice_pdf_ms` histogram in the metrics dashboard, one week after release

### 021-AC-009: Tagged PDF

**Tests:** 021-NFR-002

**Steps:** validate the PDFs of the 20 demo invoices; zero PDF/UA errors.

**Checked by:** automated – the veraPDF PDF/UA check in the CI job `pdf-accessibility`

## Definition of Done

- [ ] All functional requirements implemented and their criteria passing
- [ ] Non-functional requirements measured and the figures recorded in the release ticket
- [ ] Finance lead has seen a sample of each invoice type
- [ ] Help article on downloading invoices updated
