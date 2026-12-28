import type { Actor } from '../engine/actor'
import type { Mood, Point } from '../engine/types'
import {
  type C,
  INK,
  RED,
  GOLD,
  BLUE,
  paper,
  oval,
  curve,
  box,
  grid,
  path,
  label,
  sign,
  glitter,
  mix,
  smooth,
  clamp,
} from './paper'

function wave(c: C, y: number, amp: number, t: number, fill: string, line: string) {
  c.beginPath()
  for (let x = -5; x <= 490; x += 5) {
    const h = y + amp * (Math.sin(t * 2.1 + x / 47) + 0.55 * Math.sin(x / 19 - t * 2.4))
    if (x < 0) c.moveTo(x, h)
    else c.lineTo(x, h)
  }
  c.lineTo(490, 500)
  c.lineTo(-5, 500)
  c.closePath()
  c.fillStyle = fill
  c.fill()
  c.strokeStyle = line
  c.lineWidth = 3
  c.stroke()
}
function minnow(
  c: C,
  x: number,
  y: number,
  scale: number,
  angle: number,
  color: string,
  t: number,
  guest = false
) {
  c.save()
  c.translate(x, y)
  c.rotate(angle)
  c.scale(scale, Math.abs(scale))
  const line = guest ? 3 : 4
  c.save()
  c.translate(25, 0)
  c.rotate(0.24 * Math.sin(10 * t))
  c.scale(1 + 0.14 * Math.sin(t * 9), 1)
  path(c, 'M-8 0 L29 -21 L25 0 L31 22Z', color, line)
  path(c, 'M0 0 25 0', '', 2.2)
  c.restore()
  path(c, 'M-12 -12 L7 -31 L14 -9', color, line)
  path(c, 'M-42 0 Q-36 -18 -15 -21 L9 -19 L34 0 L6 20 L-17 22 Q-37 15 -42 0Z', color, line)
  path(c, 'M6 -18 L31 0 L5 18 -8 1Z', '#ffffff68', 0)
  path(c, 'M7 -18 L-7 1 L6 18 M-6 0 L9 4 L8 12Z', '', 1.8)
  path(c, 'M-41 0 L-33 2', '', 2.5)
  oval(c, -22, -5, 7, 7, 'white', 0, 2.4)
  oval(c, -24, -6, 3.8, 4, INK)
  oval(c, -17, 7, 6, 3, RED)
  c.restore()
}
function drops(c: C, x: number, y: number, t: number, n: number) {
  if (t < 0 || t > 1) return
  for (let i = 0; i < n; i++) {
    const f = (i % 2 ? 1 : -1) * (0.3 + (i % 4) * 0.24)
    oval(
      c,
      x + f * t * 90,
      y - 4 * t * (1 - t) * (32 + ((i * 17) % 39)),
      4 * (1 - t) + 1,
      9 * (1 - t) + 1,
      i % 3 ? 'white' : '#32a7ec',
      f * 0.72
    )
  }
}

function skiff(c: C, x: number, y: number, angle: number, t: number, front: boolean) {
  c.save()
  c.translate(x, y)
  c.rotate(angle)
  if (!front) {
    path(c, 'M-94 -17L-94 -113', '', 4)
    path(c, 'M-94 -110 L-124 -97 L-94 -84Z', RED, 3)
    oval(c, -94, -112, 4, 4, GOLD, 0, 2)
    path(c, 'M-119 -27 L-90 -16 L86 -16 L116 -32 L79 18 L-74 17Z', '#f29539', 4)
    curve(c, -95, -10, -3, -17, 102, -14, 3)
  } else {
    path(c, 'M-120 -25 Q-5 -7 119 -30 L92 28 Q56 48 -78 37Z', '#ffcf4f', 4)
    path(c, 'M-117 -14 Q-12 2 112 -16 L104 -1 Q-1 13 -104 0Z', RED, 2.4)
    path(c, 'M-104 3 L-96 16 M64 16 L85 13 M-76 20 L-34 20', '', 3)
    c.save()
    c.translate(29, 10)
    c.rotate(0.15 * Math.sin(t * 4))
    oval(c, 0, 0, 22, 22, 'white', 0, 3)
    for (let i = 0; i < 4; i++) {
      c.rotate(Math.PI / 2)
      path(c, 'M-7 -20Q1 -23 7 -20L3 -9H-4Z', RED, 0)
    }
    oval(c, 0, 0, 9.5, 9.5, '#db8838', 0, 3)
    c.restore()
  }
  c.restore()
}

