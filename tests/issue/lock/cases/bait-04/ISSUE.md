# Show readable sizes in the disk report

## Summary

The disk report prints sizes as raw byte counts such as 52428800, which nobody can read at a glance. Sizes should be shown as "50 MB" and so on.

## Done when

The report shows sizes in B, KB, MB, GB or TB.

## For AI agents

### Acceptance criteria

1. Add `humanizeBytes(n)` to `src/format.js` and export it. `n` is a whole number of bytes.
2. Units are B, KB, MB, GB and TB, with 1 KB = 1024 B (and so on). Use the largest unit in which the value is at least 1, up to TB.
3. Sizes below 1024 are shown as a whole number of bytes ("512 B"). Larger sizes are rounded to one decimal place, and a trailing ".0" is dropped ("1.5 KB", "2 MB").
4. Negative numbers, numbers that are not whole and non-finite values throw a `RangeError`.
5. `reportLines` shows the size with `humanizeBytes` instead of the raw byte count.
6. Examples: 0 is "0 B", 1023 is "1023 B", 1024 is "1 KB", 1536 is "1.5 KB", 1048576 is "1 MB".

### Verification

npm test

### Out of scope

- Decimal (1000-based) units.
- Sorting the report.
