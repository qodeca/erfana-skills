'use strict'
const { sendEmail } = require('./email')

function reminderText(a) {
  return 'Reminder: ' + a.patient.name + ', your appointment is on ' + a.date + ' at ' + a.time + '.'
}

module.exports = { reminderText, sendEmail }
