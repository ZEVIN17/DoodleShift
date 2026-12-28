// A real-time stability check, one local page and one browser, no clock mocking.
// npm run build && npm run soak -- 1200
import { chromium } from '@playwright/test'
import { mkdir, writeFile } from 'node:fs/promises'
import { preview } from 'vite'
import assert from 'node:assert/strict'
const seconds = Number(process.argv[2] ?? 600)
assert.ok(seconds >= 15 && Number.isFinite(seconds))
const server = await preview({ preview: { host: '127.0.0.1', port: 4276, strictPort: true } })
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-precise-memory-info'] })
try {
  const out = '.lab/soak'
  await mkdir(out, { recursive: true })
  const page = await browser.newPage({ viewport: { width: 1190, height: 800 } })
  const errors = []
  page.on('pageerror', err => errors.push(String(err)))
  await page.goto('http://127.0.0.1:4276/examples/index.html?lang=en')
  const info = {
    start: new Date().toISOString(),
    version: browser.version(),
    seconds,
    windows: [],
    errors,
  }
  await page.evaluate(() => {
    const shop = document.querySelector('#clerk')
    const checker = document.querySelector('#inspector')
    const input = document.querySelector('#data')
    const buttons = document.querySelectorAll('button[data-buy]')
    let idx = 0,
      checked = 0,
      delivered = 0,
      failures = 0,
      broken = 0
    let then = 0,
      hist = [],
      max = 0
    function sample(now) {
      if (then) {
        const elapsed = now - then
        max = Math.max(max, elapsed)
        hist.push(elapsed)
      }
      then = now
      requestAnimationFrame(sample)
    }
    requestAnimationFrame(sample)
    shop.addEventListener('shift:delivery', e => {
      if (e.detail.count !== ++delivered) broken++
    })
    checker.addEventListener('shift:state', e => {
      if (e.detail.phase === 'failure') failures++
    })
    function job() {
      if (shop.status.queue < 2) buttons[idx++ % 3].click()
      if (++checked % 3 === 0) input.value = '[1'
      else input.value = JSON.stringify([checked, Math.PI])
      document.querySelector('#form').requestSubmit()
    }
    job()
    setInterval(job, 4800)
    window.readWindow = () => {
      hist.sort((a, b) => a - b)
      const result = {
        ms: Math.round(performance.now()),
        frames: hist.length,
        p95: +(hist[Math.floor(hist.length * 0.95)] || 0).toFixed(2),
        max: +max.toFixed(2),
        gaps100: hist.filter(ms => ms > 100).length,
        heap: performance.memory?.usedJSHeapSize,
        dom: document.querySelectorAll('*').length,
        ordered: idx,
        delivered,
        checked,
        failures,
        broken,
        queue: shop.status.queue,
      }
      hist = []
      max = 0
      return result
    }
  })
  const end = Date.now() + seconds * 1000
  while (Date.now() < end) {
    await page.waitForTimeout(Math.min(end - Date.now(), 30000))
    const record = await page.evaluate(() => window.readWindow())
    info.windows.push(record)
    console.log(record.ms, record.frames, record.p95, record.delivered, record.failures)
    await writeFile(out + '/results.json', JSON.stringify(info, null, 2))
  }
  const last = info.windows.at(-1)
  assert.deepEqual(errors, [])
  assert.equal(last.broken, 0)
  assert.equal(last.ordered, last.delivered + last.queue)
  assert.ok(last.delivered > 0 && last.failures > 0)
  assert.ok(info.windows.every(row => row.frames > 0))
} finally {
  await browser.close()
  await server.close()
}
