import { GIFEncoder, quantize, applyPalette } from 'gifenc'
import { Actor } from '../engine/actor'
import { drawItem, drawFile } from '../engine/props'
import type { Member } from '../engine/passport'
import type { Job } from '../engine/shift'
import { sketch } from '../companion/stage'
import { punchline } from '../companion/postcard'
import { INK, BLUE, RED, type Pose } from '../engine/types'
import { clamp, ease, mix } from '../engine/surface'
import { t, zh } from './ui'

/** A six-second animated calling card. All ink is redrawn at export resolution,
 * independent of screen size, device pixel ratio or dropped browser frames. */
const side = 480,
  frames = 90
type Progress = (n: number) => void
type Paint = (ctx: CanvasRenderingContext2D, time: number) => void
export async function makeLoop(profile: Member, progress: Progress, signal: AbortSignal, job: Job) {
  const actor = new Actor(profile.drawing)
  const size = Math.min(174, 170 / actor.height)
  const floor = 390
  const packing = job === 'pack'
  const cn = zh
  if (profile.portraits > 0 && job === 'pet') {
    const turn = profile.portraits - 1
    return sceneLoop(
      (c, time) => {
        c.fillStyle = '#ffdb5b'
        c.fillRect(0, 0, 480, 480)
        c.fillStyle = '#fffef6'
        c.beginPath()
        c.roundRect(15, 16, 450, 445, 22)
        c.fill()
        c.strokeStyle = INK
        c.lineWidth = 3
        c.stroke()
        c.fillStyle = INK
        c.font = '700 30px "Fredoka Variable",system-ui'
        c.textAlign = 'center'
        c.fillText(profile.name, 240, 67, 390)
        c.fillStyle = BLUE
        c.font = '900 23px "Nunito Variable",system-ui'
        c.fillText(
          time < 3.25
            ? t('Now it’s my turn to draw.', '现在换我画了。')
            : t('I drew you!', '我画了个你！'),
          240,
          101,
          420
        )
        c.save()
        c.translate(18, 123)
        c.scale(0.74, 0.74)
        sketch(c, actor, time, clamp(time / 3), clamp((time - 3.03) / 0.56), turn, cn)
        c.restore()
        c.fillStyle = INK
        if (time > 3.42) c.fillText(punchline(actor, turn, cn), 240, 383, 408)
        c.font = '700 27px "Fredoka Variable",system-ui'
        c.fillText('DoodleShift', 240, 433)
      },
      progress,
      signal
    )
  }
  return sceneLoop(
    (c, time) => {
      const i = time * 15
      const k = clamp((time - 0.58) / 0.52)
      const x = 240
      const carry = ease((time - 0.49) / 0.42)
      const pose: Pose = { x, y: floor, size, time, gaze: [0, -0.65], mood: 'surprise', carry }
      if (time < 0.48) {
        pose.mood = 'curious'
        pose.wave = i / 7
      }
      if (time >= 1.1) {
        pose.squash = 0.3 * Math.exp(-(time - 1.1) * 6.8) * Math.cos((time - 1.1) * 21)
        pose.mood = 'strain'
      }
      if (time > 1.67) pose.mood = 'proud'
      if (time > 2.21) {
        pose.mood = 'panic'
        pose.gaze = [Math.sin(time * 15), -0.4]
      }
      if (time > 3.28) {
        pose.mood = 'deadpan'
        pose.gaze = [0, 0]
      }
      if (time > 4.07) {
        pose.mood = 'sleep'
        pose.carry = 0
      }
      c.fillStyle = '#fffdf5'
      c.fillRect(0, 0, side, side)
      c.fillStyle = '#e1e7ed'
      for (let z = 0; z < side; z += 24) {
        c.fillRect(z, 0, 1, side)
        c.fillRect(0, z, side, 1)
      }
      c.strokeStyle = INK
      c.lineWidth = 3
      c.beginPath()
      c.moveTo(17, floor + 1)
      c.quadraticCurveTo(255, floor - 4, 463, floor)
      c.stroke()
      c.fillStyle = INK
      c.textAlign = 'center'
      c.font = '700 32px "Fredoka Variable", system-ui'
      c.fillText(profile.name, 240, 46, 389)
      c.font = '900 24px "Nunito Variable",system-ui'
      c.fillStyle = BLUE
      c.fillText(
        packing
          ? time < 4.07
            ? t('Just one tiny photo…', '就一张小照片……')
            : t('Okay, VERY tiny.', '小到找不着了。')
          : time < 4.07
            ? t('First day on the job.', '第一天上班。')
            : t('I work for a drawing.', '现在我给涂鸦打工。'),
        240,
        80,
        427
      )
      const item = actor.seed % 3 === 0 ? 'apple' : actor.seed % 3 === 1 ? 'cake' : 'toast'
      const prop = (x: number, y: number, size: number) =>
        packing ? drawFile(c, x, y, size) : drawItem(c, item, x, y, size)
      // Keep falling props behind the headline's lower edge.
      c.save()
      c.beginPath()
      c.rect(0, 94, side, side - 94)
      c.clip()
      if (time < 4.07) prop(240, mix(93, floor - size * actor.height + 1, k * k), size * 0.65)
      for (let j = 0; j < 8; j++) {
        const u = clamp((time - 2.06 - j * 0.116) / 0.294)
        if (!u) continue
        c.save()
        c.translate(
          (j % 2 ? 418 : 62) + 7 * Math.cos(j * 5),
          mix(-35, floor - 56 * Math.floor(j / 2), u * u)
        )
        c.rotate(0.17 * Math.sin(2 * j + 0.9))
        prop(0, 0, packing ? 77 - 58 * ease((time - 4) / 0.33) : 77)
        c.restore()
      }
      c.restore()
      actor.paint(c, pose)
      if (time >= 4.07) {
        c.save()
        c.translate(240, 144)
        c.rotate(-0.1)
        const sc = 1 + 0.15 * Math.exp(-(time - 4.07) * 7) * Math.cos(time * 33)
        c.scale(sc, sc)
        c.fillStyle = RED
        c.fillRect(-156, -33, 312, 66)
        c.strokeStyle = RED
        c.strokeRect(-162, -39, 324, 78)
        c.fillStyle = 'white'
        c.font = '700 43px "Fredoka Variable",system-ui'
        c.fillText(
          packing ? t('PACKED!', '打包完成！') : t('YOU’RE HIRED!', '你被录用了！'),
          0,
          14,
          295
        )
        c.restore()
      }
      c.font = '700 27px "Fredoka Variable",system-ui'
      c.fillStyle = INK
      c.fillText('DoodleShift', 240, 446)
      const swipe = time > 5.5 ? (time - 5.5) / 0.5 : 0
      if (swipe) {
        c.fillStyle = '#ffda56'
        c.fillRect(-side + side * swipe * 2, 0, side, side)
      }
    },
    progress,
    signal
  )
}

