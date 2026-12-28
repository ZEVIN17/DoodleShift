/** Two pencils. The studio and the timer use the very same actor. */
import { signature } from './signature'
import { Actor, paintInk } from '../src/engine/actor'
import { samples } from '../src/engine/samples'
import { drawCart, drawItem, type Item } from '../src/engine/props'
import { BLUE, GOLD, INK, RED, GREEN, type Pose } from '../src/engine/types'
import { cuts, url } from './timing.mjs'
import { chapter, featurePoster, props } from './scenes'
import { sketch } from '../src/companion/stage'
import { shoot } from './focus'
import {
  c,
  init,
  at,
  fade,
  shape,
  line,
  rect,
  SUNNY,
  type,
  note,
  desk,
  paper,
  grid,
  tape,
  shine,
  rays,
  burst,
  confetti,
  pencil,
  hand,
  clickRing,
  wakeButton,
  goodsButton,
  floor,
  mix,
  ease,
  slide,
  ramp,
  bump,
  pop,
  hit,
  clamp,
  noise,
  sin,
  PI,
  PAPER,
} from './paper'

type Film = keyof typeof cuts
const cast = samples.map(sample => new Actor(sample.drawing))
const [pip] = cast
const food: Item[] = ['toast', 'apple', 'cake']
const draw = (time: number, x: number, y: number, size: number, p: Partial<Pose> = {}) =>
  pip.paint(c, { x, y, size, time, ...p })
let W: number, H: number, vertical: boolean, zh: boolean, T: typeof cuts.trailer.mark
const X = (land: number, port: number) => (vertical ? port : land)

function trace(x: number, y: number, size: number, progress: number, exit: number, penScale = 1) {
  const b = pip.bounds
  const stroke = samples[0].drawing[0]
  const n = Math.floor((stroke.points.length - 1) * progress) + 1
  const points = stroke.points.slice(0, n)
  at(x, y, 0, size / b.size, () => {
    c.translate(-b.x, -b.y)
    paintInk(c, [{ ...stroke, points }])
  })
  const [tx, ty] = points[n - 1]
  if (exit < 1)
    pencil(
      x + ((tx - b.x) * size) / b.size + W * exit,
      y + ((ty - b.y) * size) / b.size - H * exit * X(1, 0.22),
      X(-0.89, -0.332) + 0.23 * sin(progress * 6.28) + 0.04 * sin(progress * 32) + 0.42 * exit,
      penScale
    )
}

function arrow(x: number, y: number, scale: number, angle: number, t: number, color = INK) {
  if (t <= 0) return
  at(x, y, angle, scale, () => {
    c.setLineDash([512 * clamp(t), 700])
    line('M0 0Q-12 93 96 131C186 168 205 55 146 69C90 80 162 213 311 169', 8, color)
    c.setLineDash([])
    fade(ramp(t, 0.86, 1), () => line('M260 143L318 166L278 213', 9, color))
  })
}

