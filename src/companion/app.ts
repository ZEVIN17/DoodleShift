import { encodeProfile } from '../engine/profile'
import { Actor } from '../engine/actor'
import { samples } from '../engine/samples'
import { blank, cardFile, restore } from '../engine/passport'
import { current, update, clockKey } from '../site/crew'
import { cue, unlock, muted, toggle } from '../site/audio'
import { icon } from '../site/icons'
import { saveFile } from '../site/files'
import {
  lengths,
  ready,
  remaining,
  digits,
  finish,
  suspend,
  resume,
  readClock,
  type Clock,
} from './clock'
import { punchline, souvenir } from './postcard'
import { sketch } from './stage'
import { terminal } from './terminal'
import { watch, type DeskEvent } from './watch'

const root = document.querySelector('main')!
const el = <T extends HTMLElement = HTMLElement>(id: string) => root.querySelector<T>('#' + id)!
const cli = document.body.dataset.mode === 'terminal'
const fragment = location.hash.slice(1)
const pass = document.body.dataset.pass || fragment.slice(3)
let zh = document.body.dataset.lang
  ? document.body.dataset.lang === 'zh'
  : fragment
    ? fragment.startsWith('zh.')
    : navigator.language.startsWith('zh')
const t = (a: string, b: string) => (zh ? b : a)
function openID() {
  try {
    return pass ? restore(pass) : { ...samples[0], ...blank() }
  } catch {
    root.textContent = t(
      'This ID cannot be read. Try the original file.',
      '读不出这张员工证，请重试原文件。'
    )
    return null
  }
}
const parsed = openID()
if (parsed) start(parsed)
function start(original: NonNullable<typeof parsed>) {
  let member = current(original, original)
  const actor = new Actor(member.drawing)
  const key = clockKey(encodeProfile(member))
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const pinAPI = (
    window as Window & {
      documentPictureInPicture?: {
        requestWindow: (opts: { width: number; height: number }) => Promise<Window>
      }
    }
  ).documentPictureInPicture
  let floating: Window | undefined
  let durable = true
  function saved() {
    try {
      return readClock(localStorage.getItem(key), member.portraits)
    } catch {
      durable = false
      return ready(30, member.portraits)
    }
  }
  let clock = cli ? ready() : saved()
  let event: DeskEvent = { state: 'ready', source: 'desk', ticket: '0', replay: true }
  let page = -1,
    started = performance.now(),
    flip = -10000
  const canvas = el<HTMLCanvasElement>('scene')
  const ctx = canvas.getContext('2d')!
  const drawer = el('buttons')
  const show = (id: string, yes: boolean) => (el(id).hidden = !yes)
  const on = (id: string, fn: () => void) => {
    el(id).onclick = fn
  }
  const button = (id: string, title: string, style = 'key') =>
    `<button type=button id="${id}" class="${style}">${title}</button>`
  const noise = () => {
    el('audio').innerHTML = icon(muted() ? 'mute' : 'speaker', 18)
    el('audio').setAttribute('aria-label', t('Sound', '声音'))
    el('audio').setAttribute('aria-pressed', String(!muted()))
  }
  function store(c: Clock) {
    clock = c
    try {
      localStorage.setItem(key, JSON.stringify(clock))
    } catch {
      durable = false
    }
    page = -1
    render()
  }
  function getText() {
    const signal = event.source === 'signal'
    const titles = {
      ready: t('Ready for work', '准备开工'),
      running: t('Working…', '忙着呢…'),
      waiting: t('Your turn', '等你来看看'),
      pass: signal ? t('Done signal', '收到完成信号') : t('Passed!', '命令通过！'),
      fail: signal ? t('Error signal', '收到出错信号') : t('That didn’t pass.', '命令没通过。'),
      stopped: t('Stopped', '已停止'),
      offline: t('Desk disconnected', '暂时断开'),
    }
    const notes = {
      ready: t('Open a terminal in this folder. Try', '在这个文件夹内打开终端，试试'),
      running: signal
        ? t('A tool sent a start signal.', '工具发来了开始信号。')
        : t('Your command is still running.', '你的命令还在运行。'),
      waiting: t('A tool needs your attention.', '工具在等你操作。'),
      pass: signal
        ? t('A tool reported completion.', '工具报告任务已结束。')
        : t('Exit code 0. High five!', '退出码为 0。击个掌！'),
      fail: signal
        ? t('A tool reported an error.', '工具报告出错。')
        : t('Nonzero exit. I’ll wait while you fix it.', '退出码非零。你改，我等你。'),
      stopped: t('No verdict on this one.', '这一次没有结果。'),
      offline: t(
        'Keep status.css next to Desk.html. The result is unknown.',
        '请将 status.css 放在 Desk.html 旁。任务结果未知。'
      ),
    }
    return [titles[event.state], notes[event.state]]
  }
  const viewing = () => page >= 0 || clock.phase === 'done'
  const edition = () => (page >= 0 ? page : clock.edition)
  function render() {
    const phase = clock.phase
    const active = phase === 'working' || phase === 'paused'
    const book = viewing()
    const h = el('heading')
    const lang = t('en', 'zh-CN')
    document.documentElement.lang = lang
    if (floating) floating.document.documentElement.lang = lang
    root.dataset.state = cli ? event.state : book ? 'done' : phase
    el('name').textContent = member.name
    el('language').textContent = t('中文', 'English')
    show('pin', !!pinAPI)
    el('pin').innerHTML = icon('pin', 19)
    el('pin').title = t('Keep on top', '窗口置顶')
    el('pin').setAttribute('aria-label', el('pin').title)
    noise()
    el('alert').textContent = durable
      ? ''
      : t('Keep this window open. Browser storage is unavailable.', '不能自动保存，请保持小窗开启。')
    show('rail', !cli && active && !book)
    show('tip', !cli)
    show('album', !cli && !active && member.portraits > 0 && !book)
    el('album').textContent = t('Sketchbook', '画像簿') + ' (' + member.portraits + ')'
    h.classList.toggle('timer', active && !book)
    h.setAttribute('role', active && !book ? 'timer' : 'status')
    const note = el('note')
    el('tip').textContent = t(
      'You can close the studio. Keep this window.',
      '画室可以关，记得留着这个小窗。'
    )
    if (location.protocol === 'file:')
      el('tip').textContent = t('Open this file again to come back.', '下次双击这个文件，就能回来。')
    drawer.replaceChildren()
    if (cli) {
      const [status, desc] = getText()
      h.textContent = status
      note.textContent =
        (event.replay && ['pass', 'fail', 'stopped'].includes(event.state)
          ? t('Last result · ', '上次结果 · ')
          : '') + desc
      if (event.state === 'ready') drawer.innerHTML = '<kbd>node shift.mjs -- node --version</kbd>'
      el('tip').textContent = t(
        'Only local signals. Command text stays in your terminal.',
        '只收本地信号。命令内容留在你的终端。'
      )
      show('tip', true)
    } else if (book) {
      h.textContent = t('I drew you!', '换我画你了！')
      note.textContent = punchline(actor, edition(), zh)
      drawer.innerHTML =
        button('again', t('New shift', '再来一次')) +
        button('print', t('Save portrait', '保存画像'), 'key main')
      on('print', async () => {
        try {
          const photo = souvenir(member, edition(), zh)
          saveFile(await cardFile(photo, member), 'doodleshift-' + (edition() + 1) + '.png')
          el('tip').textContent = t(
            'Your portrait is also a DoodleShift ID. Keep the original PNG.',
            '画像也是员工证。记得保留 PNG 原图。'
          )
        } catch {
          el('alert').textContent = t('Couldn’t save the image.', '保存画像失败。')
        }
      })
      on('again', () => store(ready(clock.duration, member.portraits)))
      if (member.portraits > 1) {
        show('album', true)
        el('album').textContent =
          t('Flip through', '翻一张') + ' · ' + (edition() + 1) + ' / ' + member.portraits
      }
      el('tip').textContent = t('Just my imagination. No camera.', '全凭想象，没有开摄像头。')
    } else if (active) {
      note.textContent =
        phase === 'working'
          ? t('I’m working on a surprise.', '我也在忙，先别偷看。')
          : t('I’ll save your spot.', '我帮你留着座。')
      drawer.innerHTML =
        button('pause', phase === 'working' ? t('Pause', '暂停') : t('Resume', '继续'), 'key main') +
        button('stop', t('End early', '提前结束'), 'plain')
      on('pause', () => {
        if (tick()) return
        store(phase === 'working' ? suspend(clock, Date.now()) : resume(clock, Date.now()))
      })
      on('stop', () => {
        if (!tick()) store(ready(clock.duration, member.portraits))
      })
    } else {
      h.innerHTML = icon('clock', 28) + t('Focus buddy', '专注搭子')
      note.textContent = t('You focus. I’ll draw you something.', '你忙你的，我给你画点东西。')
      drawer.innerHTML =
        `<select aria-label="${t('Time', '时长')}" id="length">${lengths.map(v => `<option value="${v}">${v < 60 ? v + t('s', ' 秒') : v / 60 + t(' min', ' 分钟')}</option>`).join('')}</select>` +
        button('start', t('Start', '开始'), 'key main')
      el<HTMLSelectElement>('length').value = String(clock.duration)
      on('start', () => {
        member = update(member, member)
        store(
          resume(ready(Number(el<HTMLSelectElement>('length').value), member.portraits), Date.now())
        )
        cue('pen')
      })
    }
    if (floating && !cli && !book && active)
      floating.document.title = digits(remaining(clock, Date.now()))
    if (!cli && !book && active) tick()
    else document.title = (h.textContent || '') + ' · ' + member.name
    paint()
  }
  function tick() {
    if (cli || viewing() || clock.phase === 'ready') return false
    const rem = remaining(clock, Date.now())
    if (rem === 0 && clock.phase === 'working') {
      member = update(member, { ...member, portraits: Math.max(clock.edition + 1, member.portraits) })
      flip = performance.now()
      store(finish(clock))
      cue('ding')
      return true
    }
    const label = digits(rem)
    if (el('heading').textContent !== label) {
      el('heading').textContent = label
      document.title = label + ' · ' + member.name
    }
    el('fill').style.transform = 'scaleX(' + (1 - rem / (clock.duration * 1000)) + ')'
    return false
  }
  let last = -1000
  function paint() {
    const now = performance.now(),
      slow = reduced.matches
    const t = slow ? 1.1 : now / 1000
    const w = canvas.clientWidth || 450
    const px = Math.min(1440, Math.round(w * Math.min(2, (floating ?? window).devicePixelRatio)))
    if (px !== canvas.width) {
      canvas.width = px
      canvas.height = Math.round(px / 2)
    }
    ctx.setTransform(px / 600, 0, 0, px / 600, 0, 0)
    ctx.clearRect(0, 0, 600, 300)
    if (cli) terminal(ctx, actor, event.state, t, slow ? 2 : (now - started) / 1000)
    else {
      const p = viewing()
        ? 1
        : clock.phase === 'ready'
          ? 0
          : Math.max(0.0001, 1 - remaining(clock, Date.now()) / (clock.duration * 1000))
      sketch(
        ctx,
        actor,
        clock.phase === 'paused' ? 1.5 : t,
        p,
        viewing() ? (slow ? 1 : Math.min(1, (now - flip) / 680)) : 0,
        edition(),
        zh
      )
    }
    last = now
  }
  let frameId = 0
  let owner: Window = window
  function loop() {
    const now = performance.now()
    const fps = reduced.matches
      ? 2
      : now - flip < 1100 ||
          now - started < 1150 ||
          (cli ? event.state === 'running' : clock.phase === 'working')
        ? 30
        : 12
    if (now - last >= 1000 / fps - 0.95) paint()
    frameId = owner.requestAnimationFrame(loop)
  }
  function move(win: Window) {
    owner.cancelAnimationFrame(frameId)
    owner = win
    win.document.body.append(root)
    paint()
    loop()
  }
  on('pin', async () => {
    if (!pinAPI || floating) return
    try {
      const win = await pinAPI.requestWindow({ width: 340, height: 260 })
      floating = win
      win.document.documentElement.lang = document.documentElement.lang
      document.querySelectorAll('style').forEach(s => win.document.head.append(s.cloneNode(true)))
      win.document.body.classList.add('pin')
      move(win)
      const back = document.createElement('button')
      back.textContent = t('Bring back', '回到小窗')
      back.className = 'key'
      back.onclick = () => win.close()
      document.body.append(back)
      win.addEventListener(
        'pagehide',
        () => {
          back.remove()
          floating = undefined
          move(window)
          render()
        },
        { once: true }
      )
    } catch {
      el('alert').textContent = t(
        'Pinning is unavailable here. Keep this window beside your work.',
        '暂时不能置顶，可以把小窗放在工作区旁。'
      )
    }
  })
  on('audio', () => {
    toggle()
    noise()
    cue('tap')
  })
  root.addEventListener('pointerdown', unlock)
  root.addEventListener('keydown', unlock)
  on('language', () => {
    if (!cli && el('length')) clock.duration = Number(el<HTMLSelectElement>('length').value)
    zh = !zh
    render()
  })
  on('album', () => {
    page = (viewing() ? edition() + member.portraits - 1 : member.portraits - 1) % member.portraits
    flip = performance.now()
    cue('pen')
    render()
  })
  if (!cli) {
    window.addEventListener('storage', e => {
      if (e.key !== key) return
      member = current(member, member)
      clock = saved()
      page = -1
      render()
    })
    document.addEventListener('visibilitychange', tick)
    setInterval(tick, 270)
  } else {
    const stop = watch(e => {
      event = e
      started = e.replay ? -5000 : performance.now()
      if (!e.replay && e.state === 'pass') cue('ding')
      if (!e.replay && e.state === 'fail') cue('fail')
      render()
    })
    window.addEventListener('pagehide', e => {
      if (!e.persisted) stop()
    })
  }
  render()
  loop()
}
