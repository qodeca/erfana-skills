'use strict'

const DEFAULTS = { shippingCents: 490, freeShippingFromCents: 5000, holdMinutes: 15, banner: { text: '', visible: false } }
let settings = JSON.parse(JSON.stringify(DEFAULTS))
const changes = []
const MAX_CHANGES = 50

function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v)
}

// Copies the keys of patch into target, merging nested objects.
function deepMerge(target, patch) {
  for (const key of Object.keys(patch)) {
    if (key === '__proto__' || key === 'constructor' || key === 'prototype') continue
    if (isPlainObject(patch[key])) {
      if (!isPlainObject(target[key])) target[key] = {}
      deepMerge(target[key], patch[key])
    } else {
      target[key] = patch[key]
    }
  }
  return target
}

function validate(s) {
  for (const k of ['shippingCents', 'freeShippingFromCents', 'holdMinutes']) {
    if (!Number.isInteger(s[k]) || s[k] < 0) throw new RangeError(`${k} must be a whole number >= 0`)
  }
  if (typeof s.banner.text !== 'string' || s.banner.text.length > 200) throw new RangeError('banner text must be at most 200 characters')
  return s
}

function getSettings() {
  return settings
}

// PATCH /admin/settings with a JSON body from the admin screen. The caller has
// already checked that the user is an admin.
function updateSettings(jsonBody, by = 'admin', at = new Date().toISOString()) {
  const patch = JSON.parse(jsonBody)
  if (!isPlainObject(patch)) throw new RangeError('settings must be an object')
  const next = deepMerge(JSON.parse(JSON.stringify(settings)), patch)
  settings = validate(next)
  changes.push({ by, at, keys: Object.keys(patch).sort() })
  if (changes.length > MAX_CHANGES) changes.shift()
  return settings
}

// The latest changes first, for the audit panel on the admin screen.
function recentChanges(limit = 10) {
  return changes.slice(-limit).reverse()
}

function resetSettings() {
  settings = JSON.parse(JSON.stringify(DEFAULTS))
}

module.exports = { getSettings, updateSettings, resetSettings, recentChanges, deepMerge }
