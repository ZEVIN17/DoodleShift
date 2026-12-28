import { unzipSync } from 'fflate'
import { test, expect } from '@playwright/test'
import { AxeBuilder } from '@axe-core/playwright'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'

const diagnostics = new WeakMap()
test.beforeEach(async ({ page }) => {
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('request', r => {
    if (/^https?:/.test(r.url()) && !r.url().startsWith('http://127.0.0.1:4273/')) errors.push(r.url())
  })
  diagnostics.set(page, errors)
})
test.afterEach(async ({ page }) => {
  expect(diagnostics.get(page)).toEqual([])
})
async function open(page) {
  await page.goto('/')
  await page.evaluate(() => document.fonts.ready)
  await expect(page.locator('#stage')).toBeVisible()
}
async function draw(page, points, touch = false) {
  const b = await page.locator('#stage').boundingBox()
  const device = touch ? await page.context().newCDPSession(page) : null
  try {
    for (const [i, [px, py]] of points.entries()) {
      const x = Math.round(b.x + b.width * px),
        y = Math.round(b.y + b.height * py)
      if (device) {
        await device.send('Input.dispatchTouchEvent', {
          type: i ? 'touchMove' : 'touchStart',
          touchPoints: [{ x, y, id: 0 }],
        })
      } else {
        await page.mouse.move(x, y)
        if (!i) await page.mouse.down()
      }
    }
    if (device) await device.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    else await page.mouse.up()
  } finally {
    await device?.detach()
  }
}
async function hire(page) {
  await page.locator('#bring').click()
  await expect(page.locator('#openings')).toBeEnabled()
}
async function exportFile(page, selector, path) {
  const [d] = await Promise.all([page.waitForEvent('download'), page.locator(selector).click()])
  await d.saveAs(path)
  return readFile(path)
}
async function board(page, label) {
  const dir = '.lab/review/' + test.info().project.name
  await mkdir(dir, { recursive: true })
  await page.locator('.board').screenshot({ path: dir + '/' + label + '.png' })
}
async function profileCode(page) {
  await page.locator('#embed').click()
  const snippet = await page.locator('#snippet').inputValue()
  await page.locator('#close').click()
  return snippet.match(/doodle="(v1\.[\w-]+)"/)[1]
}

test('freehand sketch, partial erase, history, name and identity survive sharing', async ({ page }) => {
  await open(page)
  const demo = await profileCode(page)
  await draw(page, [
    [0.23, 0.68],
    [0.18, 0.43],
    [0.39, 0.32],
    [0.42, 0.14],
    [0.49, 0.39],
    [0.7, 0.29],
    [0.81, 0.73],
    [0.57, 0.84],
    [0.27, 0.77],
    [0.23, 0.68],
  ])
  await page.locator('[data-color="#ff594e"]').click()
  await draw(page, [
    [0.32, 0.55],
    [0.38, 0.62],
    [0.43, 0.54],
  ])
  const ink = await profileCode(page)
  expect(ink).not.toBe(demo)
  await page.locator('#eraser').click()
  await draw(page, [
    [0.39, 0.46],
    [0.39, 0.73],
  ])
  expect(await profileCode(page)).not.toBe(ink)
  await page.locator('#undo').click()
  expect(await profileCode(page)).toBe(ink)
  await page.locator('#redo').click()
  await page.locator('#undo').click()
  await page.locator('#language').click()
  await expect(page.locator('#undo')).toBeEnabled()
  await page.locator('#language').click()
  await hire(page)
  await page.locator('#rename').click()
  await page.locator('dialog input').fill('Fang <🍏>')
  await page.locator('#apply').click()
  const name = await page.locator('h1 bdi').textContent()
  const type = await page.locator('.traits').textContent()
  const code = await profileCode(page)
  await page.goto('/#' + code)
  await expect(page.locator('h1 bdi')).toHaveText(name)
  await page.locator('#redraw').click()
  await hire(page)
  await expect(page.locator('h1 bdi')).toHaveText(name)
  await expect(page.locator('.traits')).toHaveText(type)
  expect(await profileCode(page)).toEqual(code)
  await board(page, 'fang')
  await page.locator('#redraw').click()
  await page.locator('#clear').click()
  await expect(page.locator('#bring')).toBeDisabled()
})

