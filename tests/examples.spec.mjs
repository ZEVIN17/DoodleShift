import { test, expect } from '@playwright/test'
import { AxeBuilder } from '@axe-core/playwright'
import { readFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'

async function download(page, selector, target) {
  const queued = page.waitForEvent('download')
  await page.click(selector)
  await (await queued).saveAs(target)
}

async function drawEmployee(page, name) {
  await page.goto('/?lang=zh')
  const b = await page.locator('#stage').boundingBox()
  const shape = [
    [0.3, 0.4],
    [0.35, 0.21],
    [0.46, 0.38],
    [0.54, 0.18],
    [0.59, 0.33],
    [0.68, 0.21],
    [0.64, 0.55],
    [0.43, 0.63],
    [0.31, 0.57],
    [0.3, 0.4],
  ]
  for (const [i, [u, v]] of shape.entries()) {
    await page.mouse.move(b.x + b.width * u, b.y + b.height * v, { steps: i ? 7 : 1 })
    if (!i) await page.mouse.down()
  }
  await page.mouse.up()
  await page.click('#bring')
  await page.click('#rename')
  await page.fill('#modal input', name)
  await page.click('#apply')
}

test('a personal courier travels from the studio to the live page and both downloaded, offline hosts', async ({
  page,
  context,
}, info) => {
  const name = '辣椒 <3'
  await drawEmployee(page, name)
  await page.click('#embed')
  const ink = (await page.inputValue('#snippet')).match(/doodle="([^"]+)"/)[1]
  const link = page.locator('.embed a')
  expect(await link.getAttribute('href')).toContain('#zh.' + ink)
  const opened = context.waitForEvent('page')
  await link.click()
  const host = await opened
  await host.waitForLoadState()
  await page.close()
  await expect(host.locator('#clerk-name')).toHaveText(name)
  await expect(host.locator('#clerk')).toHaveAttribute('doodle', ink)
  await expect(host.locator('html')).toHaveAttribute('lang', 'zh-CN')
  expect(await host.locator('#clerk').evaluate(e => e.status.temper)).not.toBe(
    await host.locator('#inspector').evaluate(e => e.status.temper)
  )
  const other = await host.textContent('#inspector-name')
  await host.click('[data-buy=apple]')
  await host.click('#language')
  await expect(host.locator('#pending')).toHaveText('1 on the way')
  await host.click('#mistake')
  await expect(host.locator('#result')).toContainText('Invalid JSON')
  await host.click('#language')
  await expect(host.locator('#result')).toContainText('格式有误')
  await expect(host.locator('#cart')).toHaveText('1 件已送达 · 苹果 × 1')
  const script = info.outputPath('doodleshift.js')
  await download(host, '#script', script)
  expect((await readFile(script)).equals(await readFile('public/lib/doodleshift.js'))).toBe(true)
  for (const [caseID, file] of [
    ['cart-code', 'courier.html'],
    ['pack-code', 'inspector.html'],
  ]) {
    await host.click('#' + caseID + ' summary')
    await download(host, '#' + caseID + ' .save', info.outputPath(file))
  }
  await host.close()
  await context.setOffline(true)
  const blog = await context.newPage()
  const requests = []
  blog.on('request', r => requests.push(r.url()))
  await blog.goto(pathToFileURL(info.outputPath('courier.html')).href)
  await expect(blog.locator('#courier')).toHaveAttribute('doodle', ink)
  await expect(blog.locator('#name')).toHaveText(name)
  await blog.click('#buy')
  await expect(blog.locator('#basket')).toContainText('1 件已送达')
  await blog.goto(pathToFileURL(info.outputPath('inspector.html')).href)
  await expect(blog.locator('#name')).toHaveText(other)
  await blog.fill('#data', '{')
  await blog.click('#check')
  await expect(blog.locator('#result')).toHaveText('JSON 格式错误')
  await blog.fill('#data', 'true')
  await blog.click('#check')
  await expect(blog.locator('#result')).toHaveText('JSON 正确')
  expect(requests.every(url => url.startsWith('file:'))).toBe(true)
})

test('an ID hands off outstanding orders, a bad file keeps the courier, and the inspector recovers', async ({
  page,
}, info) => {
  const name = 'Trail Mix'
  await drawEmployee(page, name)
  await page.click('#share')
  const original = info.outputPath('employee.png')
  await download(page, '#card', original)
  await page.goto('/examples/index.html?lang=en')
  await expect(page.locator('#clerk-name')).toHaveText('Pip')
  await expect(page.locator('#inspector-name')).toHaveText('Sprout')
  const transfer = await page.evaluateHandle(
    bytes => {
      const files = new DataTransfer()
      files.items.add(new File([Uint8Array.from(bytes)], 'courier.png', { type: 'image/png' }))
      return files
    },
    [...(await readFile(original))]
  )
  await page.click('[data-buy=cake]')
  await page.dispatchEvent('#choose', 'drop', { dataTransfer: transfer })
  await expect(page.locator('#clerk-name')).toHaveText(name)
  await expect(page.locator('#pending')).toHaveText('1 on the way')
  await page.setInputFiles('#card', 'public/media/icon.png')
  await expect(page.locator('#note')).toContainText('original')
  await expect(page.locator('#clerk-name')).toHaveText(name)
  await page.click('#mistake')
  await expect.poll(() => page.locator('#inspector').evaluate(el => el.status.phase)).toBe('failure')
  await page.click('#mistake')
  await expect.poll(() => page.locator('#inspector').evaluate(el => el.status.phase)).toBe('success')
  await expect(page.locator('#cart')).toHaveText('1 delivered · cake × 1')
  await page.setInputFiles('#card', original)
  await expect(page.locator('#note')).toContainText('on duty')
  await expect(page.locator('#pending')).toHaveText('')
  await page.fill('#data', '"<img src=x>"')
  await page.click('#form button')
  await expect(page.locator('#result')).toContainText('<img src=x>')
  await expect(page.locator('#result img')).toHaveCount(0)
  const report = await new AxeBuilder({ page }).analyze()
  expect(
    report.violations.filter(v => ['critical', 'serious'].includes(v.impact)).map(v => v.id)
  ).toEqual([])
})

test('browser language, malformed links and narrow screens stay usable without storage', async ({
  browser,
  baseURL,
}) => {
  for (const [locale, lang] of [
    ['zh-CN', 'zh-CN'],
    ['en-US', 'en'],
  ]) {
    const page = await browser.newPage({ locale, viewport: { width: 320, height: 568 } })
    try {
      await page.addInitScript(() =>
        Object.defineProperty(window, 'localStorage', {
          get() {
            throw new Error('No storage')
          },
        })
      )
      const url = new URL('/examples/index.html', baseURL).href
      await page.goto(url)
      await expect(page.locator('html')).toHaveAttribute('lang', lang)
      await page.goto(url + '?lang=en#zh.v1.broken')
      await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN')
      await expect(page.locator('#note')).toContainText('链接')
      await expect(page.locator('#clerk-name')).toHaveText('Pip')
      await page.click('#language')
      await page.click('#pack-code summary')
      await page.click('#mistake')
      await expect(page.locator('#result')).toContainText('Invalid')
      for (const width of [320, 375, 768, 960]) {
        await page.setViewportSize({ width, height: 660 })
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
      }
    } finally {
      await page.close()
    }
  }
})