export async function sceneLoop(draw: Paint, progress: Progress, signal: AbortSignal) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = side
  const c = canvas.getContext('2d', { willReadFrequently: true })!
  const gif = GIFEncoder()
  const sampleSize = side * side * 4
  const pixels = new Uint8ClampedArray(sampleSize * 3)
  const sample = (time: number) => {
    draw(c, time)
    return c.getImageData(0, 0, side, side).data
  }
  signal.throwIfAborted()
  for (const [i, time] of [1.32, 2.6, 4.36].entries()) pixels.set(sample(time), i * sampleSize)
  const palette = quantize(pixels, 123)
  palette.push([255, 89, 78], [255, 218, 86], [255, 255, 255], [32, 31, 37], [52, 85, 245])
  for (let i = 0; i < frames; i++) {
    signal.throwIfAborted()
    const indexed = applyPalette(sample(i / 15), palette)
    gif.writeFrame(indexed, side, side, {
      palette: i === 0 ? palette : undefined,
      delay: i % 3 === 1 ? 60 : 70,
      repeat: 0,
    })
    if (i % 3 === 2) {
      progress(Math.round(((i + 1) * 100) / frames))
      await new Promise<void>(resolve => setTimeout(resolve, 0))
    }
  }
  gif.finish()
  return new Blob([gif.bytes()], { type: 'image/gif' })
}
