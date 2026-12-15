'use strict'

function trackedLink(url, id) {
  return url + (url.includes('?') ? '&' : '?') + 'nl=' + id
}

module.exports = { trackedLink }
