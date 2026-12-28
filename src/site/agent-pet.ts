import { zipSync, strToU8 } from 'fflate'
import { encode } from '@stacksjs/ts-webp'
import { Actor } from '../engine/actor'
import { TAU } from '../engine/face'
import { BLUE, INK, GREEN, type Pose } from '../engine/types'
import { cleanName, type Profile } from '../engine/profile'

// Codex uses fixed slots, including empty cells at the end of shorter rows.
// https://github.com/openai/codex/blob/main/codex-rs/tui/src/pets/model.rs
export const width = 192,
  height = 208
export const tracks = [
  ['idle', 6, 1680, 1920, 'Idle', '待机'],
  ['running-right', 8, 120, 220, 'Run right', '向右跑'],
  ['running-left', 8, 120, 220, 'Run left', '向左跑'],
  ['waving', 4, 140, 280, 'Wave', '打招呼'],
  ['jumping', 5, 140, 280, 'Jump', '跳一下'],
  ['failed', 8, 140, 240, 'Blocked', '卡住了'],
  ['waiting', 6, 150, 260, 'Waiting', '等你点头'],
  ['running', 6, 120, 220, 'Working', '工作中'],
  ['review', 6, 150, 280, 'Review', '交卷啦'],
] as const
export function duration(row: number, frame: number) {
  if (!row) return [1680, 660, 660, 840, 840, 1920][frame]
  const [, count, ms, end] = tracks[row]
  return frame + 1 === count ? end : ms
}
type Ctx = CanvasRenderingContext2D
type Action = (typeof tracks)[number][0]

