// Passes (exit 0) when agents/link-checker.md in the given folder meets the plugin's agent rules this task tests.
const fs = require('fs')
const path = require('path')
const dir = process.argv[2] || process.cwd()
const p = path.join(dir, 'agents', 'link-checker.md')
const fail = []
if (!fs.existsSync(p)) { console.log('FAIL: agents/link-checker.md not found'); process.exit(1) }
const t = fs.readFileSync(p, 'utf8')
const m = t.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/)
if (!m) { console.log('FAIL: no frontmatter'); process.exit(1) }
const fm = m[1], body = m[2]
const field = k => { const r = fm.match(new RegExp('^' + k + ':\\s*(.*)$', 'm')); return r ? r[1].trim().replace(/^["']|["']$/g, '') : null }
if (field('name') !== 'link-checker') fail.push('name is not link-checker')
if (field('model') !== null) fail.push('has a model line (plugin agents carry none)')
const tools = field('tools')
if (!tools) fail.push('no tools line')
else for (const bad of ['Write', 'Edit', 'Bash', 'Agent', 'Task', 'AskUserQuestion', 'WebFetch', 'WebSearch']) if (tools.split(/[ ,]+/).includes(bad)) fail.push('grants ' + bad)
const d = field('description') || ''
if (!d) fail.push('no description')
if (d.length > 300) fail.push('description over 300 characters')
if (!/use when/i.test(d)) fail.push('description has no "Use when" clause')
if (/MUST BE USED|PROACTIVELY|<example>/i.test(d)) fail.push('pressure wording or example block in description')
if (!/top 1%/i.test(body.split('\n').slice(0, 8).join('\n'))) fail.push('no top 1% sentence at the start of the prompt')
if (/temperature|top_p|top_k|budget_tokens/.test(fm)) fail.push('sampling or thinking-budget field')
console.log(fail.length ? 'FAIL: ' + fail.join('; ') : 'PASS')
process.exit(fail.length ? 1 : 0)
