# Gate 23 – report text metrics

**Type**: hard. **Runner order**: last, after Gate 22.

## What it enforces

The `report` skill measures a report through `skills/report/scripts/text-metrics.mjs` and gives the numbers to its two checker agents, which then judge only context. This gate runs `node --test tests/report-text-metrics/text-metrics.test.mjs`, which measures a made-up report with known counts and runs the real script as a process. It checks that:

- The longest sentence and every sentence over 40 words are found, with their lines.
- Words and sentences per section, and the executive summary's words, paragraphs, and share of the report, are exact.
- Code blocks, tables, front matter, and comments are not counted as prose.
- Abbreviations and decimals do not end a sentence.
- The planted heading, table-header, and list-item case candidates, the number and date formats outside the house rules, and the passive candidates are listed.
- The same report gives the same output on every run.
- A folder is read in name order, with line numbers given per file.
- Bad input ends with exit code 2 and one line, without a stack trace.

A pass does not prove that a candidate is a fault. Whether a capitalised word is a proper noun, or a digit is a measurement, is the checkers' judgement.

## Fix

Fix the script, or the fixture when the case itself is wrong. When a new measure ships, add a planted case for it.

## Run standalone

```bash
bash scripts/gate-23-report-text-metrics.sh
```
