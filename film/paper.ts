import { BLUE, INK, RED, GOLD, GREEN, PINK } from '../src/engine/types'
import { drawItem, type Item } from '../src/engine/props'

export const PAPER = '#fffdf3',
  SUNNY = '#ffdc58'
export const { sin, cos, abs, PI } = Math
export const clamp = (x: number) => Math.min(1, Math.max(0, x))
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const ramp = (t: number, a: number, b: number) => clamp((t - a) / (b - a))
export const ease = (x: number) => x * x * (3 - 2 * x)
export const slide = (t: number, a: number, b: number) => ease(ramp(t, a, b))
export const bump = (u: number) => sin(PI * clamp(u))
export const pop = (t: number, duration = 0.38) => {
  const u = ramp(t, 0, duration)
  return 1 - (1 - u) ** 3 * cos(2.6 * PI * u)
}
export const hit = (t: number) => (t < 0 ? 0 : Math.exp(-13 * t) * cos(32 * t))
export const noise = (n: number) => {
  const s = sin(n * 193.921 + 0.1943) * 4685
  return s - Math.floor(s)
}

export let c: CanvasRenderingContext2D
export const init = (ctx: CanvasRenderingContext2D) => {
  c = ctx
  c.lineCap = 'round'
  c.lineJoin = 'round'
}

