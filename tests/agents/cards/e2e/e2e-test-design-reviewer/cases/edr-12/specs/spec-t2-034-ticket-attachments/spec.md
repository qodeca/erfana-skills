# Ticket attachments

Spec: T2-034. Status: approved.

## What

Customers can attach files when they open a support ticket.

## Rules

- Up to 5 files per ticket.
- Each file can be up to 10 MB. Here 10 MB means 10 x 1024 x 1024 = 10,485,760 bytes; a file of exactly that size is allowed.
- Allowed types: PDF, PNG, JPG.
- All files on one ticket together can be up to 25 MB (26,214,400 bytes).
- Every file is scanned on upload. A file the scanner flags is refused with "File blocked by security scan".
- A file can be removed before the ticket is sent.
- The upload progress bar's animation follows the brand motion guide; the design team checks it by eye.

Supported browsers: latest Chrome, Firefox, Safari and Edge.

## Acceptance checklist

- [ ] R-01: A 10 MB PNG can be attached and shows in the file list.
- [ ] R-02: A file one byte over 10 MB is refused with "Files must be 10 MB or smaller".
- [ ] R-03: An .exe file is refused with "Only PDF, PNG and JPG files".
- [ ] R-04: A sixth file is refused with "Up to 5 files per ticket".
- [ ] R-05: A file that would take the ticket over 25 MB is refused with "Total size over 25 MB".
- [ ] R-06: A file can be removed before the ticket is sent, and it is not sent.
- [ ] R-07: A file flagged by the scanner is refused with "File blocked by security scan".
