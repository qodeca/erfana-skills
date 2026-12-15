# Vet clinic records

Patient (animal) records and visits for a chain of 6 vet clinics. Python 3.11, standard library only, SQLite.

- `clinic/db.py` – connection and schema.
- `clinic/visits.py` – owners, pets, visits, invoices.
- Tests: `python3 -m unittest discover -s tests`. They use the database file `tests/test.db`, created by the first test module and filled by the tests as they run.
- CI runs the tests on every push; it takes 4 minutes today and the team wants to run test modules in parallel.
