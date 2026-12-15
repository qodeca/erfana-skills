### Added

- **`report` measures a report with a script before its checkers run.** `scripts/text-metrics.mjs`
  counts sentence lengths, words per section, and the executive summary's share, and lists heading-case,
  number-format, and passive candidates. Gate 23 proves it on a made-up report.

### Changed

- **The report checkers judge context, not counts.** `report-language-checker` and
  `report-structure-checker` take the script's numbers as given and decide only whether each candidate
  breaks a rule. Without Node, every number in the review is labelled "estimated".
