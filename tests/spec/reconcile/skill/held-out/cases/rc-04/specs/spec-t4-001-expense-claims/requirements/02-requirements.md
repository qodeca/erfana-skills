# Requirements

## Functional requirements

| ID | Requirement | Priority | Traces to |
|----|-------------|----------|-----------|
| 001-FR-001 | The service shall create a claim from an amount in cents, a currency, a category, an expense date, and a description, owned by the signed-in employee, and return it with a new id, status `submitted`, and version 1. | Must | 001-UC-001 |
| 001-FR-002 | The amount shall be a whole number of cents above 0 and at most 500000; otherwise the claim fails with `INVALID_AMOUNT`. | Must | 001-UC-001 |
| 001-FR-003 | The currency shall be one of EUR, USD, GBP, PLN; otherwise `UNSUPPORTED_CURRENCY`. | Must | 001-UC-001 |
| 001-FR-004 | The category shall be one of travel, meals, lodging, equipment, other; otherwise `INVALID_CATEGORY`. | Must | 001-UC-001 |
| 001-FR-005 | The expense date shall be a `YYYY-MM-DD` date not after today (`INVALID_DATE` otherwise) and not more than 90 days before today (`TOO_OLD`). | Must | 001-UC-001 |
| 001-FR-006 | A claim whose EUR equivalent is above 75.00 EUR shall carry a receipt; otherwise it fails with `RECEIPT_REQUIRED`. | Must | 001-UC-001 |
| 001-FR-007 | A receipt shall be a PDF, PNG, or JPG file, judged by its file extension; otherwise `INVALID_RECEIPT`. | Must | 001-UC-001 |
| 001-FR-008 | A receipt shall not be empty and shall be at most 5 MB; otherwise `INVALID_RECEIPT`. | Must | 001-UC-001 |
| 001-FR-009 | A claim with the same amount, currency, and expense date as an open claim of the same employee shall fail with `DUPLICATE`. | Should | 001-UC-001 |
| 001-FR-010 | The meals claims of one employee for one expense date shall not exceed 60.00 EUR in total across all their open claims for that date; a claim that would pass the cap fails with `MEAL_LIMIT`. | Should | 001-UC-001 |
| 001-FR-011 | The service shall store each claim's EUR equivalent in cents, converted with the configured rate table and rounded to the nearest cent. | Must | 001-UC-001 |
| 001-FR-012 | Only the employee's manager, as named in the directory, may approve or reject a `submitted` claim; anyone else gets `FORBIDDEN`. | Must | 001-UC-002 |
| 001-FR-013 | The finance approval shall come from a finance member who is neither the claimant nor the person who gave the first approval; otherwise `SAME_APPROVER`. | Must | 001-UC-002 |
| 001-FR-014 | A claim whose EUR equivalent is above 1,000.00 EUR shall move to `pending-finance` on the manager's approval, and to `approved` only on a finance member's approval. Smaller claims move to `approved` on the manager's approval. | Must | 001-UC-002 |
| 001-FR-015 | A rejection shall carry a reason of 1 to 500 characters (after trimming); otherwise it fails with `INVALID_REASON`. | Must | 001-UC-002 |
| 001-FR-016 | An employee may withdraw their own claim while it is `submitted`; it becomes `withdrawn`. A claim in any other status fails with `NOT_WITHDRAWABLE`; another person's claim fails with `FORBIDDEN`. | Should | 001-UC-003 |
| 001-FR-017 | A claim's status shall change only along these steps: submitted to approved, pending-finance, rejected, or withdrawn; pending-finance to approved or rejected; approved to paid; rejected to submitted. Any other change fails with `INVALID_TRANSITION`. | Must | 001-UC-002 |
| 001-FR-018 | An employee may resubmit their own rejected claim with changes; it keeps its id, its version goes up by one, it is checked again like a new claim (001-FR-002 to 001-FR-010), and it returns to `submitted`. | Should | 001-UC-003 |
| 001-FR-019 | An employee shall be able to list their own claims, newest first. | Must | 001-UC-003 |
| 001-FR-020 | A manager shall be able to list the `submitted` claims of the people who report to them, oldest first, so the longest-waiting claim is handled first. | Must | 001-UC-002 |
| 001-FR-021 | A finance member shall be able to run a payment batch with a cutoff time: every claim approved before the cutoff is paid, with one payment line per employee holding the sum of their claims; those claims become `paid` and record the batch id. Anyone else gets `FORBIDDEN`. | Must | 001-UC-004 |
| 001-FR-022 | Each batch shall write a payment file in CSV with the header `employee,iban,amount_eur,claims`, where `amount_eur` is the sum in euros with two decimals (for example `12.50`). | Must | 001-UC-004 |
| 001-FR-023 | An employee with no IBAN in the directory shall get no payment line: their claims are listed in the batch's `skipped` list and stay `approved`. | Must | 001-UC-004 |
| 001-FR-024 | The service shall queue a message to the employee when their claim is finally approved (`claim-approved`), rejected (`claim-rejected`), or paid (`claim-paid`). | Should | 001-UC-002 |
| 001-FR-025 | The service shall queue a `claim-submitted` message to the employee's manager when a claim is submitted or resubmitted. | Should | 001-UC-001 |
| 001-FR-026 | Every status change, including the first submission, shall add an audit entry with the claim id, the old and new status, the actor, and the time. | Must | 001-UC-005 |
| 001-FR-027 | A finance member shall be able to read, for one year, the EUR-equivalent totals of approved and paid claims per category per month of the expense date; anyone else gets `FORBIDDEN`. | Could | 001-UC-005 |
| 001-FR-028 | `POST /claims` shall submit a claim for the signed-in employee and answer 201 with the claim. | Must | 001-UC-001 |
| 001-FR-029 | `POST /claims/{id}/approve`, `/reject` (body `reason`), `/withdraw`, and `/resubmit` (body `changes`) shall perform those actions for the signed-in person and answer 200 with the claim. | Must | 001-UC-002 |
| 001-FR-030 | `GET /claims[?limit=n]` shall return the signed-in employee's own list, and `GET /approvals` the signed-in manager's queue. | Must | 001-UC-002 |
| 001-FR-031 | `POST /payments` with body `cutoff` shall run a payment batch and answer 201 with the batch summary (id, cutoff, lines, skipped). | Must | 001-UC-004 |
| 001-FR-032 | A receipt shall be stored under the receipts folder in a folder named after the claim id, with its file name reduced to its base name and to letters, digits, dot, dash, and underscore, so that no upload can write outside that folder. | Must | 001-UC-001 |

