// A README can display a silent loop even when the browser downloads MP4s.
// Sample each localized edit at the same timestamps and keep the five-second end card.
import { strict as assert } from 'node:assert'
import { execFileSync } from 'node:child_process'
import { mkdir } from 'node:fs/promises'
import sharp from 'sharp'
import ffmpeg from '@ffmpeg-installer/ffmpeg'
import { cuts } from './timing.mjs'

const width = 672,
  pageHeight = 378,
  fps = 8
await mkdir('docs/media', { recursive: true })
for (const name of ['trailer', 'trailer-zh']) {
  const frames = cuts[name].duration * fps
  const raw = { width, pageHeight, height: pageHeight * frames, channels: 3 }
  const size = raw.width * raw.height * raw.channels
  const pixels = execFileSync(
    ffmpeg.path,
    [
      '-loglevel',
      'error',
      '-i',
      'public/media/' + name + '.mp4',
      '-vf',
      `fps=${fps},scale=${width}:${pageHeight}:flags=lanczos,hqdn3d=2:2:3:3`,
      '-an',
      '-pix_fmt',
      'rgb24',
      '-f',
      'rawvideo',
      '-',
    ],
    { maxBuffer: size + 1024 }
  )
  assert.equal(pixels.byteLength, size)
  const out = 'docs/media/' + name + '.webp'
  const result = await sharp(pixels, { raw })
    .webp({ quality: 71, effort: 3, delay: Array(frames).fill(1000 / fps), loop: 0 })
    .toFile(out)
  const { delay, loop } = await sharp(out, { animated: true }).metadata()
  assert.equal(
    delay.reduce((a, b) => a + b, 0),
    cuts[name].duration * 1000
  )
  assert.equal(loop, 0)
  console.log(out, cuts[name].duration, 'seconds', result.size, 'bytes')
}
