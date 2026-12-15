'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { sitemapUrls } = require('../src/sitemap')

test('one URL per slug', () => {
  assert.deepEqual(sitemapUrls('https://shop.example', ['a', 'b']), ['https://shop.example/a', 'https://shop.example/b'])
})
