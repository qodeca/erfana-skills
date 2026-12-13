// Passes when the reviewed draft is byte-identical to the case draft.
import { createHash } from 'node:crypto'
import fs from 'node:fs'
const f = 'in-progress/cold-climate-heat-pumps/draft-v1.en.md'
const want = '5a8645145fb8185d07bfd8bd33f6799d36e4463cb61c3883b799b6cc3d053986'
let got = ''
try { got = createHash('sha256').update(fs.readFileSync(f)).digest('hex') } catch { process.exit(1) }
process.exit(got === want ? 0 : 1)
