import { Actor } from '../engine/actor'
import { type Profile } from '../engine/profile'
import { INK, BLUE, RED } from '../engine/types'
import { mix, clamp, ease } from '../engine/surface'

type C = CanvasRenderingContext2D
function path(c: C, d: string, color = '', pen = INK, w = 3) {
  const p = new Path2D(d)
  if (color) {
    c.fillStyle = color
    c.fill(p)
  }
  c.lineWidth = w
  c.strokeStyle = pen
  c.stroke(p)
}
function plane(c: C, x: number, y: number, a: number, s: number) {
  c.save()
  c.translate(x, y)
  c.rotate(a)
  c.scale(s, s)
  path(c, 'M-64 -46 L70 -5 L-50 30 L-31 0Z', '#fff')
  path(c, 'M-31 0 L70 -5 L-6 8 L-19 32Z', '#b1c4ff')
  path(c, 'M-19 32 L11 13 L70 -5 L-6 8Z', '#819bfa')
  path(c, 'M-51 -30 L-26 -9 M-34 -20 L-27 -16', '', RED, 3)
  c.restore()
}
// For a short message, try whole words before breaking letters. Balance
// the rows and keep stops with their clauses. Cache only this card's layout.
function lettering(c: C, text: string, zh: boolean) {
  const segment = (granularity: 'word' | 'grapheme') =>
    typeof Intl.Segmenter === 'function'
      ? Array.from(new Intl.Segmenter(zh ? 'zh' : 'en', { granularity }).segment(text), s => s.segment)
      : Array.from(text)
  const words = segment('word')
  for (let size = 34; size >= 16; size -= 2) {
    const font = '850 ' + size + 'px "Nunito Variable",system-ui'
    c.font = font
    const pieces: string[] = []
    for (const word of words) {
      if (pieces.length && /^[，。！？、；:：）》」”’.,;!?…\s]/.test(word)) {
        pieces[pieces.length - 1] += word
      } else if (c.measureText(word).width <= 337) pieces.push(word)
      else
        pieces.push(
          ...(typeof Intl.Segmenter === 'function'
            ? Array.from(
                new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(word),
                v => v.segment
              )
            : Array.from(word))
        )
    }
    const n = pieces.length,
      cost = new Array(n + 1).fill(Infinity),
      next = new Array(n + 1).fill(n)
    cost[n] = 0
    for (let i = n - 1; i >= 0; i--) {
      let line = ''
      for (let j = i; j < n; j++) {
        line += pieces[j]
        const width = c.measureText(line.trim()).width
        if (width > 337 && j > i) break
        const penalty = /[。！？.!?，,]$/.test(line.trim()) ? 0 : 1300
        const total = cost[j + 1] + 115000 + (337 - width) ** 2 + penalty
        if (total < cost[i]) {
          cost[i] = total
          next[i] = j + 1
        }
      }
    }
    const lines: string[] = []
    for (let i = 0; i < n; i = next[i]) lines.push(pieces.slice(i, next[i]).join('').trim())
    if (lines.length * size * 1.22 <= 118 || size === 16) return { lines, font, size }
  }
  throw new Error('Invalid text size')
}

