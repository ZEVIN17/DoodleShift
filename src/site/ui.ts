import { assets } from './assets'
import { deskArt, rays, scribbleArrow, underline } from './art'
import { icon, type Icon } from './icons'
import { INK, BLUE, RED, GREEN, GOLD, PINK } from '../engine/types'
export const $ = <T extends HTMLElement = HTMLElement>(selector: string, root: ParentNode = document) =>
  root.querySelector<T>(selector)!
export const $$ = <T extends HTMLElement = HTMLElement>(
  selector: string,
  root: ParentNode = document
) => Array.from(root.querySelectorAll<T>(selector))
export let zh = navigator.language?.toLowerCase().startsWith('zh') ?? false
const requested = new URLSearchParams(location.search).get('lang')
try {
  const pref = localStorage.getItem('ds.lang')
  if (pref) zh = pref === 'zh'
} catch {}
if (location.pathname.endsWith('/zh.html')) zh = true
else if (location.pathname.endsWith('/en.html')) zh = false
if (requested === 'zh' || requested === 'en') zh = requested === 'zh'
export function t(en: string, cn: string) {
  return zh ? cn : en
}
export function setLanguage() {
  zh = !zh
  if (
    location.protocol.startsWith('http') &&
    (new URLSearchParams(location.search).has('lang') || /\/(zh|en)\.html$/.test(location.pathname))
  ) {
    const url = new URL(location.href)
    url.searchParams.set('lang', zh ? 'zh' : 'en')
    history.replaceState(null, '', url)
  }
  try {
    localStorage.setItem('ds.lang', t('en', 'zh'))
  } catch {}
}
export function button(key: string, label: string, symbol: Icon, labelClass = '', classes = '') {
  return `<button type="button" id="${key}" class="${classes}" aria-label="${label}" title="${label}">${icon(symbol)}<span class="${labelClass}">${label}</span></button>`
}
export const colors = [INK, BLUE, RED, GOLD, GREEN, PINK]
export function shell() {
  const colorNames = [
    t('Ink', '墨黑'),
    t('Blue', '钴蓝'),
    t('Red', '珊瑚红'),
    t('Yellow', '蛋黄'),
    t('Green', '草绿'),
    t('Pink', '樱粉'),
  ]
  document.documentElement.lang = t('en', 'zh-CN')
  document.title =
    'DoodleShift — ' + t('Draw a little guy. Give it a job.', '随手画个小家伙，给它找份工作。')
  $('#app').innerHTML = `
  <header>
    <button id="brand" aria-label="DoodleShift · ${t('Poke the sun', '戳一下小太阳')}"><img src="${assets.logo}" alt="">DoodleShift</button>
    <nav>
      ${button('sound', t('Sound', '音效'), 'speaker', 'sr')}
      ${button('crew', t('My crew', '我的搭子'), 'id', 'on-wide')}
      ${button('trailer', t('Watch trailer', '看短片'), 'watch', 'on-wide')}
      ${button('embed', t('Embed', '嵌入'), 'code', 'on-wide', 'key')}
    </nav>
  </header>
  <main>
    ${deskArt}
    <h1><span>${t('Draw a little guy.', '随手画个小家伙。')}</span> <em>${t('Give it a job.', '给它找份工作。')}${underline}</em></h1>
    <div id="stack">
      <section class="board" aria-label="${t('Drawing studio', '画室')}">
        <div class="tape"></div>
        <div class="viewport">
          <canvas id="stage" aria-label="${t('Draw on the paper to replace the sample.', '在纸上动笔就能替换示例。')}"></canvas>
          <div id="invite" class="note">${t('Draw here!', '在这里画！')}${scribbleArrow}</div>
          ${button('shuffle', t('Try a sample', '换个示例'), 'die', '', 'sample')}
          <div id="actions" hidden></div>
        </div>
        <div id="tools" role="toolbar" aria-label="${t('Drawing tools', '画笔工具')}">
          ${button('pen', t('Pen (P)', '画笔 (P)'), 'pen', 'sr')}
          ${button('eraser', t('Eraser (E)', '橡皮 (E)'), 'eraser', 'sr')}
          <i></i>
          ${colors.map((color, i) => `<button type="button" title="${colorNames[i]}" aria-label="${colorNames[i]}" data-color="${color}" style="--swatch:${color}"><span></span></button>`).join('')}
          <i></i>
          ${button('undo', t('Undo', '撤销'), 'undo', 'sr')}
          ${button('redo', t('Redo', '恢复'), 'redo', 'sr')}
          ${button('clear', t('Clear drawing', '清空画纸'), 'trash', 'sr')}
        </div>
        <div id="job-tools" hidden></div>
      </section>
    </div>
    <div id="below"><div id="life">${rays}${button('bring', t('Bring to life', '让它活过来'), 'spark', '', 'key primary')}${rays}</div><div id="more" hidden></div></div>
  </main>
  <footer><span class="legal">DoodleShift &nbsp;·&nbsp; MIT</span>
    <button id="postbox">${icon('plane', 17)}${t('Got a PNG?', '收到原图？')}</button>
    <button id="language">${icon('globe', 17)}${t('中文', 'English')}</button>
  </footer>
  <div id="snack" role="status" aria-live="polite"></div>
  <dialog id="modal" aria-labelledby="modal-title"></dialog>`
}
let timer: ReturnType<typeof setTimeout>
export function toast(message: string) {
  const n = $('#snack')
  n.textContent = message
  n.classList.add('show')
  clearTimeout(timer)
  timer = setTimeout(() => n.classList.remove('show'), 2600)
}
