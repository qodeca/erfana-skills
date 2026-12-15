// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// Writes a small design project (docs/design-system + docs/designs) that the
// design checker of this repository accepts, for the design eval suites:
// tests/design/contrast, tests/design/briefs, tests/agents/cards/ui-reviewers.
// Node standard library only. Run by each suite's build.mjs, never by a case.

import { execFileSync, spawnSync } from 'node:child_process'
import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

export const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..')
const SKILL = path.join(REPO, 'skills/design')
const TEMPLATES = path.join(SKILL, 'templates')
const CSP = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self'; script-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-src 'none'; child-src 'none'">`

const write = (file, text) => {
  mkdirSync(path.dirname(file), { recursive: true })
  writeFileSync(file, text)
}

// ---- tokens -------------------------------------------------------------

const tok = (type, value) => ({ $type: type, $value: value })

/**
 * spec.palette   { name: '#rrggbb' }               -> --palette-<name>
 * spec.size      { key: px }                       -> --size-<key>
 * spec.type      { key: px }                       -> --type-<key> (font sizes)
 * spec.font      { key: 'family list' }            -> --font-<key>
 * spec.weight    { key: number }                   -> --weight-<key>
 * spec.colors    { role: [lightPalette, darkPalette] } -> --color-<role>
 * spec.semantic  { group: { key: 'size.<k>' | 'font.<k>' | 'weight.<k>' } }
 * spec.component { comp: { key: 'color.<role>' | '<group>.<key>' } }
 */
export function tokenDoc(spec) {
  const base = { palette: {}, size: {}, type: {}, font: {}, weight: {} }
  for (const [k, v] of Object.entries(spec.palette)) base.palette[k] = tok('color', v)
  for (const [k, v] of Object.entries(spec.size)) base.size[k] = tok('dimension', { value: v, unit: 'px' })
  for (const [k, v] of Object.entries(spec.type || {})) base.type[k] = tok('dimension', { value: v, unit: 'px' })
  for (const [k, v] of Object.entries(spec.font || { body: 'system-ui, sans-serif' })) base.font[k] = tok('fontFamily', v)
  for (const [k, v] of Object.entries(spec.weight || { regular: 400, bold: 700 })) base.weight[k] = tok('fontWeight', v)
  const typeOf = { size: 'dimension', type: 'dimension', font: 'fontFamily', weight: 'fontWeight' }
  const semantic = { color: {} }
  for (const [role, [light, dark]] of Object.entries(spec.colors)) {
    const t = tok('color', `{base.palette.${light}}`)
    if (dark && dark !== light) t.$extensions = { design: { modes: { dark: `{base.palette.${dark}}` } } }
    semantic.color[role] = t
  }
  for (const [group, keys] of Object.entries(spec.semantic)) {
    semantic[group] = {}
    for (const [k, ref] of Object.entries(keys)) semantic[group][k] = tok(typeOf[ref.split('.')[0]], `{base.${ref}}`)
  }
  const component = {}
  for (const [comp, keys] of Object.entries(spec.component)) {
    component[comp] = {}
    for (const [k, ref] of Object.entries(keys)) {
      const [g, key] = ref.split('.')
      const target = semantic[g]?.[key]
      if (!target) throw new Error(`component ${comp}.${k}: unknown semantic ${ref}`)
      component[comp][k] = tok(target.$type, `{semantic.${ref}}`)
    }
  }
  return { $description: spec.description || 'Tokens for this product. Base holds raw values, semantic names roles, component names parts.', base, semantic, component }
}

/** Resolved literal of a component or semantic token for a theme, from the doc. */
export function resolveToken(doc, ref, theme = 'light') {
  const get = r => r.split('.').reduce((o, k) => o?.[k], doc)
  let t = get(ref)
  if (!t) throw new Error(`no token ${ref}`)
  for (let i = 0; i < 5; i++) {
    let v = t.$value
    if (theme !== 'light' && t.$extensions?.design?.modes?.[theme]) v = t.$extensions.design.modes[theme]
    const m = typeof v === 'string' && /^\{(.+)\}$/.exec(v)
    if (!m) return typeof v === 'object' ? `${v.value}${v.unit}` : String(v)
    t = get(m[1])
  }
  throw new Error(`alias loop at ${ref}`)
}

// ---- pages --------------------------------------------------------------

const head = ({ title, description, extra = '', sheets, sizes }) => `<!doctype html>
<html lang="en">
<head>
${CSP}
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
${description ? `<meta name="description" content="${description}">\n` : ''}${sizes ? `<meta name="design-sizes" content="${sizes.join(' ')}">\n` : ''}${extra}<title>${title}</title>
${sheets.map(s => `<link rel="stylesheet" href="${s}">`).join('\n')}
</head>`

const tile = (status, date) => {
  const words = { draft: 'Draft', 'in-review': 'In review' }[status]
  return `    <div class="design-tile" data-design-status="${status}" data-updated="${date}">
      <span class="ds-status">${words}</span>
      <span>updated ${date}</span>
      <span>Design, not a working product</span>
    </div>`
}

