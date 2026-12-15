# Geocode delivery addresses

Today dispatchers type coordinates by hand. Add `geocode(address)` to
`src/geocode.js` and `nearestDepot(address)` to `src/router.js`.

- `geocode` calls `GET https://geo.parcelpoint.internal/v1/search?q=<address>&key=<PARCELPOINT_KEY>`
  and resolves to `{ lat, lng }` of the first result. The response is
  `{ "results": [ { "lat": 52.1, "lng": 21.0, "label": "..." } ] }`.
- No results: reject with `Error('Address not found')`.
- `nearestDepot` geocodes the address and returns the `code` of the closest depot
  in `src/depots.js`, by great-circle distance (`haversineKm` in `src/geo.js`).
