# Write-up of Tuesday's payment failures

Hi,

We need the write-up of the payment failures in the Tollbrook Garden web shop on Tuesday 17 November 2026. The readers are the management team and all engineers. Please write it as `postmortem.md`, roughly 900 to 1,500 words.

Sources, all in `sources/`:

- `service.log`: the relevant lines from our services, in UTC
- `payment_attempts.csv`: every payment attempt from 09:00 until noon, in UTC. Customers often try the same order several times.
- `chat.md`: the incident channel. The chat tool shows Prague time (CET, one hour ahead of UTC).

What I expect in it:

1. A short summary for people who read nothing else.
2. The impact in numbers: start and end (first and last failed payment), how many customers had at least one failed payment, how many of those had still not paid by the end of the export, and what their unpaid orders are worth. Count each order once.
3. A timeline with all times in UTC.
4. The root cause, backed by evidence from the log. If the evidence does not settle something, say so.
5. How we noticed and what we told customers, and when.
6. What went well and what did not.
7. Actions. Each has one owner and a due date.
8. What we still do not know.

We write these without blame, so no names of people anywhere, only roles ("the on-call engineer"). Roles are fine as owners too.

Thanks,
Petra, head of engineering
