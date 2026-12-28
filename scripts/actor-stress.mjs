/**
 * Optional rendering check. Run `npm ci` once, then `node scripts/actor-stress.mjs`.
 * Uses installed Chrome or Playwright Chromium (`npx playwright install chromium`).
 * No dev server needed. All sketches come from a fixed seed. The only output file
 * is .lab/actor/stress.json. Reported milliseconds cover one actor in a canvas,
 * including a one-pixel readback to flush work. Machine load and browser versions
 * affect timings. The assertions check correctness independently of frame rate.
 */
import { mkdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { chromium } from '@playwright/test'
import { build } from 'esbuild'

const root = new URL('../', import.meta.url)
const output = new URL('.lab/actor/', root)
const bundle = await build({
  stdin: {
    resolveDir: fileURLToPath(root),
    contents: `
      import { Actor, inkBounds, paintInk } from './src/engine/actor'
      import { samples } from './src/engine/samples'
      globalThis.testKit = { Actor, inkBounds, paintInk, samples }
    `,
  },
  bundle: true,
  write: false,
})

function measure() {
  const { Actor, samples, inkBounds, paintInk } = globalThis.testKit
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 360
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  const clear = () => ctx.clearRect(0, 0, canvas.width, canvas.height)
  const read = () => ctx.getImageData(0, 0, canvas.width, canvas.height).data
  const seed = 1798385272
  let state = seed
  function random() {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0
    return state / 4294967296
  }
  const scatter = () => [360 * random(), 360 * random()]
  const cluster = () => [5 + random(), 5 + random()]
  const make = (length, fn) => Array.from({ length }, (_, i) => fn(i))
  const stroke = (points, size = 7) => ({ points, size, color: '#2e345e' })
  const moods = [
    'curious',
    'happy',
    'sleep',
    'strain',
    'panic',
    'deadpan',
    'proud',
    'oops',
    'angry',
    'surprise',
  ]
  const pose = i => ({
    x: 180,
    y: 285,
    size: 174,
    time: i / 60,
    speed: 1.4,
    stride: i / 38,
    gaze: [Math.sin(i * 0.17), Math.cos(i * 0.09)],
    tilt: Math.sin(i * 0.5) * 0.13,
    mood: moods[(i >> 3) % moods.length],
    carry: (i >> 5) % 2,
    wave: (i % 64) / 64,
  })

  function bench(name, drawing, frames = 120) {
    const start = performance.now()
    const actor = new Actor(drawing)
    const setup = performance.now() - start
    const times = make(frames + 1, i => {
      const before = performance.now()
      clear()
      actor.paint(ctx, pose(i))
      ctx.getImageData(0, 0, 1, 1)
      return performance.now() - before
    })
    const first = times.shift()
    times.sort((a, b) => a - b)
    const round = ms => Math.round(ms * 100) / 100
    const quantile = q => round(times[Math.ceil(frames * q) - 1])
    return {
      name,
      frames,
      setup: round(setup),
      first: round(first),
      p50: quantile(0.5),
      p95: quantile(0.95),
      max: quantile(1),
    }
  }

  // 96 × 94 + 32 × 93 exercises both input limits at once.
  const full = (point, size) => make(128, i => stroke(make(i < 96 ? 94 : 93, point), size))
  const timings = [
    bench('Pip', samples[0].drawing, 360),
    bench(
      '128 taps',
      make(128, () => stroke([cluster()], 10))
    ),
    bench('12k coincident points', [
      stroke(
        make(12000, () => [5, 5]),
        15
      ),
    ]),
    bench('12k points within one pixel', [stroke(make(12000, cluster), 15)]),
    bench('12k points across the page', [stroke(make(12000, scatter), 4)]),
    bench('128 strokes, 12k scattered points', full(scatter, 5)),
    bench('128 strokes, 12k close points', full(cluster, 7)),
  ]

  const cases = 500
  let comparisons = 0
  for (let i = 0; i < cases; i++) {
    const count = () => 1 + Math.floor(random() * 12)
    const drawing = make(count(), () => stroke(make(count(), scatter), 1 + random() * 40))
    const actor = new Actor(drawing)
    const frame = { ...pose(i), wake: random(), lift: random() * 24, squash: random() * 0.4 - 0.2 }
    const fail = message => {
      throw Error('Sketch ' + i + ' failed. ' + message)
    }
    if (!Number.isFinite(actor.height * actor.width * actor.aspect)) fail('Invalid proportions')
    const transform = ctx.getTransform().toString()
    clear()
    actor.paint(ctx, frame)
    if (ctx.getTransform().toString() !== transform) fail('Transform leaked')
    if (i % 25) continue

    const reference = read()
    clear()
    actor.paint(ctx, frame)
    const replay = read()
    if (reference.some((v, k) => v !== replay[k])) fail('Frame changed on replay')

    clear()
    actor.paint(ctx, { ...inkBounds(drawing), wake: 0, time: 0 })
    const asleep = read()
    clear()
    paintInk(ctx, drawing)
    const sketch = read()
    if (asleep.some((v, k) => v !== sketch[k])) fail('Unawakened ink moved')
    comparisons++
  }
  return {
    seed,
    canvas: [canvas.width, canvas.height],
    size: pose(0).size,
    timings,
    cases,
    comparisons,
  }
}

const browser = await chromium.launch({ channel: 'chrome' }).catch(() => chromium.launch())
try {
  const page = await browser.newPage({ offline: true })
  await page.addScriptTag({ content: bundle.outputFiles[0].text })
  const report = await page.evaluate(measure)
  const data = { browser: browser.version(), unit: 'ms', ...report }
  await mkdir(output, { recursive: true })
  await writeFile(new URL('stress.json', output), JSON.stringify(data, null, 2) + '\n')
  console.table(report.timings)
  console.log(
    `Passed ${report.cases} drawings and ${report.comparisons} replay and ink checks. See .lab/actor/stress.json.`
  )
} finally {
  await browser.close()
}
