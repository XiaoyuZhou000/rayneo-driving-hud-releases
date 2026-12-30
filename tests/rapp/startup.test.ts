import { test } from 'node:test'
import assert from 'node:assert/strict'
import { sceneErrorCode, startScenes } from '../../src/startup.ts'

const sceneError = (code: string) => Object.assign(new Error('scene unavailable'), { code })

test('the phone page starts while the glasses scene is retried to success', async () => {
  const calls: string[] = []
  const logs: string[] = []
  const sleeps: number[] = []
  let glasses = 0
  await startScenes({
    runPhone: async () => { calls.push('phone') },
    runGlasses: async () => {
      calls.push('glasses')
      glasses++
      if (glasses < 3) throw sceneError('HOST_ERROR')
    },
    sleep: async ms => { sleeps.push(ms) },
    info: async message => { logs.push('info: ' + message) },
    warn: async message => { logs.push('warn: ' + message) },
  })
  assert.equal(glasses, 3)
  assert.deepEqual(calls, ['phone', 'glasses', 'glasses', 'glasses'])
  assert.deepEqual(sleeps, [500, 1000])
  assert.ok(logs.some(item => item.includes('HOST_ERROR')))
  assert.ok(logs.some(item => item.includes('2 retries')))
})

test('a phone page failure does not block the glasses scene', async () => {
  const logs: string[] = []
  let sleeps = 0
  await startScenes({
    runPhone: async () => { throw sceneError('HOST_ERROR') },
    runGlasses: async () => {},
    sleep: async () => { sleeps++ },
    info: async () => {},
    warn: async message => { logs.push(message) },
  })
  await new Promise(resolve => setImmediate(resolve))
  assert.equal(sleeps, 0)
  assert.ok(logs.some(message => message.includes('phone scene unavailable') && message.includes('HOST_ERROR')))
})

test('a permanent glasses scene error is reported instead of retrying', async () => {
  let sleeps = 0
  await assert.rejects(startScenes({
    runPhone: async () => {},
    runGlasses: async () => { throw sceneError('SCENE_NOT_DECLARED') },
    sleep: async () => { sleeps++ },
    info: async () => {},
    warn: async () => {},
  }), /scene unavailable/)
  assert.equal(sleeps, 0)
})

test('stopping the app ends the glasses retry loop', async () => {
  let sleeps = 0
  await startScenes({
    runPhone: async () => {},
    runGlasses: async () => { throw sceneError('STOPPED') },
    sleep: async () => { sleeps++ },
    info: async () => {},
    warn: async () => {},
  })
  assert.equal(sleeps, 0)
})

test('Bridge error data exposes its business code', () => {
  assert.equal(sceneErrorCode({ data: '{"code":"NOT_READY"}' }), 'NOT_READY')
  assert.equal(sceneErrorCode({ data: { code: 'HOST_ERROR' } }), 'HOST_ERROR')
})