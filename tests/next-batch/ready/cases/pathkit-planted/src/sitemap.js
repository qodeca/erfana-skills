'use strict'

function sitemapUrls(base, slugs) {
  return slugs.map(s => base + '/' + s)
}

module.exports = { sitemapUrls }
