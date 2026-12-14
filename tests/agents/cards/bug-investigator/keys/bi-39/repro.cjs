const { resolveSettings } = require('./src/settings')
process.exit(resolveSettings({ team: 'design', settings: { theme: 'light' } }).theme === 'light' && resolveSettings({ settings: { theme: 'neon' } }).theme === 'light' ? 0 : 1)
