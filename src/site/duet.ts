import { Actor } from '../engine/actor'
import { clamp, curve, mix, oval, smooth } from '../engine/face'
import type { Profile } from '../engine/profile'
import { drawItem } from '../engine/props'
import { BLUE, GOLD, INK, RED, type Mood, type Point } from '../engine/types'

type Pen = CanvasRenderingContext2D
const paper = '#fffdf4'
const typeface = '"Fredoka Variable", Fredoka, "PingFang SC", system-ui, sans-serif'
const floor = 323

/** Frame 39 at 15 fps. The camera catches the jump just before both coworkers nod off. */
export const PHOTO_TIME = 2.6
export const NAP_TIME = 4.2

function box(c: Pen, x: number, y: number, w: number, h: number, r: number, fill: string, line = 0) {
  c.beginPath()
  c.roundRect(x, y, w, h, r)
  c.fillStyle = fill
  c.fill()
  if (line) {
    c.strokeStyle = INK
    c.lineWidth = line
    c.stroke()
  }
}

function words(c: Pen, s: string, x: number, y: number, size: number, color = INK, max = 480) {
  c.font = '700 ' + size + 'px ' + typeface
  c.fillStyle = color
  const m = c.measureText(s)
  c.fillText(s, x, y + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2, max)
}

// Fit two handwritten signatures independently. Keep whole graphemes together, including emoji.
function signature(name: string) {
  const parts =
    typeof Intl.Segmenter === 'function'
      ? Array.from(
          new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(name),
          s => s.segment
        )
      : Array.from(name)
  const middle = Math.ceil(parts.length / 2)
  // Break compound names at a nearby space when possible.
  let at = middle
  for (const offset of [0, 1, -1, 2, -2, 3, -3]) {
    const i = middle + offset
    if (i > 0 && i < parts.length - 1 && /\s/u.test(parts[i])) {
      at = i
      break
    }
  }
  const first = parts.slice(0, at).join('').trim()
  const second = parts.slice(at).join('').trim()
  return (c: Pen, x: number, side: number) => {
    c.save()
    c.translate(x, 371)
    c.rotate(side * 0.032)
    c.font = '700 28px ' + typeface
    const width = c.measureText(name).width
    const size = Math.min(28, (28 * 174) / Math.max(1, width))
    if (size >= 19 || parts.length < 2) {
      const r = Math.min(85, (width * size) / 56)
      curve(c, -r, 10, 2, 8, r, 9, 10, '#ffde78')
      words(c, name, 0, 0, size, INK, 176)
    } else {
      words(c, first, 0, -11, 18, INK, 176)
      words(c, second, 0, 11, 18, INK, 176)
    }
    c.restore()
  }
}

function spark(c: Pen, x: number, y: number, r: number, color = GOLD) {
  if (r < 0.8) return
  c.save()
  c.translate(x, y)
  c.rotate(-0.16)
  c.beginPath()
  c.moveTo(0, -r * 1.2)
  for (let i = 0; i < 4; i++) {
    c.quadraticCurveTo(0, 0, r * 1.2, 0)
    c.rotate(Math.PI / 2)
  }
  c.fillStyle = color
  c.strokeStyle = INK
  c.lineWidth = 1.8
  c.fill()
  c.stroke()
  c.restore()
}

function heart(c: Pen, x: number, y: number, scale: number) {
  if (scale <= 0) return
  c.save()
  c.translate(x, y)
  c.rotate(-0.12)
  c.scale(scale, scale)
  c.beginPath()
  c.moveTo(0, 13)
  c.bezierCurveTo(-33, -6, -10, -23, 0, -10)
  c.bezierCurveTo(16, -25, 24, -4, 0, 13)
  c.fillStyle = RED
  c.fill()
  c.strokeStyle = INK
  c.lineWidth = 2.4
  c.stroke()
  curve(c, -10, -6, -10, -9, -7, -9, 2.6, 'white')
  c.restore()
}

function paperFrame(c: Pen) {
  c.fillStyle = '#ffda65'
  c.fillRect(0, 0, 480, 480)
  c.fillStyle = '#ce923441'
  for (let i = 4; i < 480; i += 10)
    for (let j = 4; j < 480; j += 10) if (i < 20 || i > 460 || j < 20 || j > 455) c.fillRect(i, j, 2, 2)
  box(c, 20, 23, 448, 444, 21, INK)
  box(c, 15, 16, 448, 444, 21, paper, 3.5)
  c.fillStyle = '#dce5f1'
  for (let x = 40; x < 460; x += 25) c.fillRect(x, 21, 1, 302)
  for (let y = 40; y < 323; y += 25) c.fillRect(17, y, 444, 1)
  curve(c, 33, floor + 1, 205, floor - 2, 447, floor + 1, 2.5)
  curve(c, 39, floor + 5, 61, floor + 6, 78, floor + 5, 1.6)
  curve(c, 407, floor + 5, 420, floor + 5, 432, floor + 5, 1.6)
  // The lower strip stays still while the photo develops.
  c.setLineDash([6, 6])
  curve(c, 31, 407, 240, 405, 449, 407, 1.5, '#8e98a9')
  c.setLineDash([])
  words(c, 'DoodleShift', 240, 431, 25)
  curve(c, 132, 432, 140, 431, 151, 430, 3, BLUE)
  curve(c, 138, 421, 145, 423, 152, 425, 2.5, BLUE)
  curve(c, 329, 430, 338, 431, 348, 433, 3, BLUE)
  curve(c, 327, 425, 334, 422, 342, 421, 2.5, BLUE)
}