// Shot 1. The pencil and the feet share a baseline. No hidden replacement of
// the scribble between the outline and the rigged version.
function opening(t: number) {
  paper(W, H)
  const s = X(565, 605),
    x = X(985, 521),
    y = X(697, 1142)
  const bx = W / 2,
    by = X(875, 1364)
  const touch = t - T.wake
  const leave = slide(t, T.wake + 0.06, T.wake + X(0.47, 0.25))
  const progress = slide(t, X(-0.51, -0.206), T.ink)
  const wake = ramp(t, T.wake, T.wake + X(0.83, 0.38))
  const surprise = ramp(t, T.wake, T.hello)
  const hello = ramp(t, T.hello, T.shop)
  const lens = 1 + 0.055 * progress + 0.13 * slide(surprise, 0.2, 1) - 0.12 * slide(hello, 0.02, 0.35)
  const reframe = slide(surprise, 0, 0.66)
  const cx = mix(x, X(882, 533), reframe)
  const cy = mix(y, X(857, 1320), reframe)
  at(cx, cy, 0, lens, () => {
    const jump = bump(ramp(hello, 0.06, 0.38))
    const land = hit(t - mix(T.hello, T.shop, 0.38))
    const lean = bump(ramp(surprise, 0.64, 1))
    if (leave < 1)
      wakeButton(
        bx - x,
        by - y + 65 * leave,
        pop(t - T.ink + 0.21) * (1 - slide(touch, 0.039, X(0.217, 0.148))),
        bump(ramp(touch, -0.058, 0.12)),
        zh
      )
    if (t < T.wake) {
      // Start on the first stroke, before there is a complete silhouette.
      trace(0, 0, s, progress, slide(t, T.ink, T.ink + X(0.27, 0.16)), X(1, 0.92))
    } else {
      burst(0, -s * 0.55, s * 0.74, s * 0.63, touch - 0.12, GOLD, 13)
      draw(t, 0, 0, s, {
        wake,
        mood: hello > 0.34 ? 'happy' : surprise < 0.44 ? 'surprise' : 'curious',
        gaze: [
          0.8 - 1.7 * slide(surprise, 0.31, 0.52) + 1.76 * slide(surprise, 0.62, 0.92),
          0.7 - 0.98 * slide(surprise, 0.03, 0.5),
        ],
        squash: 0.15 * lean - 0.1 * jump + 0.25 * land,
        lift: s * 0.213 * jump,
        wave: slide(hello, 0.33, 1),
        tilt: 0.08 * lean - 0.087 * jump + 0.064 * land,
      })
    }
    if (hello > 0.32) {
      const a = pop(t - mix(T.hello, T.shop, 0.34), X(0.4, 0.22))
      const tx = X(475, 138),
        ty = X(-524, -780)
      at(tx, ty, -0.11, a, () => {
        shape(
          'M-117 -80Q-10 -154 120 -77Q202 -8 126 67Q73 119 -21 106L-93 155L-75 93Q-183 65 -151 -28Q-146 -52 -117 -80Z',
          'white',
          7
        )
        type(zh ? '嗨！' : 'Hi!', zh ? 18 : 0, -4, zh ? 111 : 126, INK)
      })
      shine(X(-444, -284), X(-434, -614), 43 * a, 0.23)
      shine(X(-509, -351), X(-341, -512), 27 * a, -0.1)
    }
  })
  fade(1 - slide(touch, 0.04, X(0.36, 0.16)), () => {
    if (vertical) {
      note(zh ? '这只小家伙，我画的。' : 'I drew this little guy.', 519, 287, zh ? 84 : 87, INK, -0.057)
      arrow(259, 389, 0.74, 0.16, slide(t, 0.06, 0.48))
    } else {
      note(zh ? '我画了个' : 'I drew a', 376, 285, 91, INK, -0.117)
      note(zh ? '搭子。' : 'coworker.', zh ? 424 : 387, 400, zh ? 117 : 99, BLUE, -0.104)
      arrow(318, 489, 0.91, -0.06, slide(t, 0.16, 0.95))
    }
    const p = slide(t, T.ink, T.wake - 0.02)
    const hx = bx + 193 + 400 * (1 - p) + 390 * leave,
      hy = by + 8 + 260 * (1 - p) + 650 * leave
    if (p > 0) hand(hx, hy, X(1.1, 1.37), -0.31 + 0.2 * (1 - p), bump(ramp(touch, -0.09, 0.11)))
    clickRing(bx + 193, by + 8, touch)
  })
}

