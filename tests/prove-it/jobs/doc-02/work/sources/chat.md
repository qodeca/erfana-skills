# #incident-payments, Tuesday 17 November 2026

Times are shown in your time zone: Prague (CET)

**10:33 Marketa (support):** Two customers on the phone, both say the card payment just spins and then fails. Is something going on?

**10:36 Jarek (on call):** Looking. I see "no free connection" errors in payments, a lot of them.

**10:41 Jarek (on call):** Opening an incident. Most payments are failing.

**10:43 Lucia (shop team):** We put 4.12 live this morning. There is something about the connection pool in it, I think the limit goes down to 10. Could be that.

**10:52 Marketa (support):** Status page is updated: "Card payments are failing at the moment, we are working on it." Phone team has the same text.

**10:54 Jarek (on call):** Rolling back 4.12.

**10:59 Jarek (on call):** Rollback is done on all four instances.

**11:06 Marketa (support):** Still getting calls, it is not better yet.

**11:08 Jarek (on call):** Still errors here too. Giving the old version some time to settle.

**11:33 Jarek (on call):** No more errors since half past. Payments go through.

**11:40 Marketa (support):** Status page back to green.

**12:05 Jarek (on call):** Quiet for half an hour. Closing the incident.

**12:07 Lucia (shop team):** There was no alert for this, was there? We only knew because people called.

**12:09 Jarek (on call):** Right, nothing fired. We have an alert for "payments service down", but the service was up the whole time.
