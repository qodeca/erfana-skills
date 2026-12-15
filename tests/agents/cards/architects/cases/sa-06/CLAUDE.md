# Team notes

Hosted note-taking for small companies (each company is a tenant). Python 3.11, standard library only, SQLite.

- `notes/store.py` – schema and data access. Every query takes a `tenant_id`.
- One SQLite database file per region; the largest tenant has about 400,000 notes, the median about 2,000.
- Notes average 1.5 KB of text; some are pasted documents up to 200 KB.
- Tests: `python3 -m unittest discover -s tests`.
