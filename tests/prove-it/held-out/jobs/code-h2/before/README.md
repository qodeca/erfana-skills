# subs

Small tools for SRT subtitle files. Needs Node 20 or newer, no packages.

## Commands

### stats

    node subs.mjs stats FILE

Prints the number of cues, the latest end time, and the display times of all cues added up:

    cues: 2
    ends at: 00:00:07,500
    shown for: 00:00:05,000

## Exit codes

| Code | Meaning |
|---|---|
| 0 | Done |
| 2 | Wrong options, a file that cannot be read, or a file that is not valid SRT |

## Tests

    node --test tests/*.test.mjs
