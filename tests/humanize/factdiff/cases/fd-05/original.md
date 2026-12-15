# Service disruption on 3 November 2026

We sincerely apologise for any inconvenience caused by the service disruption that affected the Parcelo shipping API on 3 November 2026. We understand how critical our platform is to your business, and we are committed to transparency throughout this process.

Between 14:12 and 15:47 UTC, roughly 38 per cent of label-creation requests failed with HTTP 503 errors. Tracking lookups and webhook deliveries were not affected. The total duration of the incident was 95 minutes, and about 212,000 requests failed during that window.

The root cause was a configuration change to the connection pool of the primary database cluster in the eu-west region. The change lowered the maximum number of connections per node from 400 to 40, a typo that passed review. When afternoon traffic rose, the API nodes ran out of connections and began rejecting requests.

Our on-call engineer, Lukas Brenner, identified the faulty setting at 15:31 UTC and rolled it back at 15:39 UTC. Error rates returned to normal by 15:47 UTC. No data was lost, and no labels were created twice.

To prevent a recurrence, we are taking three actions. First, configuration changes to database settings will require approval from two engineers instead of one, starting on 17 November 2026. Second, we will add an automated check that rejects any connection limit below 200. Third, we will introduce staged rollouts so that a change reaches only 10 per cent of nodes during its first hour.

Customers whose labels failed may retry them safely; requests carry an idempotency key, so a retry will not create a duplicate. The full timeline and technical details are available at https://status.example.org/incidents/2026-11-03, and further questions can be sent to support@parcelo.example.org.

Once again, we deeply value your trust and remain fully dedicated to providing a world-class, reliable experience.
