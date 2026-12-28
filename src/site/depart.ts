import { zipSync, strToU8 } from 'fflate'
import { assets } from './assets'
import { saveFile } from './files'
import { ticket, type Member } from '../engine/passport'
import { t, zh, toast } from './ui'

function deskURL(m: Member) {
  return assets.desk + '#' + t('en', 'zh') + '.' + ticket(m, m)
}
export function launchDesk(m: Member) {
  const w = window.open(deskURL(m), '_blank', 'popup,width=462,height=570')
  if (w) {
    w.opener = null
    try {
      w.focus()
    } catch {}
  } else {
    toast(
      t(
        'Window blocked. Saving a desk you can open directly.',
        '小窗被拦住了。正在保存可双击打开的离线小窗。'
      )
    )
    void getDesk(m, false).catch(() =>
      toast(t('Try Take home → Offline desk.', '请到「带它回家」下载离线小窗。'))
    )
  }
}
async function resource(url: string) {
  const response = await fetch(url)
  if (!response.ok) throw new Error('Missing release asset')
  return response.text()
}
export async function getDesk(m: Member, kit: boolean) {
  const original = await resource(assets.desk)
  if (!original.includes('data-pass=""')) throw new Error('Missing desk')
  // The profile alphabet is strictly limited to encoded ink plus numeric stamps.
  const html = original
    .replace('data-pass=""', 'data-pass="' + ticket(m, m) + '"')
    .replace('data-lang=""', 'data-lang="' + (zh ? 'zh' : 'en') + '"')
    .replace('data-mode="focus"', kit ? 'data-mode="terminal"' : 'data-mode="focus"')
  if (!kit) {
    saveFile(new Blob([html], { type: 'text/html;charset=utf-8' }), 'DoodleShift-Desk.html')
    return
  }
  const script = await resource(assets.runner)
  if (!script.startsWith('#!/usr/bin/env node')) throw new Error('Missing runner')
  const notes = [
    'DoodleShift · Terminal kit',
    '1. Extract all files. Open Desk.html in a desktop browser. Keep this folder together.',
    '2. In this folder, run one command with Node.js 22.12 or newer.',
    '   node shift.mjs -- node --version',
    '3. In your own project you can use the full path, for example',
    '   node "/path/to/your/shift.mjs" -- npm test',
    'Exit 0 means success. The command and its output stay in the terminal.',
    'One desk shows the newest command. You can close the studio.',
    'An optional tool can send an explicit signal, for example',
    '   node shift.mjs signal waiting',
    'Supported signals include ready, running, waiting, pass, fail, stopped.',
    'Run only commands and scripts you trust. You can share your drawing as a PNG ID.',
    'Open the file locally. Hosting the terminal kit on a website will not work.',
    '',
    'DoodleShift · 终端搭档包',
    '1. 完整解压，在电脑浏览器双击打开 Desk.html。保留同目录的其他文件。',
    '2. 进入解压目录，用 Node.js 22.12 或更高版本跑一条命令。',
    '   node shift.mjs -- node --version',
    '3. 想跑自己项目的测试，在项目目录中使用 shift.mjs 的完整路径，例如',
    '   node "/目录/shift.mjs" -- npm test',
    '退出码为 0 代表成功。命令和输出都留在终端。同一个小窗跟随最近一次命令。画室可以关掉。',
    '工具也可以主动发信号。例如 node shift.mjs signal waiting 表示正在等你。',
    '支持 ready、running、waiting、pass、fail、stopped。',
    '只运行信任的脚本和命令。要分享角色，可以直接发送员工证 PNG 原文件。',
    '请从本地打开。终端读数不支持网页托管。',
  ]
  const bytes = zipSync({
    'Desk.html': strToU8(html),
    'shift.mjs': strToU8(script),
    'status.css': strToU8(':root{--ds-state:ready;--ds-ticket:0;--ds-source:desk}'),
    'README.txt': strToU8(notes.join('\n') + '\n'),
  })
  saveFile(new Blob([bytes], { type: 'application/zip' }), 'DoodleShift-Terminal.zip')
}
