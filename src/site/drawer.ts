import { Actor } from '../engine/actor'
import type { Invitation } from '../jobs/encore'
import { cardFile, readDelivery, type Member } from '../engine/passport'
import { samples } from '../engine/samples'
import { encodeProfile, type Profile } from '../engine/profile'
import { saveFile } from './files'
import { $, button, t, zh } from './ui'
import { icon } from './icons'
import { members, latest, forget, durable, LIMIT } from './crew'
import { personality } from './workplace'

function portrait(canvas: HTMLCanvasElement, p: Profile) {
  const a = new Actor(p.drawing)
  const size = Math.min(105, 100 / a.height)
  const c = canvas.getContext('2d')!
  a.paint(c, { x: 86, y: 66 + (size * a.height) / 2, size, mood: 'happy', wave: 0.54, time: 1.15 })
  return a
}
export function details(p: Member) {
  const parts = [
    p.boss && t('Boss', '老板本人'),
    p.portraits && t('Drawings × ' + p.portraits, '画像 × ' + p.portraits),
    p.trips && t('Trips × ' + p.trips, '送货 × ' + p.trips),
    p.photos && t('Photos × ' + p.photos, '打包 × ' + p.photos),
  ].filter(Boolean)
  return parts.join(' · ')
}
export function updateTray() {
  const last = latest()
  const n = $('#crew')
  const name = t('My crew', '我的搭子')
  n.innerHTML =
    (last ? '<canvas width="172" height="132"></canvas>' : icon('id')) + '<span>' + name + '</span>'
  if (last) portrait($('canvas', n), last)
  n.setAttribute('aria-label', name + (last ? ' · ' + last.name : ''))
  n.title = name
}
export function drawer(
  visit: (p: Member, guest?: Member) => void,
  sampleMail: () => void,
  play: (sender: Member, invitation: Invitation) => void,
  file?: File
) {
  const d = $<HTMLDialogElement>('#modal')
  d.className = 'drawer'
  d.innerHTML = `${button('close', t('Close', '关闭'), 'close', 'sr')}
  <h2 id="modal-title">${t('My crew', '我的搭子')}</h2>
  <div id="drawer-list"><div id="roll"></div><button hidden id="again-here" type="button" class="key primary"></button>
  <label class="slot" for="scan" id="landing">
  ${icon('id', 30)}
  <b>${t('Open a DoodleShift PNG', '打开 DoodleShift 原图')}</b>
  <span>${t('Drop or choose an ID, portrait, note, photo or game.', '选择员工证、画像、纸飞机、合影或游戏原图。')}</span>
  <input type="file" id="scan" accept="image/png,.png" class="sr"></label>
  <div role="status" id="read-error"></div>
  <small>${durable ? t('The last ' + LIMIT + ' coworkers stay in this browser. Save an ID to keep one for good.', '本浏览器记住最近 ' + LIMIT + ' 位搭子。保存员工证就能随时带回来。') : t('Storage unavailable. Save an ID before leaving.', '浏览器存储不可用。离开前请保存员工证。')}</small></div>
  <div id="gallery" hidden>
    <div id="print-view"></div>
    <div class="row">
      ${button('earlier', t('Previous drawing', '上一张'), 'back', 'sr')}
      <output id="page-number"></output>
      ${button('later', t('Next drawing', '下一张'), 'arrow', 'sr')}
    </div>
    <div class="row">
      ${button('to-crew', t('My crew', '我的搭子'), 'id', '', 'key')}
      ${button('save-page', t('Save PNG', '保存画像'), 'down', '', 'key primary')}
    </div>
    <small id="print-tip" role="status"></small>
  </div>`
  $('#close').onclick = () => d.close()
  const area = $('#roll'),
    msg = $('#read-error')
  const gallery = $('#gallery', d)
  function switchPage(book: boolean) {
    gallery.hidden = !book
    $('#drawer-list', d).hidden = book
    $('#modal-title', d).textContent = book ? t('Sketchbook', '画像簿') : t('My crew', '我的搭子')
    d.scrollTop = 0
  }
  async function album(p: Member, source: HTMLElement) {
    try {
      const { souvenir } = await import('../companion/postcard')
      if (!d.open || !source.isConnected) return
      let page = p.portraits - 1
      const tip = $('#print-tip', gallery)
      function print() {
        const sheet = souvenir(p, page, zh)
        sheet.setAttribute('role', 'img')
        sheet.setAttribute('aria-label', p.name + ' · ' + (page + 1))
        $('#print-view', gallery).replaceChildren(sheet)
        $('#page-number', gallery).textContent = p.name + ' · ' + (page + 1) + ' / ' + p.portraits
        tip.textContent = t(
          'The original portrait also works as an ID.',
          '每张画像原图都可以当员工证。'
        )
        $('#save-page', gallery).onclick = async () => {
          const number = page + 1
          try {
            const png = await cardFile(sheet, p)
            if (d.open && !gallery.hidden && sheet.isConnected)
              saveFile(png, 'doodleshift-' + number + '.png')
          } catch {
            tip.textContent = t('Couldn’t save this drawing.', '画像保存失败。')
          }
        }
      }
      for (const [name, step] of [
        ['earlier', -1],
        ['later', 1],
      ] as const) {
        const key = $('#' + name, gallery)
        key.hidden = p.portraits < 2
        key.onclick = () => {
          page = (page + p.portraits + step) % p.portraits
          print()
        }
      }
      $('#to-crew', gallery).onclick = () => {
        switchPage(false)
        source.focus()
      }
      switchPage(true)
      print()
      $('#to-crew', gallery).focus({ preventScroll: true })
    } catch {
      msg.textContent = t(
        'Couldn’t open this sketchbook. Try the focus desk.',
        '画像簿暂时没打开。也可以到专注小窗里翻看。'
      )
    }
  }
  function show(rows: Member[], importing = false) {
    area.replaceChildren()
    rows.forEach((p, i) => {
      const row = document.createElement('div')
      row.className = 'employee'
      row.innerHTML = `<button class="choose" type="button"><canvas width="172" height="132"></canvas><span><bdi></bdi><span class="jobline"></span></span>${icon('arrow', 20)}</button>`
      const actor = portrait($('canvas', row), p)
      $('bdi', row).textContent = p.name
      $('.jobline', row).textContent = details(p) || personality(actor.temper)
      $('.choose', row).onclick = () => {
        d.close()
        visit(p, importing ? rows[1 - i] : undefined)
      }
      if (!importing) {
        if (p.portraits) {
          const key = document.createElement('button')
          key.className = 'sketchbook'
          key.title = t('Sketchbook', '画像簿') + ' · ' + p.name
          key.setAttribute('aria-label', key.title)
          key.innerHTML = icon('layers', 21) + '<span>' + t('Art', '画册') + '</span>'
          key.onclick = () => void album(p, key)
          row.append(key)
        }
        const f = document.createElement('button')
        f.className = 'forget'
        f.title = t('Remove from this browser', '从本机移除')
        f.setAttribute('aria-label', f.title + ' ' + p.name)
        f.innerHTML = icon('trash', 18)
        f.onclick = () => {
          if (f.dataset.sure) {
            forget(encodeProfile(p))
            updateTray()
            show(members())
          } else {
            f.textContent = t('Remove?', '移除？')
            f.dataset.sure = 'yes'
            f.onblur = () => {
              delete f.dataset.sure
              f.innerHTML = icon('trash', 18)
            }
          }
        }
        row.append(f)
      }
      area.append(row)
    })
    if (!rows.length) {
      area.innerHTML = `<button id="sample-mail" type="button">
       <canvas width="172" height="132" aria-hidden="true"></canvas>
       <span><b>${t('Mail from Pip', 'Pip 的来信')}</b>
       <span class="jobline">${t('Open a sample. Draw a reply.', '拆开示例，画一只回信。')}</span></span>
       ${icon('plane', 21)}</button>`
      portrait($('canvas', area), samples[0])
      const letter = $('#sample-mail', area)
      letter.onclick = () => {
        d.addEventListener(
          'close',
          () => {
            if (letter.isConnected) sampleMail()
          },
          { once: true }
        )
        d.close()
      }
    }
  }
  show(members())
  const input = $<HTMLInputElement>('#scan')
  const again = $('#again-here', d)
  let serial = 0
  const load = async (f: File) => {
    const token = ++serial
    again.hidden = true
    again.onclick = null
    msg.textContent = ''
    try {
      const { items, extra } = await readDelivery(f)
      const invite =
        extra && items.length === 1 ? (await import('../jobs/encore')).unpack(extra) : undefined
      if (token !== serial || !area.isConnected) return
      show(items, true)
      $('#modal-title').textContent = t('Look who’s here!', '看看谁来了！')
      msg.textContent = t(
        'Preview only. Tap a coworker above to keep them.',
        '预览中。点选上面的搭子就能留下它。'
      )
      msg.className = 'ok'
      area.scrollTop = 0
      d.scrollTop = 0
      if (!invite) $('.choose', area).focus()
      else {
        const stage = invite.job === 'show'
        again.hidden = false
        again.innerHTML = icon(stage ? 'movie' : 'plane', 19)
        again.append(
          document.createTextNode(
            stage
              ? t('Play & recast', '回放，换我来演')
              : t('Beat ' + invite.score + ' fuel', '挑战用油 ' + invite.score)
          )
        )
        msg.textContent = t(
          'Play now, or tap the name above to keep the artist.',
          '可以直接玩。想留下这位搭子，点上方的名字。'
        )
        again.onclick = () => {
          d.addEventListener(
            'close',
            () => {
              if (again.isConnected) play(items[0], invite)
            },
            { once: true }
          )
          d.close()
        }
        again.focus()
      }
    } catch {
      if (token !== serial) return
      msg.className = ''
      msg.textContent = t(
        'No ID found. Use the original DoodleShift PNG. Screenshots and compressed copies lose the drawing data.',
        '没读出员工证。请选 DoodleShift 导出的 PNG 原文件，截图或压缩过的图片可能丢失笔迹。'
      )
    }
  }
  input.onchange = () => {
    const f = input.files?.[0]
    input.value = ''
    if (f) void load(f)
  }
  d.ondragover = e => {
    if (area.isConnected) e.preventDefault()
  }
  d.ondrop = e => {
    if (!area.isConnected) return
    e.preventDefault()
    e.stopPropagation()
    if (!gallery.hidden) switchPage(false)
    if (e.dataTransfer?.files[0]) void load(e.dataTransfer.files[0])
  }
  d.addEventListener(
    'close',
    () => {
      serial++
      d.ondrop = d.ondragover = null
    },
    { once: true }
  )
  if (!d.open) d.showModal()
  if (file) void load(file)
}
