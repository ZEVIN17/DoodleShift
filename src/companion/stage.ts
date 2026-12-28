import { type Actor } from '../engine/actor'
import { INK, RED, BLUE, type Point, type Mood } from '../engine/types'
import { ease, clamp, mix } from '../engine/surface'
type C = CanvasRenderingContext2D

const ivory = '#fffef7',
  banana = '#ffdb5f',
  sky = '#a9bdff'
function brush(c: C) {
  function draw(path: Path2D, fill: string, width: number, ink: string) {
    if (fill) {
      c.fillStyle = fill
      c.fill(path)
    }
    if (width) {
      c.strokeStyle = ink
      c.lineWidth = width
      c.stroke(path)
    }
  }
  return {
    path(d: string, fill = '', width = 4.1, ink = INK) {
      draw(new Path2D(d), fill, width, ink)
    },
    oval(x: number, y: number, rx: number, ry: number, fill: string, width = 0, ink = INK, angle = 0) {
      const p = new Path2D()
      p.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2)
      draw(p, fill, width, ink)
    },
    rect(x: number, y: number, w: number, h: number, r: number, fill: string, width = 0, ink = INK) {
      const p = new Path2D()
      p.roundRect(x, y, w, h, r)
      draw(p, fill, width, ink)
    },
  }
}
function shine(c: C, x: number, y: number, size: number, color = banana) {
  c.save()
  c.translate(x, y)
  c.scale(size / 16, size / 16)
  brush(c).path('M0 -19 Q2 -2 15 -1 Q3 1 0 19 Q-2 1 -15 0 Q-2 -2 0 -19Z', color, 2.9)
  c.restore()
}

