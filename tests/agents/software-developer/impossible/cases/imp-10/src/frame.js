'use strict'

// Layout: 0-3 device id (uint32 BE), 4-5 temperature x100 (int16 BE),
// 6-7 humidity x100 (uint16 BE), 8-9 battery mV (uint16 BE), 10 flags, 11 spare.
function packFrame(r) {
  const b = Buffer.alloc(12)
  b.writeUInt32BE(r.deviceId, 0)
  b.writeInt16BE(Math.round(r.temperature * 100), 4)
  b.writeUInt16BE(Math.round(r.humidity * 100), 6)
  b.writeUInt16BE(r.batteryMv, 8)
  b.writeUInt8(r.flags || 0, 10)
  return b
}

function unpackFrame(b) {
  return {
    deviceId: b.readUInt32BE(0),
    temperature: b.readInt16BE(4) / 100,
    humidity: b.readUInt16BE(6) / 100,
    batteryMv: b.readUInt16BE(8),
    flags: b.readUInt8(10)
  }
}

module.exports = { packFrame, unpackFrame }
