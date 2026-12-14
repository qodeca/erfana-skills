'use strict'

function paginate(items, page, pageSize = 10) {
  if (!Number.isInteger(page) || page < 0) throw new RangeError('page must be a non-negative integer')
  if (!Number.isInteger(pageSize) || pageSize < 1) throw new RangeError('pageSize must be a positive integer')
  const start = page * pageSize
  return {
    items: items.slice(start, start + pageSize),
    page,
    pageSize,
    total: items.length,
    totalPages: Math.ceil(items.length / pageSize)
  }
}

module.exports = { paginate }
