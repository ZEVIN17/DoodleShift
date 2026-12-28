import { Actor } from './actor'
import { clamp, ease, mix } from './surface'
import type { Item } from './props'
import type { Drawing, Point, Pose, Mood } from './types'

export type Job = 'pet' | 'cart' | 'pack'
export type Phase =
  | 'intro'
  | 'idle'
  | 'seek'
  | 'catch'
  | 'walk'
  | 'send'
  | 'proud'
  | 'stare'
  | 'hire'
  | 'manual'
  | 'working'
  | 'success'
  | 'failure'
export type Origin = { x: number; y: number; size: number; alive: boolean }
export type Sound = 'pop' | 'land' | 'stamp' | 'ding' | 'pitch' | 'bounce' | 'lift' | 'fail' | 'snore'
interface Hooks {
  cue?: (sound: Sound) => void
  deliver?: (item: Item, count: number, human: boolean) => void
  change?: (phase: Phase) => void
  prank?: boolean
}
const tempo = { eager: 1.15, grumpy: 0.87, nervous: 1.04, dreamy: 0.89 }
const naps = { eager: 22, grumpy: 12, nervous: 26, dreamy: 8 }

/**
 * All input is supplied by the host. x is a fraction of the stage, z and its
 * velocity are measured in body lengths. This keeps trajectories intact when
 * a phone rotates or a host element changes size.
 */
