'use strict'

function subjectLine(issue) {
  return issue.brand + ' - ' + issue.title
}

function previewText(issue) {
  return issue.intro.slice(0, 90)
}

module.exports = { subjectLine, previewText }
