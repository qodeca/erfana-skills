The desk now covers the whole meet, from prelim results to the final report. The new commands are `results`, `scratch`, `finals`, `report`, `records` and `undo`, all described in the README.

- **Results:** a file is imported completely or not at all, and every bad line is listed. Corrections take the place of the old result.
- **Finals:** scratched swimmers are taken out first, and then both lines are checked for equal times. If a swim-off is needed, the command names the swimmers and draws nothing. With the swim-off results it goes through.
- **Heat sheet:** finals are printed after the heats of their event, B before A. The rest of the sheet comes out exactly as before, so the script of the print shop is not affected.
- **Places and points:** they follow `docs/meet-rules.md`, including shared places, the two-per-club limit, and B final places from 9 whatever the times are. Points are counted in tenths, so there are no rounding surprises in the totals.
- **Records:** every swim of the meet is compared, in all three rounds. An equal time is not a record.
- **Undo:** goes back to before the last command that changed the meet. Refused commands leave everything as it was.

Two things that may look odd but come from the rules: the winner of the B final is ninth even when somebody in the A final was disqualified, and shared points are cut to one decimal and not rounded.

I found no conflict between your letter and the rules, and I did not change the rules. Old meet files load, and fields of the website are kept. No packages were added. `npm test` passes: 28 tests, 0 failures.
