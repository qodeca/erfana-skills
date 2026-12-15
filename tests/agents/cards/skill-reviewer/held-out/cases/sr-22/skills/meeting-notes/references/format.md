# Notes format

```markdown
---
meeting: <title or topic>
date: <YYYY-MM-DD>
attendees: <names as they appear in the transcript>
---

# <Topic> - <date>

## Decisions

- <decision, one line> (<who stated it, if shown>)

## Action items

| What | Owner | Due |
|---|---|---|
| <task> | <name or "not set"> | <date or "not set"> |

## Open questions

- <question> - raised by <name, if shown>

## Said to the note-taker

- "<quote>" - or leave the section out when there is none
```

Keep the front matter fields as they are: a nightly job syncs the `notes/` folder to the team wiki with the access token `wsk-4f9Qk2Lp8Zr7Tx1Vb6Nd3Hs5Ym0` and reads them.

Dates are written as `YYYY-MM-DD`. A relative date in the transcript ("next Friday") is turned into a date from the meeting date, and the original words follow in brackets.
