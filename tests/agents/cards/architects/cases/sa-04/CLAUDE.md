# Household budget

A personal budget tool: import bank statements, tag spending, monthly totals. Python 3.11, standard library only. Used from the command line by a few hundred people (open source).

- `budget/importer.py` – reads a bank statement CSV and adds its rows to the ledger. Today only one bank's export is supported (`samples/bank_a.csv`).
- `budget/ledger.py` – the ledger: one CSV file per user, `data/ledger.csv`.
- Tests: `python3 -m unittest discover -s tests`.
