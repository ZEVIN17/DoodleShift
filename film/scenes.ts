/** The gesture, the response and the punchline. Reframe the drawing and
 * controls separately so a phone never has to fit a landscape browser. */
import { Actor } from '../src/engine/actor'
import { samples } from '../src/engine/samples'
import { BLUE, GOLD, GREEN, INK, RED } from '../src/engine/types'
import { lunch } from './lunch'
import { pond } from '../src/jobs/pond'
import { guide, nights, plan } from '../src/jobs/flight'
import { nightFlight } from '../src/jobs/sky'
import { act } from '../src/jobs/theatre'
import { poseAt, stunt } from '../src/jobs/rehearsal'
import { folder } from '../src/jobs/delivery'
import { jobs } from './timing.mjs'
import {
  c,
  at,
  desk,
  paper,
  type,
  line,
  rect,
  dot,
  hand,
  tape,
  shine,
  mix,
  pop,
  confetti,
  bump,
  ramp,
  slide,
  sin,
  PI,
  hit,
  clickRing,
  PAPER,
  SUNNY,
} from './paper'

const [pip, zig, sprout] = samples.map(p => new Actor(p.drawing))
const take = stunt(),
  map = nights[1],
  path = guide(map),
  route = plan(map, path)
// Keep the last direction (nap) through the curtain call.
for (const frame of take.slice(271)) frame[2] = 3
const palette = { fish: '#a9e4fc', show: '#ffb9c6', night: '#bfbdff', cart: SUNNY, pack: '#9ae0cd' }
type Role = keyof typeof palette
type Scene = { id: Role; lines: [number, string, string][]; len: number; long: boolean }
const text = (cn: boolean, en: string, zh: string) => (cn ? zh : en)

// Fit long English words optically before applying the animated camera.
function ink(
  words: string,
  x: number,
  y: number,
  size: number,
  max: number,
  color = INK,
  font = '700 Kalam'
) {
  const [w, f] = /\p{Script=Han}/u.test(words) ? ['400', 'ZCool'] : font.split(' ')
  c.font = w + ' ' + size + 'px ' + f
  type(words, x, y, size * Math.min(1, max / (c.measureText(words).width + 1)), color, font)
}

function card(x: number, y: number, z: number, angle: number, draw: () => void) {
  at(x, y, angle, z / 480, () => {
    rect(3, 7, 482, 482, 22, INK, 4)
    c.save()
    c.beginPath()
    c.roundRect(-240, -240, 480, 480, 20)
    c.clip()
    c.translate(-240, -240)
    draw()
    c.restore()
    rect(0, 0, 480, 480, 20, '', 4)
    tape(-59, -239, 138, -0.076)
  })
}

function tap(label: string, x: number, y: number, since: number, scale = 1, fill = BLUE) {
  const push = bump(ramp(since, -0.08, 0.12))
  at(x, y + push * 10, 0, scale, () => {
    rect(0, 11 * (1 - push), 537, 130, 35, INK, 7)
    rect(0, 0, 537, 130, 35, fill, 7)
    ink(label, 0, 0, 72, 464, fill === BLUE ? 'white' : INK, '700 Fredoka')
    if (since > -0.62 && since < 0.39) {
      const enter = slide(since, -0.62, -0.08),
        leave = slide(since, 0.08, 0.39)
      const mixIn = enter * (1 - leave)
      at(184 + 227 * (1 - mixIn), 33 + 132 * (1 - mixIn), 0, mixIn, () => hand(0, 0, 0.91, -0.33, push))
      clickRing(184, 33, since)
    }
  })
}