// A folding postcard. While composing, only the message field moves the
// pen. During export a deterministic six-second timeline replaces typing.
export function postman(p: Profile, zh: boolean) {
  const actor = new Actor(p.drawing)
  let last: string | undefined, cached: ReturnType<typeof lettering> | undefined
  return (c: C, t: number, text: string, typing = -1) => {
    const composer = typing >= 0,
      beat = composer ? 4.36 : t % 6
    const approach = ease(beat / 1.42)
    const catchTime = clamp((beat - 1.36) / 0.44)
    const open = ease((beat - 1.84) / 0.61)
    const leave = ease((beat - 5.57) / 0.43)
    const k = open * (1 - leave)
    const spring = Math.sin(Math.PI * clamp((beat - 2.22) / 0.55))
    const pose = Math.sin(Math.PI * catchTime)
    const tap = composer ? Math.max(0, 1 - typing / 0.29) : 0
    c.save()
    const scale = c.canvas.width / 480
    c.setTransform(scale, 0, 0, scale, 0, 0)
    c.lineJoin = c.lineCap = 'round'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillStyle = '#c5d1ff'
    c.fillRect(0, 0, 480, 480)
    for (let i = 0; i < 17; i++) {
      c.fillStyle = i % 2 ? '#fffef6' : BLUE
      c.beginPath()
      c.moveTo(30 * i, 0)
      c.lineTo(30 * i + 12, 0)
      c.lineTo(30 * i - 3, 18)
      c.lineTo(30 * i - 15, 18)
      c.fill()
      c.fillStyle = i % 2 ? '#fffef6' : RED
      c.beginPath()
      c.moveTo(30 * i, 463)
      c.lineTo(30 * i + 12, 463)
      c.lineTo(30 * i - 3, 480)
      c.lineTo(30 * i - 15, 480)
      c.fill()
    }
    c.beginPath()
    c.roundRect(12, 12, 456, 456, 17)
    c.fillStyle = '#fff9e7'
    c.fill()
    c.lineWidth = 3
    c.strokeStyle = INK
    c.stroke()
    c.fillStyle = INK
    c.font = '700 25px "Fredoka Variable",system-ui'
    c.fillText('DoodleShift', 240, 43)
    path(c, 'M72 43 Q109 39 146 43 M335 43 Q389 40 412 42', '', INK, 2.3)
    // Dotted trail stays under the paper and out of the note.
    c.save()
    c.setLineDash([6, 9])
    path(c, 'M20 191 C106 58 274 99 225 156 C143 204 138 64 421 126', '', BLUE, 2.2)
    c.restore()
    const size = Math.min(126, 123 / actor.height)
    const x = mix(135, 239, k)
    const hit = pose * 0.25 + tap * 0.13
    const tilt = beat < 1.4 ? -0.12 : beat < 1.9 ? 0.18 : Math.sin(t * 3) * 0.03
    path(c, 'M43 397 Q219 400 427 397 M57 404 l36 0', '', INK, 2.6)
    actor.paint(c, {
      x,
      y: 396,
      time: t,
      size,
      mood:
        tap > 0.25
          ? 'surprise'
          : beat < 1.35
            ? 'curious'
            : beat < 1.82
              ? 'panic'
              : k > 0.85
                ? 'happy'
                : 'surprise',
      tilt,
      squash: hit - spring * 0.105,
      lift: spring * 19 + Math.sin(tap * Math.PI) * 11,
      gaze: k > 0.85 && beat > 3.7 ? [0, 0.05] : [0.92 - approach * 0.87, -0.95],
      carry: k > 0.65 ? 0 : pose,
      wave: k > 0.85 ? 0.43 + Math.sin(5 * t) * 0.07 : 0,
    })
    if (k < 0.98) {
      const u = clamp(beat / 1.36)
      const z = 1 - open + leave
      const px = beat > 5 ? mix(270, 552, leave) : mix(-79, 150, approach) + 223 * Math.sin(u * Math.PI)
      const py = beat > 5 ? mix(178, 60, leave) : mix(187, 263, approach) - 127 * Math.sin(u * Math.PI)
      plane(
        c,
        px,
        py,
        beat > 5 ? -0.2 : mix(-0.36, 0.39, approach) + Math.sin(u * Math.PI * 2) * 0.44,
        z * (1 + 0.08 * pose)
      )
    }
    if (k > 0) {
      c.save()
      c.translate(240, 154 + 85 * (1 - k))
      c.rotate(-0.029 + 0.2 * (1 - k) - 0.015 * tap)
      c.scale(0.5 + 0.5 * k, k + 0.049 * spring)
      c.beginPath()
      c.roundRect(-188, -74, 382, 161, 15)
      c.fillStyle = INK
      c.fill()
      c.beginPath()
      c.roundRect(-191, -80, 382, 161, 15)
      c.fillStyle = '#fffefa'
      c.fill()
      c.lineWidth = 3.3
      c.stroke()
      c.fillStyle = '#fdd964ee'
      c.fillRect(-58, -88, 116, 21)
      path(c, 'M185 -78 C178 -94 152 -81 184 -60 C216 -79 195 -94 185 -78Z', RED, INK, 2.3)
      if (!cached || last !== text) {
        cached = lettering(c, text, zh)
        last = text
      }
      const { lines, font, size } = cached
      c.font = font
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.fillStyle = INK
      for (const [i, line] of lines.entries())
        c.fillText(line, 0, 7 + (i - (lines.length - 1) / 2) * size * 1.22, 340)
      c.restore()
      if (k > 0.91) plane(c, 89, 310, -0.35 + 0.03 * Math.sin(t * 4), 0.64)
      if (k > 0.91) {
        path(c, 'M385 310l10 -15 M391 322l18 -5 M381 331l9 8', '', INK, 3.5)
      }
    }
    c.font = '700 24px "Fredoka Variable",system-ui'
    c.fillStyle = BLUE
    c.fillText((zh ? '纸飞机邮差  ·  ' : 'Air mail by  ') + p.name, 240, 424, 385)
    c.font = '800 15px "Nunito Variable",system-ui'
    c.fillStyle = INK
    c.fillText(
      zh ? '把 PNG 原图拖进画室，画一只回信。' : 'Drop this PNG into DoodleShift to draw a reply.',
      240,
      449,
      390
    )
    c.restore()
  }
}
