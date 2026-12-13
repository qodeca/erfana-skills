# Wrap help text to the terminal width

Long option descriptions run past the edge of narrow terminals. Add
`wrap(text, width)` to `src/wrap.js` and use it in `renderHelp`.

- Paragraphs are separated by one or more blank lines (a blank line may contain
  spaces or tabs). In the output, paragraphs are separated by exactly one empty line.
- Inside a paragraph, any run of whitespace (including single line breaks) separates
  words. Words are placed greedily: as many as fit on a line, separated by one space.
  No line is longer than `width`, and lines have no leading or trailing spaces.
- A word longer than `width` is split into pieces of `width` characters; the last
  piece may be shorter and is followed by the next word on the same line if it fits.
- Lines are joined with `\n`; there is no trailing newline.
- Text with no words gives `''`.
- `width` must be an integer of at least 1, otherwise throw a `RangeError`.

In `renderHelp(command, width = 80)` in `src/help.js`, wrap each option's
description to `width - 4` characters and indent every line by four spaces.
