# payrun

Tools for the monthly wages at Blankwerk Gebaeudereinigung.

## Wages of a month

`python3 -m payrun 2026-03 --data data --out out` works out the wages from the shift list. Add `--check` to look for mistakes only.

| File in `data/` | Columns |
|---|---|
| `employees.csv` | `id,name,iban,start,end` |
| `rates.csv` | `employee,from,rate` |
| `shifts.csv` | `date,start,end,employee,site` |
| `sites.csv` | `site,name,allowance` |
| `holidays.csv` | `date,name` |
| `advances.csv` | `employee,month,amount` |

The results are in `out/2026-03/`: a payslip for each person, `bank.csv` for the bank and `sites.csv` with the hours for each site. The folder is replaced each time. `out/carried.json` remembers the part of an advance that is taken off in the next month; do not delete it.

If `shifts.csv` has mistakes, they are listed with their line numbers, nothing is written, and the exit code is 2.

| Module | Content |
|---|---|
| `tables.py` | reads the files that are maintained by the wages office |
| `shifts.py` | reads and checks the shift list |
| `hours.py` | breaks, shortest pay, night, Sundays, holidays |
| `wages.py` | lines of the payslip, overtime, advances |
| `results.py`, `bank.py` | writes the results |

## Bank file for special payments

`python3 -m payrun.bank net.csv 2026-02 bank.csv` reads a list with the columns `employee,amount`, looks up name and IBAN in `data/employees.csv` and writes the file for the bank. The format is in `docs/bank-format.md`.

## Tests

`python3 -m unittest discover -s tests`
