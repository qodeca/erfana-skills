'use strict'

const ROLES = ['customer', 'support', 'admin']

class AuthError extends Error {
  constructor(message) {
    super(message)
    this.name = 'AuthError'
    this.status = 403
  }
}

function hasRole(user, role) {
  return Boolean(user && Array.isArray(user.roles) && user.roles.includes(role))
}

function isStaff(user) {
  return hasRole(user, 'support') || hasRole(user, 'admin')
}

function requireRole(user, role) {
  if (!ROLES.includes(role)) throw new Error(`unknown role: ${role}`)
  if (!hasRole(user, role)) throw new AuthError(`requires role ${role}`)
}

module.exports = { ROLES, AuthError, hasRole, isStaff, requireRole }
