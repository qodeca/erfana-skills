'use strict'

const { validateEmail, requireString } = require('./validate')
const { ValidationError } = require('./errors')

const accounts = new Map()
let nextId = 1

function findByEmail(email) {
  return [...accounts.values()].find(a => a.email === email) || null
}

function createAccount({ email, password }) {
  const clean = validateEmail(email)
  if (requireString(password, 'password').length < 10) throw new ValidationError('password', 'must be at least 10 characters')
  if (findByEmail(clean)) throw new ValidationError('email', 'is already registered')
  const account = { id: nextId++, email: clean, bio: '', createdAt: new Date().toISOString() }
  accounts.set(account.id, account)
  return account
}

function getAccount(id) {
  return accounts.get(id) || null
}

module.exports = { createAccount, getAccount, findByEmail }
