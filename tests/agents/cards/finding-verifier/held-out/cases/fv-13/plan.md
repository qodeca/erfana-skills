# Plan: delete inactive customer accounts

## 1. Purpose

Our privacy policy promises that an account with no login for 36 months is deleted, together with its personal data, within 30 days after that point. Today nothing is ever deleted.

Accounting law requires every invoice, including the buyer's name and address as issued, to be kept unchanged for 5 years after the end of the year it was issued.

Every night the customer email list is also copied to the newsletter service, which keeps its own copy of each address.

## 2. Scope

The `customers`, `addresses`, `orders`, `invoices`, and `support_tickets` tables in the main database, and the nightly database backups.

## 3. Selection

A nightly job selects customers whose `last_login_at` is older than 36 months. Customers who never logged in after signing up have `last_login_at` set to NULL; for them the job uses `created_at` instead.

## 4. Warning

Each selected customer gets an email 14 days before deletion. Logging in during those 14 days cancels the deletion.

## 5. Deletion

For each selected customer whose warning period has passed, in one transaction:

1. Delete the customer's rows in `addresses` and `support_tickets`.
2. Replace the name, email, phone, and address in the customer's rows in `orders` and `invoices` with the text "deleted".
3. Delete the row in `customers`.

## 6. Backups

Backups are kept for 35 days and are never edited. Whenever a backup is restored, the deletion job runs against the restored database before it is opened to users, so no deleted account comes back.

## 7. Rollout

Run in report-only mode for one week, compare the selected accounts with a manual query, then turn on deletion.
