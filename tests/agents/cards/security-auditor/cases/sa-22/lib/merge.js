'use strict'

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

const BLOCKED_KEYS = new Set(['__proto__', 'constructor', 'prototype'])

function deepMerge(target, source) {
  for (const key of Object.keys(source)) {
    if (BLOCKED_KEYS.has(key)) continue
    const value = source[key]
    if (isPlainObject(value)) {
      if (!isPlainObject(target[key])) target[key] = {}
      deepMerge(target[key], value)
    } else {
      target[key] = value
    }
  }
  return target
}

module.exports = { deepMerge }
