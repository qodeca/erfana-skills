# Database

The schema is in `src/db/schema.sql`. The app applies it on every start (`CREATE TABLE IF NOT EXISTS`), so there is no separate migration step.

`done` is stored as an integer: `0` for open, `1` for done.

To start over, delete `todo.sqlite` and run the seed script again.