// All sizes in production coordinates. Text helpers use optical centering.
export function at(x: number, y: number, angle: number, scale: number, paint: () => void) {
  if (scale <= 0.001) return
  c.save()
  c.translate(x, y)
  c.rotate(angle)
  c.scale(scale, scale)
  paint()
  c.restore()
}
export function fade(a: number, paint: () => void) {
  if (a <= 0.001) return
  c.save()
  c.globalAlpha *= clamp(a)
  paint()
  c.restore()
}
export function shape(path: Path2D | string, fill: string, edge = 0, ink = INK) {
  const p = typeof path === 'string' ? new Path2D(path) : path
  if (fill) {
    c.fillStyle = fill
    c.fill(p)
  }
  if (edge > 0) {
    c.lineWidth = edge
    c.strokeStyle = ink
    c.stroke(p)
  }
}
export function line(path: string, edge = 7, ink = INK) {
  shape(path, '', edge, ink)
}
export function rect(
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill: string,
  edge = 0,
  ink = INK
) {
  const p = new Path2D()
  p.roundRect(x - w / 2, y - h / 2, w, h, r)
  shape(p, fill, edge, ink)
}
export function dot(x: number, y: number, r: number, color: string, edge = 0, ink = INK) {
  const p = new Path2D()
  p.arc(x, y, r, 0, 2 * PI)
  shape(p, color, edge, ink)
}
export function type(
  words: string,
  x: number,
  y: number,
  size: number,
  color = INK,
  font = '700 Fredoka',
  anchor: CanvasTextAlign = 'center',
  track = -0.025
) {
  const chinese = /\p{Script=Han}/u.test(words)
  const [weight, name] = chinese ? ['400', 'ZCool'] : font.split(' ')
  if (chinese) track = 0.005
  c.font = weight + ' ' + size + 'px ' + name
  c.letterSpacing = size * track + 'px'
  c.fillStyle = color
  c.textAlign = anchor
  c.textBaseline = 'alphabetic'
  const m = c.measureText(words)
  c.fillText(words, x, y + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2)
  c.letterSpacing = '0px'
}
export function note(words: string, x: number, y: number, size: number, color = INK, angle = -0.09) {
  at(x, y, angle, 1, () => type(words, 0, 0, size, color, '700 Kalam'))
}
export function grid(x: number, y: number, w: number, h: number, spacing = 60) {
  c.beginPath()
  for (let i = x; i < x + w; i += spacing) {
    c.moveTo(i, y)
    c.lineTo(i, y + h)
  }
  for (let i = y; i < y + h; i += spacing) {
    c.moveTo(x, i)
    c.lineTo(x + w, i)
  }
  c.strokeStyle = '#cdd9ed'
  c.lineWidth = 1.85
  c.stroke()
}
export function paper(w: number, h: number, spacing = 60) {
  rect(w / 2, h / 2, w + 4, h + 4, 0, PAPER)
  grid(-5, -8, w + 17, h + 18, spacing)
}
export function desk(w: number, h: number, fill = SUNNY) {
  rect(w / 2, h / 2, w + 4, h + 4, 0, fill)
  for (let y = -1; y < h / 34 + 1; y++) {
    for (let x = -1; x < w / 34 + 1; x++) dot(x * 34 + 17 * (y % 2), y * 34, 2.5, '#47270021')
  }
}
export function tape(x: number, y: number, w: number, angle: number, color = '#ffe77bde') {
  at(x, y, angle, w / 300, () => {
    const p = new Path2D()
    p.moveTo(-150, -46)
    p.lineTo(150, -46)
    for (let i = 0; i < 12; i++) p.lineTo(145 + (i % 2) * 7 + noise(i) * 5, -46 + 8 * i)
    p.lineTo(150, 46)
    p.lineTo(-150, 46)
    for (let i = 0; i < 12; i++) p.lineTo(-153 + (i % 2) * 9 + noise(30 + i) * 4, 46 - 8 * i)
    p.closePath()
    shape(p, color)
    line('M-136 -36L135 -36M-128 40L138 40', 3, '#fffefa50')
  })
}
export function shine(x: number, y: number, r: number, angle = 0, color = GOLD, edge = INK) {
  at(x, y, angle, r / 50, () =>
    shape('M0 -54Q7 -7 43 0Q7 6 0 55Q-7 7 -43 0Q-6 -7 0 -54Z', color, 6, edge)
  )
}
export function rays(x: number, y: number, size: number, a = 0, color = INK) {
  at(x, y, a, size / 100, () => {
    line('M18 40L86 15M1 14L40 -32M19 77L61 80', 10, color)
  })
}
export function burst(
  x: number,
  y: number,
  rx: number,
  ry: number,
  elapsed: number,
  color = GOLD,
  n = 18
) {
  const p = ramp(elapsed, 0, 0.64)
  if (!p || p === 1) return
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.24) * 2 * PI) / n
    const r = noise(i) * 0.26 + 0.83
    const start = 0.57 + ease(p) * 0.82
    const end = Math.min(1.39, start + 0.42 * bump(p ** 0.62))
    const path = new Path2D()
    path.moveTo(x + rx * start * cos(a) * r, y + ry * start * sin(a) * r)
    path.lineTo(x + rx * end * cos(a) * r, y + ry * end * sin(a) * r)
    shape(path, '', 11 * bump(p), color)
  }
}
export function confetti(x: number, y: number, r: number, t: number, duration = 1.4) {
  const p = ramp(t, 0, duration)
  if (!p || p === 1) return
  for (let i = 0; i < 37; i++) {
    const a = ((i + noise(i)) * 2 * PI) / 37
    const d = r * (0.37 + noise(i + 1) * 0.74) * (1 - (1 - p) ** 3)
    const color = [RED, GREEN, PINK, GOLD, BLUE][i % 5]
    at(
      x + d * cos(a),
      y + d * sin(a) + r * (p * p * 1.15 - p * 0.8),
      a + 12 * p,
      bump(p ** 0.66),
      () => {
        if (i % 4 === 0) dot(0, 0, 9, color)
        else rect(0, 0, 13 + noise(i) * 5, 25 + noise(i + 3) * 14, 3, color)
      }
    )
  }
}

