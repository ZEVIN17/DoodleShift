import { test, expect } from '@playwright/test'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { spawn } from 'node:child_process'
import { pathToFileURL } from 'node:url'
import { unzipSync } from 'fflate'
import { AxeBuilder } from '@axe-core/playwright'

async function shot(page, key) {
  const dir = '.lab/v2/r2/' + test.info().project.name
  await mkdir(dir, { recursive: true })
  await page.screenshot({ path: dir + '/' + key + '.png', fullPage: true })
}
async function download(p, sel, path) {
  const [d] = await Promise.all([p.waitForEvent('download'), p.click(sel)])
  await d.saveAs(path)
  return readFile(path)
}
const app = p => p.locator('main')
async function checkAxe(page) {
  const r = await new AxeBuilder({ page }).analyze()
  expect(r.violations.filter(v => ['serious', 'critical'].includes(v.impact)).map(v => v.id)).toEqual(
    []
  )
}
test('a real timer lives after closing the studio, persists on pause, draws and sends a return ticket', async ({
  page,
  context,
}, info) => {
  test.setTimeout(62000)
  const errs = []
  context.on('page', p => p.on('pageerror', e => errs.push(e.message)))
  await page.goto('/?lang=zh')
  await page.click('#bring')
  await page.click('#rename')
  await page.fill('#modal input', '小酥饼')
  await page.click('#apply')
  await expect(page.locator('#openings')).toBeEnabled()
  await shot(page, 'hired')
  const [p] = await Promise.all([context.waitForEvent('page'), page.click('#focus')])
  await expect(p.locator('#name')).toHaveText('小酥饼')
  await shot(p, 'desk')
  await page.close()
  await p.click('#start')
  await expect(app(p)).toHaveAttribute('data-state', 'working')
  await p.waitForTimeout(1520)
  await shot(p, 'working')
  await p.click('#pause')
  const exact = await p.textContent('#heading')
  await p.reload()
  await p.waitForTimeout(1470)
  await expect(p.locator('#heading')).toHaveText(exact)
  await p.click('#pause')
  await expect(app(p)).toHaveAttribute('data-state', 'done', { timeout: 35300 })
  await p.waitForTimeout(1200)
  await shot(p, 'toast')
  await expect(p.locator('#note')).toContainText('焦')
  const f = info.outputPath('back.png')
  const file = await download(p, '#print', f)
  expect([file.readUInt32BE(16), file.readUInt32BE(20)]).toEqual([1200, 1200])
  expect(file.includes(Buffer.from('DoodleShift\x00'))).toBe(true)
  await checkAxe(p)
  const opener = await context.newPage()
  await opener.goto('/')
  await opener.click('#crew')
  await expect(opener.locator('.jobline')).toContainText(/× 1/)
  await opener.setInputFiles('#scan', f)
  await expect(opener.locator('.choose bdi')).toHaveText('小酥饼')
  await p.click('#language')
  await expect(p.locator('#heading')).toHaveText('I drew you!')
  await p.click('#again')
  await p.click('#start')
  await p.click('#stop')
  await expect(app(p)).toHaveAttribute('data-state', 'ready')
  expect(errs).toEqual([])
})

