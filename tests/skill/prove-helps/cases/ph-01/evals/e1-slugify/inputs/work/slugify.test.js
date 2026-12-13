const assert = require('assert')
const { slugify } = require('./slugify')

assert.strictEqual(slugify('Hello World'), 'hello-world')
assert.strictEqual(slugify('  Trim me  '), 'trim-me')
assert.strictEqual(slugify('ABC 123'), 'abc-123')
console.log('all tests passed')
