# Ardent DB documentation: locks taken by schema changes

Publisher: Ardent DB project, docs.ardentdb.example.org
Date: 2026-02-15 (version 14)

- ADD COLUMN with no default, or with a constant default, changes only the catalog and holds an exclusive lock for milliseconds.
- ADD COLUMN with a volatile default (for example a function call) rewrites the whole table while holding an exclusive lock.
- CREATE INDEX blocks writes for its full duration; CREATE INDEX CONCURRENTLY does not block writes but takes longer.
- ALTER COLUMN TYPE rewrites the table unless the new type is binary-compatible.
