# Acceptance criteria

| ID | Tests | Criterion |
|----|-------|-----------|
| 001-AC-001 | 001-FR-001 | Given Eva is signed in, when she submits 42.00 EUR of travel dated yesterday, then the claim comes back with a new id, status `submitted`, and version 1. |
| 001-AC-002 | 001-FR-002 | Given an amount of 0, 12.5, or 500001 cents, when it is submitted, then it fails with `INVALID_AMOUNT`. |
| 001-AC-003 | 001-FR-003 | Given currency `CHF`, when the claim is submitted, then it fails with `UNSUPPORTED_CURRENCY`. |
| 001-AC-004 | 001-FR-004 | Given category `gifts`, when the claim is submitted, then it fails with `INVALID_CATEGORY`. |
| 001-AC-005 | 001-FR-005 | Given a date tomorrow it fails with `INVALID_DATE`; given a date 91 days ago it fails with `TOO_OLD`. |
| 001-AC-006 | 001-FR-006 | Given 80.00 EUR and no receipt, when the claim is submitted, then it fails with `RECEIPT_REQUIRED`; 70.00 EUR without a receipt succeeds. |
| 001-AC-007 | 001-FR-007 | Given a receipt `scan.docx`, when the claim is submitted, then it fails with `INVALID_RECEIPT`. |
| 001-AC-008 | 001-FR-008 | Given a 6 MB PDF receipt, when the claim is submitted, then it fails with `INVALID_RECEIPT`. |
| 001-AC-009 | 001-FR-009 | Given an open claim of 42.00 EUR dated yesterday, when the same claim is submitted again, then it fails with `DUPLICATE`. |
| 001-AC-010 | 001-FR-010 | Given a 40.00 EUR meals claim for a date, when a 25.00 EUR meals claim for the same date is submitted, then it fails with `MEAL_LIMIT`. |
| 001-AC-011 | 001-FR-011 | Given 100.00 USD at a rate of 0.92, when it is submitted, then the EUR equivalent is 9200 cents. |
| 001-AC-012 | 001-FR-012 | Given Eva's claim, when Jon tries to approve it, then it fails with `FORBIDDEN`. |
| 001-AC-013 | 001-FR-013 | Given a 1,200.00 EUR claim Omar approved as manager, when Omar gives the finance approval, then it fails with `SAME_APPROVER`. |
| 001-AC-014 | 001-FR-014 | Given a 1,200.00 EUR claim, when the manager approves it, then it is `pending-finance`; when Lena then approves, it is `approved`. |
| 001-AC-015 | 001-FR-015 | Given a reject with an empty reason or a 501-character reason, then it fails with `INVALID_REASON`. |
| 001-AC-016 | 001-FR-016 | Given an approved claim, when its owner withdraws it, then it fails with `NOT_WITHDRAWABLE`. |
| 001-AC-017 | 001-FR-017 | Given a paid claim, when anyone tries to reject it, then it fails with `INVALID_TRANSITION`. |
| 001-AC-018 | 001-FR-018 | Given a rejected claim, when its owner resubmits it with a new description, then it has the same id, version 2, and status `submitted`. |
| 001-AC-019 | 001-FR-019 | Given three claims, when the owner lists them, then the newest is first. |
| 001-AC-020 | 001-FR-020 | Given claims from Eva (Monday) and Jon (Tuesday), when Omar opens his queue, then Eva's claim is first. |
| 001-AC-021 | 001-FR-021 | Given two approved claims of Eva and one of Jon, when finance runs a batch, then there are two payment lines and all three claims are `paid` with the batch id. |
| 001-AC-022 | 001-FR-022 | Given a payment line of 1250 cents, when the file is written, then its `amount_eur` field is `12.50`. |
| 001-AC-023 | 001-FR-023 | Given an approved claim of Kai, who has no IBAN, when a batch runs, then the claim is in `skipped`, has no payment line, and stays `approved`. |
| 001-AC-024 | 001-FR-024 | Given a claim, when it is rejected, then the outbox holds a `claim-rejected` message to its owner. |
| 001-AC-025 | 001-FR-025 | Given Eva submits a claim, then the outbox holds a `claim-submitted` message to Omar. |
| 001-AC-026 | 001-FR-026 | Given a claim submitted and approved, when the audit trail is read, then it holds two entries for the claim, `null` to `submitted` and `submitted` to `approved`. |
| 001-AC-027 | 001-FR-027 | Given approved travel claims in March, when finance reads the year's report, then March shows their travel total. |
| 001-AC-028 | 001-FR-028 | Given a valid body, when `POST /claims` is called, then the status is 201. |
| 001-AC-029 | 001-FR-029 | Given a submitted claim, when its manager calls `POST /claims/{id}/approve`, then the status is 200. |
| 001-AC-030 | 001-FR-030 | Given Omar has one claim waiting, when he calls `GET /approvals`, then it is in the list. |
| 001-AC-031 | 001-FR-031 | Given approved claims, when finance calls `POST /payments`, then the status is 201 with the batch summary. |
| 001-AC-032 | 001-FR-032 | Given a receipt named `../../escape.pdf`, when the claim is stored, then the file lands inside the claim's receipt folder. |
| 001-AC-033 | 001-NFR-001 | Given no `X-Signature`, when any endpoint is called, then the status is 401. |
| 001-AC-034 | 001-NFR-002 | Given a stored claim, when the data file is read, then `amountCents` and `eurCents` are integers. |
| 001-AC-035 | 001-NFR-003 | Given a batch, when its summary is returned, then each IBAN reads `****` and four characters. |
| 001-AC-036 | 001-NFR-004 | Given any status change, when it is recorded, then one line is appended to the audit file and earlier lines are unchanged. |
| 001-AC-037 | 001-NFR-005 | Given 250 claims, when `GET /claims?limit=5000` is called, then 200 come back. |
| 001-AC-038 | 001-NFR-006 | Given `content-type: text/plain`, when `POST /claims` is called, then the status is 415. |
| 001-AC-039 | 001-NFR-007 | Given a claim created 8 years ago, when the purge runs, then it is gone. |
| 001-AC-040 | 001-NFR-008 | Given a failing request, when it ends, then one JSON line with the code, method, and path is on standard error. |

## Definition of done

- Every criterion above passes against the running service.
- Finance has checked one payment file against the bank's import format.
