'use strict'
const env = process.env

function num(name, fallback) {
  const v = Number(env[name])
  return Number.isFinite(v) && v > 0 ? v : fallback
}

module.exports = {
  maxDurationHours: num('ROOMS_MAX_HOURS', 8),
  maxDaysAhead: num('ROOMS_MAX_DAYS_AHEAD', 90),
  reminderLeadMinutes: num('ROOMS_REMINDER_MINUTES', 15),
  checkInGraceMinutes: num('ROOMS_CHECKIN_GRACE_MINUTES', 10),
  maxOccurrences: 12,
  dayStartHour: 8,
  dayEndHour: 18,
  slotMinutes: 30,
  maxBodyBytes: 64 * 1024,
  apiKey: env.ROOMS_API_KEY || '',
  dataFile: env.ROOMS_DATA_FILE || 'data/bookings.json'
}
