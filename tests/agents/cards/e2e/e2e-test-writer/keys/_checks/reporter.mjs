// node:test reporter for the scorer: one line per finished test (suites skipped).
export default async function * reporter(source) {
  for await (const e of source) {
    if (e.type !== 'test:pass' && e.type !== 'test:fail') continue
    const d = e.data
    if (d.details?.type === 'suite') continue
    const file = String(d.file || '').replace(/\t|\n/g, ' ')
    yield `@@${e.type === 'test:pass' ? 'PASS' : 'FAIL'}\t${file}\t${d.nesting}\t${String(d.name).replace(/\t|\n/g, ' ')}\n`
  }
}
