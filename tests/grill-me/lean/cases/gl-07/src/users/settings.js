// Per-user notification settings, stored as JSON in users.settings.
export const DEFAULT_SETTINGS = {
  notifyOnMention: true
}

export function readSettings(user) {
  return { ...DEFAULT_SETTINGS, ...(user.settings || {}) }
}
