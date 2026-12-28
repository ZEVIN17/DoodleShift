import { INK } from '../engine/types'
export { INK, GREEN, RED, GOLD, PINK, BLUE } from '../engine/types'
export { oval, curve, clamp, mix, smooth, TAU } from '../engine/face'
export type C = CanvasRenderingContext2D
export const paper = '#fffef6'

export function box(
  c: C,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill: string,
  line = 3,
  edge = INK
) {
  c.beginPath()
  c.roundRect(x, y, w, h, r)
  c.fillStyle = fill
  c.fill()
  if (line) {
    c.lineWidth = line
    c.strokeStyle = edge
    c.stroke()
  }
}
export function path(c: C, d: string, fill: string, line = 3, edge = INK) {
  const p = new Path2D(d)
  if (fill) {
    c.fillStyle = fill
    c.fill(p)
  }
  if (line) {
    c.strokeStyle = edge
    c.lineWidth = line
    c.stroke(p)
  }
}
export function label(
  c: C,
  msg: string,
  x: number,
  y: number,
  px: number,
  width: number,
  color = INK,
  weight = 850
) {
  c.textAlign = 'center'
  c.textBaseline = 'alphabetic'
  c.fillStyle = color
  c.font =
    weight +
    ' ' +
    px +
    'px ' +
    (weight === 700 ? '"Fredoka Variable"' : '"Nunito Variable"') +
    ', system-ui, sans-serif'
  const m = c.measureText(msg)
  c.fillText(msg, x, y + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2, width)
}
export function star(c: C, x: number, y: number, r: number, fill: string, turn = 0, line = 2.6) {
  c.save()
  c.translate(x, y)
  c.rotate(turn)
  c.scale(r / 20, r / 20)
  path(
    c,
    'M-4 -16 Q0 -25 4 -16 L8 -8 L17 -7 Q25 -6 18 1 L12 7 L14 16 Q16 24 7 19 L0 15 L-8 19 Q-16 23 -14 15 L-12 7 L-19 1 Q-26 -6 -16 -7 L-8 -8 Z',
    fill,
    (line * 20) / r
  )
  c.restore()
}
export function glitter(c: C, x: number, y: number, r: number, fill: string, angle = 0) {
  c.save()
  c.translate(x, y)
  c.rotate(angle)
  c.scale(r / 10, r / 10)
  path(c, 'M0 -13Q1 -1 10 0Q1 1 0 13Q-1 1 -10 0Q-1 -1 0 -13Z', fill, 0)
  c.restore()
}
export function grid(c: C, fill: string, rule: string) {
  c.lineCap = c.lineJoin = 'round'
  c.fillStyle = fill
  c.fillRect(0, 0, 480, 480)
  c.fillStyle = rule
  for (let i = 0; i < 480; i += 24) {
    c.fillRect(i, 0, 1, 480)
    c.fillRect(0, i, 480, 1)
  }
}
// Balance two short lines without splitting emoji, words or the sign's edge.
export function sign(c: C, text: string, x: number, y: number, w: number, px: number, fill = INK) {
  c.font = '900 ' + px + 'px "Nunito Variable",system-ui'
  const width = (s: string) => c.measureText(s).width
  if (width(text) <= w * 1.21) {
    label(c, text, x, y, px, w, fill, 900)
    return
  }
  const gr =
    typeof Intl.Segmenter === 'function'
      ? Array.from(
          new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(text),
          g => g.segment
        )
      : Array.from(text)
  let score = Infinity,
    best = 0
  for (let i = 1; i < gr.length; i++) {
    const a = gr.slice(0, i).join(''),
      b = gr.slice(i).join('')
    const cost =
      Math.max(width(a), width(b)) + (/[a-z0-9]$/i.test(a) && /^[a-z0-9]/i.test(b) ? px * 1.1 : 0)
    if (cost < score) {
      score = cost
      best = i
    }
  }
  if (!best) {
    label(c, text, x, y, px, w, fill)
    return
  }
  const size = px * 0.81
  label(c, gr.slice(0, best).join('').trim(), x, y - size * 0.6, size, w, fill, 900)
  label(c, gr.slice(best).join('').trim(), x, y + size * 0.6, size, w, fill, 900)
}
