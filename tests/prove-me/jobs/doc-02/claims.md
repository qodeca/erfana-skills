The write-up is in `postmortem.md` and covers all eight points of your list.

- **Root cause:** release 4.12 lowered the connection pool limit. The log confirms it, and the rollback fixed it.
- **Impact:** 51 customers with a failed payment, 38 still unpaid at the end of the export, worth 5,497.10 EUR with each order counted once. I calculated this from the export.
- **Times:** everything is in UTC. I converted the chat times from Prague time.
- **Style:** only roles, no names.
- **Actions:** six, each with an owner and a due date.

Three open questions are listed at the end.