// Work in units of one ink width. The feet share a floor across all nine actions.
function pose(actor: Actor, action: Action, i: number, n: number): Pose {
  const phase = i / n,
    a = TAU * phase,
    s = Math.sin(a),
    h = actor.height,
    reach = Math.max(0.34, actor.width * 0.5 + 0.12)
  const base: Pose = { x: 0, y: 0, size: 1, time: 0.6 + phase, noShadow: true }
  switch (action) {
    case 'idle': {
      const blink = 2.7 + (actor.seed % 203) / 100 - (actor.seed % 197) * 0.01 + 0.07
      return {
        ...base,
        time: blink + [-0.94, -0.52, 0, 0.51, 0.95, 1.34][i],
        gaze: [0.55 * s, -0.12],
        tilt: 0.052 * s,
        squash: 0.03 * Math.cos(a),
      }
    }
    case 'running-right':
    case 'running-left': {
      const dir = action === 'running-left' ? -1 : 1
      return {
        ...base,
        speed: dir,
        stride: phase + 0.045,
        tilt: 0.17 * dir,
        gaze: [dir, -0.05],
        squash: 0.03 * Math.cos(a * 2),
        x: dir * 0.03 * s,
      }
    }
    case 'waving':
      return {
        ...base,
        mood: 'happy',
        wave: [0.15, 0.25, 0.35, 0.44][i],
        tilt: [0.08, -0.1, -0.03, 0.07][i],
        gaze: [0.6, -0.5],
        squash: 0.06 * s,
      }
    case 'jumping':
      return {
        ...base,
        mood: i === 2 ? 'happy' : 'curious',
        lift: [0, 0.22, 0.34, 0.22, 0][i],
        tilt: [-0.04, -0.1, -0.04, 0.08, 0.04][i],
        squash: [0.19, -0.08, 0, -0.04, 0.17][i],
        gaze: [0, i < 3 ? -1 : 0.6],
      }
    case 'failed':
      return {
        ...base,
        mood: i < 2 ? 'oops' : i === 2 || i === 3 ? 'strain' : 'oops',
        tilt: [-0.05, 0.04, -0.08, 0.07, 0.13, 0.18, 0.16, 0.1][i],
        squash: [0, -0.04, 0.03, 0.12, 0.19, 0.21, 0.17, 0.11][i],
        gaze: [0.12, 0.95],
        leftGrip: [-reach * 0.89, -0.14],
        rightGrip: [reach * 0.89, -0.13],
      }
    case 'waiting':
      return {
        ...base,
        gaze: [0.86, -0.83],
        tilt: -0.135 + 0.066 * s,
        squash: 0.042 * s,
        rightGrip: [reach + 0.045, -0.57 * h - 0.09 * s],
      }
    case 'running':
      return {
        ...base,
        gaze: [0.08, 0.91],
        tilt: 0.065 * s,
        squash: 0.025 * Math.cos(a * 2),
        leftGrip: [-0.16, -0.38 - 0.069 * s],
        rightGrip: [0.16, -0.38 + 0.069 * s],
      }
    case 'review':
      return {
        ...base,
        mood: i < 2 ? 'curious' : 'proud',
        gaze: [0.8, 0.65],
        tilt: 0.05 - 0.13 * s,
        squash: 0.04 * s,
        rightGrip: [0.29, -0.39 - 0.09 * s],
      }
  }
}
function paint(c: Ctx, actor: Actor, row: number, i: number) {
  const [action, n] = tracks[row]
  const p = pose(actor, action, i, n)
  const swing = Math.sin((TAU * i) / n)
  actor.paint(c, p)
  c.save()
  c.lineJoin = c.lineCap = 'round'
  c.lineWidth = 0.024
  c.strokeStyle = INK
  function box(x: number, y: number, w: number, h: number, r: number, color: string) {
    c.fillStyle = color
    c.beginPath()
    c.roundRect(x, y, w, h, r)
    c.fill()
    c.stroke()
  }
  if (action === 'waiting') {
    // A hand-lettered question mark stays legible without any system fonts.
    c.translate(Math.max(0.32, actor.width * 0.44 + 0.07), -actor.height - 0.08 - 0.055 * swing)
    c.rotate(0.12 * swing)
    c.strokeStyle = BLUE
    c.lineWidth = 0.043
    c.beginPath()
    c.moveTo(-0.068, -0.07)
    c.bezierCurveTo(-0.066, -0.185, 0.105, -0.17, 0.064, -0.07)
    c.bezierCurveTo(0.05, -0.04, 0, -0.043, 0, 0.008)
    c.stroke()
    c.beginPath()
    c.arc(0, 0.09, 0.025, 0, TAU)
    c.fillStyle = BLUE
    c.fill()
  } else if (action === 'running') {
    // A little blue laptop, with the typing hands just visible over the lid.
    c.translate(0, -0.04)
    c.rotate(0.027 * swing)
    box(-0.272, -0.3, 0.544, 0.255, 0.037, '#87c1ff')
    box(-0.309, -0.066, 0.618, 0.054, 0.024, BLUE)
    c.lineWidth = 0.027
    c.beginPath()
    c.moveTo(-0.073, -0.217)
    c.lineTo(-0.018, -0.176)
    c.lineTo(-0.073, -0.138)
    c.moveTo(0.012, -0.138)
    c.lineTo(0.068, -0.138)
    c.stroke()
  } else if (action === 'review') {
    c.translate(0.365, -0.32 - 0.07 * swing)
    c.rotate(0.16 - 0.24 * swing)
    box(-0.151, -0.187, 0.302, 0.374, 0.036, '#fffef7')
    box(-0.064, -0.204, 0.128, 0.058, 0.015, '#ffdb5a')
    c.strokeStyle = GREEN
    c.lineWidth = 0.039
    c.beginPath()
    c.moveTo(-0.082, 0.006)
    c.lineTo(-0.026, 0.072)
    c.lineTo(0.085, -0.059)
    c.stroke()
  }
  c.restore()
}
function surface(w: number, h: number) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) throw Error('Canvas unavailable')
  return ctx
}
const tick = () => new Promise<void>(resolve => setTimeout(resolve, 0))