// The self-timer ticks in the lens, keeping the countdown clear of all head shapes.
function camera(c: Pen, t: number) {
  const n = t < 0.8 ? 3 : t < 1.6 ? 2 : t < 2.4 ? 1 : 0
  c.save()
  c.translate(69, 65)
  c.rotate(-0.16 + 0.06 * Math.sin(t * Math.PI * 2))
  box(c, -29, -26, 14, 9, 3, RED, 2.4)
  box(c, -13, -29, 28, 11, 3, GOLD, 2.5)
  box(c, -31, -19, 62, 40, 8, INK, 3)
  box(c, -31, -21, 62, 39, 8, '#ffce43', 3)
  box(c, -30, -8, 60, 16, 2, '#f69f31')
  box(c, 18, -15, 7, 6, 1, '#fff', 2)
  oval(c, 0, -1, 17, 17, paper, 0, 2.4)
  oval(c, 0, -1, 14, 14, INK)
  if (n) words(c, '' + n, 0, -1, 21, '#fff')
  else {
    oval(c, 0, -1, 10, 10, BLUE)
    oval(c, -4, -4, 3, 3, 'white')
  }
  oval(c, -23, -14, 3.7, 3.7, (t * 4) % 1 < 0.5 && n ? 'white' : RED, 0, 1.5)
  c.restore()
}

function caption(c: Pen, t: number, zh: boolean, message: string) {
  const scene = t < 1.03 || t >= 5.63 ? 0 : t < 2.92 ? 1 : 2
  const title =
    scene !== 0 && message
      ? message
      : (zh ? ['同事合影', '自然一点！', '带薪做梦'] : ['Team photo', 'Act natural!', 'Dream team'])[
          scene
        ]
  c.save()
  c.translate(268, 64)
  c.rotate(-0.031)
  const dt = t + (t < 1.03 ? 6 : 0) - [5.63, 1.03, 2.92][scene]
  const size = 1 + Math.sin(18 * dt) * Math.exp(-6 * dt) * 0.16
  c.scale(size, size)
  c.font = '700 34px ' + typeface
  const long = scene !== 0 && !!message && c.measureText(title).width > 398
  if (long) {
    const letters =
      typeof Intl.Segmenter === 'function'
        ? Array.from(
            new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(title),
            s => s.segment
          )
        : Array.from(title)
    const split = Math.ceil(letters.length / 2)
    words(c, letters.slice(0, split).join(''), 0, -13, 24, INK, 275)
    words(c, letters.slice(split).join(''), 0, 11, 24, INK, 275)
  } else
    words(c, title, 0, 0, scene !== 0 && message ? 34 : zh ? 38 : 43, scene === 2 ? BLUE : INK, 288)
  const len = zh ? 69 : 102
  curve(c, -len, 30, -14, 22, len, 25, 4, scene === 2 ? RED : BLUE)
  curve(c, -len + 24, 32, 0, 28, len + 7, 24, 2, scene === 2 ? RED : BLUE)
  c.restore()
  camera(c, t)
}

