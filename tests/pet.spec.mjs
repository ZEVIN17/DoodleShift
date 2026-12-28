import { test, expect } from '@playwright/test'
import { AxeBuilder } from '@axe-core/playwright'
import { unzipSync, strFromU8 } from 'fflate'
import { readFile } from 'node:fs/promises'
import sharp from 'sharp'

// Check real downloads with an independent libwebp decoder. Unused cells and
// outer margins must stay transparent even for drawings with unusual bounds.
async function checkPet(path, name) {
  const zip = unzipSync(await readFile(path))
  const key = Object.keys(zip).find(path => path.endsWith('/pet.json'))
  const manifest = JSON.parse(strFromU8(zip[key]))
  const id = manifest.id
  expect(id).toMatch(/^doodle-[a-z0-9-]+$/)
  expect(manifest.displayName).toBe(name)
  expect(manifest.spritesheetPath).toBe('spritesheet.webp')
  expect(Object.keys(zip).sort()).toEqual(
    ['README.txt', 'pet.json', 'spritesheet.webp'].map(f => id + '/' + f)
  )
  expect(strFromU8(zip[id + '/README.txt'])).toContain('~/.codex/pets/' + id + '/pet.json')
  const img = zip[id + '/spritesheet.webp']
  expect(Buffer.from(img).toString('ascii', 8, 16)).toBe('WEBPVP8L')
  const { data, info } = await sharp(img).raw().toBuffer({ resolveWithObject: true })
  expect([info.width, info.height, info.channels]).toEqual([1536, 1872, 4])
  const lengths = [6, 8, 8, 4, 5, 8, 6, 6, 6]
  let covered = 0,
    dirty = 0,
    edge = 0
  const content = new Set()
  for (let row = 0; row < 9; row++) {
    for (let col = 0; col < 8; col++) {
      let count = 0
      const tile = Buffer.alloc(192 * 208 * 4)
      for (let y = 0; y < 208; y++) {
        const from = ((row * 208 + y) * 1536 + col * 192) * 4
        data.copy(tile, y * 192 * 4, from, from + 192 * 4)
        for (let x = 0; x < 192; x++) {
          const k = from + x * 4
          if (!data[k + 3]) {
            if (data[k] || data[k + 1] || data[k + 2]) dirty++
          } else {
            count++
            if (x < 4 || x >= 188 || y < 4 || y >= 204) edge++
          }
        }
      }
      if (col < lengths[row]) {
        expect(count).toBeGreaterThan(50)
        content.add(tile.toString('base64'))
        covered++
      } else expect(count).toBe(0)
    }
  }
  expect([covered, content.size, dirty, edge]).toEqual([57, 57, 0, 0])
  return id
}

test('nine states travel with the drawing, using safe folder names and a clean transparent grid', async ({
  page,
}, info) => {
  test.setTimeout(90000)
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  const shapes = [
    [[0.5, 0.4]],
    [
      [0.46, 0.1],
      [0.46, 0.85],
    ],
    [
      [0.09, 0.45],
      [0.91, 0.46],
    ],
    [
      [0.23, 0.49],
      [0.34, 0.15],
      [0.49, 0.47],
      [0.72, 0.31],
      [0.69, 0.65],
      [0.22, 0.66],
      [0.23, 0.49],
    ],
  ]
  const ids = new Set()
  for (const [k, shape] of shapes.entries()) {
    await page.goto('/?lang=zh')
    await page.click('#clear')
    const b = await page.locator('#stage').boundingBox()
    for (const [i, [x, y]] of shape.entries()) {
      await page.mouse.move(b.x + b.width * x, b.y + b.height * y, { steps: i ? 6 : 1 })
      if (!i) await page.mouse.down()
    }
    await page.mouse.up()
    await page.click('#bring')
    await page.click('#rename')
    const name = '小岚 /../ <b>✦'
    await page.fill('#modal input', name)
    await page.click('#apply')
    await page.click('#share')
    await expect(page.locator('#gif')).toHaveCount(0)
    await page.click('#agent-pet')
    await expect(page.locator('#pet-save')).toBeEnabled()
    await expect(page.locator('#pet-name')).toHaveText(name)
    if (!k) {
      await page.click('#pet-play')
      const before = await page.locator('#pet-frame').evaluate(c => c.toDataURL())
      await page.waitForTimeout(360)
      expect(await page.locator('#pet-frame').evaluate(c => c.toDataURL())).toEqual(before)
      await page.click('#pet-jumping')
      expect(await page.locator('#pet-frame').evaluate(c => c.toDataURL())).not.toEqual(before)
      const report = await new AxeBuilder({ page }).analyze()
      expect(
        report.violations.filter(v => ['critical', 'serious'].includes(v.impact)).map(v => v.id)
      ).toEqual([])
    }
    const [file] = await Promise.all([page.waitForEvent('download'), page.click('#pet-save')])
    const output = info.outputPath('pet-' + k + '.zip')
    await file.saveAs(output)
    ids.add(await checkPet(output, name))
    await page.click('#pet-back')
    await expect(page.locator('#agent-pet')).toBeFocused()
    await page.click('#close')
  }
  expect(ids.size).toBe(4)
  expect(errors).toEqual([])
})

test('pet preview fits compact screens and stays still with reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/?lang=en')
  await page.click('#bring')
  await page.click('#share')
  await page.click('#agent-pet')
  await page.click('#pet-back')
  await page.click('#agent-pet')
  await expect(page.locator('#pet-play')).toHaveAttribute('aria-label', 'Play')
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [568, 320],
    [740, 390],
    [1024, 768],
  ]) {
    await page.setViewportSize({ width, height })
    // WebKit publishes viewport units one rendering step after a rotation.
    await expect
      .poll(() =>
        page
          .locator('#modal')
          .evaluate(el => Math.max(el.scrollWidth - el.clientWidth, el.scrollHeight - el.clientHeight))
      )
      .toBeLessThanOrEqual(1)
    const close = await page.locator('#close').boundingBox()
    const last = await page.locator('#pet-running-left').boundingBox()
    expect(last.y >= close.y + close.height || last.x + last.width <= close.x).toBeTruthy()
    await page.click('#pet-review')
    await expect(page.locator('#pet-save')).toBeEnabled()
  }
  await page.keyboard.press('Escape')
  await expect(page.locator('#modal')).not.toBeVisible()
})
