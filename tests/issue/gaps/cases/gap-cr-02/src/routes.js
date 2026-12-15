'use strict'

const { exportDaily } = require('./exports/daily-csv')
const { exportV1 } = require('./exports/v1-csv')
const { exportV2 } = require('./exports/v2-json')

const routes = {
  '/export/daily.csv': { type: 'text/csv', run: exportDaily },
  '/export/v1.csv': { type: 'text/csv', run: exportV1 },
  '/export/v2.json': { type: 'application/json', run: exportV2 }
}

function handle(db, path, query) {
  const route = routes[path]
  if (!route) return { status: 404, body: 'not found' }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(query.day || '')) return { status: 400, body: 'day must be YYYY-MM-DD' }
  return { status: 200, type: route.type, body: route.run(db, query.day) }
}

module.exports = { handle }
