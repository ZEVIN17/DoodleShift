import { getDesk } from './depart'
import { current } from './crew'
import { assets } from './assets'
import { encodeProfile, type Profile } from '../engine/profile'
import type { Job } from '../engine/shift'
import { $, button, t, zh } from './ui'
import { saveFile, copyText } from './files'
import { badge } from './card'
import { ticket, cardFile, type Member } from '../engine/passport'

const base = assets.script
export function open(title: string, body: string, style: string) {
  const d = $<HTMLDialogElement>('#modal')
  d.className = style
  d.innerHTML = `${button('close', t('Close', '关闭'), 'close', 'sr')}<h2 id="modal-title">${title}</h2>${body}`
  $('#close').onclick = () => d.close()
  if (!d.open) d.showModal()
  d.scrollTop = 0
  $('#close').focus({ preventScroll: true })
  return d
}
export function film() {
  const d = open(
    t('Main film · 56s', '主宣传片 · 56 秒'),
    `<div class="format"><div role="group" aria-label="${t('Film language', '影片语言')}">
      <button id="film-en" lang="en">English</button>
      <button id="film-zh" lang="zh-CN">简体中文</button>
    </div></div>
    <video controls playsinline preload="metadata"></video>
    <a class="repo" href="https://github.com/ZEVIN17/DoodleShift" target="_blank" rel="noopener noreferrer">github.com/ZEVIN17/DoodleShift ↗</a>`,
    'cinema'
  )
  const v = $<HTMLVideoElement>('video', d)
  let media: ReturnType<typeof assets.movie> | undefined
  let chinese = zh
  function stop() {
    v.pause()
    v.removeAttribute('src')
    v.replaceChildren()
    v.load()
    media?.release()
    media = undefined
  }
  function play(cn: boolean) {
    if (media && chinese === cn) return
    const resume = !media || !v.paused
    const time = v.ended ? 0 : v.currentTime
    const captions = v.textTracks[0]?.mode === 'showing'
    if (media) stop()
    chinese = cn
    $('#film-en', d).setAttribute('aria-pressed', String(!cn))
    $('#film-zh', d).setAttribute('aria-pressed', String(cn))
    media = assets.movie(cn)
    v.poster = media.poster
    v.setAttribute('aria-label', cn ? 'DoodleShift · 中文主片' : 'DoodleShift · English trailer')
    const track = document.createElement('track')
    track.kind = 'captions'
    track.src = media.captions
    track.srclang = cn ? 'zh-CN' : 'en'
    track.label = cn ? '简体中文' : 'English'
    v.append(track)
    v.src = media.src
    if (captions) track.track.mode = 'showing'
    if (time > 0) v.currentTime = time
    if (resume) void v.play().catch(() => {})
  }
  $('#film-en', d).onclick = () => play(false)
  $('#film-zh', d).onclick = () => play(true)
  play(zh)
  d.addEventListener('close', stop, { once: true })
}
export function mark(text: string) {
  $('#feedback').textContent = text
}
function snippet(code: string, job: Job) {
  const lang = zh ? ' lang="zh"' : ''
  return `<script src="./doodleshift.js"></script>
<doodle-shift id="buddy" job="${job}"${lang}
  doodle="${code}"></doodle-shift>`
}
function portable(js: string, code: string) {
  // Profile data is base64url. No names, filenames or template strings from
  // the visitor are interpolated as HTML or executable content.
  return `<!doctype html><html lang="${t('en', 'zh-CN')}">
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>DoodleShift</title>
<style>
*{box-sizing:border-box}body{margin:0;min-height:100svh;display:grid;place-items:center;background:#ffdc68;color:#201f25;font:800 18px system-ui}
main{width:min(90%,660px);border:3px solid;padding:20px;text-align:center;box-shadow:4px 7px;border-radius:14px;background-color:#fffefa;background-image:linear-gradient(#c9d9ed77 1px,transparent 1px),linear-gradient(90deg,#c9d9ed77 1px,transparent 1px);background-size:24px 24px}
h1{margin:8px 0;overflow-wrap:anywhere;font-size:1.8em}doodle-shift{width:100%;height:clamp(240px,42vh,340px)}button{border:2px solid #201f25;box-shadow:0 4px #201f25;background:#3455f5;color:white;font:inherit;padding:12px 20px;border-radius:16px;cursor:pointer;margin:6px}
small{display:block;font-size:13px;margin:24px 0 0}
</style><main><small>DoodleShift</small><h1 id="name"></h1>
<doodle-shift id="pal" lang="${t('en', 'zh')}" job="cart" doodle="${code}"></doodle-shift>
<button id="add">${t('Deliver toast', '送一片吐司')}</button><button id="pet">${t('Play', '陪它玩')}</button></main>
<script>
const el=document.querySelector('#pal');
el.addEventListener('shift:ready',e=>document.querySelector('#name').textContent=e.detail.name);
document.querySelector('#add').onclick=()=>el.deliver('toast');
document.querySelector('#pet').onclick=()=>{el.setAttribute('job','pet');el.poke()};
</script>
<script>${js.replace(/<\\?\/script/gi, '<\\/script')}</script>
</html>`
}
export async function copy(text: string) {
  if (await copyText(text)) mark(t('Copied!', '已复制！'))
  else {
    const field = $<HTMLTextAreaElement>('#manual-copy')
    field.hidden = false
    field.value = text
    field.select()
    mark(t('Select and copy the text above.', '请选中上面的内容复制。'))
  }
}
export function controls() {
  return (
    '<textarea readonly aria-label="' +
    t('Copy', '复制') +
    '" id="manual-copy" hidden></textarea><div id="feedback" role="status"></div>'
  )
}
export function embed(profile: Profile, job: Job = 'pet') {
  const code = encodeProfile(profile)
  open(
    t('Website or terminal', '网页或终端接入'),
    `
    <p>${t('Save the script beside your HTML. Paste these two tags where the doodle should live.', '把脚本和 HTML 放在同一目录，粘贴这两个标签。')}</p>
    <textarea aria-label="HTML" id="snippet" readonly spellcheck="false"></textarea>
    <div class="row">${button('library', t('Get script', '下载脚本'), 'down', '', 'key')}${button('copy-code', t('Copy HTML', '复制 HTML'), 'copy', '', 'key primary')}</div>
    ${controls()}
    <a href="${assets.examples}#${zh ? 'zh' : 'en'}.${code}" target="_blank" rel="noopener">${t('Try your drawing on another page ↗', '带你的搭子去另一个网页试试 ↗')}</a>
    <div class="kit-call"><p>${t('Run a real command. I’ll react to its exit code.', '用终端跑一条命令，结果出来我就有反应。')}</p>
    ${button('kit', t('Terminal kit', '终端搭档包'), 'terminal', '', 'key')}
    <small>${t('Unzip → Open Desk.html · Node.js 22.12+', '解压后打开 Desk.html · 需 Node.js 22.12+')}</small></div>
    <small>${t('Self-hosted · No account · MIT', '自己托管 · 无需账号 · MIT')}</small>`,
    'embed'
  )
  const field = $<HTMLTextAreaElement>('#snippet')
  field.value = snippet(code, job)
  field.onclick = () => field.select()
  $('#library').onclick = () => {
    const a = document.createElement('a')
    a.download = 'doodleshift.js'
    a.href = base
    a.click()
  }
  $('#kit').onclick = () =>
    void getDesk(current(profile), true)
      .then(() =>
        mark(
          t(
            'Unzip and open Desk.html. Then run node shift.mjs -- node --version',
            '解压并打开 Desk.html。在解压目录运行 node shift.mjs -- node --version'
          )
        )
      )
      .catch(() => mark(t('Couldn’t create a kit.', '无法生成终端搭档包。')))
  $('#copy-code').onclick = () => void copy(field.value)
}
export function takeHome(profile: Member, job: Job) {
  const code = encodeProfile(profile)
  const link = new URL(location.pathname, location.href)
  link.searchParams.set('lang', zh ? 'zh' : 'en')
  link.hash = ticket(profile, profile)
  const disk = location.protocol === 'file:'
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(link.hostname)
  const d = open(
    t('Take me home!', '带我回家！'),
    `
  <canvas id="badge"></canvas>
  <p class="id-tip">${t('This PNG saves my name, strokes and stamps. Tap the ID or face in My crew to bring me back.', '员工证原图保存名字、笔迹和纪念章。点右上角的头像或证件图标，把我带回来。')}</p>
  <div class="save-grid">
    ${button('card', t('Save ID card', '保存员工证'), 'id', '', 'key primary')}
    ${button('gif', t('My GIF', '专属动图'), 'watch', '', 'key')}
    ${disk ? button('link', t('Copy HTML', '复制 HTML'), 'copy', '', 'key') : button('link', t('Copy link', '复制链接'), 'link', '', 'key')}
    ${button('save-desk', t('Offline desk', '离线小窗'), 'clock', '', 'key')}
  </div>
  <div class="extra-links"><button id="code">${t('Website or terminal', '网页或终端接入')}</button>
  <button id="offline">${t('Offline toy', '离线玩具')}</button></div>
  ${controls()}
  <small>${disk ? t('Send the offline toy to share your coworker.', '把离线玩具发给朋友，就能分享你的小同事。') : local ? t('Local link only. Send the offline HTML toy to a friend.', '本地链接仅限本机使用。可以把离线 HTML 玩具发给朋友。') : t('Links include my name, drawing and stamps. Photos stay here.', '链接含名字、涂鸦和纪念章，照片只留在本机。')}</small>`,
    'take-home'
  )
  const canvas = $<HTMLCanvasElement>('#badge')
  badge(canvas, profile, job, Number(profile.boss))
  const controller = new AbortController()
  d.addEventListener('close', () => controller.abort(), { once: true })
  const gif = $<HTMLButtonElement>('#gif')
  gif.onclick = async () => {
    gif.disabled = true
    const message = $('#feedback')
    const progress = (percent: number) => {
      message.textContent = t('Drawing the next frame… ', '正在画下一帧… ') + percent + '%'
    }
    try {
      progress(0)
      const { makeLoop } = await import('./loop')
      const blob = await makeLoop(profile, progress, controller.signal, job)
      controller.signal.throwIfAborted()
      saveFile(blob, 'doodleshift.gif')
      message.textContent = t('Six seconds of mischief. On repeat.', '六秒钟的调皮，循环播放。')
    } catch {
      if (!controller.signal.aborted)
        message.textContent = t(
          'Couldn’t make this GIF. Try the ID card.',
          '动图生成失败，请试试员工证。'
        )
    } finally {
      gif.disabled = false
    }
  }
  $('#card').onclick = () => {
    void cardFile(canvas, profile)
      .then(file => {
        saveFile(file, 'doodleshift-id.png')
        mark(t('Drop this PNG on a desk to bring me back.', '把这张 PNG 拖回画纸，我就回来。'))
      })
      .catch(() => mark(t('Card unavailable.', '保存失败。')))
  }
  $('#link').onclick = () => {
    if (disk) {
      void copy(snippet(code, job))
      return
    }
    if (link.href.length > 12000) {
      mark(t('Too much ink for a short link. Use Offline toy.', '链接太长，请改用离线玩具。'))
      return
    }
    void copy(link.href)
  }
  $('#code').onclick = () => {
    controller.abort()
    embed(profile, job)
  }
  $('#save-desk').onclick = () =>
    void getDesk(profile, false)
      .then(() =>
        mark(
          t(
            'Double-click DoodleShift-Desk.html to focus together.',
            '双击 DoodleShift-Desk.html，一起专注。'
          )
        )
      )
      .catch(() => mark(t('Unable to save your desk.', '小窗保存失败。')))
  $('#offline').onclick = async () => {
    try {
      const response = await fetch(base)
      if (!response.ok) throw new Error()
      const js = await response.text()
      if (!js.startsWith('/*!')) throw new Error()
      saveFile(new Blob([portable(js, code)], { type: 'text/html;charset=utf-8' }), 'doodleshift.html')
    } catch {
      if ($('#feedback'))
        mark(t('Couldn’t load the script. Try saving the ID.', '脚本没找到，试试保存员工证。'))
    }
  }
}
