import { marked } from 'marked'
import sharp from 'sharp'
import { url, cuts } from '../film/masters.mjs'
import { chromium } from '@playwright/test'
import { readFile, access, mkdir, writeFile, copyFile, readdir } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'

// Render with a local Markdown parser and a GitHub-width column. Keep a
// portable visual smoke test without uploading any files to a live repo.
const raw = url.replace('github.com', 'raw.githubusercontent.com') + '/main/'
const media = raw + 'public/media/'
const output = resolve('.lab/readme')
await mkdir(output, { recursive: true })
const base = pathToFileURL(process.cwd() + '/').href
const css = `
:root{color-scheme:light dark;--bg:#fff;--ink:#1f2328;--rule:#d1d9e0;--link:#0969da;--code:#f6f8fa}
@media(prefers-color-scheme:dark){:root{--bg:#0d1117;--ink:#f0f6fc;--link:#4493f8;--rule:#3d444d;--code:#151b23}}
*{box-sizing:border-box}body{background:var(--bg);color:var(--ink);font:16px/1.5 -apple-system,BlinkMacSystemFont,Arial,sans-serif;margin:0}
article{border:1px solid var(--rule);border-radius:8px;max-width:925px;padding:24px 32px;margin:auto;overflow-wrap:anywhere}
img{max-width:100%;height:auto}a{color:var(--link);text-decoration:none}pre,table{max-width:100%;display:block;overflow:auto}
pre,code{background:var(--code);border-radius:6px;font-size:14px}pre{padding:16px}
h2{font-size:24px;border-bottom:1px solid var(--rule)}table{border-collapse:collapse}th,td{padding:6px 10px;border:1px solid var(--rule)}
@media(max-width:640px){article{padding:14px}}
`
const b = await chromium.launch({ channel: 'chrome' })
try {
  // Reproduce the two-file setup exactly as described. An example that renders
  // in Markdown can still fail at runtime if an event name or API changes.
  await copyFile('public/lib/doodleshift.js', resolve(output, 'doodleshift.js'))
  let total = 0
  for (const name of ['README.md', 'README.zh-CN.md']) {
    const file = resolve(output, name + '.html')
    const suffix = name.includes('zh-CN') ? '-zh' : ''
    const play = 'https://zevin17.github.io/DoodleShift/' + (suffix ? 'zh.html' : 'en.html')
    const other = suffix ? 'README.md' : 'README.zh-CN.md'
    const hero = 'docs/media/trailer' + suffix + '.webp'
    const meta = await sharp(hero, { animated: true }).metadata()
    assert.equal(
      meta.delay.reduce((a, b) => a + b, 0),
      cuts['trailer' + suffix].duration * 1000
    )
    assert.equal(meta.loop, 0)
    assert.equal(meta.width * 9, meta.pageHeight * 16)
    const markdown = await readFile(name, 'utf8')
    const html = marked.parse(markdown)
    const example = marked.lexer(markdown).find(t => t.type === 'code' && t.lang === 'html')
    assert.ok(example, name + ' should include a working integration')
    const demo = resolve(output, name + '-example.html')
    await writeFile(demo, '<!doctype html><meta charset="utf-8">' + example.text)
    const page = await b.newPage({ offline: true })
    const errors = []
    page.on('pageerror', err => errors.push(err.message))
    await page.goto(pathToFileURL(demo).href)
    await page.click('#order')
    await page.waitForFunction(
      expected => document.querySelector('#basket').value === expected,
      name.includes('zh-CN') ? '已送达 1 件' : '1 delivered',
      { timeout: 10000 }
    )
    assert.deepEqual(errors, [])
    await page.close()
    await writeFile(
      file,
      `<!doctype html><meta charset="utf-8"><base href="${base}"><style>${css}</style><article>${html}</article>`
    )
    for (const [width, colorScheme] of [
      [1080, 'light'],
      [400, 'dark'],
    ]) {
      const p = await b.newPage({ viewport: { width, height: 900 }, offline: true, colorScheme })
      await p.goto(pathToFileURL(file).href)
      await p.waitForFunction(() =>
        Array.from(document.images).every(i => i.complete && i.naturalWidth > 0)
      )
      const status = await p.evaluate(() => ({
        width: document.documentElement.scrollWidth,
        src: document.images[0].currentSrc,
        video: document.querySelector('a img[src$=".webp"]').parentNode.href,
        switcher: document.links[0].getAttribute('href'),
        topLinks: [...document.links].slice(0, 7).map(a => a.href),
      }))
      assert.equal(status.width, width)
      assert.equal(status.src.endsWith('-dark.png'), colorScheme === 'dark')
      assert.equal(status.video, media + 'trailer' + suffix + '.mp4')
      assert.equal(status.switcher, other)
      assert.equal(await p.locator('a img[src$=".webp"]').getAttribute('src'), hero)
      for (const file of ['trailer.mp4', 'trailer-zh.mp4']) {
        assert.ok(status.topLinks.includes(media + file), name + ' missing ' + file)
      }
      assert.equal(status.topLinks[1], play)
      assert.equal(status.topLinks[2], url + '/releases/latest/download/DoodleShift.zip')
      assert.equal(status.topLinks[3], url + '/releases/latest')
      const button = p.locator('a[href="' + play + '"] img[src="docs/media/play' + suffix + '.png"]')
      assert.equal(await button.getAttribute('alt'), suffix ? '在线试玩' : 'Play online')
      const bounds = await button.boundingBox()
      const film = await p.locator('img[src$=".webp"]').boundingBox()
      assert.ok(bounds && bounds.y < 450 && bounds.width >= 245 && bounds.y + bounds.height <= film.y)
      assert.equal(await p.locator('a[href="' + url + '/archive/refs/heads/main.zip"]').count(), 1)
      await p.screenshot({ path: resolve(output, name + '-' + colorScheme + '.png') })
      const clip = p.locator('img[src="docs/media/trio' + suffix + '.png"]')
      const videos = await p.locator('a[href$=".mp4"]').evaluateAll(links => links.map(a => a.href))
      assert.deepEqual([...new Set(videos)].sort(), [media + 'trailer-zh.mp4', media + 'trailer.mp4'])
      await clip.evaluate(el => el.scrollIntoView({ block: 'start' }))
      await p.screenshot({ path: resolve(output, name + '-jobs-' + colorScheme + '.png') })
      await p.close()
    }
  }
  const expected = ['trailer-zh.mp4', 'trailer.mp4']
  const actual = (await readdir('public/media')).filter(name => name.endsWith('.mp4')).sort()
  assert.deepEqual(actual, expected, 'Only the localized main films belong in the public project')
  const reader = await b.newPage({ offline: true })
  for (const dir of ['.', 'docs', 'film']) {
    for (const name of (await readdir(dir)).filter(n => n.endsWith('.md'))) {
      const file = resolve(dir, name)
      await reader.setContent(marked.parse(await readFile(file, 'utf8')))
      const links = await reader.evaluate(() => [
        ...Array.from(document.links, el => el.getAttribute('href')),
        ...Array.from(document.images, el => el.getAttribute('src')),
      ])
      for (const href of links.filter(h => h.startsWith(raw))) {
        await access(resolve(href.slice(raw.length)))
        total++
      }
      for (const href of links.filter(h => !/^(?:[a-z]+:|#)/i.test(h))) {
        await access(resolve(dirname(file), decodeURIComponent(href.split(/[?#]/)[0])))
        total++
      }
    }
  }
  await reader.close()
  console.log(
    'Four local README views. Only the two localized masters linked. Both examples delivered offline.',
    total,
    'file targets verified. Both animated films match their masters.'
  )
} finally {
  await b.close()
}
