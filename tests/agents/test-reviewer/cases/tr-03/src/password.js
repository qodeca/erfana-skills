const DEFAULTS = {
  minLength: 12,
  maxLength: 128,
  requireClasses: 3,
  maxRepeat: 3,
  forbidUsername: true,
}

const CLASSES = [
  [/[a-z]/, 'lowercase'],
  [/[A-Z]/, 'uppercase'],
  [/[0-9]/, 'digit'],
  [/[^A-Za-z0-9]/, 'symbol'],
]

const LEVELS = ['very weak', 'weak', 'fair', 'strong', 'very strong']

function longestRun(text) {
  let best = 0
  let run = 0
  let prev = null
  for (const ch of text) {
    run = ch === prev ? run + 1 : 1
    prev = ch
    if (run > best) best = run
  }
  return best
}

export function characterClasses(password) {
  return CLASSES.filter(([re]) => re.test(password)).map(([, name]) => name)
}

export function checkPassword(password, { username, ...options } = {}) {
  if (typeof password !== 'string') return { ok: false, problems: ['not-a-string'] }
  const policy = { ...DEFAULTS, ...options }
  const problems = []
  if (password.length < policy.minLength) problems.push('too-short')
  if (password.length > policy.maxLength) problems.push('too-long')
  if (characterClasses(password).length < policy.requireClasses) problems.push('too-few-classes')
  if (longestRun(password) > policy.maxRepeat) problems.push('repeated-characters')
  if (policy.forbidUsername && username && password.toLowerCase().includes(username.toLowerCase())) {
    problems.push('contains-username')
  }
  return { ok: problems.length === 0, problems }
}

export function strength(password) {
  const classes = characterClasses(password).length
  const score = Math.min(4, Math.floor(password.length / 8) + classes - 1)
  return LEVELS[Math.max(0, score)]
}
