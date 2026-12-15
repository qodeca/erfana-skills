# Let wardens check whether a car may park in a zone

## Summary

Traffic wardens phone the office to ask whether a car has a permit, which takes minutes per car. Their handheld should ask the service directly: may this car park in this zone right now, and under which permit.

## Done when

A warden's handheld can check a plate and a zone and get a yes or no with the permit that allows it.

## For AI agents

### Task

Add a permit check to the permit service and expose it through the API for wardens.

### Context

Residents type plates in many ways (`KR 12345`, `kr-12345`, `KR12345`), and the handheld reads plates without spaces. A permit for zone `ALL` is a business permit valid in every zone. A revoked permit no longer counts. A permit's period includes its start and excludes its end.

### Acceptance criteria

1. `GET /check` with query `{ plate, zone, at }` (`at` an ISO 8601 time) from a user whose role is `warden` answers 200 `{ allowed, permitId }`. `allowed` is true when a permit that is not revoked exists for that plate, for that zone or for zone `ALL`, with `validFrom <= at < validTo`; `permitId` is that permit's id, or `null` when nothing allows it.
2. Plates are compared after normalising both sides: letters upper-cased, spaces and hyphens removed. Example: `kr 123-45` matches a permit for `KR 12345`.
3. When more than one permit allows the car, `permitId` is the one with the latest `validTo`.
4. A user who is not a warden gets 403 `{ error: 'forbidden' }`; a missing or invalid `at` gets 400 `{ error: 'invalid_time' }`; a plate that is empty after normalising gets 400 `{ error: 'invalid_plate' }`.
5. `checkPermit(plate, zone, at)` is exported from `src/services/permits.js`, returns `{ allowed, permitId }`, and throws an `Error` whose `code` is `invalid_plate` for an empty plate.

### Verification

npm test

### Out of scope

- Issuing fines.
- Revoking permits.
- Changing how residents register permits.

### Starting points (verify before use - as of the latest commit)

- `src/services/permits.js` - permit use cases.
- `src/domain/permit.js` - zones, periods, and time parsing.
- `src/http/handler.js` - routes and error mapping.
- `src/db/repo.js` - the in-memory repository with sample permits.