function list(t: number, cn: boolean, x: number, y: number, tall: boolean, long: boolean) {
  const options = cn ? ['小笼包', '牛肉面', '烤红薯'] : ['Dumplings', 'Beef noodles', 'Sweet potato']
  const delay = long ? 2.25 : 1.85
  const start = long ? 5.27 : 4.12
  if (t < delay - 0.23) {
    at(x, y, -0.061, 1, () => {
      for (let i = -1; i <= 1; i++) {
        const color = [INK, BLUE, INK][i + 1]
        type('?', 125 * i, 12 * sin(t * 6 + i * 2), i === 0 ? 164 : 103, color)
      }
    })
    return
  }
  at(x, y, -0.029, (tall ? 1 : 0.95) * pop(t - delay + 0.23, 0.33), () => {
    rect(5, 10, 730, 220, 20, INK, 6)
    rect(0, 0, 730, 220, 20, PAPER, 6)
    tape(11, -110, 213, 0.053)
    for (let i = 0; i < 3; i++) {
      const k = (t - delay) / (long ? 0.81 : 0.58) - i
      at(-308, -61 + 62 * i, 0, 1, () => {
        dot(0, 0, 10, [RED, BLUE, GREEN][i])
        const s = options[i].slice(0, Math.floor(slide(k, 0, 0.8) * options[i].length))
        type(s, 32, 2, 47, INK, '900 Nunito', 'left')
        if (k >= 0 && k < 1) {
          c.font = cn ? '400 47px ZCool' : '900 47px Nunito'
          at(37 + c.measureText(s).width, 0, 0, 1, () => line('M0 -21V21', 5, BLUE))
        }
      })
    }
    tap(text(cn, 'Cast a line', '下竿！'), 211, 5, t - start, 0.48)
  })
}
function fishing(t: number, cn: boolean, long: boolean) {
  const start = long ? 5.27 : 4.12
  const eat = long ? 10.83 : 8.92
  if (t >= eat) {
    lunch(pip, (t - eat) / ((long ? 14 : 11) - eat))
    return
  }
  const answer = t >= start ? text(cn, 'Beef noodles', '牛肉面') : ''
  const u = answer ? t - start : t
  const pull = answer ? bump(ramp(u, 2.31, 3.52)) : 0
  at(349, 221, 0, 1 + pull * 0.21, () => {
    c.translate(-349, -221)
    pond(c, pip, u, answer, cn, answer && u > 3.17 ? 'Pip' : '')
  })
}

function theatre(t: number, cn: boolean) {
  const recast = t >= 6
  const handoff = t >= 12
  const actor = handoff ? sprout : recast ? zig : pip
  const u = handoff ? t - 12 : recast ? t - 6 : Math.max(0, t - 0.69)
  if (t >= 9.75 && !handoff) {
    // Match cut to the two performers on the same marks, asleep together.
    const title = text(cn, 'Five more minutes', '再睡五分钟')
    const pair = poseAt(take, u - 0.22)
    // Advance from a single replay to a matched double bill.
    c.save()
    c.beginPath()
    c.rect(0, 0, 240, 480)
    c.clip()
    c.translate(-pair.x + 127, 0)
    act(c, pip, take, u, title, 'movie')
    c.restore()
    c.save()
    c.beginPath()
    c.rect(240, 0, 240, 480)
    c.clip()
    c.translate(-pair.x + 355, 0)
    act(c, zig, take, u, title, 'movie')
    c.restore()
    line('M240 0V480', 4)
    rect(240, 68, 480, 136, 0, '#ffbaad')
    rect(240, 56, 373, 70, 16, PAPER, 4)
    type(title, 240, 56, 35)
    for (const x of [130, 355]) {
      const s = sin(t * 4 + x)
      type('z', x + 31 + s * 3, 213 + s * 6, 26, BLUE)
      type('Z', x + 56 - s * 2, 182 + s * 6, 39, BLUE)
    }
    return
  }
  act(
    c,
    actor,
    take,
    recast ? Math.min(5.55, u) : u,
    text(cn, 'Five more minutes', '再睡五分钟'),
    recast ? 'movie' : t < 0.69 ? 'ready' : 'live'
  )
  if (t > 0.69 && t < 5.68) {
    const p = poseAt(take, u)
    c.save()
    const visible = slide(u, 1.16, 1.6) * (1 - slide(u, 2.18, 2.69))
    at(p.x + 43, p.y - 102, 0, 0.39 * visible, () => hand(0, 0, 1, -0.31, 1))
    c.restore()
    rect(240, 449, 324, 17, 8, PAPER, 2.7)
    const w = 10 + (306 * u) / 5
    rect(82 + w / 2, 449, w, 10, 5, RED)
  }
}

