# How we count

Valid from 1 July 2026. Earlier reviews used other rules, so their figures cannot be compared with figures made under these.

## Jobs

- **Quarter and month.** A job belongs to the quarter and the month in which it was reported (`reported_at`). It does not matter when it was visited or closed.
- **Counted jobs.** All jobs, except those with the status "cancelled" and those with an entry in `duplicate_of`. Jobs that are still open, or that wait for a part, are counted jobs.
- **Shares.** A share of jobs is a share of the counted jobs of the quarter. A share of repeat visits is a share of all repeat visits of the quarter.

## Visits

- **No access.** If nobody opened the door (result "no access"), it was not a visit. Treat the row as if it did not exist, in every figure.
- **Up to when.** Visits count up to the day of the export, 16 October 2026. That goes for jobs reported in September too: a visit in October is a visit for a third-quarter job.
- **Repeat visit.** Every visit to a counted job after the first one. A job with three visits has two repeat visits.
- **Cost.** A repeat visit costs us 92 pounds.

## Measures

- **First-time fix rate.** Counted jobs where the first visit has the result "fixed", divided by all counted jobs. Target: 65.0% or more.
- **Response time.** From `reported_at` to the arrival at the first visit, in hours. We always give the median. Jobs where the customer asked for a later date (`customer_later_date` is "yes") are left out of response times. They stay in all other figures. Target: a median of 24.0 hours or less.
- **Survey.** The survey goes out when a job is closed. The response rate is the number of closed counted jobs with an answer, divided by all closed counted jobs. If a customer answered twice, the last answer counts.

## Rounding

Rates, shares, hours and scores have one decimal. A difference is the difference between the two rounded figures. Because of the rounding, shares may not add up to exactly 100.
