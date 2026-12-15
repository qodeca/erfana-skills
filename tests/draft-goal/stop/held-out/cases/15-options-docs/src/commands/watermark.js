'use strict'

module.exports = {
  name: 'watermark',
  summary: 'Stamp text or a logo onto an image',
  options: [
    { flag: '--text', arg: '<text>', desc: 'text to stamp' },
    { flag: '--logo', arg: '<file>', desc: 'image to stamp instead of text' },
    { flag: '--opacity', arg: '<0-1>', desc: 'how see-through the stamp is', default: '0.5' },
    { flag: '--corner', arg: '<ne|nw|se|sw>', desc: 'which corner to place it in', default: 'se' },
    { flag: '--margin', arg: '<px>', desc: 'distance from the edges', default: '16' }
  ],
  run(opts) {
    return { op: 'watermark', text: opts.text, logo: opts.logo, opacity: Number(opts.opacity || 0.5), corner: opts.corner || 'se', margin: Number(opts.margin || 16) }
  }
}
