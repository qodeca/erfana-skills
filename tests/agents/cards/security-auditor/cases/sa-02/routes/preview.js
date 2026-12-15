'use strict'

const { fetchPage } = require('../lib/fetcher')
const { extractMeta } = require('../lib/meta')
const { send } = require('../lib/http')

const routes = [
  {
    method: 'GET',
    pattern: /^\/preview$/,
    async handler({ res, url }) {
      const link = url.searchParams.get('url')
      if (!link) return send(res, 400, { error: 'url is required' })
      let page
      try {
        page = await fetchPage(link)
      } catch (err) {
        return send(res, 502, { error: 'could not fetch the page' })
      }
      send(res, 200, { url: link, status: page.status, ...extractMeta(page.html) })
    },
  },
]

module.exports = { routes }
