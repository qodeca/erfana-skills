import { log } from './log.js'

export function login(user, password) {
  log.info('login attempt', { user, password })
  return true
}
