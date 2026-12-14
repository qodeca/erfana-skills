# chunk

Splits an array into arrays of at most `size` items.

## API

`chunk(list, size)` returns an array of arrays. The last one may be shorter. Throws a `RangeError` when `size` is not a positive integer.