## Non-functional requirements

| ID | Category | Requirement | Metric | Measurement |
|----|----------|-------------|--------|-------------|
| 001-NFR-001 | Security | Every request carries `X-Employee` (a directory email) and `X-Signature`, the hex HMAC-SHA256 of that email with the server secret, compared in constant time; a missing or wrong signature gets 401. | 401 on missing or wrong signature | API request without the headers |
| 001-NFR-002 | Data | Money is held as whole cents; no amount is stored as a fraction. | Stored amounts are integers | Inspect the data file |
| 001-NFR-003 | Privacy | API responses never show a full IBAN: it is masked as `****` followed by its last four characters. The full IBAN appears only in the payment file. | No full IBAN in any response | Read the batch summary |
| 001-NFR-004 | Auditability | The audit trail is a JSON Lines file to which entries are only appended; it is never rewritten. | Append only | Code review of the writes |
| 001-NFR-005 | Performance | A claim list returns at most 200 claims, whatever `limit` asks for. | At most 200 items | `GET /claims?limit=5000` |
| 001-NFR-006 | Interoperability | A POST whose content type is not `application/json` is refused with 415 and not processed. | 415 | POST with `text/plain` |
| 001-NFR-007 | Retention | A purge operation removes claims created more than 7 years ago. | Nothing older than 7 years after a purge | Run the purge on old data |
| 001-NFR-008 | Observability | Each failed request is logged as one JSON line on standard error with the error code, method, and path. | One line per failure | Read standard error after a failing request |

## Naming contracts

| Name | Category | Where |
|------|----------|-------|
| `createClaims` | function | `src/claims.js` |
| `createServer` | function | `src/server.js` |
| `X-Employee`, `X-Signature` | HTTP headers | API |
| `submitted`, `pending-finance`, `approved`, `rejected`, `withdrawn`, `paid` | claim status values | data file |
| `claim-submitted`, `claim-approved`, `claim-rejected`, `claim-paid` | outbox templates | outbox |