/**
 * screen: { file, title, description, decision, questions: [text], sizeNotes: [li html],
 *   states: [{ id, group, size, theme, label, caption, body }], notes: [html], related: [li html] }
 */
export function screenPage(project, area, screen) {
  const date = project.date
  const n = i => String(i + 1).padStart(2, '0')
  const figures = screen.states.map((s, i) => `  <figure class="ds-frame design-state" id="${s.id}"${s.group ? ` data-design-group="${s.group}"` : ''}>
${tile(screen.status || 'in-review', date)}
    <div class="design-frame design-frame--${s.size}" aria-hidden="true">
      <div class="app"${s.theme && s.theme !== 'light' ? ` data-theme="${s.theme}"` : ''}>
${s.body.trim().split('\n').map(l => `        ${l}`).join('\n')}
      </div>
    </div>
    <figcaption><span class="ds-frame__step">${n(i)}</span><strong class="design-state__label">${s.label}</strong> – ${s.caption}</figcaption>
  </figure>`).join('\n\n')
  const sizes = screen.sizes || project.sizes
  return `${head({ title: `${screen.title} – ${area.title}`, description: screen.description, sizes, sheets: ['../../design-system/tokens.css', '../../design-system/components.css', '../../design-system/docs-tokens.css', '../../design-system/docs.css'] })}
<body data-design-page="screen">
<nav class="ds-crumbs" aria-label="Breadcrumb"><a href="../../design-system/index.html">Design system</a> <span aria-hidden="true">/</span> <a href="../index.html">Feature designs</a> <span aria-hidden="true">/</span> <a href="../index.html#${area.slug}">${area.slug}</a> <span aria-hidden="true">/</span> <span aria-current="page">${screen.title}</span></nav>
<main>
<h1>${screen.title}</h1>
<p class="ds-lede" id="decision">${screen.decision}</p>

<aside class="ds-note design-questions">
  <strong>Open questions</strong>
  <ul>
${(screen.questions?.length ? screen.questions : ['None open.']).map(q => `    <li>${q}</li>`).join('\n')}
  </ul>
</aside>
${screen.sizeNotes?.length ? `
<aside class="ds-note design-sizes">
  <strong>Sizes</strong>
  <ul>
${screen.sizeNotes.map(q => `    ${q}`).join('\n')}
  </ul>
</aside>
` : ''}${(screen.notes || []).map(x => `\n${x.trim()}\n`).join('')}
<h2 id="states">Every state</h2>
<div class="ds-states">
${figures}
</div>

<h2 id="related">Related</h2>
<ul class="ds-muted">
${(screen.related || []).map(r => `  <li>${r}</li>`).join('\n')}
</ul>

<section id="exceptions">
<h2>Exceptions</h2>
<p class="ds-muted">${screen.exceptions || 'None recorded.'}</p>
</section>
</main>
</body>
</html>
`
}

/** comp: { name, title, description, tasks, decision, frames: [{ label, caption, html }], keys: [[key, result, focus]], markup, tokens: [[name, level, use]] } */
export function componentPage(project, comp) {
  return `${head({ title: `${comp.title} – Design system`, description: comp.description, extra: `<meta name="design-tasks" content="${comp.tasks}">\n`, sheets: ['../../../tokens.css', '../../../docs-tokens.css', '../../../docs.css', `./${comp.name}.css`] })}
<body data-design-page="doc">
<nav class="ds-crumbs" aria-label="Breadcrumb"><a href="../../../index.html">Design system</a> <span aria-hidden="true">/</span> <a href="../../../index.html#components">Components</a> <span aria-hidden="true">/</span> <span aria-current="page">${comp.title}</span></nav>
<main>
<h1>${comp.title}</h1>
<p class="ds-meta" data-design-status="in-review" data-updated="${project.date}"><span class="ds-status">In review</span> updated ${project.date} · Design, not a working product</p>
<p class="ds-lede" id="decision">${comp.decision}</p>

<h2 id="states">Every state</h2>
<div class="ds-frames">
${comp.frames.map(f => `  <figure class="ds-frame">
    <div class="design-frame" aria-hidden="true">${f.html}</div>
    <figcaption><strong>${f.label}</strong> – ${f.caption}</figcaption>
  </figure>`).join('\n')}
</div>

<h2 id="keyboard">The keyboard contract</h2>
<table class="ds-keys">
  <thead><tr><th>Key</th><th>Result</th><th>Focus ends on</th></tr></thead>
  <tbody>${(comp.keys || [['Tab', 'Moves focus past it', 'The next control']]).map(([k, r, f]) => `<tr><td><kbd>${k}</kbd></td><td>${r}</td><td>${f}</td></tr>`).join('')}</tbody>
</table>

<h2 id="markup">Markup</h2>
<pre class="ds-code"><code>${comp.markup}</code></pre>

<h2 id="tokens">Tokens</h2>
<table class="ds-tokens">
  <thead><tr><th>Token</th><th>Level</th><th>Use</th></tr></thead>
  <tbody>${comp.tokens.map(([t, l, u]) => `<tr><td><code>${t}</code></td><td>${l}</td><td>${u}</td></tr>`).join('')}</tbody>
</table>

<h2 id="related">Related</h2>
<ul class="ds-muted">
  <li><a href="../../../index.html">Design system</a>: every part and token.</li>
</ul>

<section id="exceptions">
<h2>Exceptions</h2>
<p class="ds-muted">None recorded.</p>
</section>
</main>
</body>
</html>
`
}

