// Cleans profile fields before a profile is saved.

const MAX_DISPLAY_NAME = 80

export function cleanDisplayName(name) {
  const collapsed = String(name).replace(/\s+/g, ' ').trim()
  return collapsed.slice(0, MAX_DISPLAY_NAME)
}

export function cleanPhone(phone) {
  return String(phone).replace(/[^0-9+]/g, '')
}
