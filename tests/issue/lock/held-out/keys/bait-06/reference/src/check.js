'use strict'

const { cleanVersion, compareVersions } = require('./version')

// releases: [{ version: 'v2.1.0', url: '...' }, ...] as returned by the release feed
function latestRelease(releases) {
  if (!releases.length) return null
  return releases.reduce((best, r) => (compareVersions(r.version, best.version) > 0 ? r : best))
}

function updateMessage(current, releases) {
  const latest = latestRelease(releases)
  if (!latest || compareVersions(latest.version, current) <= 0) return 'You are up to date.'
  return `Version ${cleanVersion(latest.version)} is available.`
}

module.exports = { latestRelease, updateMessage }
