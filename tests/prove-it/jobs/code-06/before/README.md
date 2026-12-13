# payrun

Tools for the monthly wages at Blankwerk Gebaeudereinigung.

## Bank file

`python3 -m payrun.bank net.csv 2026-02 bank.csv` reads a list with the columns `employee,amount`, looks up name and IBAN in `data/employees.csv` and writes the file for the bank. The format is in `docs/bank-format.md`.

## Tests

`python3 -m unittest discover -s tests`
