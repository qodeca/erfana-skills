'use strict'

const routes = require('./routes')

function match(pattern, path) {
  const p = pattern.split('/'), a = path.split('/')
  if (p.length !== a.length) return null
  const params = {}
  for (let i = 0; i < p.length; i++) {
    if (p[i].startsWith(':')) params[p[i].slice(1)] = decodeURIComponent(a[i])
    else if (p[i] !== a[i]) return null
  }
  return params
}

function dispatch({ method, url, body }) {
  const [path, qs = ''] = url.split('?')
  const query = Object.fromEntries(new URLSearchParams(qs))
  for (const r of routes) {
    if (r.method !== method) continue
    const params = match(r.path, path)
    if (params) return r.handler({ params, query, body })
  }
  return { status: 404 }
}

module.exports = { dispatch, match }
