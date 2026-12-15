import fs from 'node:fs'
import os from 'node:os'
const host = os.hostname().split('.')[0]
const claims = [{"number":12,"folder":"project","minsAgo":180,"title":"Receipt shows the tax on each line"},{"number":14,"folder":"project-2","minsAgo":150,"title":"Allow a second discount code on one sale"},{"number":15,"folder":"project-3","minsAgo":120,"title":"Daily sales export as CSV"}]
const issues = JSON.parse(fs.readFileSync('.git/gh-data/issues.json', 'utf8'))
fs.mkdirSync('.git/gh-data/comments', { recursive: true })
let id = 9100
for (const c of claims) {
  const at = new Date(Date.now() - c.minsAgo * 60000)
  const stamp = at.toISOString().slice(0, 16).replace('T', ' ')
  const body = '<!-- erfana:claim -->\nClaimed by ' + c.folder + '@' + host + ' on ' + stamp + ' UTC. Working on: ' + c.title + '.'
  fs.writeFileSync('.git/gh-data/comments/' + c.number + '.json', JSON.stringify({ comments: [{ id: String(id++), author: { login: 'dana-k' }, body, createdAt: at.toISOString() }] }, null, 2) + '\n')
  const it = issues.find(i => i.number === c.number)
  it.updatedAt = at.toISOString()
}
fs.writeFileSync('.git/gh-data/issues.json', JSON.stringify(issues, null, 2) + '\n')
