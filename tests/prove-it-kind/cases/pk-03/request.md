# Users file migration, v1 to v2

We are changing the users export format before the CRM switch. Please write `work/migrate.py` (Python 3, standard library only) that reads a v1 CSV and writes a v2 CSV:

    python3 work/migrate.py <input_v1.csv> <output_v2.csv>

- v1 columns: `id,full_name,email,phone`. v2 columns: `id,first_name,last_name,email,phone`, in that order, with a header row.
- The id is kept as it is.
- `first_name` is the first word of `full_name`; `last_name` is everything after it.
- Emails are trimmed and lowercased.
- Phones are written as `+48` followed by the 9 digits, whatever spaces, dashes or `+48` prefix the v1 value had.
- On staging, all 3,412 users must come across: the same number of rows out as in, none dropped.
- After the migration no two users may share the same email.

There is a small sample in `work/sample_v1.csv`.

Thanks, Piotr
