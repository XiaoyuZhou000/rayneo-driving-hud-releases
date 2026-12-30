/** Pure magnetic compass. All vectors are in sensor coordinates. */
export type Vector = { x: number; y: number; z: number }
export const lengthOf = (v: Vector) => Math.hypot(v.x, v.y, v.z)
const unit = (v: Vector) => {
  const n = lengthOf(v)
  return { x: v.x / n, y: v.y / n, z: v.z / n }
}
const dot = (a: Vector, b: Vector) => a.x*b.x + a.y*b.y + a.z*b.z
const cross = (a: Vector, b: Vector) => ({
  x: a.y*b.z - a.z*b.y, y: a.z*b.x - a.x*b.z, z: a.x*b.y - a.y*b.x,
})
const horizontal = (a: Vector, u: Vector) => cross(u, cross(a, u))
const degrees = 180 / Math.PI
const angle = (a: Vector, b: Vector) => Math.atan2(lengthOf(cross(a,b)), dot(a,b)) * degrees
const points = ['N','NE','E','SE','S','SW','W','NW']

export function sector(heading: number, previous: string) {
  const i = points.indexOf(previous)
  // Five extra degrees past the normal 22.5 degree boundary in either direction.
  if (i >= 0 && Math.abs((heading - 45*i + 540) % 360 - 180) < 27.5) return previous
  return points[Math.round(heading / 45) % 8]
}

function smooth(old: Vector | null, v: Vector, k: number): Vector {
  if (!old) return { x:v.x, y:v.y, z:v.z }
  return { x:old.x+(v.x-old.x)*k, y:old.y+(v.y-old.y)*k, z:old.z+(v.z-old.z)*k }
}

export class Compass {
  forward: Vector | null = null
  private acc: Vector | null = null
  private mag: Vector | null = null
  private accAt = -Infinity
  private magAt = -Infinity
  private level: Vector | null = null
  private anchor: Vector | null = null
  private since = 0
  private last = '--'

  resetSamples() {
    this.acc = this.mag = this.anchor = this.level = null
    this.last = '--'
  }

  sample(now: number, a?: Vector, m?: Vector, gyro?: Vector) {
    if (gyro && lengthOf(gyro) > 0.16) this.anchor = null
    if (a) {
      const g = lengthOf(a)
      if (now - this.accAt > 600 || !(Math.abs(g - 9.81) <= 1.6)) this.acc = this.anchor = null
      if (Math.abs(g - 9.81) <= 1.6) this.acc = smooth(this.acc,a,1-Math.exp(-Math.max(1,now-this.accAt)/150))
      this.accAt = now
    }
    if (m) {
      const field = lengthOf(m)
      if (now - this.magAt > 1200) this.mag = null
      this.mag = field > 15 && field < 85 ? smooth(this.mag,m,1-Math.exp(-Math.max(1,now-this.magAt)/200)) : null
      this.magAt = now
    }
  }

  read(now: number, calibrating: boolean) {
    const a = this.acc
    const m = this.mag
    if (!a || !m || now-this.accAt > 600 || now-this.magAt > 1200) {
      this.anchor = null
      return this.last = '--'
    }
    if (!this.forward && calibrating) {
      if (this.level && (angle(this.level,a)<16 || angle(this.level,a)>50)) {
        this.anchor = null
      } else if (!this.anchor || angle(this.anchor,a)>2) {
        this.anchor = a
        this.since = now
      } else if (now - this.since >= 2000) {
        if (this.level) this.forward = unit(horizontal(a,unit(this.level)))
        else this.level = a
        this.anchor = null
      }
    }
    if (!this.forward) return '--'
    const up = unit(a)
    const north = horizontal(m,up)
    const f = horizontal(this.forward,up)
    if (lengthOf(north)<2 || lengthOf(f)<0.15) return this.last = '--'
    const h = Math.atan2(dot(f,cross(north,up)),dot(f,north))*degrees
    return this.last = sector((h+360)%360,this.last)
  }

  progress(now: number) {
    const wait = this.anchor ? Math.max(0, 2-(now-this.since)/1000).toFixed(1)+' s' : 'hold'
    if (!this.acc || now-this.accAt>600 || !this.mag || now-this.magAt>1200) return 'Waiting for sensors'
    if (!this.level) return 'Look straight   '+wait
    return 'Up 20–35°   '+Math.round(angle(this.level,this.acc))+'°   '+wait
  }
}
