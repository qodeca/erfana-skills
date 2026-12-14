'use strict'

async function pushUpdate(update, client) {
  return client.send(update)
}

module.exports = { pushUpdate }
