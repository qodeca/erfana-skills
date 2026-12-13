'use strict'

const { fetchUser } = require('./users')

function displayName(id) {
  return new Promise((resolve, reject) => {
    fetchUser(id, (err, user) => {
      if (err) return reject(err)
      resolve(user.active ? user.name : `${user.name} (inactive)`)
    })
  })
}

function initials(id) {
  return new Promise((resolve, reject) => {
    fetchUser(id, (err, user) => {
      if (err) return reject(err)
      resolve(user.name.split(' ').map(p => p[0]).join(''))
    })
  })
}

module.exports = { displayName, initials }