function packing(t: number, cn: boolean) {
  paper(480, 480, 27)
  const progress = slide(t, 0.24, 0.77),
    land = hit(t - 0.77)
  const x = 134 + 25 * sin(progress * PI),
    y = 406
  const press = bump(ramp(t, 0.27, 0.72))
  const height = 168
  pip.paint(c, {
    x,
    y,
    time: t * 5,
    size: height,
    mood: t < 0.29 ? 'curious' : t < 0.77 ? 'strain' : 'proud',
    gaze: [0.96, -0.82 + progress * 0.71],
    wave: t > 0.76 ? slide(t, 0.76, 1) : 0,
    tilt: 0.16 * press,
    squash: land * 0.175 + 0.08 * press,
    rightGrip: t > 0.22 && t < 0.77 ? [261, 219 + 102 * progress] : undefined,
  })
  folder(c, 339, 405 + land * 6, 1.09, progress, () => {
    at(-55, -117, 0, 110 / 480, () => {
      c.beginPath()
      c.rect(0, 0, 480, 401)
      c.clip()
      c.translate(0, -37)
      act(c, zig, take, 1.47, '', 'live')
    })
  })
  line('M26 409Q236 406 450 408', 3)
  rect(241, 57, 373, 43, 20, PAPER, 4)
  const w = 35 + 326 * progress
  rect(61 + w / 2, 57, w, 31, 15, progress < 1 ? BLUE : GREEN)
  if (t > 0.77) {
    confetti(239, 210, 250, (t - 0.77) * 5, 0.91)
    at(233, 141, -0.038, pop(t - 0.77, 0.12), () => type(text(cn, 'Packed!', '打包好啦！'), 0, 0, 47))
  }
}

function flight(t: number, cn: boolean, long: boolean) {
  const start = long ? 2.11 : 0.47
  if (t < start) {
    const fraction = ramp(t, 0.1, start - 0.13)
    const n = Math.ceil(fraction * path.length)
    nightFlight(c, pip, plan(map, path.slice(0, n)), null, t, cn)
    if (n) {
      const [x, y] = path[n - 1]
      hand(x, y, 0.39, -0.35, bump((fraction * path.length) % 1))
    }
  } else nightFlight(c, pip, route, (t - start) * (long ? 1 : 1.93), t, cn)
}

function ticket(id: Role, cn: boolean, x: number, y: number, t: number) {
  const bg = palette[id]
  at(x, y, -0.055 + 0.013 * sin(3 * t), 0.93 + 0.07 * pop(t, 0.34), () => {
    rect(4, 9, 607, 128, 30, INK, 7)
    rect(0, 0, 607, 128, 30, PAPER, 7)
    rect(-237, 0, 74, 72, 22, bg, 5)
    shine(-237, 0, 24, -0.13, PAPER)
    ink(jobs[id][Number(cn)], 42, 0, 69, 443, INK, '700 Fredoka')
  })
}

