import { cardFile, type Member, blank } from '../engine/passport'
import { encodeProfile } from '../engine/profile'
import { samples } from '../engine/samples'
import { $, t, zh, button } from './ui'
import { members } from './crew'
import { open } from './share'
import { postman } from './post'
import { saveFile } from './files'
import { cue } from './audio'

export function arrival(sender: Member, note: string, reply: (local?: Member) => void) {
  const other = (m: Member) => encodeProfile(m) !== encodeProfile(sender)
  const colleague = members().find(other)
  const example = samples.map(p => ({ ...p, ...blank() })).find(other)!
  const d = open(
    t('Air mail for you!', '有你的纸飞机！'),
    `
    <canvas id="show" width="840" height="840" role="img"></canvas>
    <div class="exports">
     ${button('draw-reply', t('Draw a reply', '画一只回信'), 'pen', '', 'key' + (!colleague ? ' primary' : ''))}
     ${button('pose-together', colleague ? t('Pose together', '和它合影') : t('Use a sample', '用示例合影'), 'camera', '', 'key' + (colleague ? ' primary' : ''))}
    </div>
    <div class="extras">
     ${button('replay', t('Replay', '再飞一次'), 'redo')}
     ${button('save-letter', t('Save PNG', '保存原图'), 'down')}
    </div>
    <div id="feedback" role="status"></div>
    <small>${t('Send back a photo of the two of you. The note stays out of the shot.', '画个搭子和它合影，送张合照当回信。原信不会写进合影。')}</small>
    `,
    'social letter'
  )
  const canvas = $<HTMLCanvasElement>('#show', d)
  canvas.setAttribute('aria-label', sender.name + ' · ' + note)
  const c = canvas.getContext('2d')!
  const pen = postman(sender, zh)
  let id = 0
  function play() {
    cancelAnimationFrame(id)
    const start = performance.now()
    let last = -1
    const step = (now: number) => {
      if (!canvas.isConnected || !d.open) return
      const time = (now - start) / 1000
      if (time >= 5.4) {
        pen(c, 4.36, note)
        return
      }
      if (time - last > 1 / 32) {
        pen(c, time, note)
        last = time
      }
      id = requestAnimationFrame(step)
    }
    step(start)
  }
  const still = () => pen(c, 4.36, note)
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) still()
  else play()
  // A letter can be closed without ever putting it into local storage.
  d.addEventListener('close', () => cancelAnimationFrame(id), { once: true })
  $('#replay', d).onclick = () => {
    cue('pitch')
    play()
  }
  $('#save-letter', d).onclick = async () => {
    const out = document.createElement('canvas')
    out.width = out.height = 1200
    pen(out.getContext('2d')!, 4.36, note)
    try {
      const png = await cardFile(out, sender, undefined, note)
      if (canvas.isConnected && d.open) saveFile(png, 'doodleshift-mail.png')
    } catch {
      if (canvas.isConnected)
        $('#feedback', d).textContent = t('Couldn’t save the note.', '没能保存便条。')
    }
  }
  function answer(m?: Member) {
    d.addEventListener(
      'close',
      () => {
        if (canvas.isConnected) reply(m)
      },
      { once: true }
    )
    d.close()
  }
  $('#draw-reply', d).onclick = () => answer()
  $('#pose-together', d).onclick = () => answer(colleague ?? example)
}
