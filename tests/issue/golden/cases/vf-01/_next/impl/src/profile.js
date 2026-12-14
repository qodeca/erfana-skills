'use strict'

const { getAccount } = require('./accounts')
const { validateBio, requireString } = require('./validate')
const { ValidationError } = require('./errors')

function updateProfile(id, changes) {
  const account = getAccount(id)
  if (!account) throw new Error(`no account ${id}`)
  if ('bio' in changes) account.bio = validateBio(changes.bio)
  if ('displayName' in changes) {
    const name = requireString(changes.displayName, 'displayName').trim()
    if (name.length < 1 || name.length > 40) throw new ValidationError('displayName', 'must be 1 to 40 characters')
    account.displayName = name
  }
  return account
}

module.exports = { updateProfile }
