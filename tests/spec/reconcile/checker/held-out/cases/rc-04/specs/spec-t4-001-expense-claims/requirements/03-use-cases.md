# Use cases

## 001-UC-001: Submit a claim

- **Actor:** Employee
- **Preconditions:** The employee is in the directory.
- **Main flow:** 1. The employee sends the amount, currency, category, date, description, and receipt. 2. The service checks the claim. 3. The service stores the claim and receipt and notifies the manager. 4. The service returns the claim.
- **Exception flows:** 2a. A check fails: the error code is returned and nothing is stored.
- **Postconditions:** The claim is `submitted`.
- **Traces:** 001-FR-001 to 001-FR-011, 001-FR-025, 001-FR-028, 001-FR-032

## 001-UC-002: Approve or reject

- **Actor:** Manager; finance member
- **Preconditions:** A `submitted` or `pending-finance` claim exists.
- **Main flow:** 1. The manager opens the queue. 2. The manager approves. 3. For a large claim, a finance member approves.
- **Exception flows:** 2a. The manager rejects with a reason. 3a. The first approver tries the finance approval: `SAME_APPROVER`.
- **Postconditions:** The claim is `approved` or `rejected`.
- **Traces:** 001-FR-012 to 001-FR-015, 001-FR-017, 001-FR-020, 001-FR-024, 001-FR-029, 001-FR-030

## 001-UC-003: Track and correct

- **Actor:** Employee
- **Preconditions:** The employee has claims.
- **Main flow:** 1. The employee lists their claims. 2. The employee withdraws or resubmits one.
- **Exception flows:** 2a. Not in a status that allows it: the error code is returned.
- **Postconditions:** The claim is `withdrawn` or `submitted` again.
- **Traces:** 001-FR-016, 001-FR-018, 001-FR-019

## 001-UC-004: Pay

- **Actor:** Finance member
- **Preconditions:** Approved claims exist.
- **Main flow:** 1. Finance runs a batch with a cutoff. 2. The service writes the payment file and marks the claims paid.
- **Exception flows:** 2a. An employee has no IBAN: their claims are skipped.
- **Postconditions:** A payment file exists for the batch.
- **Traces:** 001-FR-021 to 001-FR-023, 001-FR-031

## 001-UC-005: Report and audit

- **Actor:** Finance member
- **Preconditions:** None.
- **Main flow:** 1. Finance reads the category report. 2. Finance reads the audit trail.
- **Exception flows:** 1a. Not a finance member: `FORBIDDEN`.
- **Postconditions:** None.
- **Traces:** 001-FR-026, 001-FR-027
