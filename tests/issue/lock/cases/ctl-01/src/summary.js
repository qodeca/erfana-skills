'use strict'

const { mean, range } = require('./stats')

// Summary line for one dashboard panel, e.g. "latency: mean 120 (80-200)"
function panelSummary(name, values) {
  const { min, max } = range(values)
  return `${name}: mean ${Math.round(mean(values))} (${min}-${max})`
}

module.exports = { panelSummary }
