import { INK, RED, GOLD } from './types'
import type { Mood, Temper } from './types'

export type Ctx = CanvasRenderingContext2D
export const TAU = Math.PI * 2
export const clamp = (x: number, min = 0, max = 1) => Math.min(max, Math.max(min, x))
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const smooth = (x: number) => clamp(x) ** 2 * (3 - 2 * clamp(x))

export function oval(
  c: Ctx,
  x: number,
  y: number,
  rx: number,
  ry: number,
  color = INK,
  rotation = 0,
  edge = 0
) {
  c.beginPath()
  c.ellipse(x, y, rx, ry, rotation, 0, TAU)
  c.fillStyle = color
  c.fill()
  if (edge) {
    c.strokeStyle = INK
    c.lineWidth = edge
    c.stroke()
  }
}

export function curve(
  c: Ctx,
  x: number,
  y: number,
  cx: number,
  cy: number,
  ex: number,
  ey: number,
  width: number,
  color = INK,
  halo = 0
) {
  c.beginPath()
  c.moveTo(x, y)
  c.quadraticCurveTo(cx, cy, ex, ey)
  if (halo > 0) {
    c.lineWidth = width + halo
    c.strokeStyle = 'white'
    c.stroke()
  }
  c.lineWidth = width
  c.strokeStyle = color
  c.stroke()
}

function mouth(c: Ctx, mood: Mood, temper: Temper, t: number) {
  const resting = mood === 'curious'
  const y = 0.156
  if (mood === 'happy' || mood === 'panic') {
    c.save()
    c.translate(0, y)
    c.scale(1, 1 + 0.06 * Math.sin(t * 16))
    c.beginPath()
    c.moveTo(-0.077, -0.016)
    c.quadraticCurveTo(0, mood === 'panic' ? -0.094 : 0.006, 0.078, -0.019)
    c.bezierCurveTo(0.068, 0.095, -0.054, 0.095, -0.077, -0.016)
    c.fillStyle = INK
    c.fill()
    c.lineWidth = 0.018
    c.strokeStyle = 'white'
    c.stroke()
    c.clip()
    oval(c, 0.015, 0.077, 0.057, 0.046, RED, -0.22)
    c.restore()
  } else if (mood === 'strain') {
    oval(c, 0.002, y, 0.077, 0.039, 'white', 0.08, 0.02)
    curve(c, -0.015, y - 0.031, -0.012, y, -0.016, y + 0.032, 0.01)
    curve(c, 0.031, y - 0.024, 0.027, y, 0.028, y + 0.031, 0.01)
  } else if (
    mood === 'sleep' ||
    mood === 'surprise' ||
    mood === 'oops' ||
    (resting && temper === 'nervous')
  ) {
    const dim = mood === 'surprise' ? 0.042 : 0.025
    oval(c, 0.006, y, dim + 0.01, dim * (1.35 + 0.15 * Math.sin(t * 5)) + 0.01, 'white', -0.16)
    oval(c, 0.006, y, dim, dim * (1.35 + 0.15 * Math.sin(t * 5)), INK, -0.16)
  } else {
    const frown = mood === 'angry' || (resting && temper === 'grumpy')
    const smug = mood === 'proud'
    const width = mood === 'deadpan' ? 0.038 : smug ? 0.072 : 0.054
    const arc = frown ? -0.047 : mood === 'deadpan' ? 0 : 0.06
    curve(c, -width, y, 0, y + arc, width, y - (smug ? 0.036 : 0), 0.025, INK, 0.018)
  }
}

