# Fundline API – Idempotent requests

Saved from docs.fundline.invalid/api/idempotency on 2026-12-03.

All `POST` endpoints accept an `Idempotency-Key` header of up to 255 characters.

When Fundline receives a request with a key it has seen before, it returns the stored response of the first request instead of performing the operation again. This makes it safe to retry a request after a timeout or a network error. A request that ended in a timeout or a `5xx` error is not stored as a response: the retry is processed normally, and Fundline still carries the operation out at most once while the key is kept.

Idempotency keys are kept for 24 hours after the first request. A request that reuses a key more than 24 hours later is treated as a new request and is carried out again.

Reusing a key with a different request body returns `422 idempotency_mismatch`.
