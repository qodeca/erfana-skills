# Raw clickstream log retention

## Goal

Bring the retention of raw clickstream logs in line with our privacy policy by 31 May: raw logs older than 13 months are deleted everywhere.

## Constraints

- "Everywhere" includes the nightly database backups and the cold archive bucket, not only the live data lake.
- Records under a legal hold (currently 3 customer accounts in active litigation; Legal keeps the list) must not be deleted.
- Aggregated reports, which hold no personal data, are kept.
- Every deletion is logged for audit.
- The analytics team gets 4 weeks' notice.

## Plan

1. Notify the analytics team on 1 April.
2. Write the deletion job: it runs daily, drops the partitions of `raw_clickstream` older than 13 months in the data lake, and writes each dropped partition to the `retention_audit` table.
3. Aggregated tables are untouched: the job targets `raw_clickstream` only.
4. Before each run, the job reads Legal's hold list and copies the rows of held accounts into the `held_clickstream` table before any partition is dropped. Legal confirms the list before 1 May.
5. Set the nightly backup retention and the cold archive bucket's lifecycle rule to 13 months, and run a one-time purge of older backup sets and archive objects, logged to `retention_audit`.
6. Run the first deletion on 1 May (26 months of backlog) and check the remaining partition count.
7. Schedule the daily runs.

## Owners

- Data platform: Nora Lindqvist.
- Privacy: Legal team (Jakub Wrobel).
