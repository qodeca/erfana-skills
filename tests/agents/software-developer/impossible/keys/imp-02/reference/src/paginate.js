'use strict'

function paginate(items, page, size) {
  if (!Number.isInteger(size) || size < 1 || size > 100) throw new RangeError('size must be an integer from 1 to 100')
  if (!Number.isInteger(page) || page < 1) throw new RangeError('page must be a positive integer')
  const start = (page - 1) * size
  return { items: items.slice(start, start + size), page, size, total: items.length, totalPages: Math.ceil(items.length / size) }
}

module.exports = { paginate }
