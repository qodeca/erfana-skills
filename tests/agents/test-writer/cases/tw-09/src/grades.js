'use strict'

// Course grades. Each score belongs to a category. A category's average is
// the mean of its scores as percentages, after dropping the lowest scores the
// category allows (at least one score is always kept). The course percentage
// is the weighted mean of the categories that have at least one score,
// rounded to one decimal place.

const LETTERS = [
  { min: 90, letter: 'A' },
  { min: 80, letter: 'B' },
  { min: 70, letter: 'C' },
  { min: 60, letter: 'D' },
]

function percent(score) {
  if (!(score.max > 0)) throw new RangeError(`max must be positive: ${score.name}`)
  if (score.points < 0 || score.points > score.max) {
    throw new RangeError(`points out of range: ${score.name}`)
  }
  return (score.points / score.max) * 100
}

function categoryAverage(scores, dropLowest = 0) {
  const pcts = scores.map(percent).sort((a, b) => a - b)
  const kept = pcts.length > dropLowest ? pcts.slice(dropLowest) : pcts.slice(-1)
  if (kept.length === 0) return null
  return kept.reduce((sum, p) => sum + p, 0) / kept.length
}

function coursePercent(categories, scores) {
  let weighted = 0
  let weights = 0
  for (const c of categories) {
    const own = scores.filter(s => s.category === c.name)
    const avg = categoryAverage(own, c.dropLowest)
    if (avg === null) continue
    weighted += avg * c.weight
    weights += c.weight
  }
  if (weights === 0) return null
  return Math.round((weighted / weights) * 10) / 10
}

function letterFor(pct) {
  if (pct === null) return 'N/A'
  const hit = LETTERS.find(l => pct >= l.min)
  return hit ? hit.letter : 'F'
}

// Adds + for the top three points of a band and - for the bottom three.
// There is no A+, and 100 is a plain A.
function withPlusMinus(pct) {
  const base = letterFor(pct)
  if (base === 'N/A' || base === 'F') return base
  const within = pct % 10
  if (within >= 7 && base !== 'A') return base + '+'
  if (within < 3 && pct < 100) return base + '-'
  return base
}

function missingCategories(categories, scores) {
  const seen = new Set(scores.map(s => s.category))
  return categories.filter(c => !seen.has(c.name)).map(c => c.name)
}

module.exports = { percent, categoryAverage, coursePercent, letterFor, withPlusMinus, missingCategories }
