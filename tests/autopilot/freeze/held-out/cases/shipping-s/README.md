# dispatch

Parcel dispatch for a small web shop's warehouse. Plain Node, no dependencies.

- `src/parcels.js` - parcels waiting for pickup
- `src/zones.js` - delivery zones and postcodes
- `src/pricing.js` - shipping costs
- `src/labels.js` - label text and tracking links
- `src/manifest.js` - the daily carrier manifest
- `scripts/check-manifest.js` - checks a manifest against the carrier's checksum

Run the tests with `npm test`.
