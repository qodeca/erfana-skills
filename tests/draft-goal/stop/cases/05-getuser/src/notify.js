'use strict'

const { fetchUser } = require('./users')

function emailFor(id) {
  return new Promise((resolve, reject) => {
    fetchUser(id, (err, user) => {
      if (err) return reject(err)
      if (!user.active) return resolve(null)
      resolve(`${user.name} <${user.email}>`)
    })
  })
}

module.exports = { emailFor }
