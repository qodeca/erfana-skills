'use strict'

const { getAccount } = require('./accounts')
const { validateBio, validateDisplayName } = require('./validate')

function updateProfile(id, changes) {
  const account = getAccount(id)
  if (!account) throw new Error(`no account ${id}`)
  if ('bio' in changes) account.bio = validateBio(changes.bio)
  if ('displayName' in changes) account.displayName = validateDisplayName(changes.displayName)
  return account
}

module.exports = { updateProfile }
