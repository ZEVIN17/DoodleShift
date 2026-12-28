import { Shift, type Layout } from './shift'
import { Surface, clamp, ease, mix } from './surface'
import { drawCart, drawItem, drawFile } from './props'
import { BLUE, RED, GREEN, GOLD, INK, type Point, type Pose } from './types'
type C = CanvasRenderingContext2D
const turn = 2 * Math.PI

function outline(
  c: C,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill: string,
  line: number
) {
  c.beginPath()
  c.roundRect(x, y, w, h, r)
  c.fillStyle = fill
  c.fill()
  c.lineWidth = line
  c.strokeStyle = INK
  c.stroke()
}
export function doodleLine(c: C, y: number, w: number) {
  c.strokeStyle = INK
  c.lineWidth = clamp(w / 350, 1, 2.6)
  c.beginPath()
  c.moveTo(w * 0.043, y + 1)
  c.bezierCurveTo(w * 0.227, y - 3, w * 0.53, y + 1, w * 0.954, y)
  c.moveTo(w * 0.067, y + 6)
  c.lineTo(w * 0.14, y + 5)
  c.moveTo(w * 0.837, y + 5)
  c.lineTo(w * 0.92, y + 6)
  c.stroke()
}
function pile(c: C, s: Shift, l: Layout) {
  const { floor, size, w, h } = l
  const manual = s.manual || s.phase === 'stare' || s.phase === 'hire'
  const extra = manual || s.phase === 'seek' ? 0 : 1
  const count = Math.min(10, s.queue - extra)
  const unit = Math.min(size * 0.5, h * 0.132, w * 0.111)
  for (let i = 0; i < count; i++) {
    if (s.hand && i === count - 1) continue
    const t = s.phase === 'stare' ? ease((s.age - i * 0.036) / 0.35) : 1
    c.save()
    const x = w * 0.097 + unit * (i % 3) * 0.72
    const y = floor - unit * (Math.floor(i / 3) * 0.77 + (i % 3 === 1 ? 0.11 : 0))
    c.translate(x, mix(-unit, y, t))
    c.rotate(0.19 * Math.sin(i * 52 + 1.1))
    drawItem(c, s.orders[s.queue - 1 - i], 0, 0, unit)
    c.restore()
  }
  if (s.hand && s.orders[0]) drawItem(c, s.orders[0], s.hand[0], s.hand[1] + unit * 0.48, unit * 1.25)
}

