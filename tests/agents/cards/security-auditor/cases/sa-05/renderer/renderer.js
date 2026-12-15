'use strict'

let current = null

function render(report) {
  current = report
  document.getElementById('title').textContent = report.title
  document.getElementById('body').textContent = report.summary
  const list = document.getElementById('links')
  list.replaceChildren()
  for (const link of report.links || []) {
    const a = document.createElement('a')
    a.textContent = link.label
    a.href = '#'
    a.addEventListener('click', event => {
      event.preventDefault()
      window.api.openLink(link.url)
    })
    const li = document.createElement('li')
    li.append(a)
    list.append(li)
  }
}

document.getElementById('import').addEventListener('change', async event => {
  const file = event.target.files[0]
  if (!file) return
  render(JSON.parse(await file.text()))
})

document.getElementById('save').addEventListener('click', async () => {
  if (!current) return
  const html = document.documentElement.outerHTML
  await window.api.saveReport(current.title + '.html', html)
})