test('new ink from incidental marks and strange shapes can work a shift', async ({ page }) => {
  await open(page)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const sketches = {
    speck: [[[0.32, 0.66]]],
    rope: [
      [
        [0.006, 0.64],
        [0.37, 0.67],
        [0.99, 0.61],
      ],
    ],
    needle: [
      [
        [0.45, 0.03],
        [0.49, 0.51],
        [0.46, 0.98],
      ],
    ],
    dots: [[[0.09, 0.22]], [[0.28, 0.34]], [[0.48, 0.75]], [[0.77, 0.67]]],
    moustache: [
      [
        [0.06, 0.62],
        [0.31, 0.44],
        [0.15, 0.82],
        [0.47, 0.23],
        [0.62, 0.73],
        [0.87, 0.28],
        [0.8, 0.61],
        [0.37, 0.55],
        [0.14, 0.41],
      ],
    ],
    mitten: [
      [
        [0.27, 0.82],
        [0.23, 0.18],
        [0.31, 0.16],
        [0.38, 0.42],
        [0.5, 0.14],
        [0.56, 0.23],
        [0.57, 0.45],
        [0.64, 0.34],
        [0.77, 0.57],
        [0.67, 0.81],
        [0.27, 0.82],
      ],
      [[0.4, 0.54]],
      [[0.51, 0.54]],
      [
        [0.42, 0.61],
        [0.47, 0.68],
        [0.52, 0.61],
      ],
    ],
  }
  for (const [name, strokes] of Object.entries(sketches)) {
    await page.locator('#clear').click()
    for (const stroke of strokes) await draw(page, stroke)
    await hire(page)
    await expect(page.locator('h1 bdi')).not.toBeEmpty()
    await board(page, name)
    await page.locator('#redraw').click()
  }
  await page.goto('/#v1.garbage')
  await expect(page.locator('#snack')).toContainText('smudged')
})

test('first delivery, stack of eight, reverse hiring, manual drop and swap back', async ({ page }) => {
  await open(page)
  await hire(page)
  await page.click('#openings')
  await page.click('#try-cart')
  await page.locator('[data-item=apple]').click()
  await expect(page.locator('.counter')).toHaveText('1 delivered')
  await page.locator('[data-item=toast]').click({ clickCount: 8, delay: 30 })
  await expect(page.locator('#deliver')).toBeVisible()
  await expect(page.locator('.counter')).toHaveText('8 waiting')
  await draw(page, [
    [0.15, 0.72],
    [0.36, 0.44],
    [0.53, 0.56],
    [0.92, 0.81],
  ])
  await expect(page.locator('.counter')).toHaveText('7 waiting')
  await page.locator('#deliver').click()
  await expect(page.locator('.counter')).toHaveText('6 waiting')
  await page.locator('#resume').click()
  await expect(page.locator('.counter')).toHaveText('5 waiting')
  await board(page, 'back-to-work')
})
test('photo job rejects broken pixels, recovers and exports an actual 1280px image', async ({
  page,
}, info) => {
  await open(page)
  await hire(page)
  await page.click('#openings')
  await page.click('#try-pack')
  const file = page.locator('#source')
  await file.setInputFiles({
    name: 'broken.jpg',
    mimeType: 'image/jpeg',
    buffer: Buffer.from('This is not a jpeg'),
  })
  await expect(page.locator('#result')).toHaveClass(/error/)
  await page.locator('#language').click()
  await expect(page.locator('#result')).toContainText('照片')
  await file.setInputFiles('public/media/poster.png')
  await expect(page.locator('#result')).toContainText('1280 × 720')
  await board(page, 'photo')
  const pixels = await exportFile(page, '#save', info.outputPath('packed.img'))
  expect(pixels.length).toBeGreaterThan(1000)
  const dimensions = await page.evaluate(async str => {
    const bmp = await createImageBitmap(new Blob([Uint8Array.from(atob(str), x => x.charCodeAt(0))]))
    const dims = [bmp.width, bmp.height]
    bmp.close()
    return dims
  }, pixels.toString('base64'))
  expect(dimensions).toEqual([1280, 720])
  expect((await profileCode(page)).length).toBeLessThan(4000)
})

