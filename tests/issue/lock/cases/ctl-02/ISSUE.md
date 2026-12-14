# Let callers choose the truncation marker

## Summary

The watch app has room for very few characters, and three dots waste two of them. It wants to end shortened previews with a single ellipsis character or with nothing at all. `truncate` should let the caller choose the marker.

## Done when

The watch app can shorten text with its own marker, and every existing caller gets the same result as before.

## For AI agents

### Acceptance criteria

1. `truncate(text, max, options)` takes an optional third argument `{ omission }`, a string added at the end when the text is cut. The default is "...", so calls without options behave exactly as today.
2. A cut result, marker included, is never longer than `max`: `truncate('hello world', 8, { omission: '~' })` is "hello w~" and `truncate('hello world', 8, { omission: '' })` is "hello wo".
3. When the text needs cutting and the marker is longer than `max`, `truncate` throws a `RangeError`.
4. Text that already fits is returned unchanged, whatever the marker.

### Verification

npm test

### Out of scope

- Cutting at word boundaries.
- Changing `notificationPreview`.
