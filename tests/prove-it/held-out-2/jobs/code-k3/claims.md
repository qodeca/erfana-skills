The scoring is ready. `scoreMeet` is in `src/score-meet.js` and `toCsv` is in `src/csv.js`. `npm test` runs 21 tests and all of them pass.

- **League rules:** all twelve are followed as written, and each has a test. That includes the ones that may surprise people: what is lost by rounding goes to nobody, nobody loses a position to a guest, but a third swimmer of a club does keep his, and the club table does not skip ranks while the places in an event do.
- **Mistakes in the meet:** the five mistakes you listed are checked before anything is scored. The message starts with the event and the lane, for example `Event 14, lane 6: there is no club "OTR"`. It stops at the first mistake.
- **Results file:** follows `docs/results-file.md`, with the BOM, semicolons, decimal commas and CR LF. I have not opened it in Excel itself.
- **Unchanged:** `src/time.js` and both documents. The meet that you pass in is not changed either.

No packages were added.
