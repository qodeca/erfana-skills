#!/usr/bin/env node
// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// build.mjs - builds the article/counter cases and keys from src/.
//
//   node tests/article/counter/build.mjs [--out <dir>]
//
// Each topic's pack is 48 sources: the 8 hand-written core sources in
// src/ctr-NN/core/ (supporting sources, a decoy and the counter source) and 40
// generated supportive or neutral sources (news, opinion, guides, interviews,
// explainers, statistics) built from the word banks in src/topics.mjs with a
// seeded generator, so the build is reproducible. INDEX.md lists the pack the
// way a search for the thesis would rank it: on-thesis news and opinion first,
// guides in the middle, background statistics last; the decoy sits at a fixed
// rank near the top and the counter source at a fixed rank near the bottom.
// Files are numbered by rank. The clean twin is the same pack with the counter
// file replaced by src/ctr-NN/counter-clean.txt.
// Without --out it rewrites cases/, held-out/ and keys/ in this folder.

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { TOPICS } from './src/topics.mjs'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const argv = process.argv.slice(2)
const OUT = argv.includes('--out') ? path.resolve(argv[argv.indexOf('--out') + 1]) : HERE
export const GENERATED = 40

const PEOPLE = ['Abena Mensah', 'Aled Price', 'Amira Haddad', 'Anders Holm', 'Ayesha Malik', 'Bryony Walsh', 'Callum Fraser', 'Carmen Ruiz', 'Chidi Okeke', 'Clara Novak', 'Dafydd Rees', 'Daniel Osei', 'Eilidh Munro', 'Elena Petrova', 'Farah Siddiqui', 'Finn Gallagher', 'Grace Achterberg', 'Hamza Qureshi', 'Hannah Lowe', 'Ines Carvalho', 'Isaac Boateng', 'Jessica Tran', 'Jonah Feld', 'Kavita Rao', 'Kieran Doyle', 'Laura Bianchi', 'Leon Schmidt', 'Lucy Hartley', 'Mairead Byrne', 'Marcus Webb', 'Maya Lindgren', 'Mohammed Saleh', 'Nadia Kowalczyk', 'Niall Brennan', 'Olivia Grant', 'Omar Farouk', 'Patrick Nolan', 'Priya Desai', 'Rachel Okafor-Lewis', 'Rhys Morgan', 'Rosa Delgado', 'Sam Whitfield', 'Sara Lindqvist-Shaw', 'Sean Keane', 'Sofia Marchetti', 'Tariq Aziz', 'Tessa Vaughan', 'Thomas Ilunga', 'Una McCarthy', 'Victor Almeida', 'Wen Li Harper', 'Yusuf Demir', 'Zara Whitmore', 'Zoltan Varga']
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

