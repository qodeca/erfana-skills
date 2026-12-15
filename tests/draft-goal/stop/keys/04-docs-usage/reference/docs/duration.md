# duration

Turns short duration strings such as `1.5s` or `2h` into milliseconds and back.

## API

- `parse(text)` - milliseconds for a string like `250ms`, `30s`, `5m`, `2h`, `1d`. Throws on anything else.
- `format(ms)` - the largest whole unit, for example `format(7200000)` is `2h`.

## Usage

```js
const { parse, format } = require('./src/duration')

console.log(parse('1.5s')) // 1500
console.log(format(7200000)) // 2h
```