test('downloaded focus companion runs offline, handles a suspended tab and recovers earlier drawings', async ({
  page,
  context,
}, info) => {
  await page.goto('/')
  await page.click('#shuffle')
  await page.click('#bring')
  await page.click('#share')
  await shot(page, 'share')
  const path = info.outputPath('doodle.html')
  await download(page, '#save-desk', path)
  await context.setOffline(true)
  const bad = []
  page.on('request', r => {
    if (/^https?:/.test(r.url())) bad.push(r.url())
  })
  await page.goto(pathToFileURL(path).href)
  await page.setViewportSize({ width: 375, height: 625 })
  await expect(page.locator('h1')).toHaveText('Ziggy')
  await shot(page, 'offline')
  await page.clock.install()
  await page.selectOption('#length', '1500')
  await page.click('#start')
  await expect(page.locator('#heading')).toHaveText(/24:59|25:00/)
  await page.clock.fastForward('25:01')
  await expect(app(page)).toHaveAttribute('data-state', 'done')
  const first = await page.textContent('#note')
  await page.click('#again')
  await page.click('#start')
  await page.clock.fastForward('25:01')
  await expect(app(page)).toHaveAttribute('data-state', 'done')
  expect(await page.textContent('#note')).not.toBe(first)
  await page.click('#album')
  await expect(page.locator('#note')).toHaveText(first)
  await page.waitForTimeout(830)
  await shot(page, 'album')
  expect(bad).toEqual([])
})
test('the ZIP drives an offline coworker with real failing and passing Node tests from another folder', async ({
  page,
  context,
}, info) => {
  await page.goto('/')
  await page.click('#shuffle')
  await page.click('#shuffle')
  await page.click('#embed')
  await shot(page, 'embed')
  const kit = unzipSync(await download(page, '#kit', info.outputPath('kit.zip')))
  expect(Object.keys(kit).sort()).toEqual(['Desk.html', 'README.txt', 'shift.mjs', 'status.css'])
  expect(Buffer.compare(kit['shift.mjs'], await readFile('scripts/shift.mjs'))).toBe(0)
  const dir = info.outputPath('独立 工作台')
  const cwd = info.outputPath('project')
  await mkdir(dir)
  await mkdir(cwd)
  for (const [path, body] of Object.entries(kit)) await writeFile(dir + '/' + path, body)
  await context.setOffline(true)
  const broken = []
  page.on('request', r => {
    if (/^https?:/.test(r.url())) broken.push(r.url())
  })
  page.on('pageerror', e => broken.push(e.message))
  await page.goto(pathToFileURL(dir + '/Desk.html').href)
  await page.setViewportSize({ width: 460, height: 530 })
  await page.waitForTimeout(400)
  await expect(page.locator('h1')).toHaveText('Sprout')
  await expect(app(page)).toHaveAttribute('data-state', 'ready')
  await shot(page, 'terminal')
  const cmd = (...args) =>
    new Promise((ok, no) => {
      const child = spawn(process.execPath, [dir + '/shift.mjs', ...args], { cwd, stdio: 'ignore' })
      child.on('exit', ok)
      child.on('error', no)
    })
  await writeFile(cwd + '/package.json', JSON.stringify({ scripts: { test: 'node --test' } }))
  for (const [n, msg] of [
    [6, 'fail'],
    [7, 'pass'],
  ]) {
    await writeFile(
      cwd + '/only.test.mjs',
      `import test from 'node:test';import assert from 'node:assert/strict';test('private case',async()=>{await new Promise(r=>setTimeout(r,1860));assert.equal(7,${n})})`
    )
    const exit = cmd('--', 'npm', 'test')
    await expect(app(page)).toHaveAttribute('data-state', 'running')
    await shot(page, 'command')
    expect(await exit).toBe(n === 7 ? 0 : 1)
    await expect(app(page)).toHaveAttribute('data-state', msg)
    await page.waitForTimeout(375)
    await shot(page, msg)
    const text = await readFile(dir + '/status.css', 'utf8')
    expect(text).not.toMatch(/private|only|npm|project/)
  }
  await page.reload()
  await expect(page.locator('#note')).toContainText('Last result')
  expect(await cmd('signal', 'waiting')).toBe(0)
  await expect(app(page)).toHaveAttribute('data-state', 'waiting')
  await page.click('#language')
  await shot(page, 'waiting')
  await expect(page.locator('#note')).toContainText('等你')
  await checkAxe(page)
  expect(broken).toEqual([])
})

test('same shape with two names does not share a timer after removal', async ({ page, context }) => {
  await page.goto('/')
  for (const name of ['Sock', 'Scone']) {
    await page.click('#bring')
    await page.click('#rename')
    await page.fill('#modal input', name)
    await page.click('#apply')
    const [buddy] = await Promise.all([context.waitForEvent('page'), page.click('#focus')])
    await expect(buddy.locator('#length')).toHaveValue('30')
    if (name === 'Sock') {
      await buddy.selectOption('#length', '2700')
      await buddy.click('#start')
      await buddy.click('#pause')
      await expect(app(buddy)).toHaveAttribute('data-state', 'paused')
      await buddy.close()
      await page.click('#crew')
      await page.click('.forget')
      await page.click('.forget')
      expect(
        await page.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('ds.session.')))
      ).toEqual([])
      await page.reload()
    }
  }
})
