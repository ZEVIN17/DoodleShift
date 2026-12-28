import { INK } from './types'
import type { Drawing, Point, Pose, Temper } from './types'
import { inkBounds, paintInk } from './ink'
import { rig, cutout } from './rig'
import { oval, curve, face, accent, mix, clamp, smooth, TAU } from './face'
import type { Ctx } from './face'

export { inkBounds, paintInk }

const tempers: Temper[] = ['eager', 'dreamy', 'grumpy', 'nervous']
const energy = { eager: 1.23, dreamy: 0.72, grumpy: 0.89, nervous: 1.06 }

function fingerprint(drawing: Drawing) {
  let seed = 2166136261
  function feed(x: number) {
    seed = Math.imul(seed ^ x, 16777619)
  }
  for (const stroke of drawing) {
    for (const c of stroke.color) feed(c.charCodeAt(0))
    feed(Math.round(stroke.size * 4))
    for (const [x, y] of stroke.points) {
      feed(Math.round(x * 4))
      feed(Math.round(y * 4))
    }
  }
  return (seed ^ (seed >>> 16)) >>> 0
}

function shoe(c: Ctx, x: number, y: number, direction: number, angle: number, scale: number) {
  c.save()
  c.translate(x, y)
  c.rotate(angle)
  c.scale(direction * scale, scale)
  c.beginPath()
  c.moveTo(-0.044, -0.024)
  c.bezierCurveTo(-0.059, -0.107, 0.041, -0.109, 0.084, -0.072)
  c.bezierCurveTo(0.117, -0.045, 0.131, -0.006, 0.086, -0.003)
  c.quadraticCurveTo(-0.031, 0.008, -0.044, -0.024)
  c.fillStyle = INK
  c.fill()
  curve(c, 0.053, -0.061, 0.063, -0.06, 0.076, -0.047, 0.011, 'white')
  c.restore()
}

function mitt(c: Ctx, x: number, y: number, side: number, angle: number, scale: number, open: number) {
  c.save()
  c.translate(x, y)
  c.rotate(angle)
  c.scale(side * scale, scale)
  if (open) {
    for (const finger of [-1, 0, 1]) {
      curve(
        c,
        finger * 0.024,
        0.017,
        finger * 0.038,
        0.041,
        finger * (0.029 + 0.018 * open),
        0.037 + open * (0.064 - 0.023 * Math.abs(finger)),
        0.034
      )
    }
  }
  oval(c, 0, 0.004, 0.048, 0.061, INK, -0.24)
  oval(c, -0.041, -0.003, 0.022, 0.037, INK, -0.47)
  c.restore()
}

/**
 * A time-addressable paper puppet. All time, floor movement and mood come from
 * the caller. Even blinks have reproducible timing. Treat the drawing as immutable
 * for the lifetime of this actor because its ink paths are cached on first use.
 */
export class Actor {
  readonly seed: number
  readonly temper: Temper
  readonly bounds: ReturnType<typeof inkBounds>
  readonly width: number
  readonly height: number
  readonly aspect: number
  private readonly bodyHeight: number
  private readonly legs: number
  private readonly drawing: Drawing
  private readonly skeleton: ReturnType<typeof rig>
  private readonly paths: Path2D[] = []
  private fill?: Path2D
  private layer?: HTMLCanvasElement
  private readonly dense: boolean

  constructor(drawing: Drawing) {
    this.drawing = drawing
    this.dense = drawing.length > 64 || drawing.reduce((n, s) => n + s.points.length, 0) > 1800
    const b = (this.bounds = inkBounds(drawing))
    this.width = b.width / b.size
    this.bodyHeight = b.height / b.size
    this.aspect = b.width / (b.height || 1)
    this.seed = fingerprint(drawing)
    this.temper = tempers[(this.seed >>> 13) % 4]
    this.skeleton = rig(drawing, b)
    this.legs = 0.19 + 0.076 * (1 - this.bodyHeight) + (0.035 * (this.seed % 23)) / 22
    const eyeTop = 0.142 * this.skeleton.faceScale - this.skeleton.face[1]
    this.height = this.legs + this.bodyHeight / 2 + Math.max(this.bodyHeight / 2, eyeTop)
  }

