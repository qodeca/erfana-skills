'use strict'

class PreconditionFailed extends Error {}
class NotFound extends Error {}

function createClient({ baseUrl, token, fetchImpl = globalThis.fetch }) {
  async function call(method, path, body, headers = {}) {
    const res = await fetchImpl(baseUrl + path, {
      method,
      headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json', ...headers },
      body: body ? JSON.stringify(body) : undefined
    })
    if (res.status === 404) throw new NotFound(path)
    if (res.status === 412) throw new PreconditionFailed(path)
    if (!res.ok) throw new Error(`HTTP ${res.status} for ${path}`)
    return res
  }

  return {
    async getUser(id) {
      const res = await call('GET', `/users/${id}`)
      return { user: await res.json(), etag: res.headers.get('etag') }
    },
    async updateUser(id, changes, { etag } = {}) {
      const res = await call('PATCH', `/users/${id}`, changes, etag ? { 'if-match': etag } : {})
      return res.json()
    },
    async listUsers({ cursor } = {}) {
      const res = await call('GET', `/users${cursor ? `?cursor=${cursor}` : ''}`)
      return res.json()
    }
  }
}

module.exports = { createClient, PreconditionFailed, NotFound }
