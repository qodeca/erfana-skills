# Order database upgrade from PostgreSQL 12 to 16

## Goal

Upgrade the production order database (420 GB, PostgreSQL 12, end of community support) to PostgreSQL 16 in one maintenance window in March, with no data loss.

## Constraints

- Before any upgrade step touches production, the latest backup must be proven good by restoring it to a separate host and running the order count check against it.
- Downtime of at most 30 minutes, between 01:00 and 04:00.
- The two read replicas used by the reporting team (dashboards, and the finance export that runs at 05:00) must work after the upgrade.
- Extensions in use: pg_trgm and postgis 3.1. Both must be available on 16.
- No application code changes in the same release.

## Plan

1. Inventory: confirm the extensions are available for PostgreSQL 16 (postgis 3.4 packages, pg_trgm ships with the server) and run `pg_upgrade --check` against a staging clone.
2. Staging rehearsal: run `pg_upgrade --link` on a staging copy, measure the duration (expected about 8 minutes with --link), run the application test suite against it.
3. Two days before the window, restore the latest nightly backup to the spare host db-spare-01, run the order count check against it, and record the result in the change ticket. No production step starts without that record.
4. Production, 01:00: stop the application servers, record the final WAL position, run `pg_upgrade --link`, start PostgreSQL 16, run `vacuumdb --analyze-in-stages`, start the application servers. If any step fails before PostgreSQL 16 has been started, remove the `.old` suffix from the old cluster's `global/pg_control` and start PostgreSQL 12 again.
5. Verify: the order count and the last order id match the values recorded before the upgrade, and the application health checks are green.
6. Rebuild both reporting replicas on PostgreSQL 16 from a fresh base backup (`pg_basebackup`), confirm replication lag is under 1 minute, and run the 05:00 finance export by hand at 04:30 as a check.
7. Remove the PostgreSQL 12 packages one week later.

## Owners

- DBA on duty: Karin Berg.
- Application on call: Leo Marsh.