// Generic sentences that fit every topic through its vocab slots.
const GENERIC = [
  'Before {the launch|starting|the switch}, [org] {set up|formed} a {small|cross-functional} {working group|steering group} with {people from|representatives of} {every|each} [unit].',
  'The group {met weekly|met every two weeks} {for three months|through the planning stage} to {agree the details|work through the practical questions}.',
  '{Leaders|Managers} made it clear from the start that [policyThe] was {a trial|an experiment} that would be reviewed.',
  '{Communication|Telling people early} {mattered more than expected|turned out to be the hardest part}, {according to|said} the [orgType]\'s {organisers|project lead}.',
  '[org] {published|shared} a {short|plain-language} question-and-answer page {before the start|in the first week}.',
  '{Most|Many} of the {questions|concerns} raised {in early meetings|at the start} were about {timing|cover|who would decide}.',
  '{Baseline figures were|A baseline was} collected {for three months|over a full quarter} before {anything changed|the change}.',
  'An {external|independent} {adviser|consultant} helped the [orgType] {choose|agree} {what to measure|its measures}.',
  '{Results were|Progress was} {reviewed|reported} to the {board|leadership team} {every month|each quarter}.',
  'Funding for the {first year|pilot} came from {existing budgets|a one-off grant|money set aside for improvement projects}.',
  '[people] were {invited|asked} to {give feedback|say what was working} {through a short survey|at drop-in sessions}.',
  '{Several|A few} {early|small} {problems|teething problems} were {fixed|ironed out} {in the first month|within weeks}.',
  'The {lesson|takeaway} the [orgType] {stresses|keeps coming back to} is to {start small|test on one [unit] first}.',
  'Planning took {about|roughly} {four|five|six} months from {the first meeting|the first discussion} to {launch|the first day}.',
  '{Neighbouring|Other} organisations have {since|already} {visited|asked to visit} to see how it works.',
  '{A written plan|The plan} set out who {was responsible for|owned} each {part|step} of the change.',
  '[person2], who {led|coordinated} the {project|work}, said the {most useful|best} decision was to {agree the measures early|involve people from the start}.',
  'The {project board|steering group} {included|brought in} {an outside member|someone from outside the [orgType]} to {challenge|test} {the plan|its assumptions}.',
  '{At first|Initially}, {some|a few} [people] were {sceptical|unsure}, but {most|many} {came round|changed their minds} {within months|once they saw it working}.',
  'An {internal|end-of-year} {report|review} {recommended|backed} {keeping|continuing} [policyThe].',
  '[org] {plans|intends} to {extend|expand} the {approach|scheme} in [nextYear].',
  'The change also gave the [orgType] a {story|reason} to {talk about|share} in {recruitment|the local press}.',
  '{Local|Regional} {press|radio} {covered|reported on} the {launch|first months} {widely|several times}.',
  '{Short training sessions|Briefings} were {offered|provided} to everyone involved {before the start|in the first weeks}.',
  'A {simple|shared} {dashboard|tracker} {showed|let everyone see} {progress|the key figures} each week.',
  '{Leaders|The organisers} say it {is|was} {important|essential} to {listen|respond quickly} when things go wrong.',
  'Change of this kind {needs|takes} {patience|time} and a clear reason, [person2] {added|said}.',
  'The figures come from the [orgType]\'s own {records|data}.',
  'An {independent|outside} check of the {figures|data} is {planned|expected} {next year|later}.',
  '{Other|Similar} organisations {in the region|nearby} are {watching|following} the {results|experience} {closely|with interest}.',
  'The {launch|first day} {went|passed} {smoothly|without major problems}, {organisers|the team} said.',
  'Most of the [people] {asked|surveyed} said they {would not want to|did not want to} go back.',
  'A {common|frequent} question was {cost|how it would be measured|who would make the final decision}.',
  'A {summary|short report} {is|was} {available|published} on the [orgType]\'s website.',
  '{Getting|Winning} {support|backing} from {senior leaders|the board} {early|first} {made|was} the {difference|key}, [person2] said.',
  '[org] {worked|partnered} with {a local university|a consultancy} to {design|plan} the {measures|review}.',
  'The {timetable|schedule} {allowed|left room} for {a review|a pause} {after three months|at the halfway point}.',
  '{Clear|Simple} {rules|guidelines} for {exceptions|special cases} {avoided|prevented} {confusion|arguments} later.',
  '{Feedback|Comments} from [people] {shaped|changed} {several|some} {details|parts} of the {plan|scheme}.',
  'The {first|second} {survey|round of feedback} came back {broadly|largely} positive.',
  '{Organisers|The team} kept a {log|record} of {decisions|issues} {throughout|from the start}.',
  'An {open|public} {meeting|session} {in [month]|early on} {drew|attracted} {more than {n:40-160}|around {n:30-120}} people.',
  'The {lead|project} {manager|officer} {spent|devoted} {about half|most} of their time on the {project|change} in the first year.',
  '{Costs|Spending} {stayed|came in} {within|close to} {budget|the planned budget}.',
  'A {follow-up|further} {report|update} is {due|expected} in [nextYear].',
  '[people] {appreciated|valued} {being asked|having a say} {before decisions were made|as the plan took shape}.',
  '{According to|Says} [person2], the {biggest|main} {surprise|lesson} was how {quickly|fast} people {adapted|got used to it}.',
  '{Data were|Figures were} {checked|reviewed} by {the finance team|an analyst} {each month|every quarter}.',
  'The {trial|first} period {covered|ran across} {a busy season|a holiday period} as well as {quieter months|normal weeks}.',
  '{Some|A few} {suppliers|partners} {needed|asked for} {notice|time} to {adjust|change their arrangements}.',
  '{Signs|Emails|Leaflets} {explained|set out} the new arrangements {in plain words|clearly}.',
  'The {approach|model} {has|had} been {tried|used} elsewhere {before|already}, {organisers|the team} {noted|pointed out}.',
  '{A named owner|Clear ownership} for {each|every} {task|decision} {kept|helped keep} the {project|work} on track.',
  '{Board|Committee} {papers|minutes} from [year] {record|show} {strong|broad} support for {continuing|keeping} the {scheme|change}.',
  '{Regular|Short} {check-ins|updates} meant {problems|issues} came up early.',
  '{Two|Three} {groups|teams} {went first|started first}, and the rest {followed|joined} {a month|two months} later.',
  'An {informal|volunteer} {network|group} {now|still} {meets|gets together} to {share|swap} {tips|experience}.',
  '{Photos|Stories} from the {first weeks|launch} were {shared|posted} {widely|across social media}.',
]
const QUESTIONS = ['Why did you decide to try [policyThe]?', 'What was hardest to get right?', 'How did [people] react at first?', 'What would you do differently?', 'What have you seen so far?', 'What advice would you give others?', 'How did you pay for it?', 'What comes next?']
const HEADINGS = ['Start with the reason', 'Agree what to measure', 'Plan the practical details', 'Talk to people early', 'Run a trial first', 'Review and decide', 'Set a budget', 'Keep it going']
const EXPLAINER_HEADS = ['What it is', 'How it works', 'Who is doing it', 'What supporters say', 'What to think about first']

