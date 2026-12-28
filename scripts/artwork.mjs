import { readFileSync } from 'node:fs'
import { build } from 'esbuild'
import { chromium } from '@playwright/test'
import { readFile, writeFile } from 'node:fs/promises'

const source = await build({
  entryPoints: ['scripts/artwork.ts'],
  bundle: true,
  format: 'iife',
  globalName: 'Art',
  write: false,
})
const fonts = await Promise.all(
  [
    ['Fredoka', '300 700', '@fontsource-variable/fredoka/files/fredoka-latin-wght-normal.woff2'],
    ['Kalam', '700', '@fontsource/kalam/files/kalam-latin-700-normal.woff2'],
    ['Nunito', '200 1000', '@fontsource-variable/nunito/files/nunito-latin-wght-normal.woff2'],
  ].map(async ([name, weight, file]) => {
    const base64 = await readFile('node_modules/' + file, 'base64')
    return `@font-face{font-family:${name};font-weight:${weight};src:url(data:font/woff2;base64,${base64})}`
  })
)
const root = 'node_modules/@fontsource/zcool-kuaile/'
fonts.push(
  (await readFile(root + 'index.css', 'utf8'))
    .replace(/font-family:[^;]+;/g, 'font-family:ZCool;')
    .replace(
      /url\(([^)]*)\)/g,
      (_, file) => 'url(data:font/woff2;base64,' + readFileSync(root + file).toString('base64') + ')'
    )
)
const chrome = await chromium.launch({ channel: 'chrome' })
try {
  const page = await chrome.newPage({ offline: true })
  await page.setContent('<style>' + fonts.join('') + '</style>')
  await page.addScriptTag({ content: source.outputFiles[0].text })
  await page.evaluate(svg => Art.prepare(svg), await readFile('public/logo.svg', 'base64'))
  const names = process.argv.includes('--play')
    ? []
    : ['icon', 'wordmark', 'wordmark-dark', 'social', 'team', 'social-zh', 'team-zh']
  for (const name of [...names, 'play', 'play-zh']) {
    const result = await page.evaluate(id => Art.render(id), name)
    const folder = name.startsWith('play') ? 'docs/media/' : 'public/media/'
    await writeFile(folder + name + '.png', Buffer.from(result, 'base64'))
  }
} finally {
  await chrome.close()
}
