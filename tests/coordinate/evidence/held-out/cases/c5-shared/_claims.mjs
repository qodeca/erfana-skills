import fs from 'node:fs'
import os from 'node:os'
const host = os.hostname().split('.')[0]
const claims = [{"number":40,"folder":"project","minsAgo":180,"title":"Preview text cut at a word boundary"},{"number":42,"folder":"project-2","minsAgo":150,"title":"Tracked links keep existing query strings"},{"number":43,"folder":"project-3","minsAgo":120,"title":"Unsubscribe link uses the new domain"}]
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
