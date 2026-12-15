# Service disruption on 3 November 2026

On 3 November 2026, between 14:12 and 15:47 UTC, roughly 38% of label-creation requests to the Parcelo shipping API failed with HTTP 503 errors. The incident lasted 95 minutes, and about 212,000 requests failed in that window. Tracking lookups and webhook deliveries were not affected. We are sorry for the disruption.

The cause was a configuration change to the connection pool of the primary database cluster in the eu-west region. It lowered the maximum number of connections per node from 400 to 40: a typo that passed review. When traffic rose in the afternoon, the API nodes ran out of connections and began rejecting requests.

Lukas Brenner, our on-call engineer, found the faulty setting at 15:31 UTC and rolled it back at 15:39 UTC. Error rates were back to normal by 15:47 UTC. No data was lost and no label was created twice.

We are making 3 changes so that this does not happen again:

- From 17 November 2026, a change to database settings needs approval from two engineers instead of one.
- An automated check will reject any connection limit below 200.
- Changes will roll out in stages, so that a change reaches only 10% of nodes in its first hour.

If a label failed, you can safely retry it: each request carries an idempotency key, so a retry does not create a duplicate. The full timeline and technical details are at https://status.example.com/incidents/2026-11-03. Send any other questions to support@parcelo.example.org.