  // Fast scribbles with thousands of crossings can make repeated vector fills
  // expensive. Cache just the ink for dense drawings, leaving the face, paper
  // and moving limbs vector. Grow the layer only at display size thresholds.
  private ink(c: Ctx) {
    const b = this.bounds
    let dest = c
    if (this.dense && c.canvas.ownerDocument) {
      const m = c.getTransform()
      const pixels = Math.max(Math.hypot(m.a, m.b), Math.hypot(m.c, m.d)) * 1.25
      if (pixels <= 1024) {
        const side = pixels > 512 ? 1024 : pixels > 256 ? 512 : 256
        if (this.layer && this.layer.width >= side) {
          c.drawImage(this.layer, -0.625, -0.625, 1.25, 1.25)
          return
        }
        const layer = c.canvas.ownerDocument.createElement('canvas')
        layer.width = layer.height = side
        const surface = layer.getContext('2d')
        if (surface) {
          this.layer = layer
          dest = surface
          dest.translate(side / 2, side / 2)
          dest.scale(side / 1.25, side / 1.25)
        }
      }
    }
    dest.save()
    dest.scale(1 / b.size, 1 / b.size)
    dest.translate(-b.x, b.height / 2 - b.y)
    paintInk(dest, this.drawing, this.paths)
    dest.restore()
    if (dest !== c && this.layer) c.drawImage(this.layer, -0.625, -0.625, 1.25, 1.25)
  }