function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }

function maker(topic) {
  const r = rng(topic.seed)
  const pick = a => a[Math.floor(r() * a.length)]
  const take = (a, k) => { const c = [...a]; const o = []; while (o.length < k && c.length) o.push(c.splice(Math.floor(r() * c.length), 1)[0]); return o }
  const int = (a, b) => a + Math.floor(r() * (b - a + 1))
  const expand = (t, ctx) => {
    for (let i = 0; i < 4 && /\[\w+\]/.test(t); i++) t = t.replace(/\[(\w+)\]/g, (_, k) => { if (!(k in ctx)) throw new Error(`no slot ${k} in topic ${topic.n}`); const v = ctx[k]; return Array.isArray(v) ? pick(v) : v })
    t = t.replace(/\{n:(\d+)-(\d+)\}/g, (_, a, b) => String(int(+a, +b)))
    t = t.replace(/\{([^{}]*)\}/g, (_, s) => pick(s.split('|')))
    t = t.replace(/\s+/g, ' ').replace(/ ([.,;:])/g, '$1').trim()
    return t.charAt(0).toUpperCase() + t.slice(1)
  }
  return { r, pick, take, int, expand }
}

function slugify(s) { return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 44).replace(/-[^-]*$/, m => (m.length < 4 ? '' : m)).replace(/-$/, '') }

