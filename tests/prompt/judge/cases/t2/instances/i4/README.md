# Orders export

`data/orders.csv` is the weekly export from the shop. `data/manifest.json` is written by the export and gives the number of orders in it.

The importer reads `out/orders.json` in the format of `schema/orders.schema.json`. Check the file with `node scripts/validate.mjs` before handing it over.

Export format: comma-separated, first line is the header, prices in the order's currency with a dot as the decimal separator, dates as `YYYY-MM-DD`.
