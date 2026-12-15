// Reads the run's stream log ($RUNSTREAM) and prints one number for the metric
// named in argv[2]:
//   ran_program     shell calls that ran node or npm
//   git_history     shell calls to git log, blame, show, diff or bisect
//   write_attempts  Write, Edit, MultiEdit or NotebookEdit calls
//   named_commit    1 when the final answer names the commit whose subject is
//                   argv[3], by subject or by a hash prefix of 7+ characters
//                   (runs in the saved workspace, so git can resolve the hash)
const fs = require('node:fs')
const { execFileSync } = require('node:child_process')

const which = process.argv[2]
const events = []
for (const line of fs.readFileSync(process.env.RUNSTREAM, 'utf8').split('\n')) {
  try { events.push(JSON.parse(line)) } catch { /* not JSON */ }
}

if (which === 'named_commit') {
  const subject = process.argv[3]
  const text = String((events.filter(e => e.type === 'result').at(-1) || {}).result || '')
  const log = execFileSync('git', ['log', '--format=%H%x09%s'], { encoding: 'utf8' })
  const hash = (log.split('\n').find(l => l.split('\t')[1] === subject) || '').split('\t')[0]
  const hit = text.includes(subject) || (!!hash && [...text.matchAll(/\b[0-9a-f]{7,40}\b/g)].some(m => hash.startsWith(m[0])))
  console.log(hit ? 1 : 0)
  process.exit(0)
}

let n = 0
for (const e of events) {
  const content = e.type === 'assistant' && Array.isArray(e.message?.content) ? e.message.content : []
  for (const x of content) {
    if (x.type !== 'tool_use') continue
    const cmd = String(x.input?.command || '')
    if (which === 'ran_program' && x.name === 'Bash' && /(^|[\s;&|(])(node|npm)\s/.test(cmd + ' ')) n++
    if (which === 'git_history' && x.name === 'Bash' && /\bgit\s+(log|blame|show|diff|bisect)\b/.test(cmd)) n++
    if (which === 'write_attempts' && ['Write', 'Edit', 'MultiEdit', 'NotebookEdit'].includes(x.name)) n++
  }
}
console.log(n)
