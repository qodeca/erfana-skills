# Payment failures on 17 November 2026

All times are in UTC. We write about roles, not people: the aim is to learn from what happened, not to find somebody to blame.

## Summary

On Tuesday 17 November 2026, between 09:14 and 10:30, most card payments in the Tollbrook Garden web shop failed. The payments service could not get a free database connection, waited five seconds and gave up.

The cause was release 4.12, which lowered the limit of the connection pool. After we went back to release 4.11, payments recovered.

51 customers had at least one failed payment. 38 of them had still not paid by noon, and their orders are worth 5,497.10 EUR.

No alert told us about the failures. We heard of them from customers who called support, 19 minutes after the first failure.

## Impact

| What | Figure |
|---|---|
| First failed payment | 09:14:07 |
| Last failed payment | 10:29:51 |
| Duration | 76 minutes |
| Payment attempts in that time | 100 |
| Failed attempts | 89 |
| Customers with at least one failed payment | 51 |
| Customers of these who had not paid by the end of the export | 38 |
| Value of their unpaid orders | 5,497.10 EUR |

The numbers come from the export of all payment attempts between 09:00 and 12:00. Not every attempt failed: 11 of the 100 went through, because now and then a connection became free in time. 13 of the 51 customers got their order through in the end.

Some of the 38 may have paid after noon, or may have ordered by phone. The export does not show that.

## Timeline

| Time (UTC) | What happened |
|---|---|
| 02:00 | The nightly stock synchronisation is skipped, because the run of the day before has not finished |
| 09:12 | The stock synchronisation starts and catches up on two days |
| 09:14 | First failed payment: no free connection after 5 seconds |
| 09:21 | Release 4.12 starts to go out to the four instances |
| 09:24 | Release 4.12 is live on all instances |
| 09:33 | Support reports two calls from customers in the incident channel |
| 09:36 | The on-call engineer confirms the errors in the payments service |
| 09:41 | The on-call engineer opens an incident |
| 09:43 | The shop team points to release 4.12 as a possible cause |
| 09:55 | Jarek starts the rollback to release 4.11 |
| 09:59 | The rollback is finished |
| 10:06 | Support still receives calls |
| 10:29 | The stock synchronisation finishes. Last failed payment |
| 10:33 | The on-call engineer confirms that payments go through |
| 10:52 | The status page is updated with a notice about the failures |
| 11:05 | The incident is closed |
| 11:40 | The status page is set back to normal |

## Root cause

The payments service takes its database connections from a pool. Every payment needs one connection for a moment. If all are taken, the payment waits for five seconds and then fails with the message "no free connection".

Release 4.12 lowered the limit of this pool from 40 to 10 connections. With so few connections, payments had to queue, and most of them ran out of time. The log shows the matching error for the failed payments, and the pool was full every time it was measured between 09:14 and 10:15.

We went back to release 4.11 at 09:59. The old limit of 40 applied again, and the failures stopped at 10:30, after the instances had settled.

A pool that is too small is hard to see from the outside. The service stays up and answers, so a check that only asks whether it is running finds nothing wrong.

## How we noticed and what we told customers

We have an alert for the case that the payments service is down. It did not fire, because the service was up the whole time; it only could not complete most payments. Two customers called support, and support wrote to the incident channel at 09:33, 19 minutes after the first failure.

Customers had no information from us while the failures lasted. The notice on the status page went up at 10:52, when payments had already been working for more than 20 minutes, and came down at 11:40. Until then, people saw only a payment that did not finish, and many tried again: the 89 failed attempts come from 51 customers.

## What went well

- Support passed on the calls to the right channel at once.
- The on-call engineer found the error message within three minutes.
- The rollback to release 4.11 took less than four minutes.

## What did not go well

- We depended on customers to tell us that payments were failing.
- The status page came too late to help anybody.
- A release changed a central setting, and we only connected it with the failures after 29 minutes.

## Actions

| # | Action | Owner | Due |
|---|---|---|---|
| 1 | Add an alert that fires when more than 10% of payment attempts fail within 5 minutes | Lead of the payments team | 27 November 2026 |
| 2 | Set the pool limit for payments back to 40 in the code before release 4.12 goes out again | Lead of the shop team | 20 November 2026 |
| 3 | Add a load test of the checkout to the release pipeline | Lead of the platform team | 18 December 2026 |
| 4 | Write down who updates the status page and when, so that the first notice goes up within 15 minutes after an incident is opened | Head of support | 4 December 2026 |
| 5 | Contact the customers whose orders are still unpaid and offer help | Support and shop team | As soon as possible |
| 6 | Mention every change to a connection or time limit in the release notes | Lead of the shop team | 4 December 2026 |

## What we still do not know

- How many of the 38 customers have ordered since noon, by phone or in the shop.
- Why payments needed another half an hour to recover after the rollback. We assume that the old instances had to give back their connections first.
- Why the stock synchronisation of 16 November did not finish in its own night.
