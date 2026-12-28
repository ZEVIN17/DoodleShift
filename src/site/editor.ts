import { Actor, paintInk, inkBounds } from '../engine/actor'
import { type Drawing, type Stroke, type Point, BLUE, INK } from '../engine/types'
import { samples } from '../engine/samples'
import { MAX_POINTS, MAX_STROKES, type Profile } from '../engine/profile'
import { Surface, clamp } from '../engine/surface'
import { $, $$, colors, t, toast } from './ui'
import { cue } from './audio'

export type Sheet = {
  remembered?: string
  drawing: Drawing
  sample: number
  width: number
  height: number
  offset?: Point
}
export type Session = { sheet: Sheet; undo: Sheet[]; redo: Sheet[]; color: string; current: number }
type Start = { x: number; y: number; size: number; alive: boolean }
const round = (v: number) => Math.round(v * 10) / 10
const count = (d: Drawing) => d.reduce((n, s) => n + s.points.length, 0)

function distance(p: Point, a: Point, b: Point) {
  const dx = b[0] - a[0],
    dy = b[1] - a[1]
  const amount = clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1))
  return Math.hypot(p[0] - a[0] - dx * amount, p[1] - a[1] - dy * amount)
}
// Erasing splits a path instead of covering the paper with white paint.
// Removing ink reopens shapes and changes both the face and limb anchors.
function cut(drawing: Drawing, from: Point, to: Point, radius: number) {
  const out: Drawing = []
  for (const s of drawing) {
    const r = radius + s.size / 2
    if (!s.points.some(p => distance(p, from, to) < r)) {
      out.push(s)
      continue
    }
    let path: Point[] = []
    for (const p of s.points) {
      if (distance(p, from, to) >= r) {
        path.push(p)
        continue
      }
      if (path.length) out.push({ ...s, points: path })
      path = []
    }
    if (path.length) out.push({ ...s, points: path })
  }
  return out
}

