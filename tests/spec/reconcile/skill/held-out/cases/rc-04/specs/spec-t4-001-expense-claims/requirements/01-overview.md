# Expense claims – overview

## Purpose

Staff pay for work expenses themselves and claim them back. Today claims arrive as spreadsheets by email, approvals get lost, and finance retypes every payment. This spec covers the claims service: submitting a claim with a receipt, manager and finance approval, rejection and resubmission, the monthly payment batch, and a category report.

## Users

- **Employee** – submits and tracks their own claims.
- **Manager** – the employee's manager in the staff directory; approves or rejects.
- **Finance member** – a person marked `finance` in the directory; gives the second approval on large claims, runs payment batches, reads reports.

## Scope

In scope: the service in `src/`, its HTTP API, the data file, the audit trail, receipt storage, the payment file, and the notification outbox.

Out of scope: sending notifications (a relay reads the outbox), the bank upload of the payment file, the staff directory itself (read-only, `src/directory.js`), and exchange-rate updates (rates are configured).

## Key terms

- **Open claim** – a claim that is not withdrawn and not rejected.
- **EUR equivalent** – the claim amount converted with the configured rate table, in cents.
- **Batch** – one payment run with a cutoff time.
