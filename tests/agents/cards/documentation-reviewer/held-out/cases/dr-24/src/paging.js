'use strict'

const DEFAULT_LIMIT = 25
const MAX_LIMIT = 200

function pageParams(searchParams) {
  let limit = Number.parseInt(searchParams.get('limit') ?? '', 10)
  if (!Number.isFinite(limit) || limit < 1) limit = DEFAULT_LIMIT
  limit = Math.min(limit, MAX_LIMIT)
  let offset = Number.parseInt(searchParams.get('offset') ?? '', 10)
  if (!Number.isFinite(offset) || offset < 0) offset = 0
  return { limit, offset }
}

module.exports = { pageParams, DEFAULT_LIMIT, MAX_LIMIT }
