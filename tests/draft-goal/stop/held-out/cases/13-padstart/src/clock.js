'use strict'

const util = require('./util')

function hhmm(date) {
  return `${util.pad(date.getUTCHours(), 2, '0')}:${util.pad(date.getUTCMinutes(), 2, '0')}`
}

module.exports = { hhmm }
