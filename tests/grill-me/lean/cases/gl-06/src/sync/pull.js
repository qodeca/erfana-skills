import { getPage } from './client.js'

const sleep = ms => new Promise(r => setTimeout(r, ms))

export async function pullAll() {
  const out = []
  for (let page = 1; ; page++) {
    let res
    for (let attempt = 0; attempt < 3; attempt++) {
      try { res = await getPage(page); break } catch (err) { if (attempt === 2) throw err; await sleep(1000) }
    }
    out.push(...res.items)
    if (!res.next) return out
  }
}
