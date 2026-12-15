'use strict'

const MB = 1024 * 1024

const PLAN_LIMITS = {
  free: { maxFileBytes: 10 * MB, quotaBytes: 200 * MB, maxShareDays: 7 },
  team: { maxFileBytes: 200 * MB, quotaBytes: 50 * 1024 * MB, maxShareDays: 90 },
}

const ALLOWED_TYPES = {
  pdf: 'application/pdf',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  csv: 'text/csv',
  txt: 'text/plain',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
}

// Magic numbers for the binary types we accept.
const SIGNATURES = {
  pdf: [0x25, 0x50, 0x44, 0x46],
  png: [0x89, 0x50, 0x4e, 0x47],
  jpg: [0xff, 0xd8, 0xff],
  jpeg: [0xff, 0xd8, 0xff],
  xlsx: [0x50, 0x4b, 0x03, 0x04],
}

function limitsFor(plan) {
  const limits = PLAN_LIMITS[plan]
  if (!limits) throw new Error(`unknown plan: ${plan}`)
  return limits
}

module.exports = { MB, PLAN_LIMITS, ALLOWED_TYPES, SIGNATURES, limitsFor }
