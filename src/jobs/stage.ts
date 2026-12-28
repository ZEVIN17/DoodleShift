import { Actor } from '../engine/actor'
import { cardFile, type Member } from '../engine/passport'
import { t, $, button, zh } from '../site/ui'
import { saveFile } from '../site/files'
import { open } from '../site/share'
import type { C } from './paper'

export type Film = (c: C, seconds: number) => void
export interface Job {
  id: string
  title: () => string
  hint: () => string
  preview: (c: C, actor: Actor, t: number, cn: boolean) => void
  start: (s: Stage) => void
}
export type Desk = Map<string, unknown>

// Modal screens reuse one dialog. End the previous frame and every listener
// even when navigation swaps its contents without firing a close event.
export function screen(title: string, body: string, kind: string) {
  const d = open(title, body, 'workshop ' + kind)
  const controller = new AbortController()
  const { signal } = controller
  const root = $('.sheet', d)
  function end() {
    controller.abort()
  }
  d.addEventListener('close', end, { signal, once: true })
  const watch = new MutationObserver(() => {
    if (!root.isConnected) end()
  })
  watch.observe(document.querySelector('#app')!, { childList: true, subtree: true })
  signal.addEventListener('abort', () => watch.disconnect(), { once: true })
  return { signal, end, root, d }
}

export function run(signal: AbortSignal, fps: number, tick: (seconds: number, dt: number) => void) {
  let last = 0,
    id = 0,
    elapsed = 0
  const frame = (now: number) => {
    if (signal.aborted) return
    id = requestAnimationFrame(frame)
    if (last && now - last < 1000 / fps - 1) return
    const dt = last ? Math.max(0, Math.min(0.08, (now - last) / 1000)) : 0
    elapsed += dt
    last = now
    tick(elapsed, dt)
  }
  signal.addEventListener('abort', () => cancelAnimationFrame(id), { once: true })
  frame(performance.now())
}
export class Stage {
  readonly canvas: HTMLCanvasElement
  readonly signal: AbortSignal
  readonly body: HTMLElement
  readonly c: C
  readonly reduced = matchMedia('(prefers-reduced-motion:reduce)').matches
  readonly zh = zh
  readonly actor: Actor
  readonly title: string
  private saving = false
  constructor(
    readonly member: Member,
    readonly desk: Desk,
    job: Job,
    back?: () => void
  ) {
    this.title = job.title()
    const { root, signal, end } = screen(
      this.title,
      `<div class="sheet">
   ${back ? button('jobs-back', t('New jobs', '新工作'), 'back', 'sr') : ''}
   <div class="job-scene"><canvas id="job-scene" width="960" height="960" role="img"></canvas></div>
   <div class="instructions"></div>
  </div>`,
      'at-work ' + job.id
    )
    this.body = $('.instructions', root)
    this.canvas = $('#job-scene', root)
    this.c = this.canvas.getContext('2d')!
    this.actor = new Actor(member.drawing)
    this.canvas.setAttribute('aria-label', this.title + ' · ' + member.name)
    this.signal = signal
    if (back)
      $('#jobs-back', root).onclick = () => {
        end()
        back()
      }
  }
  loop(tick: (seconds: number, dt: number) => void, fps = 40) {
    run(this.signal, fps, tick)
  }
  paint(fn: (c: C) => void) {
    const c = this.c
    c.save()
    c.setTransform(2, 0, 0, 2, 0, 0)
    fn(c)
    c.restore()
  }
  point(e: PointerEvent): [number, number] {
    const b = this.canvas.getBoundingClientRect()
    return [((e.clientX - b.left) * 480) / b.width, ((e.clientY - b.top) * 480) / b.height]
  }
  exports(tip = '', extra = '') {
    return `<div class="job-gifts">
 ${button('job-png', 'PNG', 'down')}
 ${button('job-gif', 'GIF', 'movie')}${extra}</div>
 ${tip ? `<p class="small export-tip">${tip}</p>` : ''}
 <output id="job-feedback" role="status"></output>`
  }
  bind(
    draw: () => Film,
    still: number | (() => number),
    name: string,
    options?: { cast?: () => Member; extra: () => string }
  ) {
    const root = this.body
    const png = $<HTMLButtonElement>('#job-png', root)
    const gif = $<HTMLButtonElement>('#job-gif', root)
    const msg = $('#job-feedback', root)
    const exportFile = async (movie: boolean) => {
      if (this.saving) return
      this.saving = true
      const film = draw()
      const filename = 'doodleshift-' + name
      const busy = Array.from(
        root.querySelectorAll<
          HTMLButtonElement | HTMLTextAreaElement | HTMLInputElement | HTMLSelectElement
        >('button:enabled, textarea:enabled, input:enabled, select:enabled')
      )
      busy.forEach(el => (el.disabled = true))
      try {
        if (movie) {
          msg.textContent = t('Drawing…', '绘制中……')
          const { sceneLoop } = await import('../site/loop')
          const anim = await sceneLoop(film, n => (msg.textContent = n + '%'), this.signal)
          if (!this.signal.aborted) saveFile(anim, filename + '.gif')
        } else {
          const frame = document.createElement('canvas')
          frame.width = frame.height = 1200
          const g = frame.getContext('2d')!
          g.scale(2.5, 2.5)
          film(g, typeof still === 'function' ? still() : still)
          const out = await cardFile(
            frame,
            options?.cast?.() ?? this.member,
            undefined,
            undefined,
            false,
            options?.extra()
          )
          if (!this.signal.aborted) saveFile(out, filename + '.png')
        }
        msg.textContent = ''
      } catch {
        msg.textContent = t('Couldn’t save. Try again.', '保存失败，请再试一次。')
      } finally {
        this.saving = false
        busy.forEach(el => (el.disabled = false))
      }
    }
    png.onclick = () => void exportFile(false)
    gif.onclick = () => void exportFile(true)
  }
}