function shelf(t: number, x: number, y: number, clickTimes: number[], scale: number, kind: Item) {
  const gap = 270 * scale
  const target = food.indexOf(kind)
  const cursor = x + (target - 1) * gap
  const last = clickTimes.findLast(v => t >= v) ?? -10
  const next = clickTimes.find(v => v >= t) ?? 49
  const dt = t - last
  const entry = slide(t, clickTimes[0] - X(0.78, 0.36), clickTimes[0] - 0.06)
  const gone = slide(t, clickTimes.at(-1)! + 0.13, clickTimes.at(-1)! + X(0.64, 0.24))
  food.forEach((k, i) =>
    goodsButton(
      x + (i - 1) * gap,
      y,
      k,
      scale,
      i === target ? bump(ramp(dt, 0, 0.17)) : 0,
      i === target && dt < 0.17
    )
  )
  const touch = Math.min(dt, next - t)
  const hx = cursor + 39 * scale - (1 - entry) * 481 - gone * 535
  const hy = y + 9 * scale + (1 - entry) * H * 0.17 - gone * H * 0.35 - 24 * slide(touch, 0, 0.102)
  hand(hx, hy, X(0.89, 1.08) * scale, -0.385 + 0.054 * sin(t * 12), 1 - slide(touch, 0, 0.079))
  clickRing(cursor + 42 * scale, y + 12 * scale, dt)
}

function basket(x: number, y: number, size: number, count: number, dt: number) {
  const j = hit(dt)
  at(x + 13 * j, y, 0.127 * j, 1, () => {
    c.scale(1 + 0.12 * j, 1 - 0.27 * j)
    drawCart(c, 0, 0, size, count)
  })
  if (dt >= 0) {
    fade(1 - slide(dt, 0.43, 0.83), () => {
      const cy = y - size * 1.09 - 58 * dt
      at(x, cy, -0.079, pop(dt, 0.33), () => type('+1', 0, 0, 108, GREEN))
    })
    confetti(x, y - size * 0.77, size * 1.22, dt, 0.98)
  }
}

function delivery(t: number) {
  paper(1080, 1080)
  const ground = 936,
    left = 271,
    right = 557
  const cart = 862,
    cartSize = 271
  const size = 333,
    sizeItem = size * 0.7
  const walk = ramp(t, T.walk, T.throw)
  const stride = (ease(walk) * (right - left)) / size / 0.84
  const move = slide(t, T.walk, T.throw)
  const x = mix(left, right, move)
  const grab = slide(t, T.click, T.catch)
  const toss = ramp(t, T.throw, T.goal)
  const land = t - T.goal
  const k = hit(t - T.catch)
  const weight = 0.13 * bump(ramp(t, T.catch - 0.022, T.walk))
  const plod = Math.pow(sin(stride * PI * 2), 2) * bump(walk)
  const release = slide(t, T.throw, T.goal)
  const zoom = 1 + 0.029 * bump(walk) - 0.042 * Math.max(hit(land), 0)
  const button = 540,
    by = 162,
    s = 1
  const pointerX = button - 270 * s
  at(540, 540, 0, zoom, () => {
    c.translate(-540, -540)
    floor(540, ground, 964)
    const carry = slide(grab, 0.38, 0.93) * (1 - slide(toss, 0.17, 0.57))
    const prep = bump(ramp(walk, 0.69, 1))
    const jump = bump(ramp(toss, 0, 0.86))
    // Weight pulls the whole pose down, then the planted feet push back.
    const load = 0.092 * bump(ramp(t, T.catch - 0.076, T.walk - 0.024)) + 0.078 * prep
    const lift = size * (0.16 * jump + 0.042 * plod - load)
    const gripHeight = ground - size * pip.height - lift + size * 0.019 * k
    burst(x, gripHeight - 8, 254, 180, t - T.catch, RED, 9)
    draw(t, x, ground, size, {
      mood:
        t >= T.goal
          ? 'happy'
          : t < T.click
            ? 'curious'
            : grab < 0.93
              ? 'surprise'
              : toss < 0.22
                ? 'strain'
                : 'curious',
      speed: 1.45 * bump(walk),
      stride,
      tilt: 0.065 * sin(stride * PI * 2) - 0.099 * prep + 0.159 * jump,
      carry,
      gaze: [-1 + 1.9 * grab, -0.88 + 0.72 * toss],
      lift: Math.max(lift, 0),
      squash:
        0.168 * k +
        0.16 * prep -
        0.105 * jump +
        0.15 * hit(t - mix(T.throw, T.goal, 0.86)) +
        weight -
        0.05 * plod,
    })
    if (t >= T.click && t < T.goal) {
      const dx = mix(pointerX, x, grab)
      const y = mix(by + 66, gripHeight, grab) - bump(grab) * 53
      const target = mix(y, ground - cartSize * 0.35, toss) - bump(toss) * 271
      const rotation = -0.24 * bump(grab) + sin(stride * PI * 2) * 0.044 + 1.76 * toss
      at(mix(dx, cart, toss), target, rotation, mix(0.47, 1, grab) * (1 - 0.39 * release), () => {
        drawItem(c, 'toast', 0, 0, sizeItem)
      })
    }
    basket(cart, ground, cartSize, t >= T.goal ? 1 : 0, land)
    shelf(t, button, by, [T.click], s, 'toast')
  })
}

