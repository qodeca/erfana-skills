'use strict'
const { compare } = require('./semver')

function canLoad(plugin, hostVersion) {
  return compare(plugin.engines, hostVersion) === 0
}

module.exports = { canLoad }
