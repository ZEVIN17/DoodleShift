import type { Point } from './types'

export const clamp = (v: number, lo = 0, hi = 1) => Math.max(lo, Math.min(v, hi))
export const mix = (a: number, b: number, k: number) => a + (b - a) * k
export function ease(t: number) {
  const k = clamp(t)
  return k * k * (3 - 2 * k)
}

/** A device-independent stage. Time stops on hidden tabs, detached elements
 * and off-screen instances. The frame cap also bounds catch-up after sleep. */
export class Surface {
  c: CanvasRenderingContext2D
  w = 1
  h = 1
  reduced = matchMedia('(prefers-reduced-motion: reduce)')
  pointer: Point | null = null
  frame?: (dt: number) => void
  private id = 0
  private prev = 0
  private resize: ResizeObserver
  private visible = true
  private paused = false
  private ended = false
  private observer: IntersectionObserver
  private cleanup = new AbortController()
  constructor(public canvas: HTMLCanvasElement) {
    this.c = canvas.getContext('2d')!
    const options = { signal: this.cleanup.signal }
    canvas.addEventListener(
      'pointermove',
      e => {
        this.pointer = this.point(e)
      },
      options
    )
    canvas.addEventListener(
      'pointerleave',
      () => {
        this.pointer = null
      },
      options
    )
    canvas.addEventListener(
      'pointerup',
      e => {
        if (e.pointerType === 'touch') this.pointer = null
      },
      options
    )
    document.addEventListener('visibilitychange', this.schedule, options)
    this.resize = new ResizeObserver(this.measure)
    this.resize.observe(canvas)
    this.observer = new IntersectionObserver(([entry]) => {
      this.visible = entry.isIntersecting
      this.schedule()
    })
    this.observer.observe(canvas)
    this.measure()
  }
  point(e: PointerEvent): Point {
    const r = this.canvas.getBoundingClientRect()
    return [
      ((e.clientX - r.left) * this.w) / (r.width || 1),
      ((e.clientY - r.top) * this.h) / (r.height || 1),
    ]
  }
  measure = () => {
    const w = (this.w = Math.max(1, this.canvas.clientWidth))
    const h = (this.h = Math.max(1, this.canvas.clientHeight))
    const dpr = Math.min(devicePixelRatio || 1, 2, 4096 / Math.max(w, h))
    const px = Math.max(1, Math.round(w * dpr)),
      py = Math.max(1, Math.round(h * dpr))
    if (this.canvas.width !== px) this.canvas.width = px
    if (this.canvas.height !== py) this.canvas.height = py
    this.c.setTransform(this.canvas.width / w, 0, 0, this.canvas.height / h, 0, 0)
    if (this.paused) this.frame?.(0)
    this.schedule()
  }
  private tick = (ms: number) => {
    if (!this.id || this.ended) return
    const dt = (ms - this.prev) * 0.001
    this.id = requestAnimationFrame(this.tick)
    if (dt < 0.012 && this.prev) return
    this.prev = ms
    this.frame?.(Math.min(dt, 0.06))
  }
  pause(stop = true) {
    this.paused = stop
    this.schedule()
  }
  private schedule = () => {
    if (this.paused || !this.visible || document.hidden || this.ended) {
      cancelAnimationFrame(this.id)
      this.id = 0
    } else if (!this.id) {
      this.prev = performance.now()
      this.id = requestAnimationFrame(this.tick)
    }
  }
  destroy() {
    this.ended = true
    this.schedule()
    this.resize.disconnect()
    this.observer.disconnect()
    this.cleanup.abort()
  }
}
