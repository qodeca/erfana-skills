'use strict'

function listenOptions() {
  return {
    port: Number(process.env.PORT || '8080'),
    host: process.env.HOST || '127.0.0.1'
  }
}

module.exports = { listenOptions }
