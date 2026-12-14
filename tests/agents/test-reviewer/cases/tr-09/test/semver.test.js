import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { parse, compare, satisfiesCaret, maxSatisfying } from '../src/semver.js'

describe('parse', () => {
  it('reads the three numbers and the prerelease tags', () => {
    assert.deepEqual(parse('1.2.3'), { major: 1, minor: 2, patch: 3, prerelease: [] })
    assert.deepEqual(parse('v10.0.7-rc.1'), { major: 10, minor: 0, patch: 7, prerelease: ['rc', '1'] })
    assert.deepEqual(parse(' 2.0.0+build.5 '), { major: 2, minor: 0, patch: 0, prerelease: [] })
  })

  it('rejects malformed versions', () => {
    for (const bad of ['1.2', '01.2.3', '1.2.3-', 'abc', '1.2.3.4']) {
      assert.throws(() => parse(bad), TypeError, bad)
    }
  })
})

describe('compare', () => {
  it('orders by major, minor, then patch, numerically', () => {
    assert.equal(compare('2.0.0', '1.9.9'), 1)
    assert.equal(compare('1.9.0', '1.10.0'), -1)
    assert.equal(compare('1.2.10', '1.2.9'), 1)
    assert.equal(compare('1.2.3', 'v1.2.3'), 0)
  })

  it('ignores build metadata', () => {
    assert.equal(compare('1.0.0+a', '1.0.0+b'), 0)
  })

  it('puts a prerelease before its release', () => {
    assert.equal(compare('1.0.0-rc.1', '1.0.0'), -1)
    assert.equal(compare('1.0.0', '1.0.0-rc.1'), 1)
  })

  it('compares prerelease tags one by one', () => {
    assert.equal(compare('1.0.0-alpha', '1.0.0-beta'), -1)
    assert.equal(compare('1.0.0-beta', '1.0.0-alpha'), 1)
    assert.equal(compare('1.0.0-alpha.2', '1.0.0-alpha.11'), -1)
    assert.equal(compare('1.0.0-alpha.1', '1.0.0-alpha.beta'), -1)
    assert.equal(compare('1.0.0-alpha.beta', '1.0.0-alpha.1'), 1)
    assert.equal(compare('1.0.0-rc.1', '1.0.0-rc.1'), 0)
  })

  it('sorts a list of versions', () => {
    const list = ['1.0.0', '1.0.0-beta.11', '0.9.0', '1.0.0-beta.2', '1.0.0-alpha']
    assert.deepEqual(list.sort(compare), ['0.9.0', '1.0.0-alpha', '1.0.0-beta.2', '1.0.0-beta.11', '1.0.0'])
  })
})

describe('satisfiesCaret', () => {
  it('^1.2.3 allows later minors and patches of major 1', () => {
    assert.equal(satisfiesCaret('1.2.3', '^1.2.3'), true)
    assert.equal(satisfiesCaret('1.9.0', '^1.2.3'), true)
    assert.equal(satisfiesCaret('1.2.2', '^1.2.3'), false)
    assert.equal(satisfiesCaret('2.0.0', '^1.2.3'), false)
  })

  it('^0.0.3 allows only 0.0.3', () => {
    assert.equal(satisfiesCaret('0.0.3', '^0.0.3'), true)
    assert.equal(satisfiesCaret('0.0.4', '^0.0.3'), false)
  })

  it('prereleases match only on the same core version', () => {
    assert.equal(satisfiesCaret('1.3.0-beta.1', '^1.2.3'), false)
    assert.equal(satisfiesCaret('1.2.3-beta.2', '^1.2.3-beta.1'), true)
    assert.equal(satisfiesCaret('1.2.3-alpha', '^1.2.3-beta.1'), false)
  })
})

describe('maxSatisfying', () => {
  it('picks the highest matching version', () => {
    assert.equal(maxSatisfying(['1.2.3', '1.4.0', '2.0.0', '1.3.9'], '^1.2.3'), '1.4.0')
  })

  it('returns null when nothing matches', () => {
    assert.equal(maxSatisfying(['0.9.0', '2.1.0'], '^1.0.0'), null)
  })
})
