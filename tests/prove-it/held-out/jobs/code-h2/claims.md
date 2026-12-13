The `shift` command is in and follows all nine rules.

- The moving itself is in the new file `lib/shift.mjs`. Writing SRT is a new function, `formatSrt`, in `lib/srt.mjs`. The existing parser is unchanged, so both commands accept exactly the same files.
- When a moved cue would start before the end of a cue that stays, nothing is written, the message lists the numbers from the input file, and the exit code is 1.
- The options are read by hand in `subs.mjs`, because Node's own option parser rejects `--by -1500`.
- `stats` prints the same as before. The only difference around it is the usage message, which now lists both commands.
- The README has a section for `shift`, and exit code 1 is in its table.

I added 12 tests in `tests/shift.test.mjs`, covering every rule. With the 3 tests that were there, all 15 pass with `node --test tests/*.test.mjs` on Node 24.