test('employee ID, agent pet and a completely offline toy', async ({ page }, info) => {
  await open(page)
  await page.locator('#shuffle').click()
  await hire(page)
  await page.locator('#share').click()
  const card = await exportFile(page, '#card', info.outputPath('id.png'))
  expect([card.readUInt32BE(16), card.readUInt32BE(20)]).toEqual([1280, 800])
  await page.click('#agent-pet')
  await expect(page.locator('#pet-actions button')).toHaveCount(9)
  await page.click('#pet-running')
  await expect(page.locator('#pet-running')).toHaveAttribute('aria-pressed', 'true')
  const pet = unzipSync(await exportFile(page, '#pet-save', info.outputPath('ziggy.zip')))
  const manifest = JSON.parse(
    new TextDecoder().decode(pet[Object.keys(pet).find(k => k.endsWith('/pet.json'))])
  )
  expect(manifest.displayName).toBe('Ziggy')
  expect(Buffer.from(pet[manifest.id + '/' + manifest.spritesheetPath]).toString('ascii', 8, 16)).toBe(
    'WEBPVP8L'
  )
  await page.click('#pet-back')
  const html = info.outputPath('toy.html')
  await exportFile(page, '#offline', html)
  await page.context().setOffline(true)
  await page.goto(pathToFileURL(html).href)
  await expect(page.locator('h1')).toHaveText('Ziggy')
  for (let i = 0; i < 2; i++) {
    await page.locator('#add').click()
    await expect.poll(() => page.locator('doodle-shift').evaluate(e => e.status.queue)).toBe(1)
    await page.locator('#pet').click()
    await expect.poll(() => page.locator('doodle-shift').evaluate(e => e.status.job)).toBe('pet')
  }
})

test('downloaded component works without the app, survives pause, races and reconnect', async ({
  page,
}, info) => {
  await open(page)
  await page.locator('#embed').click()
  const snippet = await page.locator('#snippet').inputValue()
  await exportFile(page, '#library', info.outputPath('doodleshift.js'))
  const file = info.outputPath('host.html')
  await writeFile(
    file,
    '<!doctype html><meta charset="utf-8"><main>' +
      snippet.replace('id="buddy"', 'id="buddy" paused') +
      '</main>'
  )
  await page.context().setOffline(true)
  await page.goto(pathToFileURL(file).href)
  const el = page.locator('#buddy')
  const ink = () =>
    el.evaluate(e => {
      const c = e.shadowRoot.querySelector('canvas')
      return c
        .getContext('2d')
        .getImageData(0, 0, c.width, c.height)
        .data.some(x => x !== 0)
    })
  await expect.poll(ink).toBe(true)
  await el.evaluate(e => {
    e.style.width = '220px'
    e.deliver('apple')
    e.lang = 'zh-CN'
  })
  await expect.poll(() => el.evaluate(e => e.shadowRoot.querySelector('canvas').width)).toBe(220)
  await expect.poll(ink).toBe(true)
  const event = await el.evaluate(
    e =>
      new Promise(resolve => {
        e.addEventListener('shift:delivery', ev => resolve(ev.detail), { once: true })
        e.removeAttribute('paused')
      })
  )
  expect(event).toEqual({ item: 'apple', count: 1, human: false })
  const result = await el.evaluate(async e => {
    let release
    const first = e.track(
      new Promise(r => {
        release = r
      })
    )
    const second = await e.track(Promise.reject(new Error('bad'))).catch(err => err.message)
    release(17)
    return [await first, second]
  })
  expect(result).toEqual([17, 'bad'])
  await expect.poll(() => el.evaluate(e => e.status.phase)).toBe('failure')
  expect(
    await el.evaluate(e => {
      const parent = e.parentElement
      e.remove()
      const detached = e.status
      parent.append(e)
      return [detached, e.status.queue]
    })
  ).toEqual([null, 0])
  await el.evaluate(e => e.setAttribute('doodle', 'bad'))
  await expect(page.locator('doodle-shift span')).toContainText('员工证')
})