export function pond(c: C, a: Actor, t: number, answer = '', cn = false, stamp = '', mini = false) {
  c.save()
  grid(c, '#ceeffe', '#addff477')
  // Cut-paper clouds and a low, tilted sun.
  const float = Math.sin(t * 2.6)
  c.save()
  const peek = answer ? smooth((t - 2.78) / 0.56) : 0
  c.translate(415 + peek * 9, 67 + float * 1.6 + peek * 101)
  for (let i = 0; i < 9; i++) {
    c.rotate((Math.PI * 2) / 9)
    curve(c, 0, -38, 1, -42, 0, -46, 4, INK)
  }
  oval(c, 0, 0, 28, 28, '#ffda4c', 0, 3)
  oval(c, -8, -3, 2.6, 4)
  oval(c, 8, -3, 2.6, 4)
  if (peek > 0.35) oval(c, 0, 7, 3.6, 5.2)
  else curve(c, -5, 5, 0, 10, 5, 5, 2.2)
  c.restore()
  for (const [x, y, s] of [
    [64, 61, 1],
    [359, 111, 0.76],
    [458, 241, 0.7],
    [-9, 178, 0.72],
  ]) {
    c.save()
    c.translate(x + 6 * Math.sin(t * 0.64 + y), y)
    c.scale(s, s)
    path(
      c,
      'M-50 5 Q-54 -13 -31 -12 C-18 -50 19 -34 20 -12 Q39 -22 45 -7 Q60 -5 56 7 Q3 11 -50 5Z',
      paper,
      2.5
    )
    c.restore()
  }
  path(c, 'M-7 269Q34 215 78 260 Q163 207 216 297 L244 333H-7Z', '#79d6b0', 3)
  path(c, 'M354 316Q394 256 425 273 Q449 244 489 264 L489 324Z', '#84cfb3', 3)
  for (let i = 0; i < 2; i++) {
    c.save()
    c.translate(195 + 34 * i + 9 * float, 54 - i * 15)
    path(c, 'M-11 -4Q-3 -5 0 3 Q4 -5 12 -4', '', 2.8)
    c.restore()
  }
  wave(c, 290, 4.5, t, '#89e0ea', '#3c97b3')
  const fishing = !!answer || mini
  const cast = fishing && !mini ? smooth(t / 0.52) - smooth((t - 0.53) / 0.49) : 0
  const bite = mini ? 0 : fishing ? smooth((t - 1.85) / 0.38) - smooth((t - 2.63) / 0.54) : 0
  const caught = mini ? 1 : fishing ? smooth((t - 2.7) / 0.68) : 0
  const spring = caught * (1 - caught) * 4
  const turn = 0.039 * float + 0.13 * bite - 0.075 * cast - 0.14 * spring
  const x = 134 + 4 * Math.sin(t * 1.52) + 16 * bite
  const y = 301 + 4 * float + 5 * bite - 10 * spring
  skiff(c, x, y, turn, t, false)
  const size = Math.min(112, 117 / a.height)
  const lift = 16 * spring
  const foot = y - 16
  const arm: Point = [
    x + size * (0.5 - 0.15 * cast),
    foot - size * (0.53 + 0.25 * cast) + 9 * bite - 5 * spring,
  ]
  const tip: Point = [
    arm[0] + 163 - 119 * cast + 21 * bite - 13 * caught,
    arm[1] - 106 + 68 * bite + 10 * cast + 21 * caught - 11 * spring,
  ]
  const mood: Mood =
    bite > 0.22
      ? a.temper === 'grumpy'
        ? 'angry'
        : 'strain'
      : spring > 0.2
        ? 'surprise'
        : caught > 0.95
          ? 'proud'
          : cast > 0.17
            ? 'happy'
            : a.temper === 'dreamy'
              ? 'sleep'
              : 'curious'
  const ax = arm[0],
    ay = arm[1],
    tx = tip[0],
    ty = tip[1]
  const bend = 48 + bite * 62
  curve(c, ax, ay, ax + 56, ty - bend, tx, ty, 8)
  curve(c, ax, ay, ax + 56, ty - bend, tx, ty, 3.6, '#eb9145')
  curve(c, ax - 12, ay + 17, ax, ay, ax + 8, ay - 12, 9)
  oval(c, ax + 8, ay + 5, 10, 10, RED, 0, 3)
  oval(c, ax + 8, ay + 5, 3, 3, INK)
  const wind = Math.sin(t * 3.1)
  const fx = tx + 15 + 12 * wind + 13 * bite
  const fy = mini
    ? 196 + 5 * wind
    : mix(321 + float * 5 + 21 * bite, 193 + 5 * wind, caught) - 140 * cast - 71 * spring
  curve(c, tx, ty, tx + 7 + 4 * wind + 32 * cast, (ty + fy) / 2, fx, fy, 2.5)
  oval(c, tx, ty, 4, 4, RED, 0, 2)
  if (caught > 0.07) {
    const angle = 1.33 + 0.22 * Math.cos(t * 6) + 0.3 * spring,
      sc = 1.26 + spring * 0.17
    minnow(
      c,
      fx + Math.cos(angle) * 42 * sc,
      fy + Math.sin(angle) * 42 * sc,
      sc,
      angle,
      '#ffce46',
      t,
      true
    )
    for (let i = 0; i < 5; i++)
      glitter(
        c,
        fx + Math.cos(i * 4 + 0.1 * t) * 66,
        fy + 62 + Math.sin(i * 4 + 0.1 * t) * 65,
        5 + 3 * Math.sin(t * 7 + i),
        paper
      )
  }
  c.save()
  c.translate(fx, fy)
  c.rotate(0.22 * wind)
  path(c, 'M0 -16 V-6', '', 3.2)
  oval(c, 0, 0, 9, 12, 'white', 0, 2.7)
  path(c, 'M-8 0 Q-8 -11 0 -11 Q8 -10 8 0Z', RED, 0)
  c.restore()
  a.paint(c, {
    x,
    y: foot,
    size,
    time: t,
    mood,
    tilt: turn - 0.24 * cast + 0.13 * bite - 0.18 * spring,
    squash: bite * 0.15 - 0.13 * spring,
    lift,
    rightGrip: arm,
    gaze: [1, 0.53 - caught * 0.95],
    noShadow: true,
  })
  skiff(c, x, y, turn, t, true)
  wave(c, 336, 6, t + 1, '#42bdda', '#2489ad')
  wave(c, 365, 9, t, '#5bcfe3', '#a8f1f3')
  for (let i = 0; i < 16; i++) {
    const xx = 15 + ((i * 179) % 450) + 5 * Math.sin(i + t * 3),
      yy = 354 + ((i * 27) % 120)
    curve(c, xx - 6, yy, xx, yy + float * 3, xx + 10, yy, 2.9, '#c7f5f6')
  }
  for (const [i, n] of [0, 1, 2].entries()) {
    const scale = [0.74, -0.52, 0.64][i]
    minnow(
      c,
      87 + 136 * i + Math.sin(t * 1.45 + n) * 37,
      400 + (i % 2) * 27 + 10 * Math.cos(i + t * 1.96),
      scale,
      0.1 * Math.sin(t * 5 + i),
      ['#ff957c', '#fdf4bb', '#f2a9d9'][i],
      t + i
    )
  }
  if (fishing && !mini) {
    drops(c, fx, 321, (t - 0.91) / 0.52, 8)
    drops(c, 382, 328, (t - 2.78) / 0.68, 11)
  }
  if (answer && t > 3.17) {
    c.save()
    c.translate(240, 69)
    c.rotate(-0.026)
    const z =
      (1 + 0.12 * Math.sin((t - 3.17) * 18) * Math.exp(-6 * (t - 3.17))) * smooth((t - 3.17) * 5)
    c.scale(z, z)
    box(c, -181, -51, 366, 102, 19, INK)
    box(c, -184, -56, 366, 102, 19, paper, 3.6)
    path(c, 'M103 45 L123 64 L124 45', paper, 3)
    sign(c, answer, -1, -4, 333, 36)
    c.restore()
  }
  if (stamp) {
    box(c, 68, 438, 344, 33, 17, paper, 2.7)
    label(c, stamp + (cn ? ' 钓到的答案' : ' · Catch of the day'), 240, 455, 17, 312)
  }
  c.restore()
}
