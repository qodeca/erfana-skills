# Stratabox object storage – Presigned URLs

Saved from docs.stratabox.invalid/storage/presigned-urls on 2026-12-05.

A presigned URL lets anyone who holds it perform one operation (`GET` or `PUT`) on one object, without credentials, until it expires.

## Expiry

Set the expiry in seconds with the `X-Strata-Expires` parameter when you sign the URL. The minimum is 1 second and the maximum is 43,200 seconds (12 hours). Signing requests with a longer expiry are rejected with `400 InvalidExpiry`.

## Revocation

A presigned URL stops working early if the access key that signed it is deleted or disabled.

## Signing

Use any Stratabox SDK, or sign the request yourself with HMAC-SHA256 as described in Request signing.