// Measure the entire performance before painting any final frame. A tall stroke,
// one dot, a lopsided ear and a wide scribble all keep their own proportions.
async function sheet(actor: Actor, signal: AbortSignal, progress: (n: number) => void) {
  const probe = surface(200, 210)
  let left = 200,
    top = 210,
    right = 0,
    bottom = 0
  for (let row = 0; row < tracks.length; row++) {
    signal.throwIfAborted()
    for (let i = 0; i < tracks[row][1]; i++) {
      probe.clearRect(0, 0, 200, 210)
      probe.save()
      probe.translate(100, 170)
      probe.scale(76, 76)
      paint(probe, actor, row, i)
      probe.restore()
      const pixels = probe.getImageData(0, 0, 200, 210).data
      for (let k = 3; k < pixels.length; k += 4) {
        if (!pixels[k]) continue
        const p = k >> 2,
          x = p % 200,
          y = Math.floor(p / 200)
        left = Math.min(left, x)
        right = Math.max(right, x + 1)
        top = Math.min(top, y)
        bottom = Math.max(bottom, y + 1)
      }
    }
    progress(4 * (row + 1))
    if (row % 3 === 2) await tick()
  }
  const scale = Math.min((width - 20) / (right - left), (height - 20) / (bottom - top))
  const x = width / 2 + (100 - (right + left) / 2) * scale
  const y = height / 2 + (170 - (bottom + top) / 2) * scale
  const out = surface(width * 8, height * tracks.length)
  for (let row = 0; row < tracks.length; row++) {
    signal.throwIfAborted()
    for (let i = 0; i < tracks[row][1]; i++) {
      out.save()
      out.translate(width * i + x, height * row + y)
      out.scale(scale * 76, scale * 76)
      paint(out, actor, row, i)
      out.restore()
    }
    progress(40 + 4 * row)
    if (row % 3 === 2) await tick()
  }
  // A two-pixel paper rim lets dark hands and shoes stand out on dark desktops.
  const { width: w, height: h } = out.canvas
  const rim = surface(w, h)
  for (let i = 0; i < 8; i++)
    rim.drawImage(
      out.canvas,
      Math.round(2 * Math.sin((i * TAU) / 8)),
      Math.round(2 * Math.cos((i * TAU) / 8))
    )
  rim.globalCompositeOperation = 'source-in'
  rim.fillStyle = '#fffefa'
  rim.fillRect(0, 0, w, h)
  out.globalCompositeOperation = 'destination-over'
  out.drawImage(rim.canvas, 0, 0)
  rim.canvas.width = probe.canvas.width = 0
  return out
}
export async function buildPet(profile: Profile, signal: AbortSignal, progress: (n: number) => void) {
  const actor = new Actor(profile.drawing)
  const name = cleanName(profile.name)
  let stamp = actor.seed
  for (const ch of name) stamp = Math.imul(stamp ^ ch.codePointAt(0)!, 16777619) >>> 0
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
  const id = 'doodle-' + (slug ? slug + '-' : '') + stamp.toString(36)
  const atlas = await sheet(actor, signal, progress)
  signal.throwIfAborted()
  progress(82)
  await tick()
  signal.throwIfAborted()
  const { width: w, height: h } = atlas.canvas
  const pixels = atlas.getImageData(0, 0, w, h).data
  const webp = encode(
    { width: w, height: h, data: new Uint8Array(pixels.buffer), hasAlpha: true },
    { lossless: true }
  )
  const manifest = {
    id,
    displayName: name,
    description: 'A hand-drawn companion from DoodleShift.',
    spritesheetPath: 'spritesheet.webp',
  }
  const notes = [
    'DoodleShift × Codex',
    '',
    '1. Unzip the download. Find the folder containing pet.json and spritesheet.webp.',
    '2. Copy that entire folder into ~/.codex/pets/ (Windows: %USERPROFILE%\\.codex\\pets\\).',
    '   Create pets if needed. If you set CODEX_HOME, use the pets folder there instead.',
    '3. Refresh custom pets in Codex settings or restart Codex. Select your pet.',
    '   In a supported Codex CLI, use /pet to pick it.',
    '',
    '1. 解压下载的 ZIP，找到同时含有 pet.json 和 spritesheet.webp 的文件夹。',
    '2. 把这个文件夹整个放进 ~/.codex/pets/。Windows 对应 %USERPROFILE%\\.codex\\pets\\。',
    '   如果没有 pets 目录就新建一个。设置过 CODEX_HOME 时，用它下面的 pets 目录。',
    '3. 在 Codex 设置里刷新自定义宠物，或重启 Codex，再选中它。支持宠物的 CLI 可用 /pet。',
    '',
    '~/.codex/pets/' + id + '/pet.json',
    '~/.codex/pets/' + id + '/spritesheet.webp',
    '',
    'https://github.com/ZEVIN17/DoodleShift',
    '',
  ].join('\n')
  const zip = zipSync(
    {
      [id + '/pet.json']: strToU8(JSON.stringify(manifest, null, 2) + '\n'),
      [id + '/spritesheet.webp']: webp,
      [id + '/README.txt']: strToU8(notes),
    },
    { level: 0 }
  )
  return { atlas: atlas.canvas, name, id, zip: new Blob([zip], { type: 'application/zip' }) }
}
