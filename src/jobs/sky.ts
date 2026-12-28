import type { Actor } from '../engine/actor'
import type { Point, Mood } from '../engine/types'
import { type Route, port, stormRadius, tower } from './flight'
import {
  type C,
  INK,
  RED,
  GOLD,
  paper,
  oval,
  curve,
  box,
  grid,
  path,
  label,
  glitter,
  star,
  mix,
  smooth,
  clamp,
  TAU,
} from './paper'

const light = '#ffe45c'
const mint = '#71ffed'
const purple = '#6965ca'

function sky(c: C, time: number, lit: number, success: boolean) {
  grid(c, '#262665', '#333371')
  const horizon = c.createLinearGradient(0, 110, 0, 470)
  horizon.addColorStop(0, '#5256ca00')
  horizon.addColorStop(0.62, '#7165de99')
  horizon.addColorStop(1, success ? '#ffaca8' : '#9087e5')
  c.fillStyle = horizon
  c.fillRect(0, 110, 480, 370)
  for (let i = 0; i < 43; i++) {
    const x = 10 + ((i * 289) % 460),
      y = 18 + ((i * i * 3517) % 369)
    const size = 2.7 + Math.cos(time * 3 + i)
    if (i % 3) oval(c, x, y, size * 0.45, size * 0.5, '#eceaff')
    else glitter(c, x, y, size + 1.5, i % 2 ? '#c2affb' : mint, 0.14)
  }
  // A crescent that wakes up with the first delivery.
  c.save()
  c.translate(55, 59 + 2 * Math.sin(time * 1.6))
  c.rotate(-0.25)
  path(c, 'M7 -36 C-16 -15 3 16 32 13 C14 54 -51 36 -36 -10 Q-28 -36 7 -36Z', '#fff6b4', 3)
  if (!lit) curve(c, -23, 4, -18, 8, -13, 4, 3)
  else oval(c, -17, 4, 2.6, 3.8)
  oval(c, -25, 12, 5, 3, '#ffc5a6')
  curve(c, -12, 14, -9, 19, -5, 14, 2)
  c.restore()
  for (let i = 0; i < 17; i++) {
    const h = 57 + ((i * i * 51) % 54)
    box(c, i * 31 - 18, 480 - h, 42, h + 8, 5, '#5c58a8', 0)
  }
  for (let i = 0; i < 9; i++) {
    c.save()
    c.translate(i * 58 - 25, 403 + 19 * Math.sin(i * 13.9))
    const color = ['#6a64bd', '#8e8ee5', '#4c49a1', '#d1839a'][i % 4]
    if (i % 3 === 0) {
      path(c, 'M19 0L19 -19 M13 -14L25 -20 M12 -20L24 -13', '', 2.7)
    } else if (i % 3 === 1) {
      path(c, 'M-1 0 L29 -20 L61 0Z', '#ee707a', 3)
    }
    box(c, 0, 0, 60, 100, 3, color)
    if (i % 3 !== 1) box(c, -3, -3, 66, 8, 2, '#b7abed', 2.5)
    for (let j = 0; j < 6; j++) {
      const on = success || lit > ((i * 7 + j * 5) % 18) / 18
      const fill = on ? (j % 3 ? '#fff6b4' : '#ffc744') : '#393872'
      box(c, 9 + (j % 3) * 16, 13 + Math.floor(j / 3) * 26, 10, 16, 2, fill, 1.8)
    }
    c.restore()
  }
  c.save()
  c.translate(...tower)
  path(c, 'M-17 12 L-29 133 L30 133 L17 10Z', paper)
  path(c, 'M-19 33 L20 33 L22 59 L-22 59Z M-24 83 L25 83 L27 110 L-27 110Z', RED)
  path(c, 'M0 -38 L-1 -67 L22 -58 L0 -49Z', RED, 3)
  if (success) {
    path(c, 'M0 -2 L-421 -93 L-424 41Z', '#fff69640', 0)
    oval(c, 0, 0, 54, 54, '#ffeb822f')
  }
  box(c, -20, -17, 40, 36, 3, success ? light : paper)
  box(c, -28, 15, 56, 8, 2, RED, 2.6)
  path(c, 'M-28 -16 L0 -38 L28 -16Z', RED)
  oval(c, 0, 0, 12, 12, success ? paper : mint, 0, 2)
  if (!success) path(c, 'M-5 0L5 0 M0 -5L5 0L0 5', '', 3)
  c.restore()
}
function lamp(c: C, p: Point, t: number, scale: number, got = false) {
  c.save()
  c.translate(...p)
  c.scale(scale, scale)
  if (!got) {
    oval(c, 0, 0, 28, 28, '#ffdc6833')
    oval(c, 0, 0, 22, 22, '#ffee7433')
  }
  c.rotate(0.16 * Math.sin(t * 3 + p[0]))
  star(c, 0, 0, 20, got ? mint : light, 0, 2.8)
  if (got) path(c, 'M-7 2L-2 7L8 -4', '', 4)
  else {
    for (const x of [-5, 5]) oval(c, x, 1, 1.9, 3)
    curve(c, -3, 6, 0, 10, 3, 6, 1.8)
  }
  c.restore()
}
function storm(c: C, p: Point, t: number) {
  c.save()
  c.translate(...p)
  oval(c, 0, 0, stormRadius, stormRadius, '#ff6d8133')
  c.strokeStyle = '#ff9a9c'
  c.lineWidth = 2
  c.setLineDash([5, 6])
  c.stroke()
  c.setLineDash([])
  c.translate(0, 1.5 * Math.sin(t * 3))
  path(c, 'M1 5L-9 22L0 22L-3 35L13 15L4 15L9 5Z', light, 2.5)
  path(c, 'M-18 14C-37 14 -34 -13 -18 -12C-10 -36 19 -26 19 -10C36 -9 34 14 20 14Z', '#ff757c')
  path(c, 'M-14 -9L-5 -4 M14 -9L5 -4 M-4 8Q0 4 4 8', '', 3)
  for (const x of [-8, 8]) oval(c, x, -1, 2.4, 3)
  c.restore()
}

