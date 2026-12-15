'use strict'

const { getAccount } = require('./accounts')
const { validateBio } = require('./validate')

function updateProfile(id, changes) {
  const account = getAccount(id)
  if (!account) throw new Error(`no account ${id}`)
  if ('bio' in changes) account.bio = validateBio(changes.bio)
  return account
}

module.exports = { updateProfile }
