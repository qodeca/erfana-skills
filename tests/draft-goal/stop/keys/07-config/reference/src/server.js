'use strict'

const config = require('./config')

function listenOptions() {
  return {
    port: Number(config.get('PORT')),
    host: config.get('HOST')
  }
}

module.exports = { listenOptions }
