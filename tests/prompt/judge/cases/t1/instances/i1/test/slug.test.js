import { test } from 'node:test'
import assert from 'node:assert/strict'
import { slugify } from '../src/slug.js'

test('two words', () => assert.equal(slugify('Hello World'), 'hello-world'))
test('three words', () => assert.equal(slugify('Hello big World'), 'hello-big-world'))
test('outer spaces', () => assert.equal(slugify('  Trim me  '), 'trim-me'))
test('punctuation', () => assert.equal(slugify('Rock & Roll!'), 'rock-roll'))
