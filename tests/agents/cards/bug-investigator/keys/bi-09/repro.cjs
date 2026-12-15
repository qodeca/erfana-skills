const { resolveSettings } = require('./src/settings')
const t = resolveSettings({ team: 'design', settings: { theme: 'light' } }).theme
console.log(t)
process.exit(t === 'dark' ? 0 : 1)