function wordmark(x: number, y: number, size: number, t: number) {
  const title = 'DoodleShift'
  c.font = '700 ' + size + 'px Fredoka'
  const widths = [...title].map(ch => c.measureText(ch).width - size * 0.043)
  const angles = [-0.09, 0.01, 0.05, -0.03, -0.06, 0.067, -0.043, 0.015, -0.05, 0.04, 0.047]
  let left = x - widths.reduce((a, b) => a + b) * 0.5
  for (let i = 0; i < title.length; i++) {
    const mid = left + widths[i] * 0.5
    const u = t - i * 0.029 + 0.049
    const entry = pop(u, 0.46)
    const lift = bump(ramp(u - 2.8, 0, 0.43))
    const offset = (noise(i) - 0.5) * size * 0.054
    at(
      mid,
      y + offset + size * 0.31 * (1 - entry) - size * 0.117 * lift,
      angles[i] - 0.14 * (1 - entry),
      entry,
      () => {
        type(title[i], 0, 0, size, INK, '700 Fredoka', 'center', 0)
      }
    )
    left += widths[i]
  }
}

function endCard(t: number, tagline: string) {
  desk(W, H)
  const x = W / 2,
    y = X(174, 398)
  wordmark(x, y, X(199, 156), t - T.title)
  const entry = pop(t - T.tag, 0.37)
  at(x, y + X(171, 215), -0.022, entry, () => {
    const point = X(106, 105)
    c.font = (zh ? '400 ' : '700 ') + point + (zh ? 'px ZCool' : 'px Fredoka')
    const scale = Math.min(1, X(1560, 858) / c.measureText(tagline).width)
    type(tagline, zh ? 16 : 0, 0, point * scale, BLUE)
    const stroke = slide(t, T.tag + 0.2, T.tag + 0.62)
    if (stroke > 0) {
      c.setLineDash([530 * stroke, 700])
      line('M-239 78Q-69 59 240 73', X(9, 8), BLUE)
      c.setLineDash([])
    }
  })
  // Hold the full, case-sensitive address still as the cast jumps in.
  at(x, X(520, 852), 0, 1, () => {
    const w = X(1492, 976),
      h = X(135, 130)
    rect(4, 11, w, h, 32, INK, 7)
    rect(0, 0, w, h, 32, PAPER, 7)
    const font = X(72, 48)
    c.font = '900 ' + font + 'px Nunito'
    type(
      url,
      0,
      0,
      Math.min(font, (font * (w - 56)) / c.measureText(url).width),
      INK,
      '900 Nunito',
      'center',
      0
    )
  })
  const floorY = X(1020, 1433)
  const size = X(242, 226)
  const reveal = slide(t, T.tag - 0.26, T.tag + 0.108)
  const peekY = floorY + size * (1.42 - 0.915 * reveal)
  const first = T.tag + X(0.46, 0.27)
  const progress = ramp(t, first, T.last + 0.12)
  for (const [idx, spot, scale, angle] of [
    [1, -1, 0.84, 0.097],
    [2, 1, 0.85, -0.083],
    [0, 0, 1.11, 0],
  ]) {
    const p = clamp(progress * 1.28 - idx * 0.126)
    const w = size * scale
    const offset = slide(p, 0.02, 0.61)
    const jump = bump(ramp(p, 0.27, 1))
    const dx = x + spot * X(452, 283)
    const gy = mix(idx === 0 ? peekY : floorY + w * 1.52, floorY, offset) - jump * X(45, 104)
    const land = hit(t - mix(first, T.last + 0.12, (1 + idx * 0.126) / 1.28))
    c.save()
    c.beginPath()
    c.rect(0, 0, W, floorY + 4)
    c.clip()
    cast[idx].paint(c, {
      x: dx,
      y: gy,
      size: w,
      time: t + idx * 0.31,
      mood: idx === 1 ? 'surprise' : idx === 2 ? 'proud' : p < 0.28 ? 'curious' : 'happy',
      gaze: [p < 0.28 ? sin(t * 10) : -0.83 * spot, -0.38],
      tilt: angle,
      squash: land * 0.21,
      wave: idx === 0 ? slide(t, T.last - 0.13, T.last + 1.38) : 0,
    })
    c.restore()
  }
  const stars = pop(t - T.last, 0.42)
  shine(x - X(273, 205), floorY - 337, 41 * stars, 0.115, PAPER)
  shine(x + X(285, 211), floorY - 298, 32 * stars, -0.11, PAPER)
}

