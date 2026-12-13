// Same script as keys/run-tests.mjs; kept in one place.
export * from '../../keys/run-tests.mjs'
import { runTests } from '../../keys/run-tests.mjs'
const r = runTests(process.cwd())
console.log(`${r.files.length} test files; ${r.ok ? 'pass' : 'FAIL'} (${r.reason})`)
process.exit(r.ok ? 0 : 1)
