import type { Actor } from '../engine/actor'
import type { Mood } from '../engine/types'
import { floor, leadIn, poseAt, type Take } from './rehearsal'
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
  smooth,
  clamp,
  TAU,
} from './paper'

const yellow = '#ffdf67'
const coral = '#ff6056'
const dark = '#a52b49'
function curtain(c: C, open: number) {
  for (const side of [0, 1]) {
    c.save()
    if (side) {
      c.translate(480, 0)
      c.scale(-1, 1)
    }
    c.translate(-226 * open, 0)
    path(
      c,
      'M-20 -20L246 -20 Q263 117 241 232 Q229 338 254 474 Q213 496 180 469 Q142 497 108 467 Q71 495 33 465 Q9 493 -20 462Z',
      coral,
      4
    )
    for (let i = 0; i < 4; i++) {
      const x = 22 + i * 66
      path(
        c,
        `M${x} 0 q25 172 2 229 q-14 86 10 234 q-19 -4 -30 7 q-13 -150 -2 -241 q14 -118 -6 -229`,
        dark,
        0
      )
      curve(c, x, 20, x + 21, 142, x, 230, 3)
      curve(c, x, 231, x - 10, 304, x + 7, 413, 3)
      curve(c, x + 26, 82, x + 37, 166, x + 21, 223, 7, '#ff9885')
    }
    c.restore()
  }
}
function set(c: C, x: number, time: number) {
  grid(c, '#ffc5cc', '#f2a8b6')
  for (let i = 0; i < 6; i++) {
    const y = 116 + ((i * 133) % 147)
    const dx = 60 + i * 71
    curve(c, dx, 10, dx - 6, 56, dx, y, 2, '#c56b87')
    star(c, dx, y, 13 + (i % 2) * 4, yellow, Math.sin(time * 2 + i) * 0.24, 2.5)
  }
  path(c, 'M0 362Q266 350 480 362L490 490H-20Z', '#fbab64', 3)
  for (let j = -4; j <= 4; j++)
    curve(c, 240 + j * 56, 360, 240 + j * 67, 401, 240 + j * 86, 450, 2, '#cc754d')
  path(c, 'M0 391 Q261 384 480 391 M0 423 Q205 417 480 423', '', 2, '#cc754d')
  path(c, 'M-5 444 Q256 435 487 444L487 487H-10Z', dark)
  for (let i = 0; i < 12; i++) {
    oval(c, 20 + i * 40, 462, 10, 10, i % 2 ? paper : yellow, 0, 2.5)
    oval(c, 16 + i * 40, 459, 3, 3, 'white')
  }
  const source = 240 + 0.54 * (x - 240)
  const beam = c.createLinearGradient(0, 50, 0, 420)
  beam.addColorStop(0, '#fff9ca4d')
  beam.addColorStop(1, '#fffbeec4')
  c.fillStyle = beam
  c.beginPath()
  c.moveTo(source - 38, 0)
  c.lineTo(x - 131, floor)
  c.lineTo(x + 131, floor)
  c.lineTo(source + 38, 0)
  c.fill()
  oval(c, x, floor, 131, 30, '#fffdce')
  for (let i = 0; i < 10; i++) {
    glitter(
      c,
      x + Math.cos(i * 25) * 106,
      135 + ((i * 83 + time * 32) % 238),
      4 + Math.sin(time * 3.7 + i) * 2,
      paper
    )
  }
}
function marquee(c: C, caption: string, t: number) {
  path(c, 'M-7 -10 H495 V45 Q423 104 355 48Q289 112 240 48Q174 108 102 48Q46 92 -7 50Z', dark)
  path(c, 'M-7 -10 H495 V30 Q423 90 355 34Q289 98 240 34Q174 94 102 34Q46 78 -7 34Z', RED)
  for (let i = 0; i < 11; i++) {
    const x = 11 + i * 45.5
    oval(c, x, 12, 4.4, 4.4, i % 3 === Math.floor(5 * t) % 3 ? paper : yellow, 0, 1.8)
  }
  box(c, 69, 27, 342, 65, 13, INK, 3)
  box(c, 68, 21, 342, 65, 13, yellow, 3.2)
  box(c, 77, 30, 324, 47, 8, paper, 2.4)
  for (const x of [90, 388]) oval(c, x, 54, 4.1, 4.1, coral, 0, 2)
  label(c, caption || 'DoodleShift', 240, 54, 31, 274, INK, caption ? 900 : 700)
}
export function perform(c: C, a: Actor, p: ReturnType<typeof poseAt>, time: number, big: boolean) {
  const { x, y, act, dx, dy, wave, land, age } = p
  const lifted = floor - y
  const size = big ? Math.min(220, 218 / a.height) : Math.min(136, 128 / a.height)
  const m: Mood =
    act === 1
      ? 'happy'
      : act === 2
        ? 'surprise'
        : act === 3
          ? 'sleep'
          : Math.abs(dx) > 675
            ? 'panic'
            : lifted > 65
              ? 'proud'
              : Math.abs(dx) > 120
                ? 'strain'
                : big
                  ? 'happy'
                  : 'curious'
  const squash = 0.19 * land - 0.073 * clamp(Math.abs(dy) / 550)
  const tilt = clamp(dx * 0.00041, -0.28, 0.28)
  const side = x > 240 ? -1 : 1
  oval(c, x, floor + 2, size * (0.42 - (0.18 * lifted) / 153), size * 0.058, '#64341643')
  a.paint(c, {
    x,
    y: floor,
    lift: lifted,
    time,
    mood: m,
    size,
    tilt,
    squash,
    wave,
    stride: x / (size * 1.1),
    speed: clamp(dx / size, -3, 3),
    gaze: [clamp(dx / 320, -1, 1), clamp(dy / 650, -1, 1)],
    noShadow: true,
  })
  const top = Math.max(116, y - size * a.height)
  if (act === 1) {
    for (let i = 0; i < 3; i++) {
      const u = (age * 1.55 + i / 3) % 1
      glitter(
        c,
        x + side * size * (0.65 + u * 0.21),
        top + 9 + 42 * i - 48 * u,
        Math.sin(u * Math.PI) * 14,
        yellow,
        0.18
      )
    }
  } else if (act === 2) {
    for (let i = 0; i < 7; i++) {
      const theta = (i * TAU) / 7 + age * 0.55
      const h = size * (0.68 + 0.19 * Math.sin(age * 7 + i))
      const dx = Math.cos(theta),
        dy = Math.sin(theta)
      if (dy < 0.65)
        curve(
          c,
          x + dx * h,
          top + size * 0.5 + dy * h,
          x + dx * (h + 6),
          top + size * 0.5 + dy * (h + 6),
          x + dx * (h + 17),
          top + size * 0.5 + dy * (h + 17),
          4,
          INK
        )
    }
  }
}
export function act(
  c: C,
  a: Actor,
  take: Take,
  t: number,
  caption: string,
  mode: 'cover' | 'movie' | 'ready' | 'live'
) {
  const playback = mode === 'movie',
    big = mode === 'cover'
  const p = poseAt(take, playback ? t - leadIn : t)
  if (big) {
    p.wave = 0.42 + 0.26 * Math.sin(t * 3)
    p.age = t
  }
  set(c, p.x, t)
  curtain(c, 1)
  perform(c, a, p, t, big)
  if (mode === 'ready') {
    for (const mirror of [0, 1]) {
      c.save()
      c.translate(mirror ? 480 : 0, 0)
      c.scale(mirror ? -1 : 1, 1)
      const u = 140 + 6 * Math.sin(3 * t)
      curve(c, u, 328, u - 29, 330, u - 58, 302, 4)
      path(c, `M${u - 54} 323l-5 -21l22 2`, '', 4)
      c.restore()
    }
  }
  if (playback) {
    const open = Math.min(smooth(t / leadIn), smooth((6 - t) / 0.38))
    if (open < 1) curtain(c, open)
  }
  marquee(c, caption, t)
}
