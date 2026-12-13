# subs.mjs: add a `shift` command

Hi! At Lanternfish Subtitling we get subtitle files (SRT) back from editors with the timing off: the whole film starts a second late, or everything after an ad break is off. Right now somebody fixes that by hand. Please add a `shift` command to our `subs.mjs` script, next to the `stats` command we already have.

    node subs.mjs shift FILE --by MS [--after TIME]

`--by` is a whole number of milliseconds and may be negative, for example `--by 1500` or `--by -1500`. `--after` is a time written the way SRT writes it, for example `00:10:00,000`. The options can come in any order after the file name.

## Rules

1. Add `--by` to the start and the end of every cue. With `--after`, move only the cues whose original start is at or after that time. The other cues stay exactly where they are.
2. Do this check first, and only when `--after` is given: if any moved cue would start before the end of any cue that stays, write no subtitles at all. Print a message on standard error that lists the numbers of those moved cues, as they are numbered in the input file, and exit with code 1. It does not matter whether the cues already overlapped before the shift. Our players cannot deal with it, and an editor has to look at it.
3. Moved cues may overlap each other. That is normal when two people speak at once, so do not report it.
4. A moved cue that would end at or before zero is left out. A moved cue that would start before zero but end after zero starts at zero.
5. Number the cues in the output 1, 2, 3 and so on, in the order of the file.
6. Cue text stays exactly as it is, including tags such as `<i>` and spaces at the ends of lines. Anything after the end time on the timing line (some files have positions there, like `X1:100 X2:200`) stays too.
7. Write the result to standard output and never change the input file. Put one blank line between cues and one line ending after the last one. If no cue is left, write nothing and exit with code 0.
8. Keep the file's line endings: a file with Windows line endings (CRLF) comes out with CRLF. Keep the byte order mark (BOM) if the file has one, unless there is nothing to write. A file never mixes line endings.
9. Exit with code 2 and a message on standard error for wrong options, a file that cannot be read, or a file that is not valid SRT. The parser we have already decides what is valid SRT; do not make it more or less strict.

`stats` has to keep working as it does today. Files are always UTF-8.

Please add tests for the rules, add the command to the README, and stay with plain Node (20 or newer), no packages. The tests run from the project folder with:

    node --test tests/*.test.mjs

Thank you!
Matteo Ferrante
