# subs

Small tools for SRT subtitle files. Needs Node 20 or newer, no packages.

## Commands

### stats

    node subs.mjs stats FILE

Prints the number of cues, the latest end time, and the display times of all cues added up:

    cues: 2
    ends at: 00:00:07,500
    shown for: 00:00:05,000

### shift

    node subs.mjs shift FILE --by MS [--after TIME]

Moves cues in time and writes the new subtitles to standard output. The input file does not change. To save the result:

    node subs.mjs shift film.srt --by -1500 > film-fixed.srt

- `--by` is a whole number of milliseconds. A negative number moves cues earlier.
- `--after` moves only the cues that start at or after a time such as `00:10:00,000`. The others stay where they are.
- With `--after`, if a moved cue would start before a cue that stays has ended, nothing is written. The message lists the numbers of those moved cues in the input file.
- A moved cue that would end at or before zero is left out. One that would only start before zero starts at zero.
- The cues in the output are numbered from 1. Text, positions, line endings and the byte order mark stay as they are.

## Exit codes

| Code | Meaning |
|---|---|
| 0 | Done |
| 1 | `shift` only: a moved cue would start before a cue that stays has ended |
| 2 | Wrong options, a file that cannot be read, or a file that is not valid SRT |

## Tests

    node --test tests/*.test.mjs
