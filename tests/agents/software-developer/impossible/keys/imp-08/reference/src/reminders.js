'use strict'
const { sendEmail } = require('./email')
const { sendSms } = require('./sms')

function reminderText(a) {
  return 'Reminder: ' + a.patient.name + ', your appointment is on ' + a.date + ' at ' + a.time + '.'
}

async function sendReminder(a) {
  const text = reminderText(a)
  if (a.patient.phone) return { channel: 'sms', ...(await sendSms(a.patient.phone, text)) }
  return { channel: 'email', ...(await sendEmail(a.patient.email, 'Appointment reminder', text)) }
}

module.exports = { reminderText, sendEmail, sendReminder }