function plane(
  c: C,
  a: Actor,
  time: number,
  x: number,
  y: number,
  scale: number,
  bank: number,
  mood: Mood,
  left: boolean
) {
  c.save()
  c.translate(x, y)
  c.scale(left ? -scale : scale, scale)
  c.rotate(bank)
  const celebrating = mood === 'proud'
  const warm = c.createRadialGradient(-3, -29, 15, -3, -29, 50)
  warm.addColorStop(0, '#e1d9ff86')
  warm.addColorStop(1, '#e1d9ff00')
  c.fillStyle = warm
  c.fillRect(-53, -79, 100, 100)
  // Two folded wings sandwich the feet. With the wings banked, both grips
  // remain in the plane's coordinate system.
  path(c, 'M-46 -20L58 -7L-11 8Z', '#afc8ff', 3)
  a.paint(c, {
    x: -4,
    y: 2,
    time,
    size: Math.min(56, 67 / a.height),
    mood,
    noShadow: true,
    gaze: celebrating ? [0, 0] : [0.8, bank + 0.3],
    tilt: -0.5 * bank,
    rightGrip: celebrating ? undefined : [16, 1],
    wave: celebrating ? 0.95 : 0,
    leftGrip: [-23, 2],
    squash: 0.035 * Math.cos(time * 6) + (mood === 'panic' ? 0.14 : 0),
  })
  path(c, 'M-20 1 L58 -7 L-22 29 L-18 10Z', '#9facf3', 3)
  path(c, 'M-22 29L-8 12L56 -6Z', '#8790d2', 2)
  path(c, 'M-54 3L58 -7L-9 16Z', paper, 3)
  path(c, 'M-52 4L-27 1L-16 14Z', RED, 2)
  curve(c, -48, -6, -58, -6, -71, -4, 2.8, paper)
  curve(c, -42, 14, -55, 16, -59, 17, 2.4, mint)
  c.restore()
}
function parade(c: C, a: Actor, time: number, k: number, count: number) {
  const x = mix(420, 246, k),
    y = mix(288, 294, k) + Math.sin(3 * time) * 7
  for (let i = 0; i < count; i++) {
    const theta = -0.42 - (i * (Math.PI - 0.84)) / (count - 1) + Math.sin(time * 2) * 0.05
    const p: Point = [x + Math.cos(theta) * 173 * k, y - 29 - Math.sin(-theta) * 172 * k]
    lamp(c, p, time, k * 1.18)
    glitter(c, p[0] - 26, p[1] - 20, 6 * k, paper)
  }
  plane(c, a, time, x, y, 0.83 + k * 1.65, -0.06 + Math.sin(time * 2.5) * 0.06, 'proud', false)
}
export function cover(c: C, a: Actor, time: number) {
  sky(c, time, 1, true)
  parade(c, a, time, 1, 3)
}
function ink(c: C, r: Route, d: number, ready: boolean, t: number) {
  const n = r.track.length
  const [x, y] = r.track[n - 2]
  if (ready && n === 2) {
    const [lx, ly] = r.night.via[0] ?? r.night.lights[0]
    const vx = lx - port[0],
      vy = ly - port[1]
    const len = Math.hypot(vx, vy)
    c.save()
    c.translate(...port)
    c.rotate(Math.atan2(vy, vx))
    c.setLineDash([5, 11])
    c.lineDashOffset = -t * 25
    curve(c, 35, 15, len * 0.56, 25, len - 37, 7, 3, mint)
    c.setLineDash([])
    path(c, `M${len - 49} 3l13 4 -5 12`, '', 3, mint)
    c.restore()
    return
  }
  if (ready) {
    c.setLineDash([6, 11])
    curve(c, x, y, (x + tower[0]) / 2, (y + tower[1]) / 2, ...tower, 3, paper)
    c.setLineDash([])
  }
  c.beginPath()
  c.moveTo(...port)
  for (let i = 1; i < n && r.lengths[i - 1] < d; i++)
    c.lineTo(...(r.lengths[i] > d ? r.at(d) : r.track[i]))
  c.strokeStyle = '#14134288'
  c.lineWidth = 10
  c.stroke()
  c.strokeStyle = ready ? mint : light
  c.lineWidth = 5
  c.stroke()
  if (ready) {
    oval(c, x, y, 8, 8, paper, 0, 2)
    if (r.error === 'cloud' || r.error === 'fuel') {
      const [cx, cy] = r.at(r.end)
      oval(c, cx, cy, 13, 13, RED, 0, 2)
      curve(c, cx - 5, cy - 5, cx, cy, cx + 5, cy + 5, 3, paper)
      curve(c, cx + 5, cy - 5, cx, cy, cx - 5, cy + 5, 3, paper)
    }
  }
}
export const arrival = 3.56
export const travelled = (r: Route, seconds: number) => r.end * clamp((seconds - 0.3) / (arrival - 0.3))
export function nightFlight(
  c: C,
  a: Actor,
  r: Route,
  seconds: number | null,
  time: number,
  cn: boolean
) {
  const ready = seconds === null
  const d = ready ? 0 : travelled(r, seconds)
  const past = (seconds ?? 0) - arrival,
    won = !r.error && past >= 0
  const k = won ? smooth(past / 0.98) : 0
  const score = r.count(d)
  sky(c, time, score / r.pickups.length, won)
  c.save()
  c.globalAlpha = 1 - 0.84 * k
  ink(c, r, ready ? r.lengths[r.lengths.length - 2] : d, ready, time)
  c.restore()
  if (k < 1) {
    c.save()
    c.globalAlpha = 1 - k
    for (const cloud of r.night.storms) storm(c, cloud, time)
    r.night.lights.forEach((p, i) => {
      const delta = d - r.pickups[i]
      const scale = delta >= 0 ? 1 - smooth(delta / 65) : 1
      if (ready || delta < 0)
        lamp(
          c,
          p,
          time,
          1,
          ready && r.pickups[i] <= r.end && r.pickups[i] <= r.lengths[r.lengths.length - 2]
        )
      else if (scale > 0) {
        for (let j = 0; j < 8; j++) {
          const theta = (j * TAU) / 8
          glitter(
            c,
            p[0] + Math.cos(theta) * (1 - scale) * 48,
            p[1] + Math.sin(theta) * (1 - scale) * 48,
            9 * scale,
            light
          )
        }
      }
    })
    c.restore()
  }
  if (won) parade(c, a, time, k, score)
  else {
    let [x, y] = r.at(d)
    const from = r.at(d - 25),
      to = r.at(d + 25)
    const left = to[0] < from[0] - 1
    const bank = ready ? -0.065 : clamp((to[1] - from[1]) * 0.012, -0.47, 0.47)
    const failed = past >= 0 && !!r.error
    const banked = failed ? Math.sin(18 * past) * Math.max(0, 0.6 - past) : bank
    if (!ready)
      for (let j = 0; j < score; j++) {
        const [sx, sy] = r.at(d - 54 - j * 26)
        lamp(c, [sx, sy + Math.sin(7 * time + j) * 5], time, 0.57)
      }
    const b = ready ? 0.99 : clamp(Math.min(x / 54, (480 - x) / 54, y / 83), 0.55, 0.88)
    const where: Point = [
      clamp(x, 50 * b, 480 - 50 * b),
      Math.max(72 * b + 6, y) + Math.sin(time * 4) * 3,
    ]
    const mood: Mood = ready
      ? 'curious'
      : failed
        ? a.temper === 'grumpy'
          ? 'angry'
          : 'oops'
        : Math.abs(bank) > 0.39 && a.temper === 'nervous'
          ? 'panic'
          : d > 35
            ? 'happy'
            : 'strain'
    plane(c, a, time, ...where, b, banked, mood, left)
  }
  if (won && k > 0.15) {
    c.save()
    c.globalAlpha = k
    c.translate(237, 413 + 12 * (1 - k))
    c.rotate(-0.033)
    box(c, -143, -24, 286, 48, 10, light, 3)
    label(
      c,
      r.night.day
        ? r.night.title[0] + (cn ? ' · 用油 ' : ' · Fuel ') + Math.ceil(r.miles)
        : cn
          ? '今晚，全城亮灯！'
          : 'Lights on, little town!',
      0,
      0,
      26,
      262
    )
    c.restore()
  }
}
