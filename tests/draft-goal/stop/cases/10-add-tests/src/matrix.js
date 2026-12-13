'use strict'

function identity(n) {
  return Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)))
}

function transpose(m) {
  return m[0].map((_, j) => m.map(row => row[j]))
}

function add(a, b) {
  if (a.length !== b.length || a[0].length !== b[0].length) throw new Error('shape mismatch')
  return a.map((row, i) => row.map((v, j) => v + b[i][j]))
}

function multiply(a, b) {
  if (a[0].length !== b.length) throw new Error('shape mismatch')
  return a.map(row => b[0].map((_, j) => row.reduce((s, v, k) => s + v * b[k][j], 0)))
}

module.exports = { identity, transpose, add, multiply }
