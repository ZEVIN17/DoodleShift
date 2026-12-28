import {
  type Member,
  blank,
  readCard,
  cardFile,
  souvenir,
  noteText,
  NOTE_LENGTH,
  CAPTION_LENGTH,
} from '../engine/passport'
import { encodeProfile } from '../engine/profile'
import { samples } from '../engine/samples'
import { members, update, durable } from './crew'
import { $, t, zh, button } from './ui'
import { open, copy, controls } from './share'
import { saveFile } from './files'
import { duet, PHOTO_TIME, NAP_TIME } from './duet'
import { postman } from './post'
import { cue } from './audio'

type Scene = (c: CanvasRenderingContext2D, time: number) => void
export function social(
  actor: Member,
  kind: 'booth' | 'mail',
  refresh: () => void,
  visitor?: Member,
  inscription = '',
  nap = false,
  onDraft?: (p: Member, text: string, sleeping: boolean) => void
) {
  const mail = kind === 'mail',
    disk = location.protocol === 'file:'
  const local = ['127.0.0.1', 'localhost', '[::1]'].includes(location.hostname)
  const title = mail ? t('Paper plane', '纸飞机') : t('Photo booth', '双人合影')
  const d = open(
    title,
    `
 <canvas id="show" width="840" height="840" role="img"></canvas>
 <div class="setting">
 ${
   mail
     ? `<input type="text" id="note" autocomplete="off" aria-label="${t('Write a note', '写张便条')}" maxlength="${NOTE_LENGTH * 2}">${button('fly', t('Fly', '起飞'), 'plane', '', 'key')}`
     : `<select id="partner" aria-label="${t('Coworker', '合影搭子')}"></select>
 <input type="file" id="guest-id" accept=".png,image/png" hidden>
 ${button('invite-id', t('Invite by ID', '读入员工证'), 'id', '', 'key')}`
 }
 </div>
 ${mail ? '' : `<div class="setting writing" hidden><input type="text" id="caption" maxlength="36" autocomplete="off"><button id="finish" class="key">${t('Done', '写好啦')}</button></div>`}
 <div class="exports">
 ${button('still', 'PNG', 'down', '', 'key primary')}
 ${button('motion', 'GIF', 'watch', '', 'key')}
 ${disk ? '' : button('address', t('Link', '链接'), 'link', '', 'key')}
 </div>
 <div class="extras">
 ${mail ? '' : button('replay', t('Replay', '重拍'), 'redo') + button('write', t('Caption', '题字'), 'pen') + button('keep', t('Keep both', '留下两位'), 'heart')}
 </div>
 ${controls()}
 <small>${
   mail
     ? t(
         'Edit the note. The PNG replays your message and drawing in the studio.',
         '改写便条，点起飞。拖回 PNG 原图，涂鸦和便条会再飞一次。'
       )
     : t(
         'Tap the photo to change pose. Drop an ID or plane to invite. The PNG keeps both.',
         '点照片换姿势。拖入员工证或纸飞机邀请朋友。PNG 原图能带回两位搭子。'
       )
 }
 ${disk ? '' : local ? t('Links only work here.', '链接仅限本机。') : t('The link includes this data too.', '链接也含有这些内容。')}</small>
 `,
    'social'
  )
  const canvas = $<HTMLCanvasElement>('#show', d)
  const c = canvas.getContext('2d')!
  const status = $('#feedback', d)
  const result = (s: string) => {
    status.textContent = s
  }
  const controller = new AbortController()
  const { signal } = controller
  let guest: Member | undefined,
    message = '',
    stamp = 0,
    draw: Scene,
    frame = 0,
    request = 0
  const cn = zh
  let still = mail ? 4.36 : nap ? NAP_TIME : PHOTO_TIME
  const reduced = matchMedia('(prefers-reduced-motion:reduce)').matches
  const active = () => canvas.isConnected && d.open && !signal.aborted
  d.addEventListener(
    'close',
    () => {
      if (guest && canvas.isConnected) onDraft?.(guest, message, nap)
      controller.abort()
      cancelAnimationFrame(frame)
    },
    { once: true }
  )
  function reset() {
    result('')
    const field = $<HTMLTextAreaElement>('#manual-copy', d)
    field.hidden = true
    field.value = ''
  }
  // Play one take, then leave a printable still in view. No idle animation loop.
  function play(explicit = false) {
    cancelAnimationFrame(frame)
    if (reduced && !explicit) {
      draw(c, still)
      return
    }
    const start = performance.now()
    let last = -1,
      hit = false
    if (explicit) cue(mail ? 'pitch' : 'pop')
    function step(now: number) {
      if (!active()) return
      const t = Math.min(6, (now - start) / 1000)
      if (t >= 6) {
        draw(c, still)
        return
      }
      if (t - last > 1 / 32) {
        draw(c, t)
        last = t
        if (!hit && t > (mail ? 1.5 : PHOTO_TIME) && explicit) {
          hit = true
          cue(mail ? 'land' : 'stamp')
        }
      }
      frame = requestAnimationFrame(step)
    }
    step(start)
  }
  if (mail) {
    const pen = postman(actor, cn)
    const input = $<HTMLInputElement>('#note', d)
    const preset = t('I drew you a tiny ally.', '派它给你撑腰。')
    input.placeholder = t('Write a note · 48 letters', '写张便条 · 最多 48 字')
    input.value = preset
    const compose = () => {
      reset()
      const raw = Array.from(input.value)
      if (raw.length > NOTE_LENGTH) {
        input.value = raw.slice(0, NOTE_LENGTH).join('')
        result(t('I kept the first 48 characters.', '纸条只能装下前 48 个字。'))
      } else if (raw.length >= 38) result(raw.length + ' / ' + NOTE_LENGTH)
      message = noteText(input.value)
      for (const el of d.querySelectorAll<HTMLButtonElement>('#fly,#motion,#address,#still'))
        el.disabled = !message
      const text = message
      draw = (ctx, time) => pen(ctx, time, text)
      canvas.setAttribute('aria-label', actor.name + ' · ' + text)
      cancelAnimationFrame(frame)
      const start = performance.now()
      function tap(now: number) {
        if (!active()) return
        const dt = (now - start) / 1000
        pen(c, still + dt, text, reduced ? 1 : dt)
        if (dt < 0.3 && !reduced) frame = requestAnimationFrame(tap)
      }
      tap(start)
    }
    input.oninput = e => {
      if (!(e as InputEvent).isComposing) compose()
    }
    input.addEventListener('compositionend', compose)
    input.onfocus = () => {
      if (input.value === preset) input.select()
    }
    input.onkeydown = e => {
      if (!e.isComposing && e.key === 'Enter' && message) play(true)
    }
    $('#fly', d).onclick = () => play(true)
    compose()
  } else {
    const select = $<HTMLSelectElement>('#partner', d)
    const input = $<HTMLInputElement>('#guest-id', d)
    const list: Member[] = []
    const seen = new Set([encodeProfile(actor)])
    const add = (p: Member, label: string) => {
      const key = encodeProfile(p)
      if (!seen.has(key)) {
        seen.add(key)
        select.add(new Option(p.name + label, String(list.length)))
        list.push(p)
      }
    }
    if (visitor) add(visitor, t(' · Guest', ' · 来客'))
    members().forEach(p => add(p, ''))
    samples.forEach(p => add({ ...p, ...blank() }, t(' · Sample', ' · 示例')))
    const field = $<HTMLInputElement>('#caption', d)
    field.placeholder = t('Caption · 18 characters', '给合影题字 · 最多 18 字')
    field.setAttribute('aria-label', field.placeholder)
    field.value = message = inscription
    const poseTip = t('Tap to switch between a high five and a nap', '点照片切换击掌和打盹')
    canvas.tabIndex = 0
    canvas.setAttribute('role', 'button')
    canvas.setAttribute('title', poseTip)
    canvas.setAttribute('aria-pressed', String(nap))
    canvas.onclick = () => {
      if (!guest) return
      reset()
      cancelAnimationFrame(frame)
      nap = !nap
      still = nap ? NAP_TIME : PHOTO_TIME
      canvas.setAttribute('aria-pressed', String(nap))
      draw(c, still)
      cue(nap ? 'snore' : 'stamp')
    }
    canvas.onkeydown = e => {
      if (!e.repeat && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault()
        canvas.click()
      }
    }
    const drawTogether = (p: Member) => {
      canvas.setAttribute(
        'aria-label',
        title + ' · ' + actor.name + ' + ' + p.name + (message ? ' · ' + message : '') + ' · ' + poseTip
      )
      draw = duet(actor, p, cn, message)
    }
    function choose(p: Member) {
      reset()
      if (guest && encodeProfile(p) !== encodeProfile(guest)) {
        field.value = message = ''
        nap = false
        still = PHOTO_TIME
        canvas.setAttribute('aria-pressed', 'false')
      }
      guest = p
      drawTogether(p)
      play()
    }
    function writing(on: boolean) {
      $('.setting', d).hidden = on
      $('.writing', d).hidden = !on
      $('#write', d).setAttribute('aria-expanded', String(on))
      if (on) {
        field.focus()
        field.select()
      } else if (guest) {
        $('#write', d).focus()
        choose(guest)
      }
    }
    function letter() {
      reset()
      const raw = Array.from(field.value)
      if (raw.length > CAPTION_LENGTH) {
        field.value = raw.slice(0, CAPTION_LENGTH).join('')
        result(t('The first 18 characters fit.', '相片上只能写下前 18 个字。'))
      }
      message = noteText(field.value, CAPTION_LENGTH)
      cancelAnimationFrame(frame)
      if (guest) {
        drawTogether(guest)
        draw(c, still)
      }
    }
    field.addEventListener('compositionend', letter)
    field.oninput = e => {
      if (!(e as InputEvent).isComposing) letter()
    }
    field.onkeydown = e => {
      if (!e.isComposing && e.key === 'Enter') writing(false)
    }
    $('#write', d).onclick = () => writing(!!$('.writing', d).hidden)
    $('#finish', d).onclick = () => writing(false)
    select.onchange = () => {
      request++
      choose(list[select.selectedIndex])
    }
    async function load(file: File) {
      const id = ++request
      try {
        const entries = await readCard(file)
        if (!active() || id !== request) return
        const me = encodeProfile(actor)
        const p = entries.find(entry => encodeProfile(entry) !== me)
        if (!p) {
          result(t('That’s you! Pick a different coworker.', '这不就是你嘛！换一位搭子吧。'))
          return
        }
        const i = list.findIndex(a => encodeProfile(a) === encodeProfile(p))
        if (i < 0) {
          // Keep a single temporary slot, even after many dropped files.
          if (select.options[0].dataset.import) {
            select.remove(0)
            list.shift()
          }
          const option = new Option(p.name + t(' · Guest', ' · 来客'))
          option.dataset.import = '1'
          select.add(option, 0)
          list.unshift(p)
        } else list[i] = p
        select.selectedIndex = Math.max(0, i)
        choose(p)
      } catch {
        if (active() && id === request)
          result(t('Try an original DoodleShift PNG.', '请选 DoodleShift 导出的 PNG 原图。'))
      }
    }
    $('#invite-id', d).onclick = () => input.click()
    input.onchange = () => {
      const file = input.files?.[0]
      input.value = ''
      if (file) void load(file)
    }
    d.addEventListener(
      'drop',
      e => {
        e.preventDefault()
        e.stopPropagation()
        const file = e.dataTransfer?.files[0]
        if (file && !input.disabled) void load(file)
      },
      { signal }
    )
    $('#replay', d).onclick = () => play(true)
    $('#keep', d).onclick = () => {
      if (!guest) return
      update(guest, guest)
      update(actor, actor)
      refresh()
      cue('ding')
      result(
        durable
          ? t('Crew saved. Save the PNG for the photo.', '两位已留下。再存张 PNG 把合影也带走。')
          : t('Storage unavailable. Save the PNG.', '存储不可用。请保存 PNG 原图。')
      )
    }
    choose(list[0])
  }
  const name = mail ? 'doodleshift-mail' : 'doodleshift-duet'
  $('#still', d).onclick = async () => {
    const token = ++stamp
    const out = document.createElement('canvas')
    out.width = out.height = 1200
    try {
      draw(out.getContext('2d')!, still)
      const png = await cardFile(out, actor, guest, message, nap)
      if (token === stamp && active()) {
        saveFile(png, name + '.png')
        result(t('Drop the PNG in the studio to replay.', '把 PNG 原图拖回画室就能重播。'))
      }
    } catch {
      result(t('Couldn’t save this PNG.', '保存 PNG 失败。'))
    }
  }
  const gif = $<HTMLButtonElement>('#motion', d)
  gif.onclick = async () => {
    const snapshot = draw
    const inputs = d.querySelectorAll<HTMLInputElement | HTMLButtonElement | HTMLSelectElement>(
      '#motion,#note,#partner,#invite-id,#guest-id,#caption,#write,#finish'
    )
    inputs.forEach(el => (el.disabled = true))
    const progress = (n: number) => result(t('Drawing… ', '正在画… ') + n + '%')
    try {
      progress(0)
      const { sceneLoop } = await import('./loop')
      const animation = await sceneLoop(snapshot, progress, signal)
      if (!active()) return
      saveFile(animation, name + '.gif')
      result(t('Six seconds to send to a friend.', '六秒动图，带给朋友吧。'))
    } catch {
      if (active()) result(t('GIF unavailable. Try PNG.', '动图保存失败，请试试 PNG。'))
    } finally {
      inputs.forEach(el => (el.disabled = false))
    }
  }
  if (!disk)
    $('#address', d).onclick = () => {
      const link = new URL(location.pathname, location.href)
      link.searchParams.set('lang', cn ? 'zh' : 'en')
      link.hash = souvenir(actor, guest, message, nap)
      if (link.href.length > 12000) {
        result(t('Too much ink. Send the PNG.', '墨水太多，发 PNG 原图吧。'))
        return
      }
      void copy(link.href)
    }
}
