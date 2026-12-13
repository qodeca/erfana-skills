'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { render } = require('../src/render')

test('dotted paths and optional spaces', () => {
  assert.equal(render('{{ order.customer.name }}/{{order.id}}', { order: { id: 7, customer: { name: 'Ann' } } }), 'Ann/7')
})

test('escapes HTML in double braces', () => {
  assert.equal(render('<b>{{ x }}</b>', { x: '<script>&"\'' }), '<b>&lt;script&gt;&amp;&quot;&#39;</b>')
})

test('triple braces are raw', () => {
  assert.equal(render('{{{ html }}}|{{{html}}}', { html: '<i>a&b</i>' }), '<i>a&b</i>|<i>a&b</i>')
})

test('missing, null and undefined render empty; 0 and false render', () => {
  assert.equal(render('[{{a}}][{{b}}][{{c}}][{{d.e.f}}][{{z}}][{{f}}]', { a: null, b: undefined, z: 0, f: false }), '[][][][][0][false]')
})

test('comments render nothing', () => {
  assert.equal(render('a{{! note: {braces} ok }}b', {}), 'ab')
})

test('unclosed tag', () => {
  assert.throws(() => render('Hello {{ name', { name: 'x' }), err => err instanceof SyntaxError && err.message === 'Unclosed tag')
})

test('other text is copied unchanged, including single braces', () => {
  assert.equal(render('{ a } } {', {}), '{ a } } {')
})

test('the value is not re-rendered', () => {
  assert.equal(render('{{a}}', { a: '{{b}}', b: 'no' }), '{{b}}')
})
