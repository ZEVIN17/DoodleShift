import { Actor } from '../engine/actor'
import { BLUE, INK, RED } from '../engine/types'
import type { Profile } from '../engine/profile'
import { type Job } from '../engine/shift'
import { titleFor, personality } from './workplace'
import { t } from './ui'

/** A portable, high-resolution personnel file. Draw directly from the same
 * paths as the stage so that an employee card is independent of screen DPI. */
export function badge(canvas: HTMLCanvasElement, profile: Profile, job: Job, helped = 0) {
  const actor = new Actor(profile.drawing)
  canvas.width = 1280
  canvas.height = 800
  const c = canvas.getContext('2d')!
  function box(x: number, y: number, w: number, h: number, r: number, fill: string, stroke = 0) {
    c.beginPath()
    c.roundRect(x, y, w, h, r)
    c.fillStyle = fill
    c.fill()
    if (stroke) {
      c.strokeStyle = INK
      c.lineWidth = stroke
      c.stroke()
    }
  }
  function type(
    text: string,
    x: number,
    y: number,
    size: number,
    width: number,
    ink = INK,
    fat = false
  ) {
    c.fillStyle = ink
    c.font = fat
      ? '700 ' + size + 'px "Fredoka Variable",sans-serif'
      : '900 ' + size + 'px "Nunito Variable",sans-serif'
    c.fillText(text, x, y, width)
  }
  c.fillStyle = '#ffdb67'
  c.fillRect(0, 0, 1280, 800)
  c.fillStyle = '#a3722833'
  for (let i = 0; i < 58; i++)
    for (let j = 0; j < 37; j++) {
      c.beginPath()
      c.arc(22 * i, 22 * j, 2.2, 0, Math.PI * 2)
      c.fill()
    }
  c.translate(640, 400)
  c.rotate(-0.043)
  c.translate(-640, -400)
  box(86, 88, 1120, 642, 45, INK)
  box(80, 75, 1120, 642, 45, '#fffdf4', 8)
  box(81, 75, 1118, 124, 44, BLUE, 6)
  c.fillStyle = BLUE
  c.fillRect(85, 136, 1110, 62)
  c.fillStyle = INK
  c.fillRect(80, 197, 1120, 7)
  type('DoodleShift', 135, 160, 70, 430, '#fff', true)
  c.textAlign = 'right'
  type(t('NO. ', '工号 ') + String(actor.seed % 100000).padStart(5, '0'), 1140, 155, 41, 450, '#fff')
  c.textAlign = 'left'
  box(130, 248, 405, 410, 32, '#dfebff', 6)
  const size = Math.min(244, 304 / actor.height)
  actor.paint(c, {
    x: 332,
    y: 454 + size * actor.height * 0.5,
    size,
    time: 1.1,
    mood: 'happy',
    wave: 0.465,
    gaze: [0.65, 0],
  })
  c.font = '700 62px "Fredoka Variable",sans-serif'
  if (c.measureText(profile.name).width > 548) {
    const chars = Array.from(profile.name),
      mid = Math.ceil(chars.length / 2)
    type(chars.slice(0, mid).join(''), 592, 300, 57, 549, INK, true)
    type(chars.slice(mid).join(''), 592, 369, 57, 549, INK, true)
  } else type(profile.name, 592, 356, 103, 548, INK, true)
  type(titleFor(job), 598, 446, 53, 545)
  type(personality(actor.temper), 598, 506, 38, 500, BLUE)
  c.translate(862, 598)
  c.rotate(-0.106)
  c.strokeStyle = RED
  c.lineWidth = 7
  c.beginPath()
  c.roundRect(-237, -58, 474, 116, 14)
  c.stroke()
  box(-226, -47, 452, 94, 7, RED)
  c.textAlign = 'center'
  type(helped ? t('THE BOSS', '老板本人') : t('HIRED', '录用！'), 0, 26, 76, 408, 'white', true)
  let n = 573
  function rand() {
    n = (n * 16807) % 2147483647
    return n / 2147483647
  }
  c.fillStyle = '#fffdf4'
  for (let i = 0; i < 245; i++) {
    c.fillRect(rand() * 448 - 224, rand() * 88 - 44, rand() * 5, rand() * 4)
  }
}
