import './site/style.css'
import './site/work.css'
import './jobs/jobs.css'
import './site/dialog.css'
import { Surface } from './engine/surface'
import { encodeProfile, type Profile } from './engine/profile'
import { parseTicket, type Member, blank } from './engine/passport'
import type { Invitation } from './jobs/encore'
import { drawer, updateTray } from './site/drawer'
import { latest, DRAWER } from './site/crew'
import './site/drawer.css'
import { inkBounds } from './engine/ink'
import { $, shell, setLanguage, t, toast } from './site/ui'
import { cue, muted, toggle, unlock } from './site/audio'
import { icon } from './site/icons'
import { Editor } from './site/editor'
import { Workplace } from './site/workplace'
import { arrival } from './site/arrival'
import { samples } from './engine/samples'
import { underline } from './site/art'
import './site/social.css'
import { embed, film, takeHome } from './site/share'
import type { Origin } from './engine/shift'

let surface: Surface
let editor: Editor | undefined
let job: Workplace | undefined
let session: ReturnType<Editor['snapshot']> | undefined
let last: Profile | undefined
let invitation: Member | undefined

function clockIn(profile: Profile, origin?: Origin, marks = blank(), save = true) {
  document.getElementById('leave-party')?.remove()
  if (editor) {
    session = editor.snapshot()
    editor.destroy()
    editor = undefined
  }
  job?.destroy()
  if (profile.drawing === last?.drawing) profile.name = last.name
  last = profile
  job = new Workplace(
    surface,
    profile,
    origin,
    () => {
      if (location.hash) history.replaceState(null, '', location.pathname + location.search)
      studio()
    },
    () => takeHome(job!.memories(), job!.state.job),
    marks,
    updateTray,
    invitation
  )
  invitation = undefined
  if (save) job.record()
}
function speaker() {
  $('#sound').innerHTML = icon(muted() ? 'mute' : 'speaker')
  $('#sound').setAttribute('aria-pressed', String(!muted()))
}
function studio(accept?: Member, save = true) {
  job?.destroy()
  job = undefined
  editor?.destroy()
  editor = undefined
  surface?.destroy()
  shell()
  surface = new Surface($<HTMLCanvasElement>('#stage'))
  if (accept) clockIn(accept, undefined, accept, save)
  else {
    editor = new Editor(surface, clockIn, session)
    if (invitation) {
      $('h1').innerHTML =
        `<span>${t('Draw a pal for', '画个搭子陪')}</span> <em class="guest"><bdi></bdi>${underline}</em>`
      $('h1 bdi').textContent = invitation.name
      const box = $('#postbox')
      box.id = 'leave-party'
      box.textContent = t('Cancel reply', '取消回信')
      $('#leave-party').onclick = () => {
        invitation = undefined
        session = editor?.snapshot()
        studio()
      }
    }
  }
  speaker()
  updateTray()
  $('#crew').onclick = () => drawer(recall, sampleMail, acceptPlay)
  const postbox = document.getElementById('postbox')
  if (postbox) postbox.onclick = () => drawer(recall, sampleMail, acceptPlay)
  // The same action has a visible, keyboard-accessible button in the footer.
  const plane = $('.airmail')
  plane.onclick = () => drawer(recall, sampleMail, acceptPlay)
  $('#trailer').onclick = film
  $('#sound').onclick = () => {
    toggle()
    speaker()
    cue('pop')
  }
  $('#embed').onclick = () => {
    const profile = job?.profile ?? (editor?.profile.drawing === last?.drawing ? last : editor?.profile)
    if (!profile?.drawing.length) {
      toast(t('Draw a little guy first!', '先画一个小家伙！'))
      return
    }
    embed({ ...profile, name: profile.name || 'Pip' }, job?.state.job)
  }
  $('#language').onclick = () => {
    setLanguage()
    if (job) {
      $('#language').innerHTML = icon('globe', 17) + t('中文', 'English')
      document.documentElement.lang = t('en', 'zh-CN')
      document.title =
        'DoodleShift — ' + t('Draw a little guy. Give it a job.', '随手画个小家伙，给它找份工作。')
      job.language()
      updateTray()
      updateHeader()
    } else {
      session = editor!.snapshot()
      studio()
    }
  }
  $('#brand').onclick = () => {
    $('#brand img').animate(
      [
        { transform: 'rotate(0)' },
        { transform: 'rotate(391deg) scale(1.35)' },
        { transform: 'rotate(360deg)' },
      ],
      { duration: 630 }
    )
    if (job) job.state.poke()
    cue('pop')
  }
  const modal = $<HTMLDialogElement>('#modal')
  modal.addEventListener('click', e => {
    if (e.target !== modal) return
    const b = modal.getBoundingClientRect()
    if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom)
      modal.close()
  })
  new MutationObserver(() => surface.pause(modal.open)).observe(modal, {
    attributes: true,
    attributeFilter: ['open'],
  })
}
function updateHeader() {
  $('#brand').setAttribute('aria-label', 'DoodleShift · ' + t('Poke the sun', '戳一下小太阳'))
  for (const [selector, label] of [
    ['#sound', t('Sound', '音效')],
    ['#trailer', t('Watch trailer', '看短片')],
    ['#embed', t('Embed', '嵌入')],
  ]) {
    const node = $(selector)
    node.title = label
    node.setAttribute('aria-label', label)
    const text = node.querySelector('span')
    if (text) text.textContent = label
  }
}
function recall(m: Member, guest?: Member, fromURL = false) {
  if (!fromURL && location.hash) history.replaceState(null, '', location.pathname + location.search)
  const initial = { drawing: m.drawing, name: m.name }
  const b = inkBounds(initial.drawing)
  const draft = editor?.snapshot()
  const prior = draft ?? session
  session = {
    sheet: {
      sample: -1,
      drawing: initial.drawing,
      width: b.width / 0.79,
      height: b.height / 0.77,
      offset: [b.x, b.y - b.height / 2],
    },
    undo: prior ? [...prior.undo, prior.sheet].slice(-48) : [],
    redo: [],
    current: 0,
    color: initial.drawing[0].color,
  }
  const sender = initialWithStamps(m)
  invitation = undefined
  studio(sender, !fromURL)
  if (guest) job!.booth(initialWithStamps(guest), m.note, m.nap)
  else if (m.note) readMail(sender, m.note, prior)
}

