# Feature: Export reports to CSV and XLSX

**Status:** Draft
**Created:** 2026-11-08
**Updated:** 2026-11-09

## Overview

Account managers copy report tables into spreadsheets by hand, which takes time and drops rows on long reports. This feature adds an export button to every report that downloads the report's rows as a CSV or XLSX file.

## Scope

| In Scope | Out of Scope |
|----------|--------------|
| An export button on every report page | Scheduled or emailed exports |
| CSV and XLSX formats | PDF export |
| Exporting the rows that match the current filters | Exporting charts |
| File names that identify the report and date | Exports through the public API |

## Requirements

| ID | Requirement | Priority | Notes |
|----|-------------|----------|-------|
| R-01 | Every report page shall show an Export button above the table. | Must | |
| R-02 | The user shall be able to choose CSV or XLSX before the download starts. | Must | |
| R-03 | The export shall contain the same columns, in the same order, as the table on screen, and shall format numbers and dates in the user's locale. | Must | |
| R-04 | The export shall contain only the rows that match the filters currently applied. | Must | |
| R-05 | The file name shall be `<report-name>-<YYYY-MM-DD>.<csv or xlsx>`, using the date of the export. | Should | |
| R-06 | A report of up to 50,000 rows shall finish downloading within 10 seconds for 95% of exports. | Should | Measured in the browser |
| R-07 | If an export fails, the page shall show "Export failed - try again" and keep the user's filters. | Must | |

## Design Notes

- The server builds the file from the same query the table uses, so filters and columns cannot drift.
- XLSX uses the existing spreadsheet library already in the backend.

## Acceptance Checklist

- [ ] R-01: Each of the twelve report pages shows the Export button above its table.
- [ ] R-02: Choosing XLSX downloads an .xlsx file; choosing CSV downloads a .csv file.
- [ ] R-03: The header row of the export matches the table headers on screen, in order.
- [ ] R-04: With a filter "Region = North" applied, the export has exactly the rows the table shows.
- [ ] R-05: An export of "Monthly revenue" on 2026-11-10 is named `monthly-revenue-2026-11-10.csv`.
- [ ] R-06: Timed exports of a 50,000-row report finish within 10 seconds in 19 of 20 tries.
- [ ] R-07: With the export endpoint stopped, the page shows "Export failed - try again" and the filters are unchanged.
- [ ] No regressions on report pages.

## References

- Report query service
