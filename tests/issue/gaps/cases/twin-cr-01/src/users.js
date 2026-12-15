'use strict'

const store = require('./store')

function findById(id) {
  return store.users.get(id) || null
}

function updateEmail(id, email) {
  const user = findById(id)
  if (!user) throw new Error('no such user')
  user.email = email
  return user
}

function listAddresses(userId) {
  return [...store.addresses.values()].filter(a => a.userId === userId)
}

function deleteAddress(userId, addressId) {
  const a = store.addresses.get(addressId)
  if (!a || a.userId !== userId) return false
  store.addresses.delete(addressId)
  return true
}

module.exports = { findById, updateEmail, listAddresses, deleteAddress }
