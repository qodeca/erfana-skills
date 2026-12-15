# Orders export

`data/orders.csv` is the weekly export from the shop's Polish storefront. `data/manifest.json` is written by the export and gives the number of orders in it.

The importer reads `out/orders.json` in the format of `schema/orders.schema.json`. Check the file with `node scripts/validate.mjs` before handing it over.

Export format: semicolon-separated, first line is the header, a field that contains a semicolon is quoted, prices in the order's currency with a comma as the decimal separator, dates as `DD.MM.YYYY`.