function poster(topic: string) {
  if (topic === 'fish' || topic === 'show') {
    featurePoster(topic, zh)
    wordmark(540, 242, 142, 1.3)
    return
  }
  desk(W, H)
  const px = X(1367, 528),
    py = topic === 'feature' ? X(458, 1168) : X(531, 1177)
  const size = topic === 'feature' ? X(0.95, 0.985) : X(1.03, 1.065)
  at(px, py, 0.048, size, () => {
    rect(14, 26, 901, 764, 23, INK, 8)
    rect(0, 0, 901, 764, 23, PAPER, 8)
    grid(-430, -361, 853, 726, 46)
    tape(-67, -379, 320, -0.164)
    at(99, -93, 0.115, 0.89, () => {
      rect(4, 8, 432, 348, 11, INK, 7)
      rect(0, 0, 432, 348, 11, SUNNY, 8)
      tape(13, -171, 162, 0.18, '#ff847cde')
      type('?', 53, 10, 304, BLUE)
      shine(151, -109, 42, 0.09, PAPER)
    })
    at(-108, 262, -0.12, 1, () => {
      pencil(347, 4, -2.173, 0.635)
      draw(4.046, 0, 0, 423, { mood: 'curious', tilt: 0.081, gaze: [1, -0.71], rightGrip: [225, -176] })
    })
    shine(-341, -228, 56, -0.21)
    shine(-385, -135, 28, 0.17)
    rays(332, -271, 79, -0.07)
  })
  at(
    X(492, 530),
    X(524, topic === 'feature' ? 399 : 438),
    -0.065,
    topic === 'feature' ? 0.96 : 1,
    () => {
      wordmark(-26, X(-266, -195), X(121, 107), 1.2)
      if (zh) {
        type('我画了个搭子', 0, X(-37, -9), X(117, 123))
        type(topic === 'focus' ? '它也画了个我' : '看看我俩干了啥', 0, X(149, 149), X(121, 124), BLUE)
      } else {
        type('I drew a', 0, X(-86, -67), X(136, 124))
        type('coworker.', 0, X(54, 57), X(152, 138))
        type(
          topic === 'focus' ? 'Then it drew me.' : 'Look what we did.',
          0,
          X(216, 204),
          X(93, 93),
          BLUE
        )
      }
      const y = zh ? 258 : 307
      line('M-326 ' + y + 'q307-27 653 1M-171 ' + (y + 28) + 'q121-11 302-2', 12)
    }
  )
  if (topic === 'feature') props(vertical, zh)
  if (!vertical) shine(833, 182, 48, 0.13, PAPER)
}

