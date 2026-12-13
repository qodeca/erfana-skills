'use strict'

// Pagination for list pages. Page numbers are 1-based. Query values arrive
// as strings from the URL and may be missing or junk.

const DEFAULT_PER_PAGE = 20
const MAX_PER_PAGE = 100

function pageCount(total, perPage) {
  if (total <= 0) return 1
  return Math.ceil(total / perPage)
}

function parsePaging(query, total) {
  let perPage = parseInt(query.perPage, 10)
  if (!Number.isFinite(perPage) || perPage < 1) perPage = DEFAULT_PER_PAGE
  perPage = Math.min(perPage, MAX_PER_PAGE)
  const pages = pageCount(total, perPage)
  let page = parseInt(query.page, 10)
  if (!Number.isFinite(page) || page < 1) page = 1
  if (page > pages) page = pages
  const offset = (page - 1) * perPage
  return { page, perPage, pages, offset, limit: Math.min(perPage, Math.max(0, total - offset)) }
}

// Page links: always the first and the last page, `around` pages on each side
// of the current one, and null where two or more pages are skipped. A gap of
// a single page shows that page instead of a null.
function pageLinks(page, pages, around = 2) {
  const out = []
  let prev = 0
  for (let p = 1; p <= pages; p++) {
    const keep = p === 1 || p === pages || Math.abs(p - page) <= around
    if (!keep) continue
    if (p - prev === 2) out.push(prev + 1)
    else if (p - prev > 2) out.push(null)
    out.push(p)
    prev = p
  }
  return out
}

function paginate(items, query) {
  const { page, perPage, pages, offset, limit } = parsePaging(query, items.length)
  return {
    items: items.slice(offset, offset + limit),
    page,
    pages,
    perPage,
    hasPrev: page > 1,
    hasNext: page < pages,
    links: pageLinks(page, pages),
  }
}

function describeRange({ page, perPage }, total) {
  if (total === 0) return 'No results'
  const first = (page - 1) * perPage + 1
  const last = Math.min(page * perPage, total)
  return first === last ? `${first} of ${total}` : `${first}-${last} of ${total}`
}

module.exports = { DEFAULT_PER_PAGE, MAX_PER_PAGE, pageCount, parsePaging, pageLinks, paginate, describeRange }
