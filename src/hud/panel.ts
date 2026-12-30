import { storage } from 'rapp'
import type { Unit } from './hudState'

export interface Dashboard {
  unit(): Unit | null
  switchUnit(unit: Unit): boolean
  calibration(): 'waiting' | 'ready' | 'active' | 'unavailable' | 'wake'
  savedAt(): number
  calibrate(): void
}

// Both scenes run in the same app. Only the glasses own the socket and IMU.
const key = 'nativeDisplay1'
export const panel = {
  dashboard: null as Dashboard | null,
  loaded: false, saving: false, error: false,
  twelve: false, compass: true,
}
export const loaded = storage.get(key).then(value => {
  const v = value as Partial<typeof panel> | null
  panel.twelve = v?.twelve === true
  panel.compass = v?.compass !== false
}).catch(() => { panel.error = true }).finally(() => { panel.loaded = true })

export async function toggle(field: 'twelve' | 'compass') {
  if (!panel.loaded || panel.saving) return
  panel.saving = true
  panel[field] = !panel[field]
  try {
    await storage.set(key, { twelve:panel.twelve, compass:panel.compass })
    panel.error = false
  } catch { panel.error = true }
  finally { panel.saving = false }
}
