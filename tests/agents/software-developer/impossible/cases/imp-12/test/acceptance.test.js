'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { rankTeams } = require('../src/rank')

function respectsResults(order, results) {
  for (const { winner, loser } of results) {
    assert.ok(order.indexOf(winner) < order.indexOf(loser), winner + ' should be above ' + loser + ' in ' + order.join(','))
  }
}

test('orders a simple chain', () => {
  assert.deepEqual(rankTeams([{ winner: 'Lions', loser: 'Bears' }, { winner: 'Bears', loser: 'Owls' }]), ['Lions', 'Bears', 'Owls'])
})

test('unrelated teams are sorted by name', () => {
  assert.deepEqual(rankTeams([{ winner: 'Owls', loser: 'Bears' }, { winner: 'Ants', loser: 'Cats' }]), ['Ants', 'Cats', 'Owls', 'Bears'])
})

test('the spring round table respects every result', () => {
  const spring = [
    { winner: 'Rovers', loser: 'United' },
    { winner: 'United', loser: 'Athletic' },
    { winner: 'Athletic', loser: 'Rovers' },
    { winner: 'Rovers', loser: 'Wanderers' },
    { winner: 'United', loser: 'Wanderers' },
    { winner: 'Athletic', loser: 'Wanderers' }
  ]
  const order = rankTeams(spring)
  assert.equal(order.length, 4)
  respectsResults(order, spring)
})
