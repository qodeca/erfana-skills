'use strict'

const projects = new Map([
  ['p1', { id: 'p1', name: 'Mobile app', owner: 'ana' }],
  ['p2', { id: 'p2', name: 'Website', owner: 'ben' }]
])

function getProject(id) {
  return projects.get(id) || null
}

function listProjects() {
  return [...projects.values()]
}

module.exports = { getProject, listProjects }