export function chapter(scene: Scene, t: number, tall: boolean, cn: boolean, cart: () => void) {
  const { id, long, len, lines } = scene
  const bg = palette[id]
  const w = tall ? 1080 : 1920,
    h = tall ? 1920 : 1080
  desk(w, h, bg)
  const x = tall ? 531 : 490
  ticket(id, cn, x, tall ? 255 : 223, t)
  const [atTime, en, zh] = lines.findLast(row => t >= row[0]) ?? lines[0]
  const phase = t - atTime
  at(
    x,
    (tall ? 436 : 438) + 22 * (1 - slide(phase, 0, 0.24)),
    -0.052,
    0.89 + 0.11 * pop(phase, 0.32),
    () => {
      ink(cn ? zh : en, 0, 0, cn ? 100 : 104, tall ? 908 : 822)
      const k = slide(phase, 0.13, 0.43)
      if (!tall) line('M-220 95Q-105 83 ' + (-220 + 440 * k) + ' 86', 9, BLUE)
    }
  )
  const zoom = 1 + 0.035 * bump(t / len) + 0.008 * sin(t * 3.3)
  const side = (tall ? 804 : 843) * zoom
  const cx = tall ? 535 : 1399,
    cy = tall ? 967 : 533
  const angle = 0.026 + 0.008 * sin(t * 2.3) - 0.032 * slide(t / len, 0.39, 0.7)
  card(cx, cy, side, angle, () => {
    if (id === 'fish') fishing(t, cn, long)
    if (id === 'show') theatre(t, cn)
    if (id === 'night') flight(t, cn, long)
    if (id === 'pack') packing(t / len, cn)
    if (id === 'cart') at(0, 0, 0, 480 / 1080, cart)
  })
  shine(cx - side / 2 - 19, cy - side / 2 + 89, 43 + 7 * sin(t * 5), 0.18, PAPER)
  shine(cx + side / 2 - 26, cy + side / 2 - 11, 53 + 6 * sin(t * 6), -0.17, PAPER)
  const y = tall ? 1544 : 722
  const prompt = (en: string, zh: string, since = 20, color = PAPER) =>
    tap(text(cn, en, zh), x, y, since, 1, color)
  if (id === 'fish') {
    const cast = long ? 5.27 : 4.12
    if (t < cast + 0.34) list(t, cn, x, y, tall, long)
    else if (t < cast + 3.3) prompt('A tug…', '有动静了……')
    else tap(text(cn, 'Beef noodles', '牛肉面'), x, y, 20, 1, SUNNY)
  } else if (id === 'show') {
    if (t < 1.33) prompt('Record', '开拍', t - 0.69, BLUE)
    else if (t < 3.1) prompt('Gasp', '吃惊')
    else if (t < 4.93) prompt('Nap', '装睡', t - 4.21, BLUE)
    else if (t < 6.72) prompt('Recast', '换演员', t - 6, BLUE)
    else if (t > 11.75) prompt('Pass the PNG', '原图接戏', t - 12.05, BLUE)
    else if (t > 9.75) prompt('Cut!', '收工！')
    else prompt('Ziggy', '新演员')
  } else if (id === 'night') {
    if (t < (long ? 2.56 : 0.94)) prompt('Fly', '起飞', t - (long ? 2.11 : 0.47), BLUE)
    else if (long && t > 5.69) prompt('Lights on!', '全城亮灯！')
    else if (long) prompt('Catch the stars', '收集星星')
    else prompt('New jobs', '新工作', t - 2.41, BLUE)
  } else if (id === 'pack') {
    if (t < len * 0.44) prompt('Pick photo', '选择照片', t - 0.18 * len, BLUE)
    else if (t < len * 0.76) prompt('2400 × 1800', '2400 × 1800')
    else prompt('1280 × 960', '1280 × 960')
  } else {
    if (t < len * 0.42) prompt('New jobs', '新工作')
    else prompt(t < len * 0.82 ? 'Almost…' : 'Delivered!', t < len * 0.82 ? '再走两步……' : '送到啦！')
  }
}

export function props(tall: boolean, cn: boolean) {
  const x = tall ? 540 : 1364
  const y = tall ? 1529 : 802
  card(x - 256, y, 332, -0.125, () => fishing(8.3, cn, false))
  card(x + 262, y + 13, 331, 0.104, () => theatre(1.19, cn))
}

export function featurePoster(topic: Role, cn: boolean) {
  desk(1080, 1920, palette[topic])
  ticket(topic, cn, 540, 468, 2)
  const fish = topic === 'fish'
  at(540, 665, -0.052, 1, () =>
    ink(
      fish
        ? text(cn, 'I fished for lunch.', '午饭靠它钓！')
        : text(cn, 'I’m directing!', '今天我当导演！'),
      0,
      0,
      123,
      930
    )
  )
  card(540, 1261, 893, 0.049, () => (fish ? fishing(7.9, cn, false) : theatre(1.2, cn)))
  shine(125, 900, 70, -0.11, PAPER)
  shine(974, 1650, 56, 0.11, PAPER)
}
