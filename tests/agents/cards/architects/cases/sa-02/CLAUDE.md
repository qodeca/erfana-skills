# Branch library loans

Lending desk software for a town library with 4 branches. Python 3.11, standard library only.

- `library/db.py` – SQLite schema and connection. Production database: one file on the town's file server, opened by the desk PCs in all 4 branches.
- `library/loans.py` – lending and returns.
- Tests: `python3 -m unittest discover -s tests`.
