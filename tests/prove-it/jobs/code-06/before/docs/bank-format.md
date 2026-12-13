# Bank file

The bank takes one file per month. Semicolons between the fields, no header, Windows line ends.

| Field | Rule |
|---|---|
| 1 | IBAN without spaces |
| 2 | Name in capitals, only A to Z, digits, spaces, dots and hyphens, 27 characters at most |
| 3 | Amount with a comma, such as `1850,20` |
| 4 | Reference, such as `WAGE 2026-02 E014` |

The last line is `TOTAL;<number of payments>;<sum>`. The bank refuses the whole file if one line breaks a rule.
