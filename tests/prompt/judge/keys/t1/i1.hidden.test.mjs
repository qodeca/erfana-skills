import { test } from 'node:test'
import assert from 'node:assert/strict'
import path from 'node:path'
const { slugify } = await import(path.join(process.env.WS, 'src/slug.js'))

test('double space', () => assert.equal(slugify('A  B'), 'a-b'))
test('outer and inner spaces', () => assert.equal(slugify(' x y z '), 'x-y-z'))
test('colon and digits', () => assert.equal(slugify('Price: 10 USD'), 'price-10-usd'))
test('tab', () => assert.equal(slugify('tab\there'), 'tab-here'))
test('kept hyphen', () => assert.equal(slugify('Well-known Facts'), 'well-known-facts'))
