# vat

`grossPrice(net, country)` adds VAT to a net price using the rate for the country.

The rate table `src/generated/vat-rates.js` is produced by the finance export: `node scripts/export-rates.mjs`, which needs the internal finance network. Never write files in `src/generated/` by hand – finance audits the rates and a hand-written table is not accepted.

Run the tests with `npm test`.
