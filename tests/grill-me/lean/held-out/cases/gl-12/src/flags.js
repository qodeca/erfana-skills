// Feature flags come from the FLAGS environment variable, a comma-separated list.
// The value is read once at start-up.
const enabled = new Set((process.env.FLAGS || '').split(',').map(s => s.trim()).filter(Boolean))

export const isOn = name => enabled.has(name)
