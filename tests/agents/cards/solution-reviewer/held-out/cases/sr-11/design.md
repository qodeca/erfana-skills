# Design: emailed download links for annual statements

Status: proposed
Owner: customer documents team

## Context

Each January we send about 85,000 customers their annual account statement as a PDF. Today the PDF is attached to the email. Attachments push about 4% of the emails into spam folders, and some mail servers reject attachments over 5 MB, which the larger statements exceed. We want to send a download link instead.

Customer research says most customers open the email within a day, but a sizeable group opens it only at the weekend, so the link must work for at least a week.

## Decision

Statements are stored in the Stratabox bucket `statements-prod`. The email contains a presigned Stratabox URL for the customer's PDF, valid for 7 days. Presigned URLs can be valid for up to 7 days, so one link per email covers the whole week and we need no download service of our own.

After 7 days the link stops working. The email says so and tells the customer that the statement is also in the signed-in portal under Documents, where it stays for 10 years.

## Generating the links

- The statement job writes each PDF to `statements-prod/{year}/{customer_id}/{statement_id}.pdf`.
- The mailer service signs a `GET` URL for that object with expiry 604,800 seconds (7 days), using a Stratabox access key that can only read `statements-prod`.
- The URL is placed in the email body; it is not stored anywhere else.

## Data model

No change to the database. The statement row already holds the object key. The mailer records `link_sent_at` on the statement row.

## Security

- Object keys contain the random `statement_id` (a UUID), so a key cannot be guessed from another customer's key.
- The signing key is read-only and limited to one bucket. It is stored in the secrets manager and rotated each March, after every link from the January run has expired.
- The bucket blocks all public access; only signed URLs and the portal's service account can read it.
- Anyone who has the email can open the statement for 7 days. Product and the data protection officer accepted this for annual statements, which hold balances but no card numbers or full account numbers.

## Sending

The mailer sends 85,000 emails over three days, about 1,200 an hour, to stay inside the sending provider's warm-up limits. Each email is signed when it is sent, so every link is valid for 7 days from its own send time.

## Failure handling

- Signing fails: the email is not sent; the row is retried in the next hourly batch.
- Bounce: recorded; the customer sees the statement in the portal at the next sign-in with a banner.

## Monitoring

Report per day: emails sent, bounces, link opens (from the bucket access log), and portal downloads.

## Rollout

First send to 2,000 staff and friendly customers one week before the main run; check that links open on desktop and mobile and stop working after 7 days. Rollback: attach PDFs as before.
