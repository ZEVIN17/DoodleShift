import { assets } from '../site/assets'
import { t } from '../site/ui'
import { saveFile } from '../site/files'
import { encodeProfile, type Profile } from '../engine/profile'
import { motionCode } from './motion'
import type { Take } from './rehearsal'

// All variable text is data. The two custom element attributes come from
// constrained encoders. No visitor-supplied names are used as scripts or HTML.
export async function applaud(profile: Profile, take: Take, title: string, signal: AbortSignal) {
  const response = await fetch(assets.script, { signal })
  if (!response.ok) throw new Error()
  const script = await response.text()
  if (!script.startsWith('/*!')) throw new Error()
  const code = encodeProfile(profile),
    dance = motionCode(take)
  const lang = t('en', 'zh-CN'),
    heading = encodeURIComponent(title || 'DoodleShift')
  const page = `<!doctype html>
<html lang="${lang}">
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>DoodleShift · ${t('Encore', '谢幕卡')}</title>
<style>
*{box-sizing:border-box}body{margin:0;min-height:100svh;display:grid;place-items:center;color:#201f25;background:#ffcbcd;line-height:1.38;font:760 16px system-ui,-apple-system,sans-serif;padding:20px 0}
main{width:min(92%,550px);text-align:center}article{background:#fffefa;border:3px solid;border-radius:26px;box-shadow:3px 7px;padding:18px clamp(12px,4vw,23px) 24px}
header,section{display:flex;align-items:center;justify-content:space-between;gap:10px}
header{font-size:14px;text-transform:uppercase;letter-spacing:.06em}header>span{white-space:nowrap;font-size:clamp(11px,3.4vw,14px);padding:5px 8px 4px;border:2px solid;border-radius:22px;background:#ffdc55;transform:rotate(4deg)}
h1{font-weight:900;font-size:clamp(24px,5vw,38px);margin:18px 0 14px;line-height:1.1;overflow-wrap:anywhere;text-wrap:balance}
figure{margin:0;border:2.5px solid;border-radius:14px;overflow:hidden;background:#fff4ca;background-image:linear-gradient(#eddca9 1px,transparent 1px),linear-gradient(90deg,#eddca9 1px,transparent 1px);background-size:22px 22px;position:relative}
figure:before,figure:after{position:absolute;top:-21px;left:-15px;content:"";height:60%;width:8%;border-radius:42%;border:3px solid;background:#ff594e;transform:rotate(12deg);box-shadow:8px 7px #ffb51c;pointer-events:none}figure:after{left:auto;right:-15px;transform:rotate(-12deg);box-shadow:-8px 7px #ffb51c}
doodle-shift{width:100%;height:clamp(180px,44svh,342px)}
output{display:block;padding:8px 12px;border-top:2px solid;background:#fffefa;overflow-wrap:anywhere}
section{margin-top:18px}button,label{font:inherit;cursor:pointer;color:#201f25;border:2px solid #201f25;border-radius:14px;background:white;padding:11px 8px;text-align:center;flex:1;box-shadow:0 4px #201f25}
#clap{color:white;background:#3455f5}button:active,label:active{translate:0 2px;box-shadow:0 2px #201f25}
label{position:relative}input{position:absolute;inset:0;width:100%;opacity:0;cursor:pointer}label:focus-within,:focus-visible{outline:3px solid #3455f5;outline-offset:4px}
details{margin-top:23px;font-size:14px}summary{cursor:pointer}textarea{display:block;width:100%;height:120px;border:2px solid;border-radius:12px;padding:10px;font:13px monospace;margin:12px 0}
@media(max-width:400px){header{font-size:12px}doodle-shift{height:clamp(178px,42svh,276px)}}
</style>
<main>
<article>
<header><strong>DoodleShift</strong><span>★ ${t('ADMIT ONE', '一人一票')} ★</span></header>
<h1 id="headline"></h1>
<figure>
<doodle-shift lang="${lang}" id="star" doodle="${code}" motion="${dance}"></doodle-shift>
<output id="bill" aria-live="polite"></output>
</figure>
<section>
<label>${t('Recast · PNG', '换演员 · PNG')}<input id="cast" type="file" accept="image/png,.png"></label>
<button type="button" id="clap">${t('Applaud!', '来点掌声！')}</button>
</section></article>
<details>
<summary>${t('Use this move on your site', '在你的网页里用这个动作')}</summary>
<p>${t('Save the script beside your page. Copy the HTML below. Call perform() after a real event.', '把脚本存到网页旁，复制下面的 HTML。页面收到事件后，调用 perform() 就能开演。')}</p>
<textarea id="snippet" aria-label="HTML" readonly spellcheck="false"></textarea>
<button id="lib">${t('Save doodleshift.js', '保存 doodleshift.js')}</button>
</details></main>
<script>
const star=document.getElementById('star'),bill=document.getElementById('bill'),btn=document.getElementById('clap'),box=document.getElementById('snippet')
let nameTag='',count=0,serial=0
document.getElementById('headline').textContent=decodeURIComponent("${heading}")
star.addEventListener('shift:ready',e=>{
  nameTag=e.detail.name;count=0
  bill.textContent="${t('Starring ', '领衔主演 · ')}"+nameTag
  box.value='<script src="./doodleshift.js"><'+'/script>\\n<doodle-shift id="star" lang="${lang}" doodle="'+star.getAttribute('doodle')+'" motion="'+star.getAttribute('motion')+'"></doodle-shift>\\n<button id="encore">${t('Encore', '再来一个')}</button>\\n<script>\\ndocument.querySelector("#encore").onclick = () => document.querySelector("#star").perform()\\n<'+'/script>'
})
btn.onclick=()=>{if(star.perform())bill.textContent=nameTag+' · ${t('Take ', '第 ')}'+(++count)+'${t('', ' 遍')}'}
star.addEventListener('shift:performed',()=>{bill.textContent=nameTag+' · ${t('Bravo!', '掌声送给你！')}'})
document.getElementById('cast').onchange=async e=>{
 const file=e.target.files[0];e.target.value=''
 if(!file)return
 const n=++serial,ok=await star.loadCard(file)
 if(n===serial)bill.textContent=ok?"${t('Starring ', '领衔主演 · ')}"+nameTag:"${t('Choose an original DoodleShift PNG.', '请选 DoodleShift 原图。')}"
}
box.onclick=()=>box.select()
document.getElementById('lib').onclick=()=>{
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([document.getElementById('runtime').textContent],{type:'text/javascript'}))
 a.download='doodleshift.js';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),6000)
}
</script>
<script id="runtime">${script.replace(/<\\?\/script/gi, '<\\/script')}</script>
</html>`
  if (!signal.aborted)
    saveFile(new Blob([page], { type: 'text/html;charset=utf-8' }), 'doodleshift-encore.html')
}
