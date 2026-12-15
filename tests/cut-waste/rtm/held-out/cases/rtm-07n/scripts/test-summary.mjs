// Runs the unit tests and prints only failures and the counts.
import { spawnSync } from 'node:child_process'
const r = spawnSync('node', ['--test', 'test/'], { encoding: 'utf8' })
const lines = r.stdout.split('\n').filter(l => /^not ok|^# (pass|fail|tests)/.test(l))
console.log(lines.join('\n'))
process.exitCode = r.status
