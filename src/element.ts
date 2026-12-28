import { Surface, ease, mix } from './engine/surface'
import { Shift, type Job } from './engine/shift'
import { Scene, doodleLine } from './engine/scene'
import { decodeProfile, encodeProfile } from './engine/profile'
import { parseMotion, motionFromExtra } from './jobs/motion'
import { perform as onStage } from './jobs/theatre'
import { poseAt, floor, roll, type Take } from './jobs/rehearsal'
import { readCard, readDelivery } from './engine/passport'
import { samples } from './engine/samples'
import type { Item } from './engine/props'

/** Self-contained browser adapter. It never reads form values or looks for
 * buttons outside the custom element. Host code explicitly reports activity. */
export class DoodleShift extends HTMLElement {
  static observedAttributes = ['doodle', 'job', 'paused', 'lang', 'motion']
  private readonly canvas = document.createElement('canvas')
  private readonly message = document.createElement('span')
  private surface?: Surface
  private scene?: Scene
  private worker?: Shift
  private serial = 0
  private importNumber = 0
  private nameTag = ''
  private connected = false
  private motionRead = 0
  private take?: Take
  private playTime: number | null = null
  constructor() {
    super()
    const root = this.attachShadow({ mode: 'open' })
    const style = document.createElement('style')
    style.textContent =
      ':host{display:block;width:320px;max-width:100%;height:180px}:host([hidden]){display:none}canvas{display:block;width:100%;height:100%;touch-action:none}canvas[hidden]{display:none}span{font:600 15px/1.5 system-ui;color:inherit}'
    this.canvas.tabIndex = 0
    this.canvas.setAttribute('role', 'button')
    this.canvas.addEventListener('pointerdown', () => {
      this.playTime = null
    })
    this.canvas.addEventListener('keydown', e => {
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault()
        this.poke()
      }
    })
    root.append(style, this.canvas, this.message)
  }
  connectedCallback() {
    this.connected = true
    this.init()
  }
  disconnectedCallback() {
    this.connected = false
    this.dispose()
  }
  attributeChangedCallback(attr: string, old: string | null, value: string | null) {
    if (!this.connected || old === value) return
    if (attr === 'motion') {
      this.motionRead++
      this.playTime = null
      this.take = value ? parseMotion(value) : undefined
      return
    }
    if (attr === 'paused') {
      this.surface?.pause(value !== null)
      return
    }
    if (attr === 'lang' && this.scene) {
      const zh = this.lang.startsWith('zh')
      this.canvas.setAttribute('aria-label', (zh ? '点一下 ' : 'Poke ') + this.nameTag)
      this.scene.language(zh)
      this.surface?.frame?.(0)
      return
    }
    if (attr === 'job' && this.worker) {
      this.playTime = null
      this.serial++
      this.worker.setJob(this.defaultJob())
      return
    }
    this.init()
  }
  private defaultJob(): Job {
    const job = this.getAttribute('job')
    return job === 'cart' || job === 'pack' ? job : 'pet'
  }
  private emit(name: string, detail: unknown) {
    this.dispatchEvent(new CustomEvent('shift:' + name, { detail, bubbles: true, composed: true }))
  }
  private dispose() {
    this.importNumber++
    this.motionRead++
    this.playTime = null
    this.take = undefined
    this.serial++
    this.scene?.destroy()
    this.surface?.destroy()
    this.scene = this.surface = this.worker = undefined
  }
  private init() {
    this.dispose()
    const code = this.getAttribute('doodle')
    const zh = this.lang.startsWith('zh')
    let profile
    try {
      profile = code === null ? samples[0] : decodeProfile(code)
    } catch {
      this.message.textContent = zh ? '员工证读不出来。' : 'Couldn’t read this doodle.'
      this.canvas.hidden = true
      this.emit('error', { reason: 'invalid-profile' })
      return
    }
    this.nameTag = profile.name
    this.canvas.hidden = false
    this.message.textContent = ''
    this.canvas.setAttribute('aria-label', (zh ? '点一下 ' : 'Poke ') + profile.name)
    this.surface = new Surface(this.canvas)
    this.worker = new Shift(profile.drawing, {
      deliver: (item, count, human) => this.emit('delivery', { item, count, human }),
      change: phase => this.emit('state', { phase }),
    })
    this.worker.setJob(this.defaultJob())
    this.scene = new Scene(this.surface, this.worker, zh)
    this.take = parseMotion(this.getAttribute('motion') ?? '')
    const frame = this.surface.frame!
    this.surface.frame = dt => {
      if (this.playTime === null || !this.take || !this.worker || !this.surface) {
        frame(dt)
        return
      }
      this.playTime += dt
      const { w, h, c, reduced } = this.surface
      const brief = reduced.matches
      if (this.playTime >= (brief ? 0.8 : roll + 0.6)) {
        this.playTime = null
        this.worker.notice()
        frame(0)
        this.emit('performed', { name: this.nameTag })
        return
      }
      const t = brief ? 1.25 : this.playTime
      const stageFloor = 0.875 * h
      c.clearRect(0, 0, w, h)
      c.save()
      c.lineJoin = c.lineCap = 'round'
      doodleLine(c, stageFloor, w)
      const pose = poseAt(this.take, t)
      // Pull back to fit the full jump and return to the original idle position.
      const entering = brief ? 1 : ease(Math.min(t, roll + 0.6 - t) / 0.26)
      const home = this.worker.pose(this.worker.layout(w, h))
      const k = Math.min(w / 480, stageFloor / 330)
      const size = Math.min(136, 128 / this.worker.actor.height)
      const zoom = mix(home.size / size, k, entering)
      const x = mix(home.x, w / 2 + (pose.x - 240) * k, entering)
      const y = mix(home.y - (home.lift ?? 0), stageFloor + (pose.y - floor) * k, entering)
      c.translate(x, y)
      c.scale(zoom, zoom)
      c.translate(-pose.x, -pose.y)
      onStage(c, this.worker.actor, pose, t, false)
      c.restore()
    }
    this.surface.pause(this.hasAttribute('paused'))
    this.emit('ready', { name: profile.name, temper: this.worker.actor.temper })
  }
  /** A host selects the file. Invalid or superseded reads leave the old worker in place. */
  async loadCard(file: Blob) {
    if (!this.connected) return false
    const attempt = ++this.importNumber
    try {
      const [p] = await readCard(file)
      if (!this.connected || attempt !== this.importNumber) return false
      this.setAttribute('doodle', encodeProfile(p))
      return true
    } catch {
      return false
    }
  }
  /** Explicit opt-in. Keep this worker and import only the choreography. */
  async learn(file: Blob) {
    if (!this.connected || !this.worker) return false
    const attempt = ++this.motionRead
    try {
      const { extra, items } = await readDelivery(file)
      if (!this.connected || this.motionRead !== attempt || items.length !== 1) return false
      const code = motionFromExtra(extra)
      if (!code) return false
      this.setAttribute('motion', code)
      return true
    } catch {
      return false
    }
  }
  /** Never clear deliveries or interrupt a host's tracked task. */
  perform() {
    if (
      !this.worker ||
      this.worker.job !== 'pet' ||
      this.worker.hold ||
      !this.take ||
      this.playTime !== null
    )
      return false
    this.playTime = 0
    this.surface?.frame?.(0)
    return true
  }
  get performing() {
    return this.playTime !== null
  }
  get status() {
    const s = this.worker
    return s
      ? {
          phase: s.phase,
          job: s.job,
          count: s.count,
          queue: s.queue,
          progress: s.progress,
          temper: s.actor.temper,
        }
      : null
  }
  poke() {
    this.playTime = null
    this.worker?.poke()
  }
  deliver(item: Item = 'toast') {
    if (!this.worker || !['toast', 'apple', 'cake'].includes(item)) return false
    if (this.worker.job !== 'cart') this.setAttribute('job', 'cart')
    return this.worker.enqueue(item)
  }
  start() {
    if (this.worker && this.worker.job !== 'pack') this.setAttribute('job', 'pack')
    this.serial++
    this.worker?.start()
  }
  progress(ratio: number) {
    this.worker?.report(ratio)
  }
  success() {
    if (this.worker?.job !== 'pack') this.start()
    this.serial++
    this.worker?.resolve(true)
  }
  fail() {
    if (this.worker?.job !== 'pack') this.start()
    this.serial++
    this.worker?.resolve(false)
  }
  reset() {
    if (this.connected) this.init()
  }
  async track<T>(task: PromiseLike<T>): Promise<T> {
    this.start()
    const token = this.serial
    try {
      const value = await task
      if (this.serial === token) this.success()
      return value
    } catch (error) {
      if (this.serial === token) this.fail()
      throw error
    }
  }
}
if (!customElements.get('doodle-shift')) customElements.define('doodle-shift', DoodleShift)
