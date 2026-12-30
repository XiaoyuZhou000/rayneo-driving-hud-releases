import { logger, sensors, storage, performance, type IMUEvent, type IMULease } from 'rapp'
import { Compass, lengthOf, type Vector } from './compass'

/** Only the native view owns the IMU. A late permission reply must not revive a closed scene. */
export class NativeCompass {
  private compass = new Compass()
  private lease?: IMULease
  private wanted = false
  private busy = false
  private generation = 0
  private retryAt = 0
  private delay = 1000
  private accAt = 0
  private magAt = 0
  savedAt = 0
  private key = ''
  private calibrationUntil = 0
  private previous: Vector | null = null
  private feedbackUntil = 0
  private feedback = ''

  private cancelCalibration() {
    if (this.calibrationUntil) this.compass.forward = this.previous
    this.previous = null
    this.calibrationUntil = 0
    this.feedbackUntil = 0
  }
  private message = ''
  private off?: () => void

  private release() {
    this.cancelCalibration()
    this.compass.resetSamples()
    this.off?.()
    this.off = undefined
    const lease = this.lease
    this.lease = undefined
    if (lease) void lease.stop().catch(()=>{})
  }

  private interrupted(reason: string) {
    this.release()
    if (/denied|forbidden|revoked/i.test(reason)) this.message = 'Compass unavailable'
    this.retryAt = performance.now() + this.delay
    this.delay = Math.min(15000, this.delay * 2)
    void logger.warn('Native IMU interrupted ' + reason).catch(()=>{})
  }

  // Driven by the HUD render tick. No retry timer survives a mode change.
  setActive(active: boolean) {
    if (active !== this.wanted) {
      this.wanted = active
      this.generation++
      this.message = ''
      this.delay = 1000
      this.retryAt = 0
      if (!active) this.release()
    }
    if (!active || this.busy || this.message) return
    const now = performance.now()
    if (this.lease) {
      if (now - Math.min(this.accAt,this.magAt) > 5000) this.interrupted('sample timeout')
      return
    }
    if (now >= this.retryAt) void this.start()
  }

  private async start() {
    const generation = this.generation
    this.busy = true
    try {
      const target = 'glasses'
      const c = await sensors.imu.capabilities({target})
      if (generation !== this.generation) return
      if (c.source !== 'physical' || !c.available || !c.components.includes('magnetometer') ||
          !c.components.includes('accelerometer')) throw Error('No IMU')
      const lease = await sensors.imu.start({target, components:c.components,
        frequencyHz:Math.min(c.maxFrequencyHz,Math.max(c.minFrequencyHz,50)),
        coordinateFrame:c.coordinateFrames.includes('device') ? 'device' : 'sensor'})
      if (generation !== this.generation) { await lease.stop(); return }
      this.lease = lease
      this.accAt = this.magAt = performance.now()
      this.off = sensors.imu.onStopped(e => {
        if (this.lease?.streamId !== e.streamId) return
        this.lease = undefined
        this.interrupted(e.reason)
      })
      const id = (name:string) => lease.components.find(x=>x.component===name)?.nativeFrameId
      const acc = id('accelerometer'), mag = id('magnetometer')
      // Spike D only tested the identity-axis approximation for this iO frame pair.
      if (lease.coordinateFrame==='sensor' && (acc == null || mag == null ||
          (acc!==mag && !(acc===27926 && mag===22019)))) {
        this.off?.()
        this.off = undefined
        this.lease = undefined
        this.message = 'Compass unavailable'
        await lease.stop()
        return
      }
      const key = ['compass1',c.mountingProfileId,lease.coordinateFrame,acc,mag].join('_')
      if (key !== this.key) { this.compass.forward = null; this.savedAt = 0 }
      this.key = key
      try {
        const v = await storage.get(key) as (Vector & {savedAt?:number}) | null
        if (this.lease===lease && v && [v.x,v.y,v.z].every(Number.isFinite) &&
            Math.abs(lengthOf(v)-1)<0.001) {
          this.compass.forward = v
          this.savedAt = typeof v.savedAt === 'number' ? v.savedAt : 0
          void logger.info('Native alignment loaded ' + String(v.savedAt ?? 'legacy')).catch(()=>{})
        }
      } catch { /* Session calibration still works without storage. */ }
    } catch (error) {
      if (generation === this.generation)
        this.interrupted(String((error as {code?:string})?.code ?? error))
    } finally {
      this.busy = false
    }
  }

  sample(e: IMUEvent) {
    if (!this.lease || this.lease.streamId !== e.streamId) return
    const now = performance.now()
    if (e.accelerometer) this.accAt = now
    if (e.magnetometer) this.magAt = now
    if (now - Math.min(this.accAt,this.magAt) < 600) this.delay = 1000
    this.compass.sample(now, e.accelerometer, e.magnetometer, e.gyroscope)
  }

  status() {
    if (this.message) return 'unavailable'
    if (!this.lease || this.busy) return 'waiting'
    return this.calibrationUntil ? 'active' : 'ready'
  }

  calibrate(now: number) {
    if (!this.lease || this.message || this.busy) return
    this.compass.resetSamples()
    if (this.calibrationUntil) {
      this.cancelCalibration()
      return
    }
    this.previous = this.compass.forward
    this.compass.forward = null
    this.calibrationUntil = now + 60000
  }

  read(now: number) {
    if (!this.wanted) return { direction:'--', hint:'' }
    if (this.message) return { direction:'--', hint:'Compass unavailable' }
    if (!this.lease || this.busy) return { direction:'--', hint:this.retryAt ? 'Reconnecting compass' : '' }
    if (this.calibrationUntil && now >= this.calibrationUntil) this.cancelCalibration()
    const calibrating = now < this.calibrationUntil
    const before = this.compass.forward
    const direction = this.compass.read(now,calibrating)
    if (!before && this.compass.forward) {
      this.calibrationUntil = 0
      this.previous = null
      const frame = this.compass.forward
      const show = (text: string) => {
        if (this.compass.forward !== frame || !this.wanted) return
        this.feedback = text
        this.feedbackUntil = performance.now() + 3000
      }
      const key = this.key
      const savedAt = Date.now()
      void storage.set(this.key,{...frame,savedAt}).then(() => {
        if (key === this.key) this.savedAt = savedAt
        show('Calibration saved')
        void logger.info('Native alignment saved ' + savedAt).catch(()=>{})
      }).catch(()=>show('Session only · save failed'))
    }
    const hint = this.compass.forward ? (now < this.feedbackUntil ? this.feedback : '')
      : calibrating ? this.compass.progress(now) : 'Tap when parked to calibrate'
    return {direction,hint}
  }
}
