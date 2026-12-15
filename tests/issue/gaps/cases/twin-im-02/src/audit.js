'use strict'

const store = require('./store')

function record(actorId, action, targetId, detail = {}) {
  store.auditLog.push({ at: new Date().toISOString(), actorId, action, targetId, detail })
}

module.exports = { record }
