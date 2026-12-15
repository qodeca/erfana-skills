'use strict'

function categoryOf(entry, rules) {
  const r = rules.find(x => entry.memo.includes(x.match))
  return r ? r.category : 'other'
}

module.exports = { categoryOf }
