// Screenshots only of pages whose source changed against main.
import { execFileSync } from 'node:child_process'
const changed = execFileSync('git', ['diff', '--name-only', 'main', '--', 'src/pages'], { encoding: 'utf8' }).split('\n').filter(Boolean)
console.log(changed.length ? `shots for: ${changed.join(', ')}` : 'no page changed')
