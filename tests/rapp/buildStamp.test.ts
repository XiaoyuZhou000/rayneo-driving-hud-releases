import assert from 'node:assert/strict'
import test from 'node:test'
import manifest from '../../manifest.json' with { type: 'json' }
import { BUILD_STAMP } from '../../src/hud/buildStamp.ts'

test('HUD hello build stamp uses the full packaged manifest version', () => {
  assert.match(manifest.version, /^\d+\.\d+\.\d+\+\d+$/)
  assert.equal(BUILD_STAMP, manifest.version)
})
