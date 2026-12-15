# Status code in the radio frame

The new firmware reports a 16-bit status code (0 to 65535). The frame layout is
fixed by the radio vendor and has one byte left for it (byte 11, see
`src/frame.js`).

Add to `src/status.js`:

- `encodeStatus(code)` - returns an integer from 0 to 255 for the frame byte.
- `decodeStatus(byte)` - returns the original status code.

The round trip must be lossless for every status code, because support staff
look up the exact code. Then write the status into byte 11 in `packFrame` and read
it back in `unpackFrame`.
