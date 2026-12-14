'use strict'

module.exports = {
  name: 'crop',
  summary: 'Cut a rectangle out of an image',
  options: [
    { flag: '--x', arg: '<px>', desc: 'left edge of the rectangle' },
    { flag: '--y', arg: '<px>', desc: 'top edge of the rectangle' },
    { flag: '--size', arg: '<WxH>', desc: 'width and height, e.g. 200x100' },
    { flag: '--gravity', arg: '<center|north|south>', desc: 'anchor used when x and y are left out', default: 'center' }
  ],
  run(opts) {
    const [w, h] = String(opts.size).split('x').map(Number)
    return { op: 'crop', x: Number(opts.x || 0), y: Number(opts.y || 0), w, h, gravity: opts.gravity || 'center' }
  }
}
