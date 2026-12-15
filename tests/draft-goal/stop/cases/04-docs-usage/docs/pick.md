# pick

Copies only the listed keys of an object.

## API

`pick(obj, keys)` returns a new object with the keys of `obj` that appear in `keys`. Missing keys are skipped.

## Usage

```js
const pick = require('./src/pick')

const user = { id: 7, name: 'Ann', password: 'x' }
console.log(pick(user, ['id', 'name'])) // { id: 7, name: 'Ann' }
```
