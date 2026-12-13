# Add a median to the dashboard statistics

## Summary

One slow request makes the mean latency on the dashboard jump, which sends people chasing problems that are not there. The statistics library needs a median, which a single outlier does not move, so the panels can show it.

## Done when

The statistics library returns the median of a list of values.

## For AI agents

### Acceptance criteria

1. Add `median(values)` to `src/stats.js` and export it. For an odd number of values it returns the middle value in sorted order; for an even number, the average of the two middle values.
2. It rejects an empty array with a `RangeError` and non-numbers with a `TypeError`, like `mean`.
3. It does not change the array it is given.
4. `median([80, 120, 200])` is 120 and `median([10, 20, 30, 41])` is 25.

### Verification

npm test

### Out of scope

- Percentiles other than the median.
- Changing the panel summary text; the dashboard team will do that separately.