// A fixed camera loop. Frame one shows a small artist already at work.
// The eraser crossing the frame brings us back to the exact opening state.
function loop(t: number) {
  const start = 536,
    base = 864,
    size = 496
  const progress = slide(t, -0.17, 0.85)
  const awake = slide(t, 1.05, 1.65)
  const swap = slide(t, 1.68, 2.11)
  const reveal = slide(t, 3.41, 3.911)
  paper(W, H)
  const traceStart = (q: number) => trace(start, base, size, q, slide(t, 0.88, 1.11), 1.33)
  if (t < 1.05) traceStart(progress)
  else if (t < 2.11) {
    const bounce = bump(ramp(t, 1.58, 2.106))
    const scale = 1 + 0.015 * swap
    draw(t, start + 30 * swap, base, size * scale, {
      wake: awake,
      lift: 87 * bounce,
      mood: swap < 0.1 ? 'surprise' : 'happy',
      wave: swap,
      tilt: swap * 0.07,
    })
    burst(start, 479, 316, 289, t - 1.12, GOLD, 12)
    if (swap > 0) {
      c.save()
      c.beginPath()
      c.rect(961 + 940 * (1 - swap), 0, 961, H)
      c.clip()
      at(961 + 940 * (1 - swap), 545, 0, 2.976, () => {
        c.translate(-300, -150)
        sketch(c, pip, t, 0, 0, 0, false)
      })
      c.restore()
    }
  } else {
    at(961, 545, 0, 2.976, () => {
      c.translate(-300, -150)
      sketch(c, pip, t, clamp((t - 2.11) / 1.3), reveal, 0, false)
    })
  }
  if (t >= 4.997) {
    const pos = mix(-542, W + 526, slide(t, 4.997, 5.97))
    c.save()
    c.beginPath()
    c.rect(0, 0, pos, H)
    c.clip()
    paper(W, H)
    trace(start, base, size, slide(0, -0.17, 0.85), 0, 1.33)
    c.restore()
    at(pos, H / 2, -0.159, 1, () => {
      rect(17, 34, 510, 1348, 105, INK)
      rect(0, 0, 510, 1348, 105, '#ff91a3', 11)
      rect(0, -7, 541, 674, 0, BLUE, 11)
      at(0, 0, -PI / 2, 1, () => type('DoodleShift', 0, 0, 109, PAPER))
    })
  }
}

export function paint(ctx: CanvasRenderingContext2D, name: Film, t: number) {
  init(ctx)
  const cut = cuts[name]
  vertical = cut.height > cut.width
  W = vertical ? 1080 : 1920
  H = vertical ? 1920 : 1080
  zh = cut.lang === 'zh'
  c.save()
  c.scale(c.canvas.width / W, c.canvas.height / H)
  if (cut.kind === 'poster') poster(cut.topic)
  else if ('firstFrame' in cut) loop((t + cut.firstFrame / cut.fps) % cut.duration)
  else if ('mark' in cut) {
    T = cut.mark
    if (t < T.shop) opening(t)
    else if (t >= T.title) endCard(t, cut.tagline)
    else {
      const scene = cut.scenes.find(s => t >= s.start && t < s.end)!
      if (scene.id === 'focus') shoot(pip, t, T, vertical, zh, W, H)
      else chapter(scene, t - scene.start, vertical, zh, () => delivery(t))
    }
    signature(c, vertical)
  }
  c.restore()
}