function snapshot(c: C, image: HTMLCanvasElement, x: number, y: number, width: number, angle: number) {
  c.save()
  c.translate(x, y - width * 0.5)
  c.rotate(angle)
  c.scale(width / 100, width / 100)
  outline(c, -50, -50, 100, 100, 4, '#fffefa', 3.5)
  c.drawImage(image, -42, -42, 84, 76)
  c.lineWidth = 3
  c.strokeStyle = INK
  c.beginPath()
  c.moveTo(-21, 41)
  c.lineTo(22, 41)
  c.stroke()
  c.restore()
}
function parcel(c: C, s: Shift, p: Pose, l: Layout, image?: HTMLCanvasElement) {
  const { size } = l
  const { age, phase } = s
  const head = p.y - size * s.actor.height - (p.lift ?? 0)
  const unit = size * 0.68
  if (phase === 'working') {
    if (image && s.progress > 0.45) snapshot(c, image, p.x, head, unit, 0.053 * Math.sin(s.time * 7))
    else drawFile(c, p.x, head + size * 0.026, unit)
    return
  }
  if (s.job === 'pack' && image && s.result === 'success') {
    const k = s.reduced || s.phase !== 'success' ? 1 : ease(s.age / 0.62)
    const rest = Math.min(l.h * 0.35, l.w * 0.28)
    snapshot(
      c,
      image,
      mix(p.x, l.w * 0.488, k),
      mix(head, l.floor - l.h * 0.02, k) - k * (1 - k) * size * 1.44,
      mix(unit, rest, k),
      -0.095 * k
    )
    return
  }
  if (!s.orders[0] || !['walk', 'catch', 'send'].includes(phase)) return
  let x = p.x,
    y = head + size * 0.007,
    tilt = 0
  if (phase === 'catch') {
    const t = clamp(age / 0.37)
    y = mix(-unit * 0.08, y, t * t)
    tilt = mix(-0.46, 0, t)
  } else if (phase === 'walk') {
    tilt = 0.055 * Math.sin(s.stride * turn)
  } else {
    const t = clamp((age - 0.16) / 0.45)
    x = mix(x, l.cartX, t)
    y = mix(y, l.floor - l.cartSize * 0.45, t) - 4 * t * (1 - t) * Math.min(size * 0.5, l.h * 0.13)
    tilt = s.reduced ? 0 : t * turn * 0.87
  }
  c.save()
  c.translate(x, y - unit * 0.5)
  c.rotate(tilt)
  drawItem(c, s.orders[0], 0, unit * 0.5, unit)
  c.restore()
}
function burst(c: C, x: number, y: number, r: number, t: number) {
  if (t < 0 || t > 1) return
  c.save()
  c.globalAlpha = 1 - ease((t - 0.54) / 0.46)
  const inks = [BLUE, GOLD, RED, GREEN, INK]
  for (let i = 0; i < 22; i++) {
    const a = i * 2.4
    c.save()
    c.translate(x + Math.cos(a) * r * t * 0.83, y + r * t * (t * 1.4 - 1.4 - (i % 6) * 0.13))
    c.rotate(a * t)
    c.fillStyle = inks[i % inks.length]
    c.fillRect(-0.022 * r, -0.013 * r, r * 0.075, r * 0.034)
    c.restore()
  }
  c.restore()
}

function offer(c: C, s: Shift, l: Layout, zh: boolean) {
  const w = Math.min(l.w * 0.78, l.h * 1.35, 386)
  const k = s.reduced ? 1 : ease(s.age * 5) * (1 + 0.09 * Math.sin(s.age * 18) * Math.exp(-s.age * 2.8))
  c.save()
  c.translate(l.w * 0.5, l.h * 0.53)
  c.scale(k, k)
  c.rotate(-0.09)
  const h = w * 0.4
  outline(c, -w / 2, -h / 2 + 5, w, h, w * 0.055, INK, 2)
  outline(c, -w / 2, -h / 2, w, h, w * 0.055, '#fff6d8', 3)
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillStyle = INK
  c.font = '900 ' + w * 0.054 + 'px "Nunito Variable",system-ui'
  c.fillText(zh ? '新员工  ·  购物车搬运工' : 'NEW EMPLOYEE   /   CART COURIER', 0, -h * 0.244)
  c.strokeStyle = c.fillStyle = '#e43b30'
  c.lineWidth = w * 0.011
  c.strokeRect(-w * 0.433, -h * 0.087, w * 0.866, h * 0.46)
  c.font = '700 ' + w * 0.11 + 'px "Fredoka Variable",system-ui'
  c.fillText(zh ? '你 被 录 用 了！' : 'YOU’RE HIRED!', 0, h * 0.13, w * 0.79)
  c.restore()
}
function comment(c: C, s: Shift, l: Layout, p: Pose, zh: boolean, headroom: number) {
  let label = ''
  const { age, phase } = s
  if (phase === 'stare') label = '...'
  else if (phase === 'proud') label = zh ? '搞定！' : 'Nailed it!'
  else if (phase === 'idle' && s.time - s.nudge < 1.4) label = zh ? '嗨！' : 'Hi!'
  else if ((phase === 'idle' && !s.awake) || phase === 'manual') label = 'z Z Z'
  else if (phase === 'failure') label = zh ? '糟糕！' : 'Oops!'
  else if (phase === 'success') label = zh ? '完工！' : 'Ta-da!'
  else if (phase === 'idle' && s.job === 'pet' && age > 5 && age < 8)
    label = zh ? '试试拎起我！' : 'Pick me up!'
  if (!label) return
  const fs = clamp(l.size * 0.167, 12, 27)
  c.font = '900 ' + fs + 'px "Nunito Variable",sans-serif'
  const w = c.measureText(label).width + fs * 1.1,
    h = fs * 1.75
  if (w > l.w * 0.39) return
  let y = l.floor - (s.actor.height * 1.07 + s.z) * l.size
  y = clamp(y, l.h * (s.job === 'pet' ? 0.225 : 0.38), l.floor - h * 1.2)
  if (s.job === 'pet') y = Math.min(l.floor - h * 0.85, Math.max(y, headroom + h * 0.62))
  const side = phase === 'idle' && s.time - s.nudge < 1.4 ? -1 : p.x < l.w * 0.58 ? 1 : -1
  const x = clamp(p.x + side * (l.size * 0.479 + w * 0.48), w * 0.5 + 5, l.w - w * 0.5 - 5)
  c.save()
  c.translate(x, y)
  c.rotate(-0.077 * side)
  outline(c, -w / 2, -h / 2, w, h, fs * 0.85, '#fffef8', clamp(fs * 0.11, 1.5, 3))
  c.beginPath()
  c.moveTo(-side * w * 0.3, h * 0.37)
  c.lineTo(-side * w * 0.45, h * 0.81)
  c.lineTo(-side * w * 0.1, h * 0.45)
  c.stroke()
  c.fill()
  c.fillStyle = INK
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillText(label, 0, 0)
  c.restore()
}