function partner(profile: Profile, side: number) {
  const a = new Actor(profile.drawing)
  const autograph = signature(profile.name)
  const size = Math.min(138, 151 / a.height)
  const reach = size * Math.max(0.253, 0.14 + 0.49 * a.width)
  const lag = { eager: 0, grumpy: 0.18, dreamy: 0.28, nervous: 0.08 }[a.temper]

  // Make very short drawings jump higher so the inner mittens meet in the shot.
  // Both have the same apex time, but their takeoff and landing depend on temperament.
  const span = { eager: 0.38, grumpy: 0.27, dreamy: 0.43, nervous: 0.31 }[a.temper]
  const h = a.bounds.height / a.bounds.size
  const middle = 0.21 + 0.076 * (1 - h) + 0.5 * h
  const hands = 0.195 + 0.094 * h
  const raised = middle * 1.08 + 0.51 - hands
  const hop = Math.max(0.325 * size, 171 - raised * size)
  const takeoff = PHOTO_TIME - span
  const near = Math.max(53, reach + 6)
  const readyHand = floor - size * (middle - hands)
  const pace = 0.23 + (106 - near) / 188

  function pose(c: Pen, t: number) {
    autograph(c, 240 + side * 115, side)
    const clock = t - (t > 5.42 ? 6 : 0) + (side < 0 ? 0.91 : 1.24)
    const u = clamp((t - 0.36 - lag) / 1.03)
    const out = clamp((t - 5.2) / 0.71)
    const move = smooth(u) - smooth(out)
    const push = clamp((t - takeoff + 0.27) / 0.27)
    const jump = clamp((t - takeoff) / (2 * span))
    const air = 4 * jump * (1 - jump)
    const thud = Math.max(0, t - PHOTO_TIME - span)
    const snooze = smooth((t - 2.84) / 0.35) * (1 - smooth((t - 5.17) / 0.24))

    const x = 240 + side * (mix(mix(106, near, move), reach + 0.091 * size + 1, air) - 4 * snooze)

    // Only steer the inner hand. The outside arm and the two sets of shoes
    // follow their own arcs. Real pen paths remain in their original orientation.
    const grip: Point | undefined =
      air > 0 ? [240 + side * mix(near - reach, 5, air), mix(readyHand, 155, smooth(air))] : undefined
    function mood(): Mood {
      if (snooze > 0.35) return 'sleep'
      if (out > 0 && out < 0.56) return 'surprise'
      if (jump > 0 && jump < 1) return 'happy'
      if (push > 0 && push < 1) return 'strain'
      if (t > 0.27 + lag && t < 1.54 + lag) return a.temper === 'grumpy' ? 'deadpan' : 'happy'
      if (a.temper === 'nervous' && t > 1.6 && t < 2.2) return 'oops'
      return 'curious'
    }
    a.paint(c, {
      x,
      y: floor,
      size,
      time: clock,
      mood: mood(),
      rightGrip: side < 0 ? grip : undefined,
      leftGrip: side > 0 ? grip : undefined,
      gaze: [-side * (1 - smooth((t - 1.43 - lag) * 4) + smooth(out)), -0.22],
      wave: side < 0 ? clamp((t - 0.04 - lag) / 0.74) : 0,
      tilt: -side * (0.085 * move + 0.062 * air + 0.055 * snooze) - 0.14 * snooze,
      squash:
        0.26 * Math.sin(Math.PI * push) - 0.08 * air + 0.29 * Math.sin(thud * 21) * Math.exp(-thud * 7),
      lift: air * hop,
      speed: side * pace * (1.13 * Math.sin(Math.PI * out) - Math.sin(Math.PI * u)),
      stride: u + out,
    })
  }
  return { pose, seed: a.seed }
}

/** A deterministic six-second double portrait. Build once and render at any time or resolution. */
export function duet(a: Profile, b: Profile, zh: boolean, message = '') {
  const left = partner(a, -1),
    right = partner(b, 1)
  const snack = (['toast', 'cake', 'apple'] as const)[(left.seed + right.seed) % 3]
  return (c: Pen, time: number) => {
    const t = time - Math.floor(time / 6) * 6
    c.save()
    const scale = c.canvas.width / 480
    c.setTransform(scale, 0, 0, scale, 0, 0)
    c.globalAlpha = 1
    c.lineCap = c.lineJoin = 'round'
    c.textAlign = 'center'
    c.textBaseline = 'alphabetic'
    paperFrame(c)
    caption(c, t, zh, message)
    const jump = Math.sin(Math.PI * clamp((t - 2.2) / 0.8))
    for (const side of [-1, 1]) {
      spark(c, 240 + side * 184, 117, 7 + jump * 4)
      spark(c, 240 + side * 155, 109, 3 + jump * 2, BLUE)
    }
    left.pose(c, t)
    right.pose(c, t)
    curve(c, 231, 361, 237, 371, 250, 379, 6, BLUE)
    curve(c, 230, 380, 241, 369, 248, 361, 6, BLUE)
    const pop = smooth((t - 2.39) / 0.17) * (1 - smooth((t - 2.72) / 0.2))
    heart(c, 241, 121, pop)
    const nap = smooth((t - 2.94) / 0.4) * (1 - smooth((t - 5.02) / 0.26))
    if (nap > 0) {
      c.save()
      c.translate(240, 129 + 2 * Math.sin(t * 5))
      c.scale(nap, nap)
      oval(c, -28, 24, 4, 4, paper, 0, 2)
      oval(c, 28, 24, 4, 4, paper, 0, 2)
      oval(c, 0, 0, 34, 28, '#fff', 0, 2.7)
      drawItem(c, snack, 0, 22, 46)
      c.restore()
    }
    if (t > 2.91 && t < 3.14) {
      c.fillStyle = 'rgba(255,255,255,' + 0.68 * (1 - smooth((t - 2.91) / 0.23)) + ')'
      c.beginPath()
      c.roundRect(17, 18, 444, 315, 20)
      c.fill()
    }
    c.restore()
  }
}