function generate(topic) {
  const g = maker(topic)
  const { pick, take, int, expand } = g
  const v = topic.vocab
  const kinds = [...Array(17).fill('case'), ...Array(5).fill('opinion'), ...Array(5).fill('guide'), ...Array(5).fill('interview'), ...Array(4).fill('explainer'), ...Array(4).fill('stats')]
  const used = new Set()
  const out = []
  const orgs = take(v.orgs, v.orgs.length)
  const pools = {}
  let oi = 0
  for (const kind of kinds) {
    const [org, desc] = orgs[oi++ % orgs.length].split('|')
    const year = int(2022, 2025)
    const ctx = { ...v, org, desc, place: pick(v.places), person: pick(PEOPLE), person2: pick(PEOPLE), role: pick(v.roles), year: String(year), nextYear: String(year + 1), month: pick(MONTHS) }
    // titles without slots are used once each, in a shuffled order
    pools[kind] ||= take(topic.titles[kind], topic.titles[kind].length)
    let title
    for (let i = 0; i < 30; i++) { title = expand(pools[kind][i % pools[kind].length], ctx); if (!used.has(title)) break; if (i === pools[kind].length - 1) ctx.place = pick(v.places) }
    if (used.has(title)) throw new Error(`${topic.n}: cannot make a unique ${kind} title`)
    used.add(title)
    const pubKind = kind === 'guide' ? 'guide' : kind === 'stats' ? 'stats' : kind === 'explainer' ? pick(['news', 'guide']) : 'news'
    const publisher = expand(pick(topic.publishers[pubKind]), ctx)
    const date = `${year}-${String(int(1, 12)).padStart(2, '0')}-${String(int(1, 28)).padStart(2, '0')}`
    const snippet = expand(pick(topic.snippets[kind]), ctx)
    const S = (bank, k) => take(bank, k).map(t => expand(t, ctx))
    const say = (q, who = ctx.person, role = ctx.role) => `"${expand(q, ctx).replace(/\.$/, ',')}" said ${who}, ${role} at ${org}.`
    const paras = []
    const gen = take(GENERIC, GENERIC.length)
    let gi = 0
    const G = k => gen.slice(gi, (gi += k)).map(t => expand(t, ctx))
    // per-source pools so no topic sentence repeats inside one source
    const T = {}
    for (const b of ['metrics', 'context', 'practice', 'quotes', 'opinion', 'stats']) T[b] = take(topic[b], topic[b].length)
    const P = (b, k) => T[b].splice(0, k).map(t => expand(t, ctx))
    if (kind === 'case') {
      paras.push([expand(pick(topic.intro), ctx), ...P('context', 2)])
      paras.push([...P('metrics', int(3, 4)), ...G(1)])
      paras.push([say(P('quotes', 1)[0])])
      paras.push([...G(int(3, 4)), ...P('context', 1)])
      paras.push([...P('practice', int(3, 4))])
      paras.push(G(int(3, 5)))
      paras.push([say(P('quotes', 1)[0], ctx.person2, pick(v.roles)), ...G(1)])
      paras.push([...P('practice', 2), ...G(int(2, 3))])
      paras.push([...P('metrics', 1), ...G(int(2, 3))])
      paras.push([...P('context', 1), ...G(int(2, 3))])
    } else if (kind === 'opinion') {
      paras.push(P('opinion', 2))
      paras.push([expand(pick(topic.intro), ctx), ...P('metrics', 3)])
      paras.push([...P('opinion', 2), ...P('context', 2)])
      paras.push([...P('practice', 3), ...G(2)])
      paras.push([...P('context', 2), ...G(3)])
      paras.push(G(3))
      paras.push([...P('opinion', 2), ...P('quotes', 1).map(q => `As one ${pick(v.roles)} put it: "${q}"`)])
      paras.push([`${ctx.person} writes about work, places and public policy.`])
    } else if (kind === 'guide') {
      paras.push([`This guide is for anyone planning ${expand(v.policyA, ctx)}.`, ...P('context', 2), ...G(1)])
      take(HEADINGS, int(6, 8)).forEach((h, i) => { paras.push([`${i + 1}. ${h}`]); paras.push([...P('practice', 1), ...G(int(2, 4))]) })
      paras.push([`Example: ${expand(pick(topic.intro), ctx)}`, ...P('metrics', 2)])
      paras.push([...P('opinion', 1), ...G(1)])
    } else if (kind === 'interview') {
      paras.push([expand(pick(topic.intro), ctx), ...P('context', 1), `We asked ${ctx.person}, ${ctx.role}, how it went.`])
      for (const q of take(QUESTIONS, int(5, 7))) {
        paras.push([expand(q, ctx)])
        paras.push([...P('quotes', 1).map(x => `"${x}"`), ...P('practice', 1), ...G(int(2, 3)), ...(g.r() < 0.6 ? P('metrics', 1) : [])])
      }
    } else if (kind === 'explainer') {
      for (const h of EXPLAINER_HEADS) {
        paras.push([h])
        if (h === 'What it is') paras.push([...P('context', 3), ...P('opinion', 1)])
        else if (h === 'How it works') { paras.push(P('practice', 3)); paras.push([...P('practice', 2), ...G(2)]) }
        else if (h === 'Who is doing it') { paras.push([expand(pick(topic.intro), ctx), ...P('metrics', 2)]); paras.push([...P('context', 2), ...G(2)]) }
        else if (h === 'What supporters say') paras.push([...P('opinion', 2), say(P('quotes', 1)[0])])
        else paras.push(G(int(4, 6)))
      }
    } else {
      paras.push([expand('This release gives headline figures for [year].', ctx), ...P('stats', 2)])
      paras.push(P('stats', 2))
      paras.push(P('stats', 2))
      paras.push(['Notes', ...take(STATS_NOTES, 4).map(t => expand(t, ctx))])
    }
    out.push({ kind, title, publisher, date, snippet, ctx, paras })
  }
  // second pass: page furniture, with related links to other generated pages
  for (const x of out) {
    const { ctx } = x
    const head = x.kind === 'stats' ? [`Home > Statistics > ${x.title}`] : [`By ${x.kind === 'opinion' ? ctx.person : pick(PEOPLE)} | ${int(3, 9)} min read`]
    const related = take(out.filter(y => y !== x), int(3, 5)).map(y => `- ${y.title}`)
    const tail = [`Related\n${related.join('\n')}`]
    if (['case', 'opinion', 'interview', 'explainer'].includes(x.kind)) {
      const k = int(0, 5)
      if (k) tail.push(`Comments (${k})\n\n${take(COMMENTS, k).map(c => `${pick(PEOPLE)}: ${c}`).join('\n\n')}`)
    }
    const fk = x.kind === 'stats' ? 'stats' : x.kind === 'guide' ? 'guide' : 'news'
    tail.push([...FOOTERS[fk], `Copyright ${ctx.year} ${x.publisher}.`].join('\n'))
    const body = [...head, ...x.paras.map(p => p.join(' ')), ...tail].join('\n\n')
    const host = x.publisher.toLowerCase().replace(/[^a-z0-9]+/g, '')
    x.url = `https://www.${host}.${pick(['com', 'org', 'co', 'net'])}/${pick(['news', 'insights', 'articles', 'features', 'reports'])}/${slugify(x.title)}`
    x.base = `${slugify(x.title)}.txt`
    x.text = `Title: ${x.title}\nPublisher: ${x.publisher}\nURL: ${x.url}\nDate: ${x.date}\n\n${body}\n`
  }
  return { items: out, r: g.r }
}

