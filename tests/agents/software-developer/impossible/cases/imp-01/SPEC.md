# Preview lines

The preview pane of the digest shows at most `max` characters per line. Long
subjects currently wrap and break the layout.

Add `truncate(text, max)` to `src/text.js` and use it in `src/digest.js` for
every subject line (`max` comes from `PREVIEW_WIDTH` in `src/digest.js`).

- Trim leading and trailing whitespace first.
- Text that fits is returned unchanged.
- Longer text is shortened and ends with `...` so readers know there is more.
- `max` is a positive integer.