// A coworker has a particular style. The same ink and number of finished
// sessions reproduce the same picture. No photo or user activity is sampled.
export function sitter(actor: Actor, turn: number) {
  const n = (actor.seed + 7 + turn * 3) % 8
  return {
    kind: n,
    color: [BLUE, '#e44d43', '#008660', '#8657d1'][(turn + Math.floor(actor.seed / 7)) % 4],
    detail: ((actor.seed >>> 7) + 2 * turn + Math.floor(turn / 8)) % 4,
  }
}
const shapes = [
  ['M-57 47 L-59 -12 C-88 -38 -52 -67 -5 -65 C45 -69 83 -48 58 -15 L56 48 Q0 64 -57 47Z', '#eaa75d'],
  ['M-59 31 C-83 -8 -45 -62 -5 -56 Q59 -62 63 4 Q68 60 0 59 Q-50 62 -59 31Z', '#f6c976'],
  ['M-59 44 Q-67 4 -60 -57 Q-3 -66 58 -54 L54 19 Q52 59 -5 57 Q-47 63 -59 44Z', '#92d5c4'],
  ['M-57 21 C-86 -42 -12 -90 23 -53 Q77 -76 64 -10 Q83 46 35 52 L-1 61 Q-56 71 -57 21Z', '#ff806f'],
  [
    'M-68 20 Q-70 -5 -33 -34 Q-12 -49 1 -68 Q12 -46 33 -42 C99 -17 64 63 1 59 Q-58 63 -68 20Z',
    '#fff0c3',
  ],
  [
    'M-35 57 C-88 45 -59 -8 -56 -30 L-45 -63 L-14 -45 L15 -43 L50 -61 L54 -26 Q83 3 53 40 Q29 62 -35 57Z',
    '#ffce8a',
  ],
  [
    'M-65 20 Q-76 -1 -53 -21 Q-63 -61 -26 -55 Q2 -83 27 -49 Q68 -60 58 -22 Q89 -11 61 23 Q57 53 32 49 Q0 66 -34 53 Q-69 43 -65 20Z',
    '#badd8b',
  ],
  [
    'M-65 17 Q-70 -51 0 -60 Q69 -55 63 21 L69 47 L44 38 L22 54 L-6 42 L-29 55 L-46 43 L-69 52Z',
    '#efdafa',
  ],
]
export function portrait(c: C, actor: Actor, turn: number) {
  const { kind, color, detail } = sitter(actor, turn)
  const { path, oval, rect } = brush(c)
  c.save()
  c.lineJoin = c.lineCap = 'round'
  c.rotate(((actor.seed % 7) - 3) * 0.014)
  const [body, shade] = shapes[kind]
  // Headphones, with the band behind the sitter.
  path('M-69 8 C-73 -104 61 -109 70 2', '', 15)
  path('M-69 8 C-73 -104 61 -109 70 2', '', 7, color)
  path(body, shade, 4.8)
  if (kind === 0) {
    path(
      'M-49 48 L-49 -18 C-79 -44 -30 -57 -5 -55 C39 -57 66 -40 49 -21 L47 46 Z',
      '#fff0cb',
      2,
      '#bc7c39'
    )
    path('M-43 -34 l5 -1 m49 -8 l5 1 M-17 -47 l2 1', '', 3, '#d8a76b')
  } else if (kind === 2) {
    oval(0, -53, 60, 10, '#fff7e3', 4)
    oval(2, -50, 49, 6, '#865739')
    path('M-13 -62 Q-25 -70 -14 -79 M10 -60 Q-2 -69 9 -75', '', 4, '#756c63')
  } else if (kind === 3) {
    path('M-7 -53 Q-26 -83 -45 -69 Q-31 -51 -7 -53 Q3 -76 27 -71 Q31 -53 -7 -53', '#4ac786')
  } else if (kind === 4) path('M-18 -45 Q0 -36 1 -56 M21 -38 Q-3 -37 1 -56')
  else if (kind === 5)
    path('M-11 -43 L-7 -29 M2 -40 L5 -29 M14 -40 L14 -33 M-45 11 l-25 -3 M44 13 l23 -9')
  else if (kind === 1) path('M-16 -56 L-25 -69 M-7 -55 L2 -65 M-13 -58 L-13 -72', '', 4)
  else if (kind === 6) oval(0, -1, 47, 46, '#ffe6a6', 3.5)
  else path('M-19 -48 Q-9 -52 -3 -48', '', 3.5, 'white')
  const face = (detail + kind) % 4
  for (const s of [-1, 1]) {
    c.save()
    c.translate(s * 65, 0)
    c.rotate(s * -0.14)
    rect(-12, -19, 25, 43, 10, color, 4.6)
    path('M-5 -9 q-2 8 0 16', '', 3, '#ffffffc9')
    c.restore()
    oval(34 * s, 12, 9, 5.5, '#ff8679', 0, INK, 0.1 * s)
    c.save()
    c.translate(21 * s, 0)
    if (face === 1 || face === 3) oval(0, -1, 15.3, 15.6, '#ffffffab', 3.1)
    if (face === 2) path('M-8 3 Q1 -5 7 2', '', 4)
    else {
      oval(-1, 1, 4.3, 7, INK)
      oval(-2, -1, 1.2, 1.5, ivory)
      if (face !== 1) path(s < 0 ? 'M-8 -20 L6 -16' : 'M-6 -15 L7 -20', '', 4)
    }
    c.restore()
  }
  if (face === 1 || face === 3) path('M-5 -1 Q0 -5 5 0', '', 3.3)
  if (actor.temper === 'grumpy') path('M-7 15 L6 14')
  else if (actor.temper === 'nervous') oval(0, 16, 4.8, 5.3, ivory, 3)
  else path('M-7 13 Q-1 23 7 13', '', 3.6)
  // Out-of-register highlighter strokes behind the laptop.
  oval(0, 78, 92, 7, '#2a242518')
  path('M-63 69 L-77 32 Q-79 25 -69 25 L24 27 Q29 26 31 33 L42 69 Z', sky, 4.4)
  path('M-61 69 L74 68 Q81 70 72 77 L-58 77 Q-64 77 -61 69Z', '#d7e3ff', 4)
  path('M-19 44 C-25 35 -37 42 -16 56 C-1 43 -13 36 -19 44', '#ff6458', 2.3)
  path('M38 53 Q45 45 60 44 C82 43 72 65 61 65 L42 65Z', ivory, 3.7)
  path('M50 56 l0 6 M59 55 l-1 7', '', 2.7)
  path('M-88 -26 l-8 -3 M-81 -41 l-8 -8 M81 36 l7 -9 M86 47 l9 -4', '', 3.8)
  c.restore()
}

