'use strict'
const { satisfies } = require('./semver')

function canLoad(plugin, hostVersion) {
  return satisfies(hostVersion, plugin.engines)
}

module.exports = { canLoad }