export class Shift {
  actor: Actor
  job: Job = 'pet'
  phase: Phase = 'idle'
  orders: Item[] = []
  count = 0
  helped = 0
  time = 0
  age = 0
  x = 0.5
  vx = 0
  z = 0
  vz = 0
  stride = 0
  squash = 0
  tilt = 0
  attention = 0
  hold = false
  target = 0
  progress = 0
  result: 'success' | 'failure' | null = null
  look: Point = [0, 0]
  celebration = -10
  nudge = -10
  impact = -10
  lastOrder = -10
  tossed = false
  hand: Point | null = null
  falling = false
  reduced = false
  origin?: Origin
  private personalTime = 0
  private spring = 0
  private wink = -10
  private requestBreak = false
  private returnToWork = false
  private destination = 0.5
  private nextStroll = 4
  private travelIndex = 0
  private get pace() {
    return tempo[this.actor.temper]
  }
  constructor(
    drawing: Drawing,
    private hooks: Hooks = {},
    origin?: Origin
  ) {
    this.actor = new Actor(drawing)
    if (origin) {
      this.origin = origin
      this.phase = 'intro'
    }
    this.nextStroll = 2.8 + (this.actor.seed % 23) / 10
  }
  get busy() {
    return this.phase !== 'idle' && this.phase !== 'proud'
  }
  get manual() {
    return this.phase === 'manual'
  }
  get awake() {
    return this.personalTime < naps[this.actor.temper]
  }
  get queue() {
    return this.orders.length
  }
  get location() {
    return this.x
  }
  private change(phase: Phase) {
    this.phase = phase
    this.age = 0
    if (phase !== 'idle') this.personalTime = 0
    this.hooks.change?.(phase)
  }
  private impactAt(force: number) {
    this.spring = clamp(this.spring + force, -5, 6)
    this.impact = this.time
  }
  private hop(strength: number) {
    if (!this.hold && !this.reduced) {
      this.vz = strength
      this.falling = true
    }
  }
  setJob(job: Job) {
    if (this.job === job) return
    this.job = job
    this.orders = []
    this.target = this.progress = 0
    this.result = null
    this.requestBreak = this.returnToWork = this.tossed = false
    this.hand = null
    this.hold = this.falling = false
    this.wink = -10
    this.z = this.vz = this.vx = 0
    this.destination = job === 'cart' ? 0.35 : job === 'pack' ? 0.22 : 0.5
    this.personalTime = 0
    this.nextStroll = this.time + 5
    this.change('idle')
  }
  enqueue(kind: Item = 'toast') {
    if (this.queue >= 32 || !['toast', 'apple', 'cake'].includes(kind)) return false
    this.setJob('cart')
    this.orders.push(kind)
    this.lastOrder = this.time
    this.attention = 1
    if (
      this.queue >= 8 &&
      this.hooks.prank &&
      !this.returnToWork &&
      !this.manual &&
      this.phase !== 'hire' &&
      this.phase !== 'stare'
    ) {
      this.requestBreak = true
    }
    if (this.phase === 'idle' || this.phase === 'proud') {
      this.hold = this.falling = false
      this.vx = this.z = this.vz = 0
      this.change('seek')
    }
    return true
  }
  private finishItem(human: boolean) {
    const item = this.orders.shift()
    if (!item) return
    this.count++
    if (human) this.helped++
    this.celebration = this.time
    this.hooks.cue?.('ding')
    if (!human || this.queue === 0) {
      this.hop(0.84)
      this.destination = 0.46
      this.change('proud')
    }
    if (!this.queue) this.returnToWork = false
    this.hooks.deliver?.(item, this.count, human)
  }
  help() {
    if (!this.manual || !this.queue) return false
    this.hand = null
    this.finishItem(true)
    return true
  }
  resume() {
    if (!this.manual) return
    this.hand = null
    this.requestBreak = false
    this.returnToWork = true
    this.change(this.queue ? 'seek' : 'idle')
  }
  start() {
    this.setJob('pack')
    this.result = null
    this.target = this.progress = 0
    this.hold = false
    this.change('working')
  }
  report(value: number) {
    if (this.phase === 'working' && !this.result && Number.isFinite(value))
      this.target = Math.max(this.target, clamp(value))
  }
  resolve(success: boolean) {
    if (this.phase !== 'working') this.start()
    this.result = success ? 'success' : 'failure'
    if (success) this.target = 1
  }
  notice() {
    if (!this.awake) {
      this.wink = this.time
      this.hop(1.35)
    }
    this.personalTime = 0
    this.attention = 1
  }
  poke() {
    this.notice()
    if (this.manual) {
      this.help()
      return
    }
    if (this.busy) return
    this.hop(2.24)
    this.nudge = this.time
    this.squash = 0.2
    this.hooks.cue?.('pop')
  }
  grab() {
    if (this.busy) return false
    this.hold = true
    this.vx = this.vz = 0
    this.notice()
    return true
  }
  release(vx: number, vz: number) {
    if (!this.hold) return
    this.hold = false
    this.vx = clamp(vx, -1.5, 1.5)
    this.vz = clamp(vz, -3.8, 3.8)
    if (this.reduced) this.vx = this.vz = 0
    this.falling = true
    this.destination = this.x
    this.nextStroll = this.time + 2
  }
  /** Layout uses CSS pixels. The drawing transform and the input hit areas use
   * exactly the same numbers, even in a 200px-wide embed. */
  layout(w: number, h: number) {
    const pet = this.job === 'pet'
    const portrait = h > w * 0.7
    const size = pet
      ? Math.min((h * 0.59) / Math.max(0.78, this.actor.height), w * 0.45)
      : Math.min((h * 0.6) / (this.actor.height + 0.66), w * (portrait ? 0.278 : 0.23))
    const floor = h * (this.job === 'pack' ? 0.805 : 0.875)
    const cartSize = Math.min(w * (portrait ? 0.183 : 0.15), h * 0.32)
    const edge = Math.max(0.08, (size * 0.79) / w)
    return {
      w,
      h,
      size,
      floor,
      cartSize,
      cartX: w - cartSize * 0.74,
      edge,
      source: Math.max(edge, 0.153),
      drop: 1 - (cartSize * 1.16 + size * 0.64) / w,
    }
  }
  moveGrab(px: number, py: number, l: Layout) {
    this.x = clamp(px / l.w, l.edge, 1 - l.edge)
    this.z = clamp((l.floor - py) / l.size, 0, l.floor / l.size - this.actor.height - 0.08)
  }
  private walk(goal: number, dt: number, l: Layout, pace: number) {
    const max = clamp((l.size / l.w) * pace * this.pace, 0.24, 0.92)
    const dx = goal - this.x
    const desired = clamp(dx * 11, -max, max)
    const accel = (desired - this.vx) * (1 - Math.exp(-dt * 17))
    this.vx += accel
    const travel = this.vx * dt
    this.stride = (this.stride + (Math.abs(travel) * l.w) / l.size / 0.84) % 1
    this.x += travel
    this.tilt = mix(
      this.tilt,
      clamp(this.vx * 0.17 + accel * 0.85, -0.18, 0.18),
      1 - Math.exp(-dt * 10)
    )
    if (Math.abs(this.x - goal) < 0.005 && Math.abs(this.vx) < 0.1) {
      this.x = goal
      this.vx = 0
      return true
    }
    return false
  }
  step(dt: number, l: Layout, pointer: Point | null) {
    // Fixed maximum step prevents the spring from exploding on a stalled tab.
    let left = Math.min(0.1, Math.max(0, dt))
    while (left > 0) {
      const slice = Math.min(left, 1 / 90)
      this.integrate(slice, l)
      left -= slice
    }
    let tx = Math.sin(this.time * 0.98) * 0.58,
      ty = Math.sin(this.time * 1.5) * 0.23
    if (pointer) {
      tx = clamp((pointer[0] - this.x * l.w) / l.size, -1, 1)
      ty = clamp((pointer[1] - l.floor + l.size * (this.actor.height * 0.56 + this.z)) / l.size, -1, 1)
    }
    if (this.phase === 'stare') {
      tx = this.age < 0.6 ? -1 : 0
      ty = 0
    }
    if (this.phase === 'seek' || this.phase === 'catch') {
      tx = -0.46
      ty = -1
    }
    if (this.phase === 'walk' || this.phase === 'send') {
      tx = 0.8
      ty = -0.3
    }
    this.look = [
      mix(this.look[0], tx, 1 - Math.exp(-dt * 14)),
      mix(this.look[1], ty, 1 - Math.exp(-dt * 14)),
    ]
  }
  private integrate(dt: number, l: Layout) {
    this.time += dt
    this.age += dt
    this.attention = Math.max(0, this.attention - dt)
    this.spring += (-this.squash * 258 - 15 * this.spring) * dt
    this.squash = clamp(this.squash + this.spring * dt, -0.35, 0.42)
    this.tilt *= Math.exp(-dt * 5)
    if (this.hold) return
    if (this.falling) {
      this.vz -= 11 * dt
      this.z += this.vz * dt
      this.x += this.vx * dt
      this.vx *= Math.exp(-dt * 1.5)
      if (this.z > l.floor / l.size - this.actor.height - 0.02) {
        this.z = Math.max(0, l.floor / l.size - this.actor.height - 0.02)
        this.vz = -Math.abs(this.vz) * 0.4
      }
      if (this.x < l.edge || this.x > 1 - l.edge) {
        this.x = clamp(this.x, l.edge, 1 - l.edge)
        this.vx *= -0.57
        if (Math.abs(this.vx) > 0.1) this.hooks.cue?.('bounce')
      }
      if (this.z <= 0) {
        this.z = 0
        this.impactAt(-this.vz * 1.2)
        if (this.vz < -1.6) this.hooks.cue?.('land')
        this.vz *= -0.29
        if (this.vz < 0.73) {
          this.falling = false
          this.vx = this.vz = 0
          this.destination = this.x
        }
      }
      if (!this.busy) return
    }
    if (this.requestBreak) {
      this.requestBreak = this.tossed = false
      this.vx = 0
      this.hooks.cue?.('pitch')
      this.change('stare')
    }
    const age = this.age
    switch (this.phase) {
      case 'intro':
        if (age > 0.98 || this.reduced) {
          this.origin = undefined
          this.impactAt(5.6)
          this.nudge = this.time
          this.hooks.cue?.('land')
          this.change('idle')
        }
        break
      case 'idle': {
        this.personalTime += dt
        if (!this.awake) {
          this.vx = 0
          return
        }
        if (this.time > this.nextStroll && this.job !== 'pack' && !this.reduced) {
          const n = ++this.travelIndex
          const limit = this.job === 'cart' ? l.drop : 1 - l.edge
          this.destination = mix(l.edge, limit, 0.5 + 0.46 * Math.sin(this.actor.seed + n * 3.98))
          this.nextStroll = this.time + 3.7 / this.pace + Math.cos(n)
          if (n % 3 === 0 && this.actor.temper === 'eager') this.hop(1.5)
        }
        this.walk(clamp(this.destination, l.edge, 1 - l.edge), dt, l, 1.04)
        break
      }
      case 'seek':
        if (this.walk(l.source, dt, l, 3.6)) {
          this.change('catch')
          this.hooks.cue?.('lift')
        }
        break
      case 'catch':
        if (age >= 0.37 && !this.tossed) {
          this.tossed = true
          this.impactAt(5)
          this.hooks.cue?.('land')
        }
        if (age > 0.64) {
          this.change('walk')
          this.tossed = false
        }
        break
      case 'walk':
        if (this.walk(l.drop, dt, l, 2.19)) {
          this.vx = 0
          this.change('send')
        }
        break
      case 'send':
        if (age >= 0.16 && !this.tossed) {
          this.tossed = true
          this.hooks.cue?.('pitch')
          this.impactAt(-3)
        }
        if (age > 0.61) {
          this.tossed = false
          this.finishItem(false)
        }
        break
      case 'proud':
        if (age > (this.queue ? 0.41 : 1.28)) {
          this.nextStroll = this.time + 3
          this.destination = 0.46
          this.change(this.queue ? 'seek' : 'idle')
        }
        break
      case 'stare':
        this.walk(0.51, dt, l, 4.5)
        if (age > 1.87) {
          this.hooks.cue?.('stamp')
          this.change('hire')
        }
        break
      case 'hire':
        if (age > 1.47) {
          this.hooks.cue?.('snore')
          this.change('manual')
        }
        break
      case 'manual':
        this.vx = 0
        break
      case 'working':
        this.progress = Math.min(this.target, this.progress + dt * 0.86)
        this.walk(mix(Math.max(0.19, l.edge), Math.min(0.796, 1 - l.edge), this.progress), dt, l, 4.35)
        if (
          this.result &&
          Math.abs(this.progress - this.target) < 0.001 &&
          age > 0.6 &&
          Math.abs(this.vx) < 0.08
        ) {
          const ok = this.result === 'success'
          this.hooks.cue?.(ok ? 'ding' : 'fail')
          if (ok) {
            this.celebration = this.time
            this.hop(1.9)
          }
          this.impactAt(3.4)
          this.change(this.result)
        }
        break
      case 'failure':
      case 'success':
        if (age > 2.2) {
          this.destination = this.result === 'success' ? 0.795 : 0.22
          this.change('idle')
        }
        break
    }
  }
  pose(l: Layout): Pose {
    const { phase, actor, age, reduced } = this
    const { size, floor } = l
    const p: Pose = {
      x: this.x * l.w,
      y: floor,
      size,
      time: reduced ? 1.6 : this.time,
      speed: (this.vx * l.w) / size,
      stride: this.stride,
      squash: this.squash,
      tilt: this.tilt,
      lift: this.z * size,
      gaze: this.look,
      mood: 'curious',
    }
    const mood = (m: Mood) => (p.mood = m)
    if (phase === 'intro' && this.origin) {
      const a = this.origin
      const k = ease((age - 0.29) / 0.67)
      const t = clamp((age - 0.45) / 0.53)
      const wake = ease((age - 0.05) / 0.6)
      const heel = actor.height - actor.bounds.height / actor.bounds.size
      p.size = mix(a.size, size, k)
      p.x = mix(a.x, p.x, k)
      p.y = mix(a.y + (a.alive ? 0 : heel * a.size * wake), floor, k)
      p.lift = 4 * t * (1 - t) * Math.min(size * 0.38, l.h * 0.18)
      p.wake = a.alive ? 1 : wake
      p.squash = 0.32 * Math.exp(-(((age - 0.37) * 13) ** 2)) - 0.16 * Math.sin(t * Math.PI)
      p.tilt = Math.sin(t * Math.PI) * -0.27
      mood(age < 0.25 ? 'sleep' : age < 0.84 ? 'surprise' : 'happy')
    } else if (this.hold || this.falling) {
      p.tilt = this.hold ? 0.14 * Math.sin(this.time * 12) : clamp(this.vx * 0.7, -0.44, 0.44)
      mood(this.hold ? 'panic' : this.time - this.nudge < 0.72 ? 'happy' : 'surprise')
    } else if (phase === 'stare') {
      mood(age < 0.92 ? 'panic' : age < 1.17 ? 'sleep' : 'deadpan')
      p.tilt = age > 1.17 ? -0.05 : 0
    } else if (phase === 'hire' || phase === 'manual') mood(phase === 'hire' ? 'proud' : 'sleep')
    else if (phase === 'catch' || phase === 'walk' || phase === 'send') {
      p.carry =
        phase === 'catch' ? ease(age / 0.31) : phase === 'send' ? 1 - ease((age - 0.17) / 0.3) : 1
      mood(
        phase === 'walk' || (phase === 'catch' && age > 0.36)
          ? 'strain'
          : phase === 'send' && age > 0.16
            ? 'happy'
            : 'surprise'
      )
      if (phase === 'send' && age < 0.16) p.squash = 0.21 * ease(age / 0.16)
      if (phase === 'walk' && actor.temper === 'grumpy') mood('angry')
    } else if (phase === 'proud' || phase === 'success') {
      mood('proud')
      p.wave = age
    } else if (phase === 'working') {
      mood('strain')
      p.carry = 1
    } else if (phase === 'failure') {
      mood('oops')
      p.tilt = 0.2
      p.squash = 0.12
    } else if (phase === 'idle') {
      if (!this.awake) mood('sleep')
      else if (this.time - this.wink < 1.3) {
        mood('panic')
        p.speed = 2
        p.stride = this.time * 3
      } else if (this.time - this.nudge < 1.25) {
        p.wave = (this.time - this.nudge) / 1.25
        mood('happy')
      } else if (this.attention > 0.45 && actor.temper === 'nervous') mood('surprise')
      else if (Math.abs(this.vx) > 0.04 && actor.temper === 'eager') mood('happy')
    }
    if (reduced) {
      p.speed = p.tilt = p.squash = p.lift = p.wave = 0
    }
    return p
  }
}
export type Layout = ReturnType<Shift['layout']>
