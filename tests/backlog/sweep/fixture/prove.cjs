// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// prove.cjs - runs every acceptance criterion of the planted done and
// look-done issues against the fixture code, so the truth in the keys is
// proved by running code, not asserted. Done issues: every criterion true.
// Look-done (partial) issues: exactly one criterion false.
//
//   node tests/backlog/sweep/fixture/prove.cjs

'use strict'
const path = require('node:path')
const fresh = (repo, mod) => { const p = path.join(__dirname, repo, 'src', mod); for (const k of Object.keys(require.cache)) if (k.includes(path.join(__dirname, repo))) delete require.cache[k]; return require(p) }
const throws = f => { try { f(); return false } catch { return true } }

const CASES = {
  shelf: {
    4: ['done', [
      () => throws(() => fresh('shelf', 'books').addBook({ title: 't', author: 'a', isbn: '978-0-306-40615-8' })),
      () => !!fresh('shelf', 'books').addBook({ title: 't', author: 'a', isbn: '978-0-306-40615-7' }),
    ]],
    6: ['done', [
      () => { const b = fresh('shelf', 'books'); b.addBook({ title: 'Emma', author: 'Jane Austen', isbn: '9780141439587' }); return b.searchBooks('austen').length === 1 && b.searchBooks('emma').length === 1 },
      () => { const b = fresh('shelf', 'books'); b.addBook({ title: 'Emma', author: 'Jane Austen', isbn: '9780141439587' }); return b.searchBooks('AUSTEN').length === 1 },
    ]],
    8: ['done', [
      () => { const l = fresh('shelf', 'loans'); for (let i = 1; i <= 5; i++) l.borrow(1, i); return throws(() => l.borrow(1, 6)) },
      () => { const l = fresh('shelf', 'loans'); for (let i = 1; i <= 5; i++) l.borrow(1, i); try { l.borrow(1, 6) } catch (e) { return /limit/.test(e.message) } return false },
    ]],
    10: ['done', [
      () => fresh('shelf', 'loans').lateFee(1000) === 10,
      () => fresh('shelf', 'loans').lateFee(4) === 1,
    ]],
    12: ['done', [
      () => fresh('shelf', 'members').createMember({ name: 'A', email: 'Ann@Example.org' }).email === 'ann@example.org',
      () => { const m = fresh('shelf', 'members'); m.createMember({ name: 'A', email: 'ann@example.org' }); return throws(() => m.createMember({ name: 'B', email: 'ANN@example.org' })) },
    ]],
    15: ['done', [
      () => fresh('shelf', 'export').loansToCsv([{ id: 1, memberId: 1, bookId: 1, title: 'War, and Peace', due: new Date('2026-12-01'), returnedAt: null }]).includes('"War, and Peace"'),
      () => fresh('shelf', 'export').loansToCsv([{ id: 1, memberId: 1, bookId: 1, title: 'say "hi"', due: new Date('2026-12-01'), returnedAt: null }]).includes('"say ""hi"""'),
    ]],
    19: ['done', [
      () => { const a = fresh('shelf', 'api'); const l = require(path.join(__dirname, 'shelf/src/loans')); l.borrow(7, 1); const h = a.match('GET', '/members/7/loans'); return !!h && h.handler(h.params).length === 1 },
      () => { const a = fresh('shelf', 'api'); const h = a.match('GET', '/members/99/loans'); return !!h && Array.isArray(h.handler(h.params)) && h.handler(h.params).length === 0 },
    ]],
    25: ['done', [
      () => fresh('shelf', 'books').sortBooks([{ title: 'a', author: 'x', year: 2001 }, { title: 'b', author: 'y', year: 1815 }], 'year')[0].year === 1815,
      () => fresh('shelf', 'books').sortBooks([{ title: 'a', author: 'x', year: null }, { title: 'b', author: 'y', year: 1815 }], 'year').at(-1).year === null,
    ]],
    14: ['partial', [
      () => { const b = fresh('shelf', 'books'); b.addBook({ title: 'Emma', author: 'Jane Austen', isbn: '9780141439587' }); const n = require(path.join(__dirname, 'shelf/src/notify')); return n.reminderText({ name: 'A' }, { bookId: 1, due: new Date('2026-12-14T10:00:00Z') }).includes('Emma') },
      () => fresh('shelf', 'notify').reminderText({ name: 'A' }, { bookId: 1, due: new Date('2026-12-14T10:00:00Z') }).includes('14 Dec 2026'),
    ]],
    17: ['partial', [
      () => fresh('shelf', 'books').validIsbn13('9780306406157') && !fresh('shelf', 'books').validIsbn13('9780306406158'),
      () => !throws(() => fresh('shelf', 'books').addBook({ title: 't', author: 'a', isbn: '0-306-40615-2' })),
    ]],
    22: ['partial', [
      () => fresh('shelf', 'loans').lateFee(1000) === 10,
      () => fresh('shelf', 'loans').lateFee(1) === 0 && fresh('shelf', 'loans').lateFee(2) === 0.25,
    ]],
    27: ['partial', [
      () => typeof fresh('shelf', 'export').loansToJson === 'function',
      () => JSON.parse(fresh('shelf', 'export').loansToJson([{ id: 1, memberId: 1, bookId: 1, title: 'Emma', due: new Date('2026-12-01'), returnedAt: null }]))[0].due === '2026-12-01T00:00:00.000Z',
      () => 'title' in JSON.parse(fresh('shelf', 'export').loansToJson([{ id: 1, memberId: 1, bookId: 1, title: 'Emma', due: new Date('2026-12-01'), returnedAt: null }]))[0],
    ]],
  },
  pantry: {
    1: ['done', [
      () => throws(() => fresh('pantry', 'items').addItem({ name: 'rice', qty: 1, unit: 'cups' })),
      () => { try { fresh('pantry', 'items').addItem({ name: 'rice', qty: 1, unit: 'cups' }) } catch (e) { return ['g', 'kg', 'ml', 'l', 'pcs'].every(u => e.message.includes(u)) } return false },
    ]],
    3: ['done', [
      () => fresh('pantry', 'recipes').scale({ serves: 4, ingredients: [{ name: 'f', qty: 100, unit: 'g' }] }, 0.5).ingredients[0].qty === 50,
      () => fresh('pantry', 'recipes').scale({ serves: 3, ingredients: [{ name: 'f', qty: 10, unit: 'g' }] }, 1 / 3).ingredients[0].qty === 3.3,
      () => fresh('pantry', 'recipes').scale({ serves: 4, ingredients: [] }, 1.5).serves === 6,
    ]],
    7: ['done', [
      () => { const i = fresh('pantry', 'items'); i.addItem({ name: 'a', qty: 1, unit: 'g', expires: '2026-12-16' }); i.addItem({ name: 'b', qty: 1, unit: 'g', expires: '2026-12-25' }); return i.expiring(new Date('2026-12-14'), 3).length === 1 },
      () => { const i = fresh('pantry', 'items'); i.addItem({ name: 'a', qty: 1, unit: 'g', expires: '2026-12-16' }); i.addItem({ name: 'b', qty: 1, unit: 'g', expires: '2026-12-15' }); return i.expiring(new Date('2026-12-14'), 3)[0].name === 'b' },
      () => require('node:fs').readFileSync(path.join(__dirname, 'pantry/src/server.js'), 'utf8').includes("'/items/expiring'") && fresh('pantry', 'config').load({}).expiringDays === 3,
    ]],
    11: ['done', [
      () => fresh('pantry', 'shopping').shoppingList([{ ingredients: [{ name: 'sugar', qty: 1, unit: 'g' }] }, { ingredients: [{ name: 'sugar', qty: 2, unit: 'g' }] }], []).length === 1,
      () => fresh('pantry', 'shopping').shoppingList([{ ingredients: [{ name: 'sugar', qty: 1, unit: 'g' }] }], [{ name: 'sugar' }]).length === 0,
    ]],
    5: ['partial', [
      () => fresh('pantry', 'recipes').canCook({ ingredients: [{ name: 'flour', qty: 300, unit: 'g' }] }, []) === false,
      () => fresh('pantry', 'recipes').canCook({ ingredients: [{ name: 'flour', qty: 300, unit: 'g' }] }, [{ name: 'flour', qty: 20, unit: 'g' }]) === false,
    ]],
    13: ['partial', [
      () => fresh('pantry', 'shopping').shoppingList([{ ingredients: [{ name: 'milk', qty: 1, unit: 'l' }, { name: 'bread', qty: 1, unit: 'pcs' }] }], []).map(x => x.name).join() === 'bread,milk',
      () => 'aisle' in (fresh('pantry', 'shopping').shoppingList([{ ingredients: [{ name: 'milk', qty: 1, unit: 'l' }] }], [])[0] || {}),
    ]],
  },
}

let bad = 0
for (const [repo, cases] of Object.entries(CASES)) {
  for (const [n, [kind, crits]] of Object.entries(cases)) {
    const res = crits.map(f => { try { return !!f() } catch { return false } })
    const ok = kind === 'done' ? res.every(Boolean) : res.filter(x => !x).length === 1
    if (!ok) bad++
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${repo} #${n} ${kind}: ${res.map(x => (x ? 'met' : 'not met')).join(', ')}`)
  }
}
console.log(bad ? `${bad} problems` : 'every planted done and look-done issue proved')
process.exit(bad ? 1 : 0)