  paint(c: Ctx, pose: Pose) {
    const { size, time: t, mood = 'curious', speed = 0, stride = 0, tilt = 0, lift = 0 } = pose
    if (!(size > 0)) return
    c.save()
    const wake = clamp(pose.wake ?? 1)
    if (!wake) {
      const b = this.bounds
      c.translate(pose.x, pose.y)
      c.scale(size / b.size, size / b.size)
      c.translate(-b.x, -b.y)
      paintInk(c, this.drawing, this.paths)
      c.restore()
      return
    }

    const carry = clamp(pose.carry ?? 0)
    const walk = smooth(Math.abs(speed) / 0.72)
    const airborne = smooth(lift / size / 0.32)
    const wave = clamp(pose.wave ?? 0)
    const hello = smooth(wave * 5) * (1 - smooth((wave - 0.76) / 0.24)) * (1 - carry)
    const leg = smooth((wake - 0.34) / 0.58),
      arms = smooth((wake - 0.18) / 0.56)
    const breath = Math.sin(t * 3.4 * energy[this.temper] + (this.seed % 43))
    const step = Math.sin(stride * TAU)
    const bounce = Math.abs(step) * walk
    const active = smooth(wake / 0.7)
    const resting = mood === 'sleep'
    const tremble = mood === 'panic' || mood === 'strain'
    const squeeze =
      clamp(
        (pose.squash ?? 0) +
          (resting ? 0.115 : 0) -
          breath * (resting ? 0.039 : 0.017) -
          0.039 * bounce,
        -0.4,
        0.52
      ) * active
    const h = this.bodyHeight,
      w = this.width
    const stretchX = 1 + squeeze * 0.53
    const stretchY = 1 - squeeze
    const rotation =
      (tilt +
        0.031 * walk * step +
        (resting ? 0.14 : 0.018 * breath) +
        (tremble ? 0.038 * Math.sin(t * 47) : 0)) *
      active
    const cx = active * (0.014 * breath + (tremble ? 0.014 * Math.cos(t * 55) : 0))
    const rise = (this.legs * leg + h / 2) * stretchY + 0.053 * bounce - carry * 0.047
    const cos = Math.cos(rotation),
      sin = Math.sin(rotation)

    const lower = 0.5 * (Math.abs(w * stretchX * sin) + Math.abs(h * stretchY * cos))
    const cy = -Math.max(rise, lower + 0.043 * leg - lift / size)

    // Project local shoulder and hip anchors while leaving the shoes on the floor.
    function project([x, y]: Point): Point {
      return [
        cx + x * stretchX * cos - y * stretchY * sin,
        cy + x * stretchX * sin + y * stretchY * cos,
      ]
    }

    c.translate(pose.x, pose.y)
    c.scale(size, size)
    c.lineCap = c.lineJoin = 'round'
    if (!pose.noShadow && leg) {
      const half = (0.17 + w * 0.28) * leg * (1 - airborne * 0.25)
      oval(c, 0, 0, half, 0.046, airborne > 0.8 ? '#201f2514' : '#201f2526')
    }
    c.translate(0, -lift / size)
    const hands: Point[] = []
    for (const { sign, shoulder, hip } of this.skeleton.sides) {
      const [hx, hy] = project(hip)
      const phase = (((stride + (sign === 1 ? 0.5 : 0)) % 1) + 1) % 1
      const swing = Math.max(0, phase - 0.5) * TAU
      const reach = (phase < 0.5 ? 1 - phase * 4 : -Math.cos(swing)) * walk * Math.sign(speed)
      const tx = sign * ((0.089 + 0.065 * w) * (1 - walk * 0.75) + 0.041 * airborne) + reach * 0.21
      const ty = -0.139 * Math.sin(swing) * walk - (0.061 + 0.042 * sign * Math.sin(t * 9)) * airborne
      if (leg) {
        const fx = mix(hx, tx, leg),
          fy = mix(hy, ty, leg)
        const knee = sign * (0.025 + squeeze * 0.16) + 0.056 * walk * Math.sign(speed)
        curve(c, hx, hy, (hx + fx) / 2 + knee, (hy + fy) / 2, fx, fy - 0.042 * leg, 0.037 * leg)
        shoe(
          c,
          fx,
          fy,
          walk > 0.5 ? Math.sign(speed) : sign,
          airborne * 0.53 * sign - 0.47 * Math.sin(swing) * walk * Math.sign(speed),
          leg
        )
      }
      if (!arms) continue
      const [sx, sy] = project(shoulder)
      const greet = sign === 1 ? hello : 0
      const flail = Math.max(greet, airborne, mood === 'surprise' ? 0.94 : mood === 'panic' ? 0.64 : 0)
      const out = Math.max(0.253, 0.14 + w * 0.49) + 0.019 * breath + 0.035 * walk
      const handX = mix(
        cx + sign * (out + 0.091 * flail) - 0.139 * reach + 0.069 * greet * Math.sin(wave * 32),
        sign * 0.218,
        carry
      )
      const handY = mix(
        cy +
          0.195 +
          0.094 * h -
          0.019 * breath -
          0.51 * flail -
          0.056 * walk +
          0.033 * step * sign * walk,
        -this.height - 0.019,
        carry
      )
      const grip = sign === 1 ? pose.rightGrip : pose.leftGrip
      const x = mix(sx, grip ? (grip[0] - pose.x) / size : handX, arms),
        y = mix(sy, grip ? (grip[1] - pose.y + lift) / size : handY, arms)
      const elbow = sign * (0.115 + 0.067 * flail + 0.294 * carry) * arms
      curve(c, sx, sy, (sx + x) / 2 + elbow, (sy + y) / 2 - 0.051 * arms, x, y, 0.033 * arms)
      hands.push([x, y])
    }

    c.save()
    c.translate(cx, cy)
    c.rotate(rotation)
    c.scale(stretchX, stretchY)
    if (arms)
      for (const [x, y] of this.skeleton.bridges) {
        curve(c, 0, 0, x * 0.5, y * 0.5 + 0.025, x, y, 0.017 * arms)
      }
    if (this.skeleton.paper) {
      c.save()
      c.globalAlpha *= smooth(wake / 0.46)
      c.fillStyle = '#fffefa'
      c.fill((this.fill ??= cutout(this.skeleton.paper)))
      c.restore()
    }
    this.ink(c)

    const appear = smooth(wake / 0.28)
    if (appear) {
      const [gx, gy] = pose.gaze ?? [0.53 * Math.sin(t * 1.32), 0.27 * Math.sin(t * 0.87)]
      const [fx, fy] = this.skeleton.face
      const scale = this.skeleton.faceScale * appear
      c.save()
      const marks = this.skeleton.marks
      c.translate(fx + (marks ? 0 : 0.021 * gx), fy + (marks ? 0 : 0.016 * gy))
      if (marks) c.rotate(marks.angle)
      c.scale(scale, scale)
      face(
        c,
        mood,
        this.temper,
        t,
        this.seed,
        clamp(gx, -1, 1),
        clamp(gy, -1, 1),
        smooth((wake - 0.15) / 0.2),
        marks
      )
      c.restore()
      c.save()
      const up = mood === 'surprise' || mood === 'panic'
      c.translate(Math.max(w * 0.48 + (up ? 0 : 0.102), fx + 0.27), -0.36 * h - (up ? 0.172 : 0.108))
      c.scale(appear, appear)
      accent(c, mood, t)
      c.restore()
    }
    c.restore()
    for (let i = 0; i < hands.length; i++) {
      const [x, y] = hands[i],
        sign = this.skeleton.sides[i].sign
      const waveAngle = sign === 1 ? hello * (0.47 * Math.sin(wave * 32) + Math.PI) : 0
      mitt(
        c,
        x,
        y,
        sign,
        waveAngle + sign * (carry * 1.39 + 0.235 * breath),
        arms,
        sign === 1 ? hello : 0
      )
    }
    c.restore()
  }
}
