import { test, expect } from '@playwright/test'
import { readFile, mkdir } from 'node:fs/promises'
import { AxeBuilder } from '@axe-core/playwright'
async function inspect(p, tag) {
  const dir = '.lab/v2/r1/' + test.info().project.name
  await mkdir(dir, { recursive: true })
  await p.screenshot({ path: dir + '/' + tag + '.png' })
}
async function pen(p) {
  const rect = await p.locator('#stage').boundingBox()
  for (const [idx, [x, y]] of [
    [13, 55],
    [21, 36],
    [36, 37],
    [50, 15],
    [66, 33],
    [79, 34],
    [71, 60],
    [60, 66],
    [48, 61],
    [40, 75],
    [29, 63],
    [13, 55],
  ].entries()) {
    await p.mouse.move(rect.x + (x * rect.width) / 100, rect.y + (y * rect.height) / 100, {
      steps: idx ? 5 : 1,
    })
    if (!idx) await p.mouse.down()
  }
  await p.mouse.up()
}
const code = async p => {
  await p.click('#embed')
  const text = await p.inputValue('#snippet')
  await p.click('#close')
  return text.match(/doodle="([^"]+)"/)[1]
}
test('my co-worker, an earned boss stamp and the original lines survive a PNG round trip', async ({
  page,
  browser,
}, info) => {
  await page.goto('/?lang=zh')
  await inspect(page, 'first')
  await pen(page)
  await page.click('#bring')
  await page.click('#rename')
  const name = '山楂不加糖 <3'
  await page.fill('#modal input', name)
  await page.click('#apply')
  const identity = await code(page)
  const temper = await page.textContent('.traits')
  await page.click('#openings')
  await page.click('#try-cart')
  await page.locator('[data-item="apple"]').click({ clickCount: 8, delay: 25 })
  await page.click('#deliver')
  await page.click('#share')
  await inspect(page, 'ticket')
  const file = info.outputPath('pass.png')
  const down = page.waitForEvent('download')
  await page.click('#card')
  await (await down).saveAs(file)
  await page.reload()
  await expect(page.locator('#bring')).toContainText('一起上班')
  await inspect(page, 'return')
  await page.click('#bring')
  await expect(page.locator('h1 bdi')).toHaveText(name)
  expect(await code(page)).toBe(identity)
  await page.click('#crew')
  await expect(page.locator('.jobline')).toContainText('老板本人')
  await inspect(page, 'drawer')
  const report = await new AxeBuilder({ page }).analyze()
  expect(
    report.violations.filter(v => ['critical', 'serious'].includes(v.impact)).map(v => v.id)
  ).toEqual([])
  await page.click('.forget')
  await page.click('.forget')
  await expect(page.locator('.employee')).toHaveCount(0)
  await page.reload()
  await expect(page.locator('#bring')).toContainText('让它活过来')
  const fresh = await browser.newPage({ locale: 'en-US' })
  try {
    await fresh.goto('http://127.0.0.1:4273/')
    const bytes = await readFile(file)
    const input = await fresh.evaluateHandle(
      b => {
        const dt = new DataTransfer()
        dt.items.add(new File([Uint8Array.from(b)], 'from-another-desk.png', { type: 'image/png' }))
        return dt
      },
      [...bytes]
    )
    await fresh.dispatchEvent('#stage', 'drop', { dataTransfer: input })
    await expect(fresh.locator('.choose bdi')).toHaveText(name)
    await inspect(fresh, 'import')
    await fresh.click('.choose')
    await expect(fresh.locator('h1 bdi')).toHaveText(name)
    expect(await code(fresh)).toBe(identity)
    await fresh.click('#language')
    await expect(fresh.locator('.traits')).toHaveText(temper)
    await fresh.click('#crew')
    await expect(fresh.locator('.jobline')).toContainText('老板本人')
    bytes[bytes.indexOf('DoodleShift') + 2] ^= 1
    await fresh.setInputFiles('#scan', { name: 'broken.png', mimeType: 'image/png', buffer: bytes })
    await expect(fresh.locator('#read-error')).toContainText('没读出')
    await fresh.setInputFiles('#scan', 'public/media/icon.png')
    await expect(fresh.locator('#read-error')).toContainText('没读出')
    await expect(fresh.locator('.choose bdi')).toHaveText(name)
  } finally {
    await fresh.close()
  }
})
test('Chinese locale, long names, old links and disabled storage keep a usable paper desk', async ({
  browser,
}) => {
  const p = await browser.newPage({ locale: 'zh-CN', viewport: { width: 320, height: 568 } })
  try {
    await p.addInitScript(() =>
      Object.defineProperty(window, 'localStorage', {
        get() {
          throw new Error('no')
        },
      })
    )
    await p.goto('http://127.0.0.1:4273/')
    await expect(p.locator('#bring')).toContainText('让它活过来')
    await p.click('#bring')
    await p.waitForTimeout(1270)
    await inspect(p, 'mobile')
    await p.click('#rename')
    await p.fill('#modal input', '这个名字很长很长很长一共正好十八个字')
    await p.click('#apply')
    const id = await code(p)
    await p.goto('http://127.0.0.1:4273/#' + id)
    await p.click('#share')
    await inspect(p, 'mobile-id')
    await p.click('#close')
    await p.click('#crew')
    await expect(p.locator('#drawer-list small')).toContainText('存储不可用')
    await inspect(p, 'mobile-drawer')
  } finally {
    await p.close()
  }
})
