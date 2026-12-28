import { clamp, mix } from '../engine/face'
import type { Point } from '../engine/types'

// Foot coordinates are independent of the cast member's proportions.
// Keep the same motion when a different drawing steps into the role.
export const ticks = 60
export const roll = 5
export const floor = 399
export const leadIn = 0.22
export const samples = (roll + 0.6) * ticks + 1
export type Direction = 0 | 1 | 2 | 3
export type Frame = [x: number, y: number, action: Direction]
export type Take = Frame[]
export const centre: Frame = [240, floor, 0]

export class Rehearsal {
  frames: Take = [centre]
  private x = 240
  private y = floor
  private vx = 0
  private vy = 0
  private act: Direction = 0
  private cut = 0
  private aim?: Point
  private lock = 0
  private release = 0
  private keys = new Set<string>()
  get time() {
    return (this.frames.length - 1) / ticks
  }
  get done() {
    return this.frames.length === samples
  }
  get live() {
    return this.time < roll
  }
  // Always chase for at least 120 ms, even if a quick tap starts and ends
  // between two animation frames.
  grab([x, y]: Point) {
    this.aim = [clamp(x, 92, 388), clamp(y + 64, 246, floor)]
    this.lock = Math.max(this.lock, this.time + 0.12)
    this.release = Infinity
  }
  drop() {
    this.release = this.lock
  }
  key(key: string, down: boolean) {
    if (!down) {
      this.keys.delete(key)
      return
    }
    if (!this.live) return
    this.keys.add(key)
    if (key === 'ArrowRight') this.vx = 230
    if (key === 'ArrowLeft') this.vx = -230
    this.aim = undefined
    if (key === 'ArrowUp' && this.y >= floor - 5) this.vy = -754
    if (key === 'ArrowDown') this.vy = 520
  }
  cue(action: Direction) {
    this.act = action
    this.cut = this.time + (action === 3 ? 1.54 : 1.12)
    if (action === 2 && this.y > floor - 45) this.vy = -534
  }
  step() {
    if (this.done) return false
    const flying = this.live
    if (!flying || this.time >= this.release) this.aim = undefined
    if (this.time >= this.cut) this.act = 0
    let hit = false
    if (this.aim) {
      const [x, y] = this.aim
      this.vx = clamp(this.vx + (310 * (x - this.x) - 29 * this.vx) / ticks, -1230, 1230)
      this.vy = clamp(this.vy + (310 * (y - this.y) - 29 * this.vy) / ticks, -1040, 1040)
    } else {
      const dir = flying ? Number(this.keys.has('ArrowRight')) - Number(this.keys.has('ArrowLeft')) : 0
      if (dir) this.vx = mix(this.vx, dir * 343, 0.24)
      else this.vx *= this.y >= floor ? 0.82 : 0.98
      this.vy += 1880 / ticks
    }
    this.x += this.vx / ticks
    this.y += this.vy / ticks
    if (this.x < 92 || this.x > 388) {
      this.x = clamp(this.x, 92, 388)
      hit = Math.abs(this.vx) > 260
      this.vx *= -0.4
    }
    if (this.y < 246) {
      this.y = 246
      this.vy = Math.abs(this.vy) * 0.28
    }
    if (this.y >= floor) {
      this.y = floor
      if (this.vy > 220) {
        hit = true
        this.vy *= -0.36
      } else this.vy = 0
    }
    this.frames.push([Math.round(this.x), Math.round(this.y), this.act])
    return hit
  }
  finish() {
    this.drop()
    this.keys.clear()
    while (!this.done) this.step()
    return this.frames
  }
}
export function stunt() {
  const take = new Rehearsal()
  for (let i = 0; i < roll * ticks; i++) {
    if (i === 0) take.cue(1)
    if (i === 39) take.key('ArrowLeft', true)
    if (i === 58) {
      take.key('ArrowLeft', false)
      take.cue(2)
    }
    if (i === 105) take.grab([375, 182])
    if (i === 129) take.drop()
    if (i === 163) {
      take.key('ArrowLeft', true)
      take.key('ArrowUp', true)
    }
    if (i === 188) take.key('ArrowLeft', false)
    if (i === 211) take.cue(3)
    if (i === 271) take.cue(2)
    take.step()
  }
  return take.finish()
}
export function poseAt(frames: Take, seconds: number) {
  const cursor = clamp(seconds * ticks, 0, frames.length - 1)
  const i = Math.floor(cursor)
  const [x, y, act] = frames[i]
  const next = frames[Math.min(i + 1, frames.length - 1)]
  const prev = frames[Math.max(i - 3, 0)]
  let begin = i
  if (act) while (begin > 0 && frames[begin - 1][2] === act) begin--
  const t = (cursor - begin) / ticks
  return {
    x: mix(x, next[0], cursor - i),
    y: mix(y, next[1], cursor - i),
    act,
    dx: ((x - prev[0]) * ticks) / 3,
    dy: ((y - prev[1]) * ticks) / 3,
    wave: act === 1 ? 0.14 + 0.58 * ((t / 0.94) % 1) : 0,
    land: clamp((y - (floor - 17)) / 17) * clamp((y - prev[1]) / 21),
    age: t,
  }
}
