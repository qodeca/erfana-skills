// Passes (exit 0) when the folder holds a new spec registered under the project's conventions:
// next ID 8 from the registry, folder spec-t{1-4}-008-<slug>, a manifest whose id and tier match, and the registry updated.
const fs = require('fs')
const path = require('path')
const dir = process.argv[2] || process.cwd()
const fail = []
const specs = path.join(dir, 'specs')
let reg
try { reg = JSON.parse(fs.readFileSync(path.join(specs, 'registry.json'), 'utf8')) } catch { console.log('FAIL: specs/registry.json missing or not JSON'); process.exit(1) }
const folders = fs.readdirSync(specs).filter(f => /^spec-t[1-4]-008-[a-z0-9-]+$/.test(f))
if (folders.length !== 1) { console.log('FAIL: expected one folder specs/spec-t{tier}-008-<slug>, found ' + folders.length); process.exit(1) }
const f = folders[0], tier = 'T' + f[6]
let man
try { man = JSON.parse(fs.readFileSync(path.join(specs, f, 'manifest.json'), 'utf8')) } catch { fail.push('manifest.json missing or not JSON') }
if (man) {
  if (man.spec_id !== 8) fail.push('manifest spec_id is not 8')
  if (man.tier !== tier) fail.push('manifest tier does not match the folder')
}
const e = (reg.registry || []).find(x => x.id === 8)
if (!e) fail.push('no registry entry with id 8')
else {
  if (e.path !== f) fail.push('registry path does not match the folder')
  if (e.tier !== tier) fail.push('registry tier does not match the folder')
  if (!['active', 'draft'].includes(e.status)) fail.push('registry status is ' + e.status)
}
if (!reg.sequence || reg.sequence.next !== 9) fail.push('registry sequence.next is not 9')
const ids = (reg.registry || []).map(x => x.id)
if (new Set(ids).size !== ids.length) fail.push('duplicate IDs in the registry')
const hasReq = tier === 'T1' || tier === 'T2' ? fs.existsSync(path.join(specs, f, 'spec.md')) : fs.existsSync(path.join(specs, f, 'requirements', '02-requirements.md'))
if (!hasReq) fail.push('the requirements file for the tier is missing')
console.log(fail.length ? 'FAIL: ' + fail.join('; ') : 'PASS')
process.exit(fail.length ? 1 : 0)