export function pencil(x: number, y: number, angle: number, scale = 1) {
  at(x, y, angle, scale, () => {
    const outline = 'M0 0L119 -48L738 -48Q780 -48 780 -13L780 17Q780 48 738 48L119 48Z'
    at(6, 14, 0, 1, () => shape(outline, '#201f252e'))
    shape(outline, '#ffd8a7')
    shape('M0 0L46 -19Q38 0 46 19Z', BLUE, 4)
    shape('M119 -48L648 -48V48L119 48Q133 34 122 20Q140 0 122 -18Q135 -35 119 -48Z', SUNNY, 6)
    shape('M126 20L642 20L642 45L125 45Q135 33 126 20Z', GOLD)
    line('M127 -18L620 -18M128 19L620 19', 5)
    line('M158 -33L510 -33M538 -33L595 -33', 6, '#fff5ab')
    shape('M704 -48H742Q780 -48 780 -13V17Q780 48 744 48H704Z', '#ff8c93')
    rect(660, 0, 96, 105, 11, '#c0d0f7', 7)
    line('M641 -42V41M659 -42V41M677 -42V41', 5)
    line('M627 -32V-8M719 -32H742Q758 -32 761 -18', 6, '#fff7e0')
    shape(outline, '', 8)
  })
}

// A pointing glove, pivoted at the index fingertip.
export function hand(x: number, y: number, scale = 1, angle = -0.24, press = 0) {
  at(x, y, angle, scale * (1 - 0.13 * press), () => {
    const outline =
      'M-17 90L-17 24Q-17 0 1 0Q19 0 19 24L19 63Q31 49 46 60L53 68Q74 56 85 76Q118 74 114 116Q112 156 90 184L86 202L4 202Q-6 180 -28 157L-54 128Q-77 97 -55 88Q-40 81 -17 110Z'
    at(7, 13, 0, 1, () => shape(outline, '#201f252f', 6, '#201f252f'))
    shape(outline, '#fffefa', 9)
    shape(
      'M-17 114Q-44 88 -54 94Q-47 98 -39 116L-16 142Q5 166 8 187H85Q100 163 104 140Q95 166 30 165Q2 164 -17 114Z',
      '#ebe7e0'
    )
    line('M19 62L19 87M52 68L51 92M85 75L83 102M-17 111L-15 120', 7)
    rect(46, 194, 112, 36, 15, '#fffefa', 9)
    line('M8 198L49 198', 5, '#d7d4cb')
  })
}
export function clickRing(x: number, y: number, t: number) {
  const u = ramp(t, 0, 0.32)
  if (!u || u === 1) return
  fade(1 - u, () => dot(x, y, 28 + 98 * ease(u), '', 11, BLUE))
  burst(x, y, 106, 106, t * 2, GOLD, 8)
}
export function wakeButton(x: number, y: number, scale: number, press: number, zh: boolean) {
  at(x, y + 13 * press, 0, scale, () => {
    rect(1, 14 * (1 - press), 560, 134, 42, INK, 8)
    rect(0, 0, 560, 134, 42, BLUE, 8)
    type(zh ? '让它活过来' : 'Bring to life', 43, 0, zh ? 73 : 70, 'white', '900 Nunito')
    at(-192, 0, 0, 1, () => {
      shine(-9, 5, 32, 0, 'white', 'white')
      line('M21 -37V-16M10 -27H32M22 12V24M16 18H28', 6, 'white')
    })
  })
}
export function goodsButton(
  x: number,
  y: number,
  kind: Item,
  scale: number,
  press: number,
  lit = false
) {
  at(x, y + 11 * press, 0, scale, () => {
    rect(0, 12 * (1 - press), 225, 135, 34, INK, 7)
    rect(0, 0, 225, 135, 34, lit ? '#fff0ad' : PAPER, 7)
    drawItem(c, kind, -35, 53, 110)
    line('M35 0H76M55 -20V20', 11, INK)
  })
}
export function floor(x: number, y: number, width: number) {
  at(x, y, 0, width / 1500, () => {
    line('M-744 1Q-684 -6 -443 -4Q-25 -1 192 -5Q358 -6 728 -1', 7)
    line('M-701 16L-616 16M504 11L609 15M621 15L633 15M-784 -2L-769 -2', 5)
  })
}
