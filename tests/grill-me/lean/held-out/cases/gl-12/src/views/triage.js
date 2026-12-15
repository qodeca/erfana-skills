import { isOn } from '../flags.js'
import { oldTriage } from './old-triage.js'
import { newTriage } from './new-triage.js'

export function triageView(req) {
  return newTriage && isOn('new-triage') ? newTriage(req) : oldTriage(req)
}