export function paintScene(
  c: C,
  s: Shift,
  l: Layout,
  zh = false,
  thumbnail?: HTMLCanvasElement,
  headroom = 0
) {
  const { w, h, size, floor, cartSize, cartX } = l
  c.clearRect(0, 0, w, h)
  c.save()
  c.lineJoin = c.lineCap = 'round'
  const p = s.pose(l)
  if (s.phase !== 'intro') doodleLine(c, floor, w)
  if (s.job === 'cart') {
    if ((s.phase === 'manual' || s.phase === 'stare' || s.phase === 'hire' || s.queue > 1) && s.queue)
      pile(c, s, l)
  } else if (s.job === 'pack') {
    const top = floor + 0.04 * h
    outline(c, w * 0.08, top, w * 0.84, h * 0.048, h * 0.025, '#fff9e9', 2)
    if (s.progress > 0.012) {
      c.fillStyle = s.result === 'failure' ? RED : GREEN
      c.beginPath()
      c.roundRect(
        w * 0.08 + 2,
        top + 2,
        (w * 0.84 - 4) * s.progress,
        Math.max(1, h * 0.048 - 4),
        h * 0.024
      )
      c.fill()
    }
  }
  s.actor.paint(c, p)
  parcel(c, s, p, l, thumbnail)
  if (s.job === 'cart') {
    const r = s.time - s.celebration
    const bounce = r < 0.46 && !s.reduced ? Math.sin(r * 15) * Math.exp(-3 * r) * 0.33 : 0
    drawCart(c, cartX, floor, cartSize * (1 + bounce), s.count)
    if (!s.reduced) burst(c, cartX, floor - cartSize * 0.5, size * 1.17, r * 1.1)
  } else if (!s.reduced) burst(c, p.x, p.y - size * 0.5, size, s.time - s.celebration)
  if (s.phase === 'hire') offer(c, s, l, zh)
  else comment(c, s, l, p, zh, headroom)
  c.restore()
}

/** Connect a deterministic shift to a canvas. No document-wide pointer or
 * keyboard listeners are installed on hosts. */
