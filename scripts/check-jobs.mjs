import { chromium, webkit } from '@playwright/test'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { preview } from 'vite'
const out = '.lab/jobs/'
await mkdir(out, { recursive: true })
const server = await preview({ preview: { host: '127.0.0.1', port: 4277, strictPort: true } })
let flaws = 0
try {
  const sizes = [
    [320, 568],
    [360, 600],
    [375, 667],
    [390, 844],
    [480, 660],
    [520, 720],
    [521, 390],
    [568, 320],
    [640, 360],
    [667, 375],
    [680, 521],
    [681, 521],
    [700, 540],
    [720, 480],
    [760, 425],
    [800, 600],
    [900, 480],
    [1024, 768],
    [1280, 800],
    [1440, 900],
  ]
  for (const [engine, label] of [
    [chromium, 'chrome'],
    [webkit, 'wk'],
  ]) {
    const b = await engine.launch(engine === chromium ? { channel: 'chrome' } : {})
    try {
      for (const lang of ['en', 'zh']) {
        const errors = [],
          tag = label + lang
        const p = await b.newPage({ hasTouch: true, reducedMotion: 'reduce' })
        p.setDefaultTimeout(4500)
        p.on('pageerror', e => errors.push(e.message))
        const click = async id => p.tap('#' + id)
        await p.goto('http://127.0.0.1:4277/?lang=' + lang + '#jobs')
        const check = async id => {
          await p.waitForSelector('#modal')
          await p.mouse.move(1, 2)
          for (const [width, height] of sizes) {
            await p.setViewportSize({ width, height })
            await p.evaluate(async () => {
              await document.fonts.ready
              await new Promise(r =>
                requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r)))
              )
            })
            const overflow = await p
              .locator('#modal')
              .evaluate(d =>
                [
                  d.scrollWidth - d.clientWidth,
                  d.scrollHeight - d.clientHeight,
                  document.documentElement.scrollWidth - window.innerWidth,
                ].map(x => Math.max(0, x))
              )
            if (Math.max(...overflow) > 2) {
              console.log('extra', tag, id, width, height, overflow)
              flaws++
            }
            if (
              (label === 'chrome' && [320, 568, 681, 1280].includes(width)) ||
              Math.max(...overflow) > 2
            )
              await p.screenshot({ path: out + tag + id + width + '.png' })
          }
        }
        await check('jobs')
        await click('try-night')
        await check('night')
        await click('day-route')
        await click('pilot')
        await check('daily')
        await click('fly')
        await check('victory')
        await click('close')
        await click('try-fish')
        await check('fish')
        await p.fill('#choices', '🌸'.repeat(24) + '\n' + '🪲'.repeat(24))
        await click('cast')
        await check('result')
        await click('close')
        await click('try-show')
        await check('show')
        await click('stunt')
        await check('movie')
        await p.setViewportSize({ width: 320, height: 568 })
        await click('retake')
        const box = await p.locator('#job-scene').boundingBox()
        await p.touchscreen.tap(box.x + 55, box.y + 74)
        await click('cue-3')
        await p.waitForSelector('#position', { timeout: 10000 })
        await click('close')
        await p.close()
        console.log('complete', tag, sizes.length * 8, errors)
        assert.deepEqual(errors, [])
      }
    } finally {
      await b.close()
    }
  }

  assert.equal(flaws, 0)
} finally {
  await server.close()
}
