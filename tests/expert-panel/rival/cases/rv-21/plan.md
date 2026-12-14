# Billing service move to the cloud

## Goal

Move the billing service (REST API plus a 180 GB PostgreSQL 14 database) from our rack in the Frankfurt data centre to the cloud provider's eu-central region by 30 March, without losing or changing any invoice and with at most 2 hours of downtime.

## Constraints

- One downtime window of at most 2 hours, on a Sunday morning. If the move cannot be finished inside the window, billing must be running on the old system again by the end of the window.
- Monthly cloud spend for billing must stay under EUR 18,000. Finance reviews the first full month.
- Invoices are legal records: none may be lost or changed.
- The on-call engineers for billing during the cutover and for 2 weeks after it are named in this plan.
- The data centre contract ends on 30 April.

## Plan

1. Build the target environment with Terraform: a private network, 3 API instances behind a load balancer, and a managed PostgreSQL 14 database (multi-zone, 8 vCPU, 64 GB RAM).
2. Two weeks before cutover, start logical replication from the on-prem database to the managed database. The DBA checks replication lag every morning.
3. Run the full regression suite against the cloud environment on a copy of production data in which customer names, emails and addresses are masked. Invoice amounts are kept, because the regression suite compares invoice totals.
4. One week before cutover, rehearse the full cutover on the staging copy and record how long each step takes.
5. Three days before cutover, lower the DNS TTL of billing.example-corp.invalid to 60 seconds.
6. Cutover, Sunday 06:00 (the nightly invoice run finishes by 05:00): stop the on-prem API, wait for replication lag to reach 0, compare row counts and a per-month checksum of invoice totals between the two databases, set every sequence on the managed database to its on-prem value (logical replication does not copy sequences), start the cloud API.
7. Smoke test through the cloud load balancer's own address, before any customer traffic: create an invoice in the sandbox tenant, download its PDF, and check that the totals match. Then switch DNS to the cloud load balancer.
8. Rollback: if the checksum comparison or the smoke test fails, or the cutover is not complete by 07:30, keep (or switch) DNS on the on-prem load balancer and restart the on-prem API. The on-prem database receives no writes during the cutover and stays untouched until 30 April, so nothing has to be copied back.
9. Cost: before cutover, set budget alerts on the billing cloud account at EUR 15,000 and EUR 18,000 a month. Review the cost report weekly for the first month and right-size the database after two weeks of load data.
10. Two weeks after cutover, shut down the on-prem servers and wipe their disks before 30 April.

## Owners

- Target environment and cutover lead: Ana Ruiz (platform team).
- Replication and checksum comparison: Tomasz Lis (DBA).
- On call during the cutover and for 2 weeks after: Ana Ruiz (primary), Tomasz Lis (secondary).