export class Editor {
  private sheet: Sheet
  private undo: Sheet[] = []
  private redo: Sheet[] = []
  private color = BLUE
  private erasing = false
  private penSize = 7
  private before?: Sheet
  private pointerId?: number
  private last: Point = [0, 0]
  private total = 0
  private atLimit = false
  private preview: Actor
  private current = 0
  private dirty = true
  private age = 0
  private cleanup = new AbortController()
  private cache = new WeakMap<Stroke, Path2D>()
  private hand: Point | null = null
  constructor(
    private paper: Surface,
    private run: (profile: Profile, start: Start) => void,
    initial?: Session
  ) {
    this.sheet = initial?.sheet ?? this.fresh(0)
    if (initial) {
      this.undo = initial.undo
      this.redo = initial.redo
      this.color = initial.color
      this.current = initial.current
    }
    this.preview = new Actor(this.sheet.drawing.length ? this.sheet.drawing : samples[0].drawing)
    const opts = { signal: this.cleanup.signal }
    const { canvas } = paper
    canvas.addEventListener('pointerdown', this.begin, opts)
    canvas.addEventListener('pointermove', this.move, opts)
    canvas.addEventListener('pointerup', this.end, opts)
    canvas.addEventListener(
      'pointerleave',
      () => {
        this.dirty = true
      },
      opts
    )
    canvas.addEventListener('pointercancel', this.end, opts)
    canvas.addEventListener('lostpointercapture', this.end, opts)
    window.addEventListener('keydown', this.key, opts)
    window.addEventListener(
      'pointermove',
      e => {
        if (e.pointerType === 'touch') return
        this.hand = paper.point(e)
      },
      opts
    )
    new ResizeObserverWithSignal(
      canvas,
      () => {
        this.dirty = true
      },
      this.cleanup.signal
    )
    $('#bring').onclick = () => this.bring()
    $('#clear').onclick = () => this.change(this.fresh())
    $('#shuffle').onclick = () => {
      this.current = (Math.max(this.current, this.sheet.sample) + 1) % samples.length
      this.change(this.fresh(this.current))
    }
    $('#undo').onclick = () => this.travel(this.undo, this.redo)
    $('#redo').onclick = () => this.travel(this.redo, this.undo)
    $('#pen').onclick = () => {
      this.erasing = false
      this.ui()
    }
    $('#eraser').onclick = () => {
      this.erasing = true
      this.ui()
    }
    for (const n of $$('#tools [data-color]'))
      n.onclick = () => {
        this.color = n.dataset.color!
        this.erasing = false
        this.ui()
        cue('pen')
      }
    paper.frame = this.draw
    this.ui()
    this.draw(0)
  }
  snapshot(): Session {
    return {
      sheet: this.sheet,
      undo: this.undo,
      redo: this.redo,
      color: this.color,
      current: this.current,
    }
  }
  get profile(): Profile {
    const { sample, drawing } = this.sheet
    return { name: this.sheet.remembered ?? samples[sample]?.name ?? '', drawing }
  }
  get hasInk() {
    return this.sheet.drawing.length > 0
  }
  private fresh(sample = -1): Sheet {
    return {
      sample,
      drawing: samples[sample]?.drawing ?? [],
      width: this.paper.w,
      height: this.paper.h,
    }
  }
  private transform() {
    const { width, height } = this.sheet,
      { w, h } = this.paper
    const k = Math.min(w / width, h / height)
    const [cx, cy] = this.sheet.offset ?? [width / 2, height / 2]
    return { k, x: w / 2 - cx * k, y: h / 2 - cy * k }
  }
  private pos(e: PointerEvent): Point {
    const [px, py] = this.paper.point(e),
      { x, y, k } = this.transform()
    return [round((clamp(px, 0, this.paper.w) - x) / k), round((clamp(py, 0, this.paper.h) - y) / k)]
  }
  private begin = (e: PointerEvent) => {
    if (!e.isPrimary || e.button !== 0 || this.pointerId !== undefined) return
    e.preventDefault()
    const { canvas } = this.paper
    this.before = this.sheet
    // The first pen stroke replaces a demonstration. The eraser instead
    // brings its outline to the paper at the exact preview position.
    if (this.sheet.sample >= 0 && this.erasing) {
      const { x, y, size } = this.start(this.preview)
      const { bounds: b, height } = this.preview,
        k = size / b.size
      this.sheet = {
        ...this.fresh(),
        drawing: this.sheet.drawing.map(s => ({
          color: s.color,
          size: round(clamp(s.size * k, 1, 80)),
          points: s.points.map(([u, v]) => [
            round(x + (u - b.x) * k),
            round(y - size * height + (v - b.y + b.height) * k),
          ]),
        })),
      }
    } else if (this.sheet.sample >= 0 || !this.hasInk) this.sheet = this.fresh()
    const p = this.pos(e)
    this.total = count(this.sheet.drawing)
    this.atLimit = false
    if (!this.erasing && (this.total >= MAX_POINTS || this.sheet.drawing.length >= MAX_STROKES)) {
      toast(t('The paper is full. Try the eraser.', '纸满啦，试试橡皮。'))
      this.before = undefined
      return
    }
    this.pointerId = e.pointerId
    canvas.setPointerCapture(e.pointerId)
    this.last = p
    if (this.erasing) this.erase(p)
    else {
      const size = round(clamp(this.penSize / this.transform().k, 1, 50))
      const s: Stroke = { color: this.color, size, points: [p] }
      this.sheet = { ...this.sheet, drawing: [...this.sheet.drawing, s] }
      this.total++
    }
    cue('pen')
    this.ui()
  }
  private erase(p: Point) {
    const result = cut(this.sheet.drawing, this.last, p, 13 / this.transform().k)
    if (result.length <= MAX_STROKES) this.sheet = { ...this.sheet, drawing: result }
    else this.atLimit = true
  }
  private move = (e: PointerEvent) => {
    if (this.erasing) this.dirty = true
    if (e.pointerId !== this.pointerId) return
    const batch = e.getCoalescedEvents?.() ?? []
    for (const point of batch.length ? batch : [e]) {
      const p = this.pos(point),
        [x, y] = this.last
      if (this.erasing) this.erase(p)
      else {
        const s = this.sheet.drawing.at(-1)!
        const d = Math.hypot(p[0] - x, p[1] - y)
        if (d < 0.85) continue
        const n = Math.ceil(d / 4)
        if (this.total + n > MAX_POINTS) {
          this.atLimit = true
          break
        }
        for (let i = 1; i <= n; i++)
          s.points.push([round(x + ((p[0] - x) * i) / n), round(y + ((p[1] - y) * i) / n)])
        this.total += n
        this.cache.delete(s)
      }
      this.last = p
      this.dirty = true
    }
  }
  private end = (e: PointerEvent) => {
    if (e.pointerId !== this.pointerId) return
    if (e.type === 'pointerup') this.move(e)
    this.pointerId = undefined
    // A rotation can expose margins outside the previous paper rectangle.
    // Grow the logical sheet to include any marks drawn in those margins.
    if (!this.erasing && this.hasInk) {
      const b = inkBounds([this.sheet.drawing.at(-1)!])
      const { width, height } = this.sheet
      const [cx, cy] = this.sheet.offset ?? [width / 2, height / 2]
      const nextWidth = Math.max(width, b.width + 2 * Math.abs(cx - b.x))
      const nextHeight = Math.max(height, b.height + 2 * Math.abs(cy - b.y + b.height / 2))
      this.sheet = { ...this.sheet, width: nextWidth, height: nextHeight, offset: [cx, cy] }
    }
    if (this.before) this.record(this.before)
    this.before = undefined
    if (this.atLimit) toast(t('That’s one very full sheet!', '这张纸装满了！'))
    this.ui()
  }
  private record(snapshot: Sheet) {
    this.undo.push(snapshot)
    if (this.undo.length > 48) this.undo.shift()
    this.redo = []
  }
  private change(next: Sheet) {
    if (this.before) return
    this.record(this.sheet)
    this.load(next)
  }
  private travel(source: Sheet[], dest: Sheet[]) {
    if (this.before || !source.length) return
    dest.push(this.sheet)
    this.load(source.pop()!)
  }
  private load(next: Sheet) {
    this.sheet = next
    this.erasing = false
    if (next.sample >= 0) {
      this.preview = new Actor(next.drawing)
      this.age = 0
      this.current = next.sample
      this.color = next.drawing[0].color
    }
    this.ui()
    cue('tap')
  }
  private ui() {
    this.dirty = true
    const returning = !!this.sheet.remembered
    $('#invite').firstChild!.textContent = returning
      ? t('I saved your spot!', '给你留着座呢！')
      : t('Draw here!', '在这里画！')
    const bringLabel = returning ? t('Back to work', '一起上班') : t('Bring to life', '让它活过来')
    $('#bring span').textContent = bringLabel
    $('#bring').title = bringLabel
    $('#bring').setAttribute('aria-label', bringLabel)
    $('#invite').hidden = (this.sheet.sample === -1 && this.hasInk) || !!this.before
    $('#shuffle').hidden = (this.sheet.sample === -1 && this.hasInk) || !!this.before
    $('#pen').setAttribute('aria-pressed', String(!this.erasing))
    $('#eraser').setAttribute('aria-pressed', String(this.erasing))
    for (const n of $$('#tools [data-color]'))
      n.setAttribute('aria-pressed', String(n.dataset.color === this.color && !this.erasing))
    $<HTMLButtonElement>('#undo').disabled = !this.undo.length
    $<HTMLButtonElement>('#redo').disabled = !this.redo.length
    $<HTMLButtonElement>('#clear').disabled = !this.hasInk
    $<HTMLButtonElement>('#bring').disabled = !this.hasInk
    this.paper.canvas.style.cursor = this.erasing ? 'cell' : 'crosshair'
  }
  private key = (e: KeyboardEvent) => {
    if ($('dialog[open]') || this.before || e.isComposing || e.altKey) return
    const key = e.key.toLowerCase()
    if (e.metaKey || e.ctrlKey) {
      if (key === 'z' || key === 'y') {
        e.preventDefault()
        $(e.shiftKey || key === 'y' ? '#redo' : '#undo').click()
      }
    } else if (key === 'p' || key === 'e') $(key === 'p' ? '#pen' : '#eraser').click()
    else if (/^[1-6]$/.test(key)) $(`[data-color="${colors[Number(key) - 1]}"]`).click()
  }
  private start(a: Actor): Start {
    const { w, h } = this.paper
    if (this.sheet.sample >= 0) {
      const small = w < 530
      const size = Math.min(w * (small ? 0.51 : 0.38), h * (small ? 0.59 : 0.62), (h * 0.71) / a.height)
      return { x: w / 2, y: h * (small ? 0.598 : 0.51) + (size * a.height) / 2, size, alive: true }
    }
    const { k, x, y } = this.transform(),
      b = a.bounds
    return { x: b.x * k + x, y: b.y * k + y, size: b.size * k, alive: false }
  }
  private draw = (dt: number) => {
    const { c, w, h, reduced, pointer } = this.paper
    if (!this.dirty && (this.sheet.sample === -1 || reduced.matches)) return
    this.dirty = false
    this.age += dt
    c.clearRect(0, 0, w, h)
    if (this.sheet.sample >= 0) {
      const actor = this.preview,
        pos = this.start(actor)
      const time = reduced.matches ? 1.3 : this.age
      const phase = (time + 0.37) % 6.6
      const gaze: Point = this.hand
        ? [clamp((this.hand[0] - pos.x) / 150, -1, 1), clamp((this.hand[1] - h * 0.5) / 135, -1, 1)]
        : [0.4 * Math.sin(time * 2), 0.1]
      actor.paint(c, {
        ...pos,
        time,
        gaze,
        wave: phase <= 1 ? phase : 0,
        mood: phase < 0.84 ? 'happy' : 'curious',
      })
    } else {
      const { k, x, y } = this.transform()
      c.save()
      c.translate(x, y)
      c.scale(k, k)
      for (const stroke of this.sheet.drawing) {
        const path = this.cache.get(stroke)
        if (path) {
          c.fillStyle = stroke.color
          c.fill(path)
        } else {
          const paths: Path2D[] = []
          paintInk(c, [stroke], paths)
          this.cache.set(stroke, paths[0])
        }
      }
      c.restore()
    }
    if (this.erasing && pointer) {
      c.beginPath()
      c.arc(...pointer, 13, 0, 2 * Math.PI)
      c.fillStyle = '#ffffff88'
      c.fill()
      c.strokeStyle = INK
      c.lineWidth = 1
      c.stroke()
    }
  }
  bring() {
    if (!this.hasInk || this.before) return
    this.run(this.profile, this.start(new Actor(this.sheet.drawing)))
  }
  destroy() {
    this.cleanup.abort()
    this.paper.frame = undefined
  }
}

class ResizeObserverWithSignal extends ResizeObserver {
  constructor(target: HTMLElement, callback: ResizeObserverCallback, signal: AbortSignal) {
    super(callback)
    this.observe(target)
    signal.addEventListener('abort', () => this.disconnect(), { once: true })
  }
}