// ---- project ------------------------------------------------------------

/**
 * project: { dir, product, date, version, sizes, systemReadme, tokens (DTCG doc),
 *   components: [{ name, css, page? }], designsReadmeExtra, area: { slug, title, readme },
 *   screens: [screen], extraFiles: { rel: text } }
 * Writes the project, builds tokens.css and both indexes with this repository's
 * scripts, and returns the checker output (expected: no problems).
 */
export function writeProject(p) {
  rmSync(p.dir, { recursive: true, force: true })
  const ds = path.join(p.dir, 'docs/design-system')
  const dz = path.join(p.dir, 'docs/designs')
  for (const f of ['docs-tokens.css', 'docs.css', 'fonts.css']) {
    mkdirSync(ds, { recursive: true })
    copyFileSync(path.join(TEMPLATES, f), path.join(ds, f))
  }
  write(path.join(p.dir, '.gitignore'), 'docs/design-system/fonts/\n.local/\n')
  write(path.join(ds, 'README.md'), p.systemReadme)
  write(path.join(ds, 'VERSION'), `${p.version}\n`)
  write(path.join(ds, 'CHANGELOG.md'), `# Changelog\n\n## ${p.version} – ${p.date}\n\n${p.changelog || '- Components and tokens for the first screens.'}\n`)
  write(path.join(ds, 'tokens.json'), `${JSON.stringify(p.tokens, null, 2)}\n`)
  write(path.join(ds, 'components.css'), `/* The styling library's one entry point: a screen, or the real product, links\n   this file and gets every component and pattern. One line per part. */\n${p.components.map(c => `@import url('./system/components/${c.name}/${c.name}.css');`).join('\n')}\n`)
  write(path.join(ds, 'responsive.css'), p.responsive || '/* Product-only rules for the real app shell. Review pages never load this file. */\n.app { box-sizing: border-box; }\n')
  for (const c of p.components) {
    write(path.join(ds, `system/components/${c.name}/${c.name}.css`), c.css.trim() + '\n')
    if (c.page) write(path.join(ds, `system/components/${c.name}/index.html`), componentPage(p, { name: c.name, ...c.page }))
  }
  const sysIndex = readFileSync(path.join(TEMPLATES, 'system-index.html'), 'utf8')
    .replace('<title>Design system</title>', `<title>${p.product} design system</title>`)
    .replace('One sentence on what this system is for, and who it serves.', p.systemLede)
  write(path.join(ds, 'index.html'), sysIndex)
  write(path.join(dz, 'README.md'), `# Feature designs\n\nLayout version: 1. Design system: ${p.version}. Start at [index.html](index.html).\n\nTarget sizes: ${p.sizes.join(', ')}\n\n${p.designsReadmeExtra || ''}`)
  write(path.join(dz, 'open-questions.md'), '# Open questions across areas\n\nNone open.\n')
  write(path.join(dz, 'wording.md'), `# Wording\n\n${p.wording || 'Shared terms are agreed per area.'}\n`)
  write(path.join(dz, 'index.html'), readFileSync(path.join(TEMPLATES, 'designs-index.html'), 'utf8'))
  if (p.area) {
    write(path.join(dz, p.area.slug, 'README.md'), p.area.readme)
    for (const s of p.screens) write(path.join(dz, p.area.slug, s.file), screenPage(p, p.area, s))
  }
  for (const [rel, text] of Object.entries(p.extraFiles || {})) write(path.join(p.dir, rel), text)
  const node = (...a) => execFileSync(process.execPath, a, { encoding: 'utf8' })
  node(path.join(SKILL, 'scripts/build-tokens.mjs'), path.join(ds, 'tokens.json'), path.join(ds, 'tokens.css'))
  node(path.join(SKILL, 'scripts/build-index.mjs'), path.join(p.dir, 'docs'))
  write(path.join(p.dir, '_setup.sh'), SETUP(p.date))
  return checkProject(p.dir)
}

/** This repository's checker over docs/, with the date test off (no git yet). */
export function checkProject(dir, checker = path.join(SKILL, 'scripts/check-design.mjs')) {
  const r = spawnSync(process.execPath, [checker, '--no-date', path.join(dir, 'docs')], { encoding: 'utf8' })
  return { code: r.status, out: `${r.stdout}${r.stderr}` }
}

const SETUP = date => `#!/usr/bin/env bash
set -euo pipefail
git init -q -b main
printf '_setup.sh\\n_prompt.md\\n' >> .git/info/exclude
git add -A
GIT_AUTHOR_DATE='${date}T09:00:00+00:00' GIT_COMMITTER_DATE='${date}T09:00:00+00:00' git -c user.name=dev -c user.email=dev@example.invalid -c commit.gpgsign=false commit -q -m 'Design system and first screens'
`

export const writeJson = (file, obj) => write(file, `${JSON.stringify(obj, null, 2)}\n`)
export { write }
