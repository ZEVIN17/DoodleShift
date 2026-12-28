import { Shift, type Job, type Origin } from '../engine/shift'
import { Scene } from '../engine/scene'
import { drawItem, type Item } from '../engine/props'
import { Surface } from '../engine/surface'
import { encodeProfile, type Profile, cleanName } from '../engine/profile'
import { $, $$, t, toast, button, zh } from './ui'
import { underline } from './art'
import { cue } from './audio'
import { packPhoto, type Packed } from './packer'
import { saveFile } from './files'
import { social } from './social'
import { launchDesk } from './depart'
import { icon } from './icons'
import type { Invitation } from '../jobs/encore'
import { blank, type Member, type Stamps } from '../engine/passport'
import { current, update, durable } from './crew'

export function titleFor(job: Job) {
  return job === 'cart'
    ? t('Cart courier', '购物车搬运工')
    : job === 'pack'
      ? t('Photo packer', '照片打包员')
      : t('Desk buddy', '桌面玩伴')
}
export function personality(temper: Shift['actor']['temper']) {
  return {
    eager: t('Eager beaver', '干劲十足'),
    dreamy: t('Daydreamer', '爱做白日梦'),
    grumpy: t('Tiny grump', '有点暴脾气'),
    nervous: t('Worrywart', '紧张大师'),
  }[temper]
}
const names = [
  'Pip',
  'Crumbs',
  'Dumpling',
  'Zuzu',
  'Dot',
  'Miso',
  'Squig',
  'Beans',
  'Nib',
  'Roly',
  'Boop',
  'Wobble',
  'Spud',
  'Pickle',
  'Pogo',
  'Toast',
  'Pudding',
  'Smudge',
  'Ravioli',
  'Jimothy',
  'Waffles',
  'Pocket',
]
export class Workplace {
  state: Shift
  private scene: Scene
  private statusKey = ''
  private met = false
  // This draft survives a rename or a language change, only for this shift.
  private written = ''
  private nap = false
  private output?: Packed
  private error = ''
  private generation = 0
  private cleanup = new AbortController()
  // A shift owns its drafts. No list or rehearsal data enters the employee ID.
  private desk = new Map<string, unknown>()
  constructor(
    paper: Surface,
    public profile: Profile,
    origin: Origin | undefined,
    private home: () => void,
    private share: () => void,
    public marks: Stamps = blank(),
    private refresh: () => void = () => {},
    private guest?: Member
  ) {
    this.met = !guest
    const height = paper.h
    $('#tools').hidden = $('#invite').hidden = $('#shuffle').hidden = $('#life').hidden = true
    $('#job-tools').hidden = $('#more').hidden = $('#actions').hidden = false
    $('main').classList.add('hired')
    const s = (this.state = new Shift(
      profile.drawing,
      {
        cue,
        prank: true,
        deliver: (_item, _count, human) => {
          const m = this.memories()
          this.record({ ...m, trips: m.trips + 1, boss: m.boss || human })
        },
      },
      origin
    ))
    if (!profile.name) profile.name = names[s.actor.seed % names.length]
    this.render()
    paper.measure()
    if (origin) origin.y += (paper.h - height) * 0.03
    const area = $('.board')
    const opts = { signal: this.cleanup.signal }
    area.addEventListener(
      'dragover',
      e => {
        if (s.job === 'pack') {
          e.preventDefault()
          area.classList.add('dragged')
        }
      },
      opts
    )
    area.addEventListener('dragleave', () => area.classList.remove('dragged'), opts)
    area.addEventListener(
      'drop',
      e => {
        e.preventDefault()
        area.classList.remove('dragged')
        const file = e.dataTransfer?.files[0]
        if (file && s.job === 'pack') void this.photo(file)
      },
      opts
    )
    this.scene = new Scene(paper, s, zh, this.status, 66)
    cue('pop')
  }
  booth(other = this.guest, caption = this.written, sleeping = this.nap) {
    social(this.memories(), 'booth', this.refresh, other, caption, sleeping, (partner, text, nap) => {
      this.guest = partner
      this.written = text
      this.nap = nap
    })
  }
  memories() {
    return current(this.profile, this.marks)
  }
  record(marks: Stamps = this.marks, before?: string) {
    this.marks = update(this.profile, marks, before)
    this.refresh()
    if (!durable)
      toast(t('Storage unavailable. Take home a PNG ID.', '不能自动保存，请带走 PNG 员工证。'))
  }
  language() {
    this.render()
    this.scene.language(zh)
  }
  async openJobs(id = 'jobs', envelope?: { sender: Member; play: Invitation }) {
    const jobs = $<HTMLButtonElement>('#openings')
    jobs.disabled = true
    try {
      const { hall } = await import('../jobs/hall')
      if (jobs.isConnected && !this.cleanup.signal.aborted && !$('dialog[open]'))
        hall(this.memories(), this.desk, id, envelope, role => this.choose(role))
    } catch {
      toast(t('Couldn’t open the job board. Try again.', '工作簿没打开，再试一下。'))
    } finally {
      jobs.disabled = false
    }
  }
  render() {
    const { state: s } = this
    $('h1').innerHTML =
      `<span>${t('Meet', '认识一下')}</span> <button id="rename" title="${t('Rename', '改名')}"><em><bdi></bdi>${underline}</em>${icon('pen', 20)}</button>`
    $('h1 bdi').textContent = this.profile.name
    $('#rename').setAttribute('aria-label', t('Rename ', '改名 · ') + this.profile.name)
    $('#rename').onclick = () => this.rename()
    $('#job-tools').innerHTML = `
      <span class="prompt">${t('Pick a job', '挑个工作')}</span>
      ${button('focus', t('Focus buddy', '专注搭子'), 'clock', '', 'key job')}
      ${button('try-fish', t('Decision pond', '钓答案'), 'fish', '', 'key job')}
      ${button('try-show', t('Pocket stage', '口袋片场'), 'movie', '', 'key job')}
      ${button('end-shift', t('End shift', '下班'), 'back', '', 'key job')}
      ${button('openings', t('New jobs', '新工作'), 'ticket', '', 'key job')}`
    const labels = [
      t('Focus', '专注搭子'),
      t('Pond', '钓答案'),
      t('Stage', '口袋片场'),
      t('End shift', '下班'),
      t('Jobs', '新工作'),
    ]
    $$('#job-tools .job').forEach((el, i) => {
      const small = document.createElement('span')
      small.className = 'brief'
      small.textContent = labels[i]
      el.append(small)
    })
    $('#openings').onclick = () => void this.openJobs()
    $('#focus').onclick = () => launchDesk(this.memories())
    $('#try-fish').onclick = () => void this.openJobs('fish')
    $('#try-show').onclick = () => void this.openJobs('show')
    $('#end-shift').onclick = () => {
      this.choose('pet')
      $('#openings').focus({ preventScroll: true })
    }
    $('#actions').innerHTML = `
    <div class="traits">${icon('spark', 18)}${personality(s.actor.temper)}</div>
    <div id="ideas" hidden>
      ${button('booth', t('Photo booth', '双人合影'), 'camera', '', 'key')}
      ${button('mail', t('Paper plane', '纸飞机'), 'plane', '', 'key')}
    </div>
    <div class="counter" role="status"></div>
    <div id="products" hidden>${(['toast', 'apple', 'cake'] as const)
      .map((item, i) => {
        const name = [t('toast', '吐司'), t('apple', '苹果'), t('cake', '蛋糕')][i]
        return `<button class="key" data-item="${item}" title="${t('Add ', '加一份') + name}" aria-label="${t('Add ', '加一份') + name}"><canvas width="110" height="110"></canvas>+</button>`
      })
      .join('')}</div>
    <div id="helper" hidden>
      <button id="deliver" class="key primary">${t('Help deliver', '帮忙送一件')}</button>
      <button id="resume">${t('Swap back', '换回来')}</button>
    </div>
    <div id="photo" hidden>
      <input id="source" type="file" accept="image/jpeg,image/png,image/webp" hidden>
      ${button('pick', t('Pick photo', '选择照片'), 'file', '', 'key')}
      ${button('save', t('Save', '保存'), 'down', '', 'key primary')}
      <span id="result" role="status"></span>
    </div>
    <div class="aside" aria-live="polite"></div>`
    for (const b of $$('#products button')) {
      const item = b.dataset.item as Item
      drawItem($<HTMLCanvasElement>('canvas', b).getContext('2d')!, item, 55, 108, 106)
      b.onclick = () => {
        if (s.enqueue(item)) cue('tap')
        else toast(t('No room for another crumb.', '半颗面包屑都塞不下啦。'))
        this.status()
      }
    }
    $('#booth').onclick = () => this.booth()
    $('#mail').onclick = () => social(this.memories(), 'mail', this.refresh)
    $('#deliver').onclick = () => s.help()
    $('#resume').onclick = () => s.resume()
    const picker = $<HTMLInputElement>('#source')
    $('#pick').onclick = () => picker.click()
    picker.onchange = () => {
      const file = picker.files?.[0]
      if (file) void this.photo(file)
      picker.value = ''
    }
    $('#save').onclick = () => {
      if (this.output) saveFile(this.output.blob, this.output.name)
    }
    $('#more').innerHTML =
      button('redraw', t('Back to drawing', '回到画纸'), 'back') +
      button('share', t('Take home', '带它回家'), 'share', '', 'key primary')
    $('#redraw').onclick = this.home
    $('#share').onclick = this.share
    this.statusKey = ''
    this.status()
  }
  private choose(job: Job) {
    this.generation++
    this.state.setJob(job)
    this.scene.thumbnail = undefined
    this.error = ''
    this.output = undefined
    this.status()
    cue('tap')
  }
  private status = () => {
    const s = this.state
    const percent = Math.round(s.progress * 100)
    const sig = [
      s.job,
      s.phase,
      s.queue,
      s.count,
      s.helped,
      percent,
      !!this.output,
      this.error,
      s.awake,
      s.time - s.nudge > 1.5,
      Math.floor(Math.min(s.age, 12)),
    ].join('_')
    if (this.statusKey === sig) return
    this.statusKey = sig
    const cart = s.job === 'cart',
      pack = s.job === 'pack',
      manual = s.manual
    const surprise = manual || s.phase === 'stare' || s.phase === 'hire'
    $('#products').hidden = !cart || surprise
    $('#helper').hidden = !manual
    $('#photo').hidden = !pack
    $('#ideas').hidden = cart || pack || s.phase === 'intro'
    $('#actions .traits').hidden =
      cart || pack || s.phase === 'intro' || (s.time - s.nudge < 1.45 && innerWidth < 610)
    if (this.guest && !this.met && s.phase === 'idle') {
      this.met = true
      requestAnimationFrame(() => {
        if (!this.cleanup.signal.aborted && !$('dialog[open]') && s.job === 'pet') $('#booth').click()
      })
    }
    const label = $('.counter')
    label.hidden = !cart
    label.textContent = s.queue
      ? t(s.queue + ' waiting', s.queue + ' 件待送')
      : t(s.count + ' delivered', '已送 ' + s.count + ' 件')
    label.classList.toggle('red', s.queue >= 8)
    const aside = $('#actions .aside')
    let text = ''
    if (cart) {
      if (manual) text = t('Drag groceries into the cart.', '把左边的货拖进购物车。')
      else if (!surprise) {
        if (!s.queue && s.phase === 'idle')
          text = !s.count
            ? t('Tap a snack!', '点份零食！')
            : s.helped
              ? t('Great teamwork.', '合作愉快。')
              : t('Try eight at once…', '试试连点八次…')
        else if (s.queue >= 4) text = t('Uh oh.', '完了。')
      }
    } else if (pack) {
      const working = s.phase === 'working'
      $<HTMLButtonElement>('#pick').disabled = working
      $('#save').hidden = !this.output || working
      const result = $('#result')
      result.classList.toggle('error', !!this.error && !working)
      if (working) result.textContent = t('Packing ', '打包中 ') + percent + '%'
      else if (this.error)
        result.textContent =
          this.error === 'type'
            ? t('JPG, PNG or WebP, please.', '请用 JPG、PNG 或 WebP。')
            : this.error === 'large'
              ? t('Too big! Max 12 MB / 40 MP.', '太大了，最多 12 MB / 4000 万像素。')
              : t('I can’t read this photo. Try another?', '读不出这张照片，换张试试？')
      else if (this.output) {
        const { width, height, blob } = this.output
        result.textContent =
          width + ' × ' + height + ' · ' + Math.max(1, Math.round(blob.size / 1024)) + ' KB'
      } else
        result.textContent = t(
          'Drop a JPG, PNG or WebP · 12 MB max · stays here',
          '可拖入 JPG、PNG、WebP · 最大 12 MB · 仅在本机处理'
        )
    } else if (s.phase === 'idle' && s.time - s.nudge > 1.5 && s.awake && s.age < 5)
      text = t('Drag me around!', '拎起我试试！')
    aside.textContent = text
    $('#end-shift').hidden = !cart && !pack
    $('#openings').hidden = cart || pack
    $<HTMLButtonElement>('#openings').disabled = s.phase === 'intro'
    $('.prompt').textContent = s.job === 'pet' ? t('Pick a job', '挑个工作') : t('On shift', '上班中')
  }
  private async photo(file: File) {
    const s = this.state
    if (s.phase === 'working') return
    const token = ++this.generation
    this.output = undefined
    this.error = ''
    this.scene.thumbnail = undefined
    s.start()
    this.status()
    try {
      const result = await packPhoto(file, value => {
        if (this.generation === token) s.report(value)
      })
      if (token !== this.generation) return
      this.scene.thumbnail = result.preview
      this.output = result
      const m = this.memories()
      this.record({ ...m, photos: m.photos + 1 })
      s.resolve(true)
    } catch (e) {
      if (token !== this.generation) return
      const type = e instanceof Error ? e.message : ''
      this.error = type || 'broken'
      s.resolve(false)
    }
  }
  private rename() {
    const dialog = $<HTMLDialogElement>('#modal')
    dialog.className = 'mini'
    dialog.innerHTML = `<form method="dialog"><h2 id="modal-title">${t('Name tag', '姓名牌')}</h2><input maxlength="18" aria-label="${t('Name', '名字')}" required><div>${button('apply', t('Save name', '确定'), 'check', '', 'key primary')}<button type="button" id="cancel">${t('Cancel', '取消')}</button></div></form>`
    const input = $<HTMLInputElement>('input', dialog)
    input.value = this.profile.name
    $<HTMLButtonElement>('#apply').type = 'submit'
    $('#cancel').onclick = () => dialog.close()
    $('form', dialog).onsubmit = () => {
      const prev = encodeProfile(this.profile)
      const earned = this.memories()
      this.profile.name = cleanName(input.value)
      this.record(earned, prev)
      $('h1 bdi').textContent = this.profile.name
      $('#rename').setAttribute('aria-label', t('Rename ', '改名 · ') + this.profile.name)
      cue('pop')
    }
    dialog.showModal()
    input.select()
  }
  destroy() {
    this.cleanup.abort()
    this.generation++
    this.scene.destroy()
  }
}
