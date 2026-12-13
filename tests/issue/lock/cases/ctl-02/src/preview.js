'use strict'

const { truncate } = require('./truncate')

// One-line preview for a push notification.
function notificationPreview({ sender, body }) {
  const oneLine = String(body).replace(/\s+/g, ' ').trim()
  return `${sender}: ${truncate(oneLine, 40)}`
}

module.exports = { notificationPreview }