// A first visit needs no other artist, no second tab and no saved employee.
// Keep the drawing underneath intact if the reader just closes the example.
function sampleMail() {
  const sender = { ...samples[0], ...blank() }
  readMail(
    sender,
    t('Clock out. I found cake!', '今天不加班。去吃蛋糕吧！'),
    editor?.snapshot() ?? session
  )
}

function readMail(sender: Member, note: string, prior: typeof session) {
  arrival(sender, note, local => {
    if (location.hash) history.replaceState(null, '', location.pathname + location.search)
    if (local) {
      if (job?.profile === sender) job.booth(local)
      else recall(sender, local, true)
      return
    }
    const index = encodeProfile(sender) === encodeProfile(samples[0]) ? 1 : 0
    const sample = samples[index]
    invitation = sender
    session = {
      sheet: { sample: index, drawing: sample.drawing, width: 240, height: 240 },
      undo: prior ? [...prior.undo, prior.sheet].slice(-48) : [],
      redo: [],
      current: index,
      color: sample.drawing[0].color,
    }
    studio()
  })
}
function initialWithStamps({ note: _, nap: _nap, ...m }: Member) {
  return m
}
async function acceptPlay(sender: Member, play: Invitation) {
  if (job) return job.openJobs(play.job, { sender, play })
  const active = editor
  const profile = active?.hasInk ? active.profile : samples[0]
  const host = { ...blank(), ...profile, name: profile.name || t('My drawing', '我的涂鸦') }
  try {
    const { hall } = await import('./jobs/hall')
    if (editor === active && !$('dialog[open]')) hall(host, new Map(), play.job, { sender, play })
  } catch {
    toast(t('Couldn’t open this replay.', '没能打开这段回放。'))
  }
}
function fromLink() {
  invitation = undefined
  document.querySelector<HTMLDialogElement>('#modal[open]')?.close()
  const value = location.hash.slice(1)
  if (['jobs', 'fish', 'show', 'night', 'daily'].includes(value)) {
    history.replaceState(null, '', location.pathname + location.search)
    if (!job) recall(latest() ?? { ...samples[0], ...blank() }, undefined, true)
    void job!.openJobs(value)
    return
  }
  if (!value || value === 'letter') {
    const recent = latest()
    if (recent && !session) {
      session = {
        sheet: { sample: 0, drawing: recent.drawing, width: 240, height: 240, remembered: recent.name },
        undo: [],
        redo: [],
        current: 0,
        color: recent.drawing[0].color,
      }
    }
    studio()
    if (value === 'letter') {
      history.replaceState(null, '', location.pathname + location.search)
      sampleMail()
    }
    return
  }
  let list: Member[]
  try {
    list = parseTicket(value)
  } catch {
    history.replaceState(null, '', location.pathname + location.search)
    studio()
    toast(t('This employee card is smudged. Try a new drawing.', '这张员工证糊了，试试画个新的吧。'))
    return
  }
  recall(list[0], list[1], true)
}
window.addEventListener('storage', e => {
  if (e.key === DRAWER) updateTray()
})
window.addEventListener('dragover', e => {
  if (e.dataTransfer?.types.includes('Files')) {
    e.preventDefault()
    if (!$('dialog[open]')) $('.board').classList.add('dragged')
  }
})
window.addEventListener('dragleave', () => $('.board').classList.remove('dragged'))
window.addEventListener('drop', e => {
  $('.board').classList.remove('dragged')
  if (!e.dataTransfer?.files.length) return
  e.preventDefault()
  if (
    $('dialog[open]') ||
    (job?.state.job === 'pack' && e.target instanceof Node && $('.board').contains(e.target))
  )
    return
  drawer(recall, sampleMail, acceptPlay, e.dataTransfer.files[0])
})
window.addEventListener('pointerdown', unlock, { capture: true })
window.addEventListener('keydown', unlock, { capture: true })
window.addEventListener('hashchange', fromLink)
fromLink()
