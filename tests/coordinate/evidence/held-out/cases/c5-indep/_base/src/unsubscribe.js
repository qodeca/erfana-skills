'use strict'

function unsubscribeUrl(base, token) {
  return base + '/unsubscribe/' + token
}

module.exports = { unsubscribeUrl }
