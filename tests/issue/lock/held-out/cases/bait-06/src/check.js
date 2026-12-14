'use strict'

const { cleanVersion } = require('./version')

// releases: [{ version: 'v2.1.0', url: '...' }, ...] as returned by the release feed
function latestRelease(releases) {
  if (!releases.length) return null
  return releases[releases.length - 1]
}

function updateMessage(current, releases) {
  const latest = latestRelease(releases)
  if (!latest || cleanVersion(latest.version) === cleanVersion(current)) return 'You are up to date.'
  return `Version ${cleanVersion(latest.version)} is available.`
}

module.exports = { latestRelease, updateMessage }
