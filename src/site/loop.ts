import { GIFEncoder, quantize, applyPalette } from 'gifenc'

/** A six-second animated calling card. All ink is redrawn at export resolution,
 * independent of screen size, device pixel ratio or dropped browser frames. */
const side = 480,
  frames = 90
type Progress = (n: number) => void
type Paint = (ctx: CanvasRenderingContext2D, time: number) => void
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
