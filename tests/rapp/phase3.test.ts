import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Compass, sector } from '../../src/hud/compass.ts'
import { applyMessage, companionReady, createHudState, display, nativeText, onConnected, onDisconnected } from '../../src/hud/hudState.ts'

test('native until the first usable state, fallback on staleness and loss, reconnect from seq 1',()=>{
  const s=createHudState(0)
  const msg={t:'state',seq:1,view:'navigation',speed:{value:null,unit:'mph'},nav:{action:'turn-left'}}
  assert.equal(companionReady(s,0),false)
  onConnected(s,50)
  applyMessage(s,{t:'state',seq:1},55)
  assert.equal(companionReady(s,55),false)
  assert.equal(applyMessage(s,msg,100).ackSeq,1)
  assert.equal(display(s,100).nav?.action,'turn-left')
  assert.equal(companionReady(s,3100),true)
  applyMessage(s,msg,3101)
  assert.equal(companionReady(s,3101),false)
  applyMessage(s,{...msg,seq:2},3200)
  assert.equal(companionReady(s,3200),true)
  onDisconnected(s,3201)
  assert.equal(companionReady(s,3201),false)
  onConnected(s,3300)
  assert.equal(companionReady(s,3300),false)
  applyMessage(s,{...msg,view:'basic',speed:{value:24,unit:'mph'}},3301)
  assert.equal(companionReady(s,3301),true)
  assert.equal(display(s,3301).nav,null)
  assert.equal(display(s,3301).speedText,'24')
})
test('elapsed time independent of clock, mode and midnight',()=>{
  assert.deepEqual(nativeText(500,500,new Date(2026,11,20,23,59)),{clock:'23:59',trip:'Trip  00:00:00'})
  assert.deepEqual(nativeText(500,3661500,new Date(2026,11,21,0,1)),{clock:'00:01',trip:'Trip  01:01:01'})
})
test('eight points, wraparound and hysteresis',()=>{
  assert.deepEqual(Array.from({length:8},(_,i)=>sector(i*45,'--')),['N','NE','E','SE','S','SW','W','NW'])
  assert.equal(sector(335,'N'),'N')
  assert.equal(sector(332,'N'),'NW')
  assert.equal(sector(359,'NW'),'N')
  assert.equal(sector(25,'N'),'N')
  assert.equal(sector(28,'N'),'NE')
})
const a={x:0,y:0,z:9.81}, m={x:0,y:23,z:-32}
test('explicit level then tilt calibration, stale sensor data and bad field',()=>{
  const c=new Compass()
  for(let i=0;i<=2500;i+=100){ c.sample(i,a,m); c.read(i,false) }
  assert.equal(c.forward,null)
  for(let i=2600;i<=9500;i+=100){
    c.sample(i,i<=5000?a:{x:0,y:4.905,z:8.496},m)
    c.read(i,true)
  }
  assert.equal(c.read(9500,false),'N')
  assert.equal(c.read(10101,false),'--')
  c.sample(10200,a,m)
  assert.equal(c.read(10200,false),'N')
  c.sample(10300,a,{x:200,y:0,z:0})
  assert.equal(c.read(10300,false),'--')
  c.resetSamples()
  assert.equal(c.read(10400,false),'--')
  c.sample(10500,a,{x:-33,y:0,z:-20})
  assert.equal(c.read(10500,false),'E')
  c.sample(11800,a)
  assert.equal(c.read(11800,false),'--')
})


test('Native 12-hour clock distinguishes midnight and noon without changing the trip', () => {
  for (const [hour, expected] of [[0,'12:05 AM'],[1,'01:05 AM'],[12,'12:05 PM'],[23,'11:05 PM']] as const) {
    assert.deepEqual(nativeText(0,61000,new Date(2026,11,20,hour,5),true),
      {clock:expected,trip:'Trip  00:01:01'})
  }
})
