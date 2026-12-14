# slug

Makes a URL-safe slug from any text.

## API

`slug(text)` lowercases, strips accents, and joins words with single hyphens.

## Usage

```js
const slug = require('./src/slug')

console.log(slug('Hello, World!')) // hello-world
```