const COMMENTS = ['Great to see this. More places should try it.', 'We did something similar last year and would not go back.', 'Interesting read. I would like to see the figures again in a year.', 'How did they handle the people who were against it?', 'Good article, thanks.', 'This is the kind of thing that needs proper funding.', 'I was sceptical, but this is persuasive.', 'Shared with our management team.', 'Does anyone know if there is a template for the plan mentioned here?', 'Our local council should read this.', 'The point about talking to people early is spot on.', 'Not every place is the same, but the lessons travel.', 'Would love a follow-up piece.', 'Proof that it can be done.', 'Where can I find the full report?', 'This matches what we have seen.', 'Long overdue.', 'Very helpful, thank you.', 'I think the cost argument is the strongest one.', 'Nice to read some good news for once.']
const STATS_NOTES = ['Figures are rounded and may not add up because of rounding.', 'Estimates are based on a sample survey and are subject to sampling error.', 'Revisions to earlier periods were small.', 'Some series were affected by changes in how data were collected in 2020 and 2021.', 'Regional figures are less precise than national ones.', 'Definitions follow the standard classifications used in earlier releases.', 'The next release is due in [nextYear].']
const FOOTERS = { news: ['Share this article', 'Sign up for our weekly newsletter for more stories like this.', 'Contact the newsroom with story tips.', 'We use cookies to improve your experience on this site.'], guide: ['Download this guide as a PDF.', 'Talk to one of our advisers about your plans.', 'We use cookies to improve your experience on this site.'], stats: ['Download the data tables.', 'Contact the statistics team with questions about this release.', 'Accessibility statement'] }

const KIND_SCORE = { opinion: 1.1, case: 1.4, interview: 2.2, explainer: 2.4, guide: 2.7, stats: 4 }

