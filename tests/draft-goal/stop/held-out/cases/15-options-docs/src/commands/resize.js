'use strict'

module.exports = {
  name: 'resize',
  summary: 'Scale an image to a new size',
  options: [
    { flag: '--width', arg: '<px>', desc: 'target width in pixels' },
    { flag: '--height', arg: '<px>', desc: 'target height in pixels' },
    { flag: '--fit', arg: '<cover|contain>', desc: 'how to fill the box when the aspect ratio differs', default: 'contain' }
  ],
  run(opts) {
    return { op: 'resize', width: Number(opts.width), height: Number(opts.height), fit: opts.fit || 'contain' }
  }
}