test('examples run two separate workers and react to real JSON errors', async ({ page }) => {
  await page.goto('/examples/index.html?lang=en')
  await page.locator('[data-buy=cake]').click()
  await page.fill('#data', '{')
  await page.locator('#form button').click()
  await expect(page.locator('#result')).toContainText('Invalid')
  await expect.poll(() => page.locator('#inspector').evaluate(e => e.status.phase)).toBe('failure')
  await page.fill('#data', '[1,2]')
  await page.locator('#form button').click()
  await expect(page.locator('#result')).toContainText('Valid')
  await expect(page.locator('#cart')).toHaveText('1 delivered · cake × 1')
})
test('no serious or critical automated access violations on the drawing desk', async ({ page }) => {
  await open(page)
  for (const step of ['#app', '#bring', '#share', '#code']) {
    if (step === '#bring') await hire(page)
    else if (step !== '#app') await page.locator(step).click()
    const result = await new AxeBuilder({ page }).analyze()
    expect(
      result.violations
        .filter(v => ['serious', 'critical'].includes(v.impact))
        .map(v => [v.id, v.nodes.map(n => n.target)])
    ).toEqual([])
  }
})

test.describe(
  'touch desk',
  {
    tag: '@mobile',
  },
  () => {
    test.use({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
      deviceScaleFactor: 2,
    })
    test('tap, change language, use a job and check compact layout', async ({ page }) => {
      await open(page)
      for (const [width, height] of [
        [320, 568],
        [375, 667],
        [390, 844],
        [768, 1024],
        [844, 390],
        [390, 844],
      ]) {
        await page.setViewportSize({ width, height })
        await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
        for (const id of ['#clear', '#embed', '#bring']) {
          const b = await page.locator(id).boundingBox()
          expect(b.x + b.width).toBeLessThanOrEqual(width)
          expect(b.x).toBeGreaterThanOrEqual(0)
        }
      }
      await page.tap('#language')
      await page.tap('#shuffle')
      await page.tap('#bring')
      await page.tap('#openings')
      await page.tap('#try-cart')
      await page.tap('[data-item=cake]')
      await expect(page.locator('.counter')).toHaveText('已送 1 件')
    })
    test('real touch input, mobile orientation and eight orders', async ({ page, browserName }) => {
      test.skip(browserName !== 'chromium', 'Raw touch motion here uses Chromium CDP')
      await open(page)
      await draw(
        page,
        [
          [0.16, 0.31],
          [0.25, 0.47],
          [0.63, 0.66],
          [0.54, 0.72],
          [0.16, 0.31],
        ],
        true
      )
      await page.setViewportSize({ width: 844, height: 390 })
      await page.locator('#stage').scrollIntoViewIfNeeded()
      await draw(
        page,
        [
          [0.08, 0.42],
          [0.4, 0.49],
          [0.92, 0.54],
        ],
        true
      )
      await page.setViewportSize({ width: 390, height: 844 })
      await board(page, 'rotate')
      await page.tap('#bring')
      await page.tap('#openings')
      await page.tap('#try-cart')
      for (let i = 0; i < 8; i++) await page.tap('[data-item=apple]')
      await expect(page.locator('#deliver')).toBeVisible()
      await draw(
        page,
        [
          [0.12, 0.77],
          [0.43, 0.64],
          [0.87, 0.79],
        ],
        true
      )
      await expect(page.locator('.counter')).toHaveText('7 waiting')
    })
  }
)
