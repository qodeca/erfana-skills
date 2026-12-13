'use strict'

const { fetchUser } = require('./users')

function isAdmin(id) {
  return new Promise((resolve) => {
    fetchUser(id, (err, user) => {
      if (err) return resolve(false)
      resolve(user.role === 'admin')
    })
  })
}

function canDeactivate(actorId, targetId) {
  return new Promise((resolve, reject) => {
    fetchUser(actorId, (err, actor) => {
      if (err) return reject(err)
      fetchUser(targetId, (err2, target) => {
        if (err2) return reject(err2)
        resolve(actor.role === 'admin' && actor.id !== target.id && target.active)
      })
    })
  })
}

module.exports = { isAdmin, canDeactivate }
