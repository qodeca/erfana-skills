const stamp = () => new Date().toISOString()

export const log = {
  info: (msg, extra) => console.log(`${stamp()} INFO ${msg}`, extra ?? ''),
  warn: (msg, extra) => console.log(`${stamp()} WARN ${msg}`, extra ?? ''),
  error: (msg, extra) => console.error(`${stamp()} ERROR ${msg}`, extra ?? '')
}