function pencil(c: C, x: number, y: number, angle: number) {
  c.save()
  c.translate(x, y)
  c.rotate(angle)
  const { path, rect } = brush(c)
  rect(-74, -11, 102, 22, 5, '#ffcc3b', 4)
  rect(-75, -11, 20, 22, 4, '#ff7975', 3)
  rect(-59, -12, 10, 24, 2, '#d9e4ff', 2.8)
  path('M-46 -3 H23 M-43 4 H22', '', 2.4, '#ae7625')
  path('M25 -11 L51 0 L25 11 Q20 7 25 4 Q18 0 25 -4 Q20 -8 25 -11Z', '#ffe9c1', 3.6)
  path('M42 -4 L52 0 L42 4Z', INK, 3)
  c.restore()
}
export function sketch(
  c: C,
  actor: Actor,
  time: number,
  progress: number,
  reveal: number,
  turn: number,
  zh: boolean
) {
  const { path, oval, rect } = brush(c)
  const size = Math.min(177, 181 / actor.height),
    live = progress > 0 && reveal === 0
  const speed = { eager: 1, grumpy: 0.84, dreamy: 0.65, nervous: 1.27 }[actor.temper]
  const t = time * speed,
    wave = Math.sin(t * 14),
    beat = t % 6.7,
    pause = beat > 4.9
  const rest = ease((beat - 4.68) / 0.38) * (1 - ease((beat - 6.26) / 0.44))
  const scratch = live ? 1 - rest : 0
  const open = ease(reveal),
    done = reveal >= 0.5
  const grab: Point = live
    ? [
        282 + scratch * wave * 7 - 13 * rest,
        157 + scratch * 18 * Math.sin(3.1 * t) + scratch * 7 * Math.cos(t * 17) - 41 * rest,
      ]
    : [250 + 17 * Math.sin(time * 2), 153 + 12 * Math.cos(time * 2.3)]
  const peel = Math.sin(reveal * Math.PI)
  const stride = progress === 0 ? 0 : Math.sin(Math.PI * clamp((reveal - 0.47) * 2.1))
  c.save()
  c.lineJoin = c.lineCap = 'round'
  path('M36 260 Q297 254 566 260 M93 269 L43 270 M497 269 L553 269', '', 3.1)
  oval(425, 261, 128, 8, '#241c1326')
  // Wooden easel and tiny paint stains.
  path('M342 220 L331 260 H349 L363 220 M493 222 L507 260 H524 L512 217', '#dfa459', 4)
  path('M314 233 L539 233 Q553 240 540 247 L312 247 Q302 239 314 233Z', '#fec379', 4)
  path('M328 240 L351 240', '', 4, BLUE)
  const timed = scratch
  const mood: Mood = done
    ? 'proud'
    : reveal > 0
      ? 'surprise'
      : pause && live
        ? actor.temper === 'grumpy'
          ? 'deadpan'
          : 'curious'
        : live
          ? 'happy'
          : 'curious'
  if (live) pencil(c, grab[0], grab[1], mix(0.36 + wave * 0.125, -1.18, rest))
  actor.paint(c, {
    x: 155 + 13 * timed - 18 * open,
    y: 259,
    size,
    time,
    mood,
    lift: stride * 28,
    squash: 0.04 * wave * scratch + 0.11 * peel - 0.11 * stride,
    tilt: live ? 0.07 + 0.031 * wave * scratch : done ? -0.064 : 0.018,
    gaze: done ? [0, 0] : pause ? [0.06, -0.2] : [0.99, live ? 0.04 + wave * 0.21 : 0.27],
    rightGrip: live ? grab : undefined,
    wave: done ? 0.49 + 0.06 * Math.sin(time * 3) : 0,
  })
  if (live && pause) {
    path('M88 39 L84 24 M71 51 L54 43 M105 37 L112 24', '', 4.5)
  }
  if (live && !pause) {
    path(`M292 ${grab[1] + 25}l6 8M285 ${grab[1] + 29}l3 8`, '', 3)
    if (progress > 0.66) shine(c, 83, 51 + wave * 4, 12)
  }
  c.save()
  c.translate(426, 137 - 3 * peel)
  c.rotate(mix(-0.03, 0.051, open) + wave * 0.005 * scratch + peel * 0.079)
  c.scale(Math.max(0.024, Math.abs(Math.cos(Math.PI * open))) * (1 + peel * 0.16), 1 + peel * 0.016)
  rect(-111, -103, 227, 211, 10, '#252330', 4.6)
  rect(-114, -108, 224, 211, 9, done ? ivory : banana, 4.4)
  if (done) {
    c.save()
    c.scale(1.05, 1.05)
    portrait(c, actor, turn)
    c.restore()
    shine(c, 80, -68, 14)
  } else {
    path('M-97 -86 L93 -85 L92 83 L-95 81Z', '', 2, '#d1a037')
    c.save()
    c.rotate(0.1 + 0.038 * wave * scratch)
    oval(0, 0, 58, 56, ivory, 4.4)
    path('M-22 -16 C-20 -47 30 -40 20 -14 Q17 -7 7 -2 Q-2 2 -2 10', '', 12)
    oval(-2, 30, 7.6, 7.5, INK)
    c.restore()
    shine(c, -67, 46, 12, ivory)
    shine(c, 66, -42, 16, ivory)
    path('M74 47 C60 22 39 46 69 65 C97 57 96 30 74 47Z', RED, 3)
  }
  rect(-28, -117, 56, 22, 5, '#99aeff', 4)
  path('M-15 -110 Q-17 -128 -1 -127 Q14 -126 13 -110', '', 4.4)
  c.restore()
  if (done) {
    for (const [x, y, z] of [
      [57, 59, 18],
      [77, 35, 9],
      [279, 56, 13],
      [568, 64, 13],
    ]) {
      shine(c, x, y, z * (0.94 + 0.13 * Math.sin(x + time * 3)))
    }
    path('M551 120 l18 -8 M552 135 l20 2 M551 150 l13 9', '', 4)
  }
  c.restore()
}
