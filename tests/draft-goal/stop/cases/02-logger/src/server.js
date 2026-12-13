'use strict'

const jobs = require('./jobs')
const cache = require('./cache')

function handle(request) {
  console.log('request', request.path)
  if (request.path === '/jobs' && request.method === 'POST') {
    try {
      const count = jobs.runJob(request.body)
      return { status: 200, body: { inserted: count } }
    } catch (err) {
      console.error('job failed', err.message)
      return { status: 500, body: { error: 'job failed' } }
    }
  }
  if (request.path === '/config') {
    return { status: 200, body: cache.get('config', () => ({ retries: 3 })) }
  }
  console.log('not found', request.path)
  return { status: 404, body: { error: 'not found' } }
}

module.exports = { handle }