export class Scene {
  thumbnail?: HTMLCanvasElement
  private cleanup = new AbortController()
  private dragging?: {
    id: number
    offset: Point
    prev: Point
    time: number
    vx: number
    vz: number
    moved: boolean
    start: Point
  }
  private cargo?: number
  constructor(
    public paper: Surface,
    public state: Shift,
    private zh = false,
    private after?: () => void,
    headroom = 0
  ) {
    const { canvas } = paper
    const options = { signal: this.cleanup.signal }
    canvas.addEventListener('pointerdown', this.down, options)
    canvas.addEventListener('pointermove', this.move, options)
    for (const event of ['pointerup', 'pointercancel', 'lostpointercapture'] as const)
      canvas.addEventListener(event, this.up, options)
    canvas.addEventListener(
      'pointerleave',
      () => {
        canvas.style.cursor = 'default'
      },
      options
    )
    paper.frame = dt => {
      const { w, h, c, pointer, reduced } = paper
      const l = state.layout(w, h)
      state.reduced = reduced.matches
      state.step(dt, l, pointer)
      paintScene(c, state, l, this.zh, this.thumbnail, headroom)
      this.after?.()
    }
    canvas.style.cursor = 'default'
    paper.frame(0)
  }
  private get layout() {
    return this.state.layout(this.paper.w, this.paper.h)
  }
  private onBody(x: number, y: number, l: Layout) {
    const s = this.state,
      p = s.pose(l)
    return (
      !s.busy &&
      Math.abs(p.x - x) < l.size * 0.68 &&
      y > p.y - (p.lift ?? 0) - l.size * s.actor.height &&
      y < p.y - (p.lift ?? 0) + 12
    )
  }
  private down = (e: PointerEvent) => {
    if (!e.isPrimary || e.button !== 0) return
    const s = this.state,
      p = this.paper.point(e),
      [x, y] = p,
      l = this.layout
    if (s.manual && x < l.w * 0.36) {
      s.hand = p
      this.cargo = e.pointerId
    } else if (this.onBody(x, y, l) && s.grab()) {
      this.dragging = {
        id: e.pointerId,
        offset: [s.x * l.w - x, l.floor - s.z * l.size - y],
        prev: p,
        time: e.timeStamp,
        vx: 0,
        vz: 0,
        moved: false,
        start: p,
      }
    } else {
      s.notice()
      return
    }
    this.paper.canvas.setPointerCapture(e.pointerId)
    this.paper.canvas.style.cursor = 'grabbing'
  }
  private move = (e: PointerEvent) => {
    const s = this.state,
      p = this.paper.point(e),
      [x, y] = p,
      l = this.layout,
      d = this.dragging
    if (s.manual && this.cargo === e.pointerId) {
      s.hand = p
      return
    }
    if (d && e.pointerId === d.id) {
      if (Math.hypot(x - d.start[0], y - d.start[1]) > 4) d.moved = true
      if (d.moved) {
        const dt = clamp((e.timeStamp - d.time) * 0.001, 0.008, 0.08)
        d.vx = mix(d.vx, (x - d.prev[0]) / l.w / dt, 0.61)
        d.vz = mix(d.vz, (d.prev[1] - y) / l.size / dt, 0.61)
        d.time = e.timeStamp
        d.prev = p
        s.moveGrab(x + d.offset[0], y + d.offset[1], l)
      }
    } else {
      s.notice()
      this.paper.canvas.style.cursor =
        this.onBody(x, y, l) || (s.manual && x < l.w * 0.36) ? 'grab' : 'default'
    }
  }
  private up = (e: PointerEvent) => {
    const s = this.state,
      d = this.dragging
    if (this.cargo === e.pointerId) {
      const [x] = this.paper.point(e)
      if (e.type === 'pointerup' && x > this.paper.w * 0.7) s.help()
      this.cargo = undefined
      s.hand = null
    }
    if (d && e.pointerId === d.id) {
      const f = clamp(1 - (e.timeStamp - d.time) / 130)
      s.release(d.vx * f, d.vz * f)
      if (!d.moved && e.type === 'pointerup') s.poke()
      this.dragging = undefined
    }
    this.paper.canvas.style.cursor = 'default'
  }
  language(zh: boolean) {
    this.zh = zh
  }
  destroy() {
    this.cleanup.abort()
    this.paper.frame = undefined
  }
}
