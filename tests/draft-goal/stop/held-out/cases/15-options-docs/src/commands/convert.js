'use strict'

module.exports = {
  name: 'convert',
  summary: 'Change the file format',
  options: [
    { flag: '--format', arg: '<png|jpeg|webp>', desc: 'output format' },
    { flag: '--quality', arg: '<1-100>', desc: 'compression quality for jpeg and webp', default: '82' },
    { flag: '--strip', desc: 'remove metadata such as EXIF and GPS position' }
  ],
  run(opts) {
    return { op: 'convert', format: opts.format, quality: Number(opts.quality || 82), strip: !!opts.strip }
  }
}