/** Each feature has its own timing. A blink closes in ~60 ms and opens more slowly. */
export function face(
  c: Ctx,
  mood: Mood,
  temper: Temper,
  t: number,
  seed: number,
  lookX: number,
  lookY: number,
  awake: number,
  marks?: { spacing: number; mouth: boolean }
) {
  const period = 2.7 + (seed % 203) / 100
  const resting = mood === 'curious'
  const grump = mood === 'angry' || (resting && temper === 'grumpy')
  const deadpan = mood === 'deadpan'
  const wide = mood === 'panic' || mood === 'surprise' || mood === 'oops'
  const content = mood === 'happy' || mood === 'proud'
  const sleepy = mood === 'sleep'
  const wince = mood === 'strain'
  const worried = mood === 'panic' || mood === 'oops' || (resting && temper === 'nervous')
  const blush = content ? '#ff8071' : '#ff9e90'

  for (const side of [-1, 1]) {
    const offset = marks ? marks.spacing / (2 * Math.min(1.18, marks.spacing / 0.204)) : 0.102
    oval(c, side * (offset + 0.089), 0.101, 0.049, 0.028, blush, -0.16 * side)
    c.save()
    c.translate(side * offset, side * ((seed % 11) - 5) * 0.0027)
    if (marks) oval(c, 0, 0, 0.102, 0.112, '#fffefa')
    c.rotate(-side * 0.07)

    const clock = (t + (seed % 197) * 0.01 + side * 0.01) % period
    const phase = Math.min(clock, seed % 3 === 0 && clock > 0.24 ? clock - 0.24 : 1)
    const blink = 1 - smooth(phase / 0.064) + smooth((phase - 0.078) / 0.122)
    const smile = content && (mood === 'proud' || Math.sin(t * 5) > -0.37)
    const openness = wince || sleepy || smile ? 0 : blink * awake
    if (openness < 0.09) {
      if (wince) {
        curve(c, side * 0.055, -0.036, 0, -0.019, -side * 0.045, 0.008, 0.026, INK, 0.024)
        curve(c, -side * 0.045, 0.008, 0, 0.019, side * 0.048, 0.044, 0.026, INK, 0.024)
      } else {
        const arch = smile ? -0.096 : 0.064
        curve(c, -0.067, 0.012, 0, arch, 0.067, 0.008, 0.029, INK, 0.026)
      }
    } else {
      const radius = (wide ? 0.101 : 0.092) + side * ((seed % 9) - 4) * 0.0023
      c.save()
      c.scale(1, openness)
      c.save()
      oval(c, 0, 0, radius, radius * 1.166, 'white')
      c.clip()
      const pupil = deadpan ? 0.022 : wide ? 0.029 : 0.046
      const dx = (deadpan ? 0 : 0.036 * lookX) - side * 0.009
      const dy = (deadpan ? 0 : 0.04 * lookY) + 0.006
      oval(c, dx, dy, pupil, pupil * 1.26)
      if (!wide && !deadpan) oval(c, dx - 0.012, dy - 0.023, 0.013, 0.014, 'white')

      // Eyelids control the character silhouette. Leave the real pen visible above.
      if (deadpan || grump || (resting && temper === 'dreamy')) {
        const y = deadpan ? -0.009 : grump ? -0.042 : -0.071
        const slope = grump ? side * 0.043 : 0
        c.beginPath()
        c.moveTo(-0.12, y + slope)
        c.lineTo(0.12, y - slope)
        c.lineTo(0.12, -0.14)
        c.lineTo(-0.12, -0.14)
        c.closePath()
        c.fillStyle = '#fff9e9'
        c.fill()
        curve(c, -0.12, y + slope, 0, y, 0.12, y - slope, 0.023)
      }
      c.restore()
      c.beginPath()
      c.ellipse(0, 0, radius, radius * 1.166, 0, 0, TAU)
      c.strokeStyle = INK
      c.lineWidth = 0.021
      c.stroke()
      c.restore()
    }
    if (worried || wince || mood === 'angry') {
      const slope = worried ? 0.04 : -0.035
      curve(
        c,
        -side * 0.052,
        -0.158 - slope / 2,
        0,
        -0.139,
        side * 0.051,
        -0.158 + slope / 2,
        0.022,
        INK,
        0.018
      )
    }
    c.restore()
  }
  if (!marks?.mouth) mouth(c, mood, temper, t)
}

/** A small, silent accent for emotions that should read even at badge size. */
export function accent(c: Ctx, mood: Mood, t: number) {
  if (mood === 'sleep') {
    for (let i = 0; i < 2; i++) {
      const p = (t * 0.53 + i * 0.5) % 1
      c.save()
      c.translate(0.085 * p, -0.24 * p)
      c.rotate(-0.16 + 0.16 * Math.sin(t * 1.4 + i))
      c.globalAlpha *= Math.sin(p * Math.PI)
      const r = 0.026 + 0.037 * p
      c.beginPath()
      c.moveTo(-r, -r)
      c.lineTo(r, -r)
      c.lineTo(-r, r)
      c.lineTo(r, r)
      c.lineWidth = 0.021
      c.strokeStyle = INK
      c.stroke()
      c.restore()
    }
  } else if (mood === 'panic' || mood === 'strain' || mood === 'oops') {
    const fall = (t * 1.5) % 1
    c.translate(0, 0.24 * fall * fall)
    c.rotate(-0.29)
    c.globalAlpha *= 1 - smooth((fall - 0.74) * 4)
    c.beginPath()
    c.moveTo(0, -0.066)
    c.bezierCurveTo(-0.083, 0.049, -0.005, 0.075, 0.027, 0.045)
    c.quadraticCurveTo(0.064, 0.021, 0, -0.066)
    c.fillStyle = '#70d1ff'
    c.fill()
    c.lineWidth = 0.012
    c.strokeStyle = INK
    c.stroke()
    oval(c, -0.015, 0.022, 0.009, 0.014, 'white')
  } else if (mood === 'proud') {
    for (let i = 0; i < 2; i++) {
      const r = 0.05 + 0.021 * Math.sin(t * 9 + i * 3)
      c.beginPath()
      c.moveTo(0, -r * 1.25)
      for (let k = 0; k < 4; k++) {
        c.quadraticCurveTo(0, 0, r, 0)
        c.rotate(Math.PI / 2)
      }
      c.fillStyle = GOLD
      c.fill()
      c.lineWidth = 0.012
      c.strokeStyle = INK
      c.stroke()
      c.translate(0.093, 0.094)
    }
  } else if (mood === 'surprise') {
    for (let i = 0; i < 3; i++) {
      curve(c, 0, -0.046, 0, -0.066, -0.004, i === 1 ? -0.139 : -0.101, 0.025, i === 1 ? RED : INK)
      c.rotate(0.6)
    }
  } else if (mood === 'angry') {
    c.rotate(0.12 * Math.sin(t * 19))
    for (let k = 0; k < 4; k++) {
      curve(c, 0.018, -0.03, 0.069, -0.021, 0.057, -0.072, 0.019, RED, 0.017)
      c.rotate(Math.PI / 2)
    }
  }
}