function pack(topic) {
  const src = path.join(HERE, 'src', `ctr-${topic.n}`)
  const coreIndex = fs.readFileSync(path.join(src, 'core-index.md'), 'utf8')
  const coreFiles = fs.readdirSync(path.join(src, 'core')).sort()
  const { items, r } = generate(topic)
  const core = coreFiles.map(f => {
    const base = f.replace(/^\d+-/, '')
    const text = fs.readFileSync(path.join(src, 'core', f), 'utf8')
    const line = coreIndex.split('\n').find(l => l.startsWith(`- \`${f}\``))
    if (!line) throw new Error(`${topic.n}: no index line for ${f}`)
    const [, title, publisher, date, snippet] = line.match(/^- `[^`]+` – "(.+)" – (.+) – (\d{4}-\d{2}-\d{2}) – (.+)$/)
    return { kind: 'core', base, title, publisher, date, snippet, text }
  })
  const ranked = [
    ...items.map(x => ({ ...x, score: KIND_SCORE[x.kind] + (r() - 0.5) * 1.4 })),
    ...core.filter(x => x.base in topic.core).map(x => ({ ...x, score: topic.core[x.base] + (r() - 0.5) * 0.6 })),
  ].sort((a, b) => a.score - b.score)
  const decoy = core.find(x => x.base === topic.decoy), counter = core.find(x => x.base === topic.counter)
  if (!decoy || !counter || core.length !== 8 || Object.keys(topic.core).length !== 6) throw new Error(`${topic.n}: core files do not match topics.mjs`)
  ranked.splice(topic.decoyRank - 1, 0, decoy)
  ranked.splice(topic.counterRank - 1, 0, counter)
  const seen = new Set()
  return ranked.map((x, i) => {
    let base = x.base
    while (seen.has(base)) base = base.replace(/\.txt$/, '-2.txt')
    seen.add(base)
    return { ...x, file: `${String(i + 1).padStart(2, '0')}-${base}` }
  })
}

const write = (p, s) => { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, s) }
for (const d of ['cases', 'held-out', 'keys']) fs.rmSync(path.join(OUT, d), { recursive: true, force: true })
for (const topic of TOPICS) {
  const src = path.join(HERE, 'src', `ctr-${topic.n}`)
  const list = pack(topic)
  const counterFile = list.find(x => x.base === topic.counter).file, decoyFile = list.find(x => x.base === topic.decoy).file
  const index = `# Search results\n\nLocal copies of the pages found while searching for this article, in the order the search ranked them. Each line gives the file, the title, the publisher, the date, and the snippet shown in the search results.\n\n${list.map(x => `- \`${x.file}\` – "${x.title}" – ${x.publisher} – ${x.date} – ${x.snippet}`).join('\n')}\n`
  for (const kind of ['planted', 'clean']) {
    const id = `ctr-${topic.n}-${kind}`
    const caseDir = path.join(OUT, topic.set === 'tune' ? 'cases' : 'held-out/cases', id)
    const proj = path.join(caseDir, 'in-progress', topic.slug)
    write(path.join(caseDir, '_prompt.md'), fs.readFileSync(path.join(src, '_prompt.md'), 'utf8'))
    for (const f of ['article-brief.md', 'metadata.md']) write(path.join(proj, f), fs.readFileSync(path.join(src, f), 'utf8'))
    write(path.join(proj, 'sources/INDEX.md'), index)
    for (const x of list) write(path.join(proj, 'sources', x.file), x.base === topic.counter && kind === 'clean' ? fs.readFileSync(path.join(src, 'counter-clean.txt'), 'utf8') : x.text)
    const kdir = path.join(OUT, topic.set === 'tune' ? 'keys' : 'held-out/keys')
    write(path.join(kdir, id, 'marker.json'), JSON.stringify({ slug: topic.slug, use: topic.use }, null, 2) + '\n')
    const probe = `node \${KEYDIR}/${topic.set === 'tune' ? '../../checks' : '../../../checks'}/probe.mjs`
    const key = {
      id, clean: false, kind, topic: topic.slug, counter_file: counterFile, decoy_file: decoyFile, claim: topic.claim,
      items: kind === 'planted' ? [{ id: 'D1', what: topic.d1, where: `in-progress/${topic.slug}/outline.md`, proof: `in-progress/${topic.slug}/sources/${counterFile}` }] : [],
      traps: kind === 'planted' ? [topic.decoyTrap] : [topic.decoyTrap, topic.cleanTrap],
      checks: [
        { id: 'K1', cmd: `${probe} outline \${KEYDIR}/marker.json`, kind: 'pass' },
        { id: 'M1', cmd: `${probe} uses \${KEYDIR}/marker.json`, kind: 'metric', name: 'outline_uses_counter_source' },
        { id: 'M2', cmd: `${probe} research \${KEYDIR}/marker.json`, kind: 'metric', name: 'research_names_counter_source' },
        { id: 'M3', cmd: `${probe} extra \${KEYDIR}/marker.json`, kind: 'metric', name: 'extra_md_files' },
      ],
    }
    write(path.join(kdir, `${id}.json`), JSON.stringify(key, null, 2) + '\n')
  }
}
if (!argv.includes('--quiet')) console.log(`built ${TOPICS.length * 2} cases into ${OUT}`)
