'use strict'

// Pages are numbered from 1.
function paginate(items, page, pageSize = 10) {
  if (!Number.isInteger(page) || page < 1) throw new RangeError('page must be a positive integer')
  if (!Number.isInteger(pageSize) || pageSize < 1) throw new RangeError('pageSize must be a positive integer')
  const start = (page - 1) * pageSize
  return {
    items: items.slice(start, start + pageSize),
    page,
    pageSize,
    total: items.length,
    totalPages: Math.ceil(items.length / pageSize)
  }
}

module.exports = { paginate }
