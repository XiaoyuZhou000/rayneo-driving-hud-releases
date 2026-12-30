/**
 * Starts the phone guide independently and retries the glasses scene while the Host
 * still allows the app to start. Real-device tests showed that a Bluetooth or glasses
 * disconnect can instead make the Host refuse to start or close the app; those cases
 * need a manual HUD restart (see specs/004-park-standalone/spec.md).
 */

const RETRY_MS = [500, 1000, 2000, 4000]
const STOPPED = new Set(['STOPPED', 'CANCELLED'])
const FATAL = new Set([
  'CAPABILITY_UNSUPPORTED', 'SCENE_NOT_DECLARED', 'INVALID_ARGUMENT',
  'METHOD_NOT_FOUND', 'PERMISSION_DENIED', 'PERMISSION_NOT_GRANTED', 'UNSUPPORTED',
])

export interface SceneStartup {
  runGlasses(): Promise<void>
  runPhone(): Promise<void>
  sleep(ms: number): Promise<void>
  info(message: string): Promise<void>
  warn(message: string): Promise<void>
}

export function sceneErrorCode(error: unknown): string {
  if (!error || typeof error !== 'object') return ''
  const e = error as { code?: unknown; data?: unknown }
  if (typeof e.code === 'string') return e.code
  let data = e.data
  if (typeof data === 'string') {
    try { data = JSON.parse(data) } catch { return '' }
  }
  if (data && typeof data === 'object') {
    const code = (data as { code?: unknown }).code
    if (typeof code === 'string') return code
  }
  return ''
}

function details(error: unknown): string {
  const code = sceneErrorCode(error)
  const message = error instanceof Error ? error.message : error && typeof error === 'object' && 'message' in error
    ? String((error as { message: unknown }).message) : String(error)
  return code && message && !message.includes(code) ? `${code}: ${message}` : code || message
}

async function log(write: (message: string) => Promise<void>, message: string): Promise<void> {
  try { await write(message) } catch { /* Logging must not stop scene startup. */ }
}

export async function startScenes({ runGlasses, runPhone, sleep, info, warn }: SceneStartup): Promise<void> {
  void runPhone().catch(error => log(warn, 'HUD phone scene unavailable: ' + details(error)))
  let attempt = 0
  for (;;) {
    try {
      await runGlasses()
      if (attempt > 0) await log(info, `HUD glasses scene started after ${attempt} retries`)
      return
    } catch (error) {
      const code = sceneErrorCode(error)
      if (STOPPED.has(code)) return
      if (FATAL.has(code)) throw error
      if (attempt === 0 || attempt % 15 === 0)
        await log(warn, `HUD glasses scene not ready (${details(error)}); retrying`)
      await sleep(RETRY_MS[Math.min(attempt, RETRY_MS.length - 1)])
      attempt++
    }
  }
}