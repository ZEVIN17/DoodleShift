import type { Actor } from '../engine/actor'
import { INK, BLUE, GREEN, RED, GOLD, type Point, type Mood } from '../engine/types'
import { clamp } from '../engine/surface'
import type { ShiftSignal } from './watch'

// Keep the scene qualitative. A running process has no percentage or ETA.
export function terminal(
  c: CanvasRenderingContext2D,
  actor: Actor,
  state: ShiftSignal,
  t: number,
  elapsed: number
) {
  const busy = state === 'running',
    wow = state === 'pass',
    sad = state === 'fail',
    huh = state === 'waiting',
    stale = state === 'offline' || state === 'stopped'
  const color = busy ? BLUE : wow ? GREEN : sad ? '#df4035' : huh ? '#bc7e0b' : INK
  const beat = (n: number) => Math.max(0, Math.sin(n))
  const pulse = busy ? Math.sin(t * 19) : 0
  const shock = Math.exp(-Math.max(0, elapsed) * 3.8)
  const hop = wow ? Math.sin(Math.PI * clamp(elapsed / 0.72)) : 0
  const size = Math.min(171, 174 / actor.height)
  const x = 157 + (busy ? 7 : 0) + (sad ? Math.sin(elapsed * 42) * 15 * shock : 0)
  const mood: Mood = sad
    ? elapsed < 0.8
      ? 'panic'
      : 'oops'
    : wow
      ? elapsed < 2.5
        ? 'proud'
        : 'happy'
      : huh
        ? 'surprise'
        : stale
          ? 'deadpan'
          : busy && actor.temper === 'grumpy'
            ? 'angry'
            : !busy && t % 16 > 13
              ? 'sleep'
              : 'curious'
  const grip: Point | undefined = busy
    ? [270 + 6 * Math.sin(t * 5.7), 227 - 24 * beat(pulse * 1.5)]
    : undefined
  const path = (d: string, fill = '', w = 4, line = INK) => {
    const a = new Path2D(d)
    if (fill) {
      c.fillStyle = fill
      c.fill(a)
    }
    c.lineWidth = w
    c.strokeStyle = line
    c.stroke(a)
  }
  const box = (x: number, y: number, w: number, h: number, r: number, fill: string, outline = 4) => {
    c.beginPath()
    c.roundRect(x, y, w, h, r)
    c.fillStyle = fill
    c.fill()
    c.lineWidth = outline
    c.strokeStyle = INK
    if (outline) c.stroke()
  }
  c.save()
  c.lineJoin = c.lineCap = 'round'
  path('M24 260 Q300 255 572 261 M510 269 L558 268 M32 269 L84 267', '', 3)
  // A little terminal on a springy stand.
  c.save()
  c.translate(414, 136)
  if (sad) c.rotate(0.085 + Math.cos(17 * elapsed) * shock * 0.17)
  if (wow) c.translate(0, -hop * 10)
  path('M-30 65 L-34 104 L-69 110 L-69 120 H74 V110 L43 104 L35 72Z', '#a9bdff')
  box(-115, -100, 238, 194, 22, INK)
  box(-121, -104, 238, 191, 22, stale ? '#d4d3ce' : '#ffdd63', 5)
  box(-109, -91, 213, 145, 15, '#fffef9')
  for (let j = 0; j < 3; j++) box(-94 + j * 14, -79, 8, 8, 4, [RED, GOLD, GREEN][j], 0)
  box(-11, 65, 21, 9, 4, INK, 0)
  c.strokeStyle = color
  if (wow) path('M-52 -15 L-15 17 L48 -43', '', 17, GREEN)
  else if (sad) path('M-33 -47 L31 16 M33 -47 L-30 18', '', 17, color)
  else if (huh) {
    path('M-17 -38 C-15 -69 29 -58 16 -31 Q0 -20 0 -11', '', 12, color)
    box(-7, 1, 14, 15, 8, color, 0)
  } else if (stale) path('M-50 -17 L45 -18', '', 14, '#67677c')
  else {
    path('M-71 -48 L-43 -23 L-71 3', '', 10)
    if (busy) {
      for (let j = 0; j < 3; j++) box(-17 + j * 29, -17 - 16 * beat(t * 6 - j), 16, 16, 7, BLUE, 0)
    } else if (t % 1.4 < 0.9) path('M-22 5 L15 5', '', 11)
  }
  c.restore()
  // Keyboard keys compress exactly where the mitten lands.
  box(217, 234, 109, 23, 7, '#89a5ff')
  for (let j = 0; j < 4; j++)
    box(
      222 + j * 25,
      224 + (busy && j > 0 && j < 3 ? 7 * beat(-pulse * 1.5) : 0),
      21,
      16,
      4,
      '#eeeeff',
      3
    )
  actor.paint(c, {
    x,
    y: 259,
    size,
    time: t,
    mood,
    lift: hop * 45,
    tilt: sad ? 0.18 : busy ? 0.08 + pulse * 0.025 : 0,
    rightGrip: grip,
    wave: wow && elapsed < 2 ? 0.46 + 0.1 * Math.sin(t * 4) : 0,
    squash: sad ? 0.15 : busy ? 0.015 * pulse : -hop * 0.08,
    gaze: wow ? [0, 0] : huh ? [Math.sin(t * 7), -0.55] : [0.74, busy ? 0.3 + 0.2 * pulse : 0],
  })
  if (wow && elapsed < 1.7) {
    for (let i = 0; i < 27; i++) {
      const u = clamp((elapsed - (i % 4) * 0.054) / 1.12)
      c.save()
      c.translate(275 + 245 * Math.sin(7.2 * i) * u, 199 - u * (674 + (i % 6) * 34) + u * u * 921)
      c.rotate(i + t * 8)
      c.fillStyle = [RED, GOLD, BLUE, GREEN][i % 4]
      c.fillRect(-4, -6, 9, 14)
      c.restore()
    }
  }
  if (huh || sad) path('M73 45 L54 31 M92 38 L88 13 M58 62 L36 58', '', 6, color)
  c.restore()
}
