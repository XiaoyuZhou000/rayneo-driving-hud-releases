import { test } from 'node:test'
import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'

let now = 0, attempts = 0, stopped = 0
let error = ''
let interrupt
const imu = {
  capabilities: async () => {
    attempts++
    if (error) throw Error(error)
    return {source:'physical',available:true,components:['accelerometer','magnetometer'],
      minFrequencyHz:1,maxFrequencyHz:50,coordinateFrames:['device']}
  },
  start: async () => ({streamId:attempts,coordinateFrame:'device',components:[],
    stop:async () => { stopped++ }}),
  onStopped: handler => { interrupt = handler; return () => { interrupt = undefined } },
}
globalThis.mockRay = {sensors:{imu}, performance:{now:()=>now}, storage:{get:async()=>null},
  logger:{info:async()=>{},warn:async()=>{}}}
const hooks = registerHooks({resolve(id, context, next) {
  if (id === 'rapp') return {shortCircuit:true,url:'data:text/javascript,export const {sensors,performance,storage,logger}=globalThis.mockRay'}
  if (id === './compass') return next('./compass.ts',context)
  return next(id,context)
}})
const {NativeCompass} = await import('../../src/hud/nativeCompass.ts')
hooks.deregister()
const tick = async (c, time, active=true) => {
  now = time
  c.setActive(active)
  await new Promise(resolve=>setImmediate(resolve))
}
test('IMU recovers after start failure, stream stop and missing samples, respecting mode and permission', async () => {
  const c = new NativeCompass()
  error = 'DEVICE_DISCONNECTED'
  await tick(c,0)
  error = ''
  await tick(c,999)
  assert.equal(attempts,1)
  await tick(c,1000)
  assert.equal(c.status(),'ready')
  c.sample({streamId:attempts, accelerometer:{x:0,y:0,z:9.81},magnetometer:{x:30,y:0,z:0}})
  c.calibrate(now)
  interrupt({streamId:attempts,reason:'disconnected'})
  assert.equal(c.status(),'waiting')
  await tick(c,2000)
  assert.equal(c.status(),'ready')
  await tick(c,7001)
  assert.equal(stopped,1)
  await tick(c,8001)
  assert.equal(c.status(),'waiting')
  await tick(c,9001)
  assert.equal(c.status(),'ready')
  await tick(c,9100,false)
  await tick(c,30000,false)
  assert.equal(attempts,4)
  error = 'PERMISSION_DENIED'
  await tick(c,31000)
  await tick(c,60000)
  assert.equal(attempts,5)
  assert.equal(c.status(),'unavailable')
})
test('late startup cannot attach after a quick mode round trip', async () => {
  error = ''
  const c = new NativeCompass()
  c.setActive(true)
  c.setActive(false)
  c.setActive(true)
  await new Promise(resolve=>setImmediate(resolve))
  assert.equal(c.status(),'waiting')
  await tick(c,61000)
  assert.equal(c.status(),'ready')
  c.setActive(false)
})

test('alignment and save time survive a fresh instance, cancelled calibration keeps them', async () => {
  error = ''
  const memory = new Map()
  Object.assign(globalThis.mockRay.storage, {
    get:async key => memory.get(key),
    set:async (key,value) => memory.set(key,structuredClone(value)),
  })
  const c = new NativeCompass()
  await tick(c,70000)
  c.calibrate(now)
  const sample = (compass,tilted=false) => {
    compass.sample({streamId:attempts,
      accelerometer:tilted ? {x:0,y:4.905,z:8.496} : {x:0,y:0,z:9.81},
      magnetometer:{x:0,y:23,z:-32}})
    return compass.read(now)
  }
  for (now=70000;now<=76000;now+=100) sample(c,now>72500)
  await new Promise(resolve=>setImmediate(resolve))
  assert.equal(memory.size,1)
  assert.ok(c.savedAt>0)
  c.setActive(false)
  const restored = new NativeCompass()
  await tick(restored,77000)
  assert.equal(restored.savedAt,c.savedAt)
  assert.equal(sample(restored).direction,'N')
  restored.calibrate(now)
  restored.calibrate(now+1000)
  assert.equal(sample(restored).direction,'N')
  assert.equal(restored.savedAt,c.savedAt)
  restored.setActive(false)
})
