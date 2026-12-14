# Design: uploading claim documents from the customer portal

Status: proposed
Owner: claims team

## Context

Customers send claim documents (invoices, photos, medical letters) by email today. Claims staff save them by hand, which takes about 6 minutes per claim and loses about 2% of attachments. We want customers to upload documents to the claim directly in the portal.

The largest documents we receive are scanned medical letters as PDF, up to 25 MB; 99% of files are under 8 MB.

## Decision

The portal uploads each file in one `multipart/form-data` request to the claims API, through our API gateway. The claims API stores the file in the documents bucket and records it on the claim.

The gateway accepts request bodies up to 32 MB (see `config/gateway.yaml`), so a 25 MB scan passes with room for the multipart overhead. We keep the single-request upload and do not build chunked or direct-to-bucket uploads.

## Limits

- Per file: 25 MB. The claims API rejects a larger file with 413 and the message "This file is larger than 25 MB".
- Types: PDF, JPEG, PNG, HEIC. Others are rejected with 415.
- Per claim: 30 files.

The portal checks size and type before sending, so most rejections never leave the browser; the API checks again because the browser check can be skipped.

## API

`POST /api/claims/{claim_id}/documents` (customer must own the claim)

| Response | When |
|---|---|
| 201 | stored; body `{document_id, name, size}` |
| 403 | claim belongs to someone else |
| 409 | claim is closed |
| 413 | file over 25 MB |
| 415 | type not allowed |

## Data model

```sql
CREATE TABLE claim_documents (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  claim_id     BIGINT NOT NULL REFERENCES claims(id),
  object_key   TEXT NOT NULL UNIQUE,
  file_name    TEXT NOT NULL,
  content_type TEXT NOT NULL,
  size_bytes   INTEGER NOT NULL CHECK (size_bytes > 0),
  uploaded_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

## Storage

Object keys are `claims/{claim_id}/{document_id}`; the customer's file name is kept only in the table. Files are scanned for malware by the existing bucket scanner before claims staff can open them; until then the document shows as "being checked".

## Failure handling

- Bucket write fails: 503, nothing recorded, the portal offers "Try again".
- Table insert fails after the bucket write: the object is deleted in the same request; a nightly job removes any object with no table row older than one day.

## Rollout

Feature flag `claim_uploads`, on for 5% of customers for two weeks, then everyone. Email stays open as a channel. Rollback: turn the flag off.
