import { Actor } from '../engine/actor'
import { blank, noteText, type Member } from '../engine/passport'
import { samples } from '../engine/samples'
import { encodeProfile } from '../engine/profile'
import { members } from '../site/crew'
import { cue } from '../site/audio'
import { $, button, t } from '../site/ui'
import { icon } from '../site/icons'
import { Rehearsal, roll, ticks, centre, stunt, type Take, type Direction, leadIn } from './rehearsal'
import { applaud } from './ticket'
import { printTake } from './encore'
import { act } from './theatre'
import type { Job } from './stage'

interface Reel {
  text: string
  take?: Take
  understudy?: Member
}
function castList(main: Member, extra?: Member) {
  const ids = new Set()
  const list: Member[] = []
  for (const m of [main, ...members(), ...samples.map(p => ({ ...p, ...blank() }))]) {
    const id = encodeProfile(m)
    if (!ids.has(id)) {
      ids.add(id)
      list.push(m)
    }
  }
  // Put the visiting actor just before the host in the circular cast.
  if (extra) {
    const id = encodeProfile(extra)
    const found = list.findIndex(m => encodeProfile(m) === id)
    if (found > 0) list.splice(found, 1)
    if (found !== 0) list.push(extra)
  }
  return list
}
const bow: Take = [[240, 399, 1]]
export const show: Job = {
  id: 'show',
  title: () => t('Pocket stage', '口袋片场'),
  hint: () => t('Teach me a move. Let a friend try it.', '拖着我演一段，再换个搭子演。'),
  preview(c, a, t) {
    act(c, a, bow, t, '', 'cover')
  },
  start(s) {
    const { body, canvas, signal } = s
    const reel: Reel = (s.desk.get('reel') as Reel) ?? {
      text: t('I quit. For today.', '今天就演到这！'),
    }
    s.desk.set('reel', reel)
    const cast = castList(s.member, reel.understudy)
    let index = reel.understudy ? cast.indexOf(reel.understudy) : 0
    if (index < 0) index = 0
    let player = index ? new Actor(cast[index].drawing) : s.actor
    body.innerHTML = `<div class="slate">
      <input id="line" type="text" autocomplete="off" spellcheck="false" placeholder="${t('Add a title', '给短片起个名')}" aria-label="${t('Film title, 18 characters', '片名，最多 18 字')}">
      <select aria-label="${t('Cast', '演员')}" id="role"></select></div>
      <section id="direct">
       <div id="ready">
        <p class="small" id="directions">${t('Drag or tap the stage to start a 5s take. Arrow keys work too.', '拖动或点按舞台，录 5 秒动作。也能用方向键。')}</p>
        <div class="row">
         ${button('stunt', t('Demo', '示范'), 'spark', '', 'key')}
         ${button('record', t('Record', '开拍'), 'record', '', 'key primary')}</div>
       </div>
       <div id="rolling" hidden>
         <div id="countdown"><span>${t('Action!', '开拍！')}</span><b id="seconds"></b></div>
         <progress id="timing" max="5" aria-label="${t('Time left', '剩余时间')}"></progress>
         <p class="small">${t('Drag or tap anywhere on stage.', '在舞台上拖动或点按。')}</p>
       </div>
       <div id="calls" class="row">
        ${(['Wave', 'Gasp', 'Nap'] as const).map((en, i) => `<button type="button" id="cue-${i + 1}" aria-keyshortcuts="${i + 1}" title="${t(en, ['招手', '吃惊', '装睡'][i])} (${i + 1})">${t(en, ['招手', '吃惊', '装睡'][i])}</button>`).join('')}
       </div>
      </section>
      <section id="playback" hidden>
        <div class="row" id="scrub">
          ${button('play-pause', t('Pause', '暂停'), 'pause', 'sr')}
          <input id="position" type="range" min="0" max="5.99" step="0.01" value="0" aria-label="${t('Choose a frame', '选择定格画面')}"></div>
        <div class="row">
          ${button('retake', t('Retake', '重拍'), 'redo', '', 'key')}
          ${button('recast', t('Recast', '换演员'), 'id', '', 'key primary')}</div>
        ${s.exports(t('PNG for recasting · HTML for an offline show', '发 PNG 换角接戏，存 HTML 离线看演出。'), button('ticket-html', 'HTML', 'ticket'))}
      </section>
      <span id="show-msg" class="sr" role="status"></span>`
    const title = $<HTMLInputElement>('#line', body),
      select = $<HTMLSelectElement>('#role', body)
    cast.forEach((m, i) => select.add(new Option(m.name, '' + i)))
    select.selectedIndex = index
    title.value = reel.text
    const ready = $('#ready', body),
      rolling = $('#rolling', body),
      direct = $('#direct', body)
    const playback = $('#playback', body),
      pause = $('#play-pause', body)
    const pos = $<HTMLInputElement>('#position', body)
    const timing = $<HTMLProgressElement>('#timing', body)
    const msg = $('#show-msg', body)
    let recording: Rehearsal | undefined,
      pointer = -1,
      elapsed = 0,
      clock = 0,
      playing = false
    const paint = () =>
      s.paint(c => {
        if (recording) act(c, player, recording.frames, recording.time, reel.text, 'live')
        else if (!playback.hidden && reel.take) act(c, player, reel.take, elapsed, reel.text, 'movie')
        else act(c, player, [centre], s.reduced ? 0 : clock, reel.text, 'ready')
      })
    function updateCast() {
      index = select.selectedIndex
      reel.understudy = index ? cast[index] : undefined
      player = index ? new Actor(cast[index].drawing) : s.actor
      canvas.setAttribute('aria-label', s.title + ' · ' + cast[index].name)
      paint()
    }
    select.onchange = updateCast
    $('#recast', body).onclick = () => {
      select.selectedIndex = (index + 1) % cast.length
      updateCast()
      cue('pop')
      msg.textContent = t('Now starring ', '主演换成了 ') + cast[index].name
    }
    title.oninput = e => {
      if ((e as InputEvent).isComposing) return
      const text = title.value
      if (Array.from(text).length > 18) title.value = Array.from(text).slice(0, 18).join('')
      reel.text = noteText(title.value, 18)
      paint()
    }
    title.onchange = () => {
      title.value = reel.text = noteText(title.value, 18)
      paint()
    }
    function togglePlay(on: boolean) {
      playing = on
      const label = on ? t('Pause', '暂停') : t('Play', '播放')
      pause.setAttribute('aria-label', label)
      pause.title = label
      pause.innerHTML = icon(on ? 'pause' : 'watch')
    }
    pause.onclick = () => togglePlay(!playing)
    pos.oninput = () => {
      togglePlay(false)
      elapsed = pos.valueAsNumber
      paint()
    }
    function watch(focus = true) {
      if (pointer >= 0 && canvas.hasPointerCapture(pointer)) canvas.releasePointerCapture(pointer)
      pointer = -1
      direct.hidden = true
      playback.hidden = false
      canvas.tabIndex = -1
      canvas.classList.remove('recordable')
      canvas.setAttribute('role', 'img')
      canvas.removeAttribute('aria-describedby')
      recording = undefined
      title.disabled = select.disabled = false
      elapsed = s.reduced ? 1.33 : 0
      pos.valueAsNumber = elapsed
      togglePlay(!s.reduced)
      msg.textContent = t('Take ready. Change the cast or save it.', '拍好啦！可以换演员或保存。')
      if (focus) pause.focus({ preventScroll: true })
      paint()
    }
    function setup() {
      togglePlay(false)
      direct.hidden = ready.hidden = false
      rolling.hidden = playback.hidden = true
      canvas.tabIndex = 0
      canvas.setAttribute('role', 'application')
      canvas.setAttribute('aria-describedby', 'directions')
      canvas.classList.add('recordable')
      paint()
    }
    $('#retake', body).onclick = () => {
      reel.take = undefined
      setup()
      canvas.focus({ preventScroll: true })
    }
    $('#stunt', body).onclick = () => {
      reel.take = stunt()
      watch()
    }
    function begin() {
      if (!recording) {
        recording = new Rehearsal()
        ready.hidden = true
        rolling.hidden = false
        title.disabled = select.disabled = true
        elapsed = 0
        msg.textContent = t(
          'Recording. Drag, tap, or use arrow keys.',
          '正在录制。可以拖动、点按或使用方向键。'
        )
        canvas.focus({ preventScroll: true })
        cue('stamp')
      }
      return recording
    }
    $('#record', body).onclick = () => {
      begin()
    }
    function call(i: Direction) {
      const r = begin()
      if (!r.live) return
      r.cue(i)
      cue(i === 3 ? 'snore' : i === 2 ? 'bounce' : 'pop')
    }
    for (const i of [1, 2, 3] as const) $('#cue-' + i, body).onclick = () => call(i)
    canvas.onpointerdown = e => {
      if (direct.hidden || pointer >= 0 || e.button !== 0) return
      pointer = e.pointerId
      canvas.setPointerCapture(pointer)
      begin().grab(s.point(e))
    }
    canvas.onpointermove = e => {
      if (pointer === e.pointerId) recording?.grab(s.point(e))
    }
    canvas.onlostpointercapture =
      canvas.onpointercancel =
      canvas.onpointerup =
        e => {
          if (pointer !== e.pointerId) return
          pointer = -1
          recording?.drop()
        }
    const key = (e: KeyboardEvent) => {
      if (
        direct.hidden ||
        e.target === title ||
        e.target === select ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey
      )
        return
      if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', '1', '2', '3'].includes(e.key)) return
      e.preventDefault()
      if (e.repeat) return
      if (e.key.startsWith('Arrow')) {
        if (e.type === 'keydown') begin().key(e.key, true)
        else recording?.key(e.key, false)
      } else if (e.type === 'keydown') call(Number(e.key) as Direction)
    }
    window.addEventListener('keydown', key, { signal })
    window.addEventListener('keyup', key, { signal })
    updateCast()
    if (reel.take) watch(false)
    else setup()
    $('#ticket-html', body).onclick = async () => {
      const feedback = $('#job-feedback', body)
      try {
        await applaud(cast[index], reel.take!, reel.text, s.signal)
        feedback.textContent = ''
      } catch {
        feedback.textContent = t('Couldn’t save the show.', '演出保存失败。')
      }
    }
    s.bind(
      () => {
        const saved = reel.take!,
          a = player,
          line = reel.text
        return (c, t) => act(c, a, saved, t, line, 'movie')
      },
      () => (playing ? leadIn + 2.32 : elapsed),
      'show',
      { cast: () => cast[index], extra: () => printTake(reel.text, reel.take!) }
    )
    s.loop((stamp, dt) => {
      clock = stamp
      if (recording) {
        elapsed += dt
        let hit = false
        while (!recording.done && recording.frames.length <= elapsed * ticks)
          hit = recording.step() || hit
        if (hit) cue('land')
        timing.value = Math.max(0, roll - elapsed)
        $('#seconds', body).textContent = timing.value.toFixed(1) + ' s'
        if (recording.done) {
          reel.take = recording.frames
          watch()
          cue('stamp')
        }
        paint()
      } else if (playing) {
        elapsed = (elapsed + dt) % 6
        pos.valueAsNumber = elapsed
        paint()
      } else if (!s.reduced && !direct.hidden) paint()
    }, 60)
  },
}
