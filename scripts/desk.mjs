import { build } from 'esbuild'
import { readFile, writeFile } from 'node:fs/promises'

// Three ways to use the same standalone page. The studio opens a window
// with a URL fragment. Downloads put the ticket in a data attribute. The
// terminal kit also opts into reading a single local stylesheet.
export async function buildDesk() {
  const js = (
    await build({
      entryPoints: ['src/companion/app.ts'],
      bundle: true,
      format: 'iife',
      target: 'es2022',
      minify: true,
      write: false,
      legalComments: 'none',
    })
  ).outputFiles[0].text
  const styles = await readFile('src/companion/style.css', 'utf8')
  const logo = 'data:image/svg+xml;base64,' + (await readFile('public/logo.svg', 'base64'))
  const notices = await readFile('public/NOTICES.txt', 'utf8')
  let fonts = ''
  for (const [name, range] of [
    ['Fredoka', '300 700'],
    ['Nunito', '200 1000'],
  ]) {
    const lower = name.toLowerCase()
    const src = await readFile(
      'node_modules/@fontsource-variable/' + lower + '/files/' + lower + '-latin-wght-normal.woff2',
      'base64'
    )
    fonts +=
      '@font-face{font-family:"' +
      name +
      ' Variable";font-weight:' +
      range +
      ';src:url(data:font/woff2;base64,' +
      src +
      ') format("woff2");font-display:swap}'
  }
  const html = `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline' file:; img-src data:; font-src data:; base-uri 'none'; form-action 'none'">
<meta name="theme-color" content="#fff7e3">
<title>DoodleShift</title><link rel="icon" href="${logo}">
<style>${fonts}${styles}</style></head>
<body data-lang="" data-pass="" data-mode="focus">
<main>
<header><div class="logo"><img alt="" src="${logo}"><span>DoodleShift</span></div>
<h1 id="name" dir="auto"></h1>
<div class="group"><button id="audio"></button><button id="pin" hidden></button><button id="language"></button></div></header>
<section><h2 id="heading"></h2><div id="paper"><canvas width="900" height="450" id="scene" aria-hidden="true"></canvas></div>
<div id="rail" hidden><div id="fill"></div></div><p id="note" aria-live="polite"></p>
<div id="buttons" class="row"></div></section>
<footer><button id="album" hidden></button></footer>
<p id="tip"></p><p id="alert" role="status"></p>
</main>
<script type="text/plain" id="notices">${notices}</script>
<script>${js.replace(/<\/script/gi, '<\\/script')}</script>
</body></html>`
  const wrapper = await readFile('scripts/shift.mjs')
  await writeFile('public/lib/desk.html', html)
  await writeFile('public/lib/shift.mjs', wrapper)
  console.log('Offline desk:', Buffer.byteLength(html), 'bytes')
}
