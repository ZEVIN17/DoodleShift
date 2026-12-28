// One document, including the bilingual trailer, the GIF encoder, the downloadable
// component, its license, the examples and fonts. Build after the normal site.
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { build } from 'esbuild'
import { zipSync } from 'fflate'
import { join } from 'node:path'
import { execFileSync } from 'node:child_process'
import ffmpeg from '@ffmpeg-installer/ffmpeg'
import { movies as filenames } from '../film/timing.mjs'
// The GitHub ZIP already has both 1080p masters under public/media.
// The root player references them directly and embeds captions for file://.
const repo = process.argv.includes('--repo')
const read = file => readFile(file, 'utf8')
const data = async (file, mime) => 'data:' + mime + ';base64,' + (await readFile(file, 'base64'))
const cssFile = (await readdir('dist/assets')).find(f => f.endsWith('.css'))
let css = await read('dist/assets/' + cssFile)
for (const [, path] of css.matchAll(/url\(\.\/([\w.-]+\.woff2)\)/g)) {
  css = css.replaceAll('./' + path, await data('dist/assets/' + path, 'font/woff2'))
}
const logo = await data('dist/logo.svg', 'image/svg+xml')
const script = await data('dist/lib/doodleshift.js', 'text/javascript')
const example = (await read('dist/examples/index.html'))
  .replaceAll('../lib/doodleshift.js', script)
  .replaceAll('../logo.svg', logo)
  .replace('<a href="../">Draw your own worker</a>', '')
  .replace(' download>', ' download="doodleshift.js">')
const registry = `export const assets={
  desk:URL.createObjectURL(new Blob([${JSON.stringify(await read('dist/lib/desk.html'))}],{type:'text/html;charset=utf-8'})),
  runner:${JSON.stringify(await data('dist/lib/shift.mjs', 'text/javascript'))},
  logo:${JSON.stringify(logo)},
  script:${JSON.stringify(script)},
  examples:URL.createObjectURL(new Blob([${JSON.stringify(example)}],{type:'text/html;charset=utf-8'})),
  movie(cn) {
    const film='trailer'+(cn?'-zh':'')
    function url(id,mime) {
      const text=atob(document.getElementById(id).textContent)
      const bytes=new Uint8Array(text.length)
      for(let i=0;i<bytes.length;i++)bytes[i]=text.charCodeAt(i)
      return URL.createObjectURL(new Blob([bytes],{type:mime}))
    }
    const src=${repo ? "'./public/media/'+film+'.mp4'" : "url(film+'-mp4','video/mp4')"}
    const captions=url(film+'-vtt','text/vtt')
    const poster=${repo ? "'./public/media/poster'+(cn?'-zh':'')+'.png'" : "url(film+'-png','image/png')"}
    return {src,captions,poster,release(){
      for(const path of [src,captions,poster]) if(path.startsWith('blob:')) URL.revokeObjectURL(path)
    }}
  }
}`
const bundle = await build({
  entryPoints: ['src/main.ts'],
  format: 'iife',
  bundle: true,
  minify: true,
  write: false,
  loader: { '.css': 'empty' },
  target: 'es2022',
  plugins: [
    {
      name: 'offline-resources',
      setup(build) {
        build.onLoad({ filter: /[\\/]site[\\/]assets\.ts$/ }, () => ({
          contents: registry,
          loader: 'js',
        }))
      },
    },
  ],
})
const movies = []
// Only the all-in-one HTML uses compact encodes. The site ZIP keeps the full
// masters. Encode sequentially at the original frame rate to limit CPU use.
await mkdir('.lab/portable', { recursive: true })
for (const file of filenames) {
  const source = 'dist/media/' + file + '.mp4'
  const proxy = '.lab/portable/' + file + '.mp4'
  if (!repo)
    execFileSync(ffmpeg.path, [
      '-nostdin',
      '-loglevel',
      'error',
      '-y',
      '-threads',
      '1',
      '-filter_threads',
      '1',
      '-i',
      source,
      '-vf',
      'scale=1280:1280:force_original_aspect_ratio=decrease:flags=lanczos',
      '-c:v',
      'libx264',
      '-threads',
      '2',
      '-crf',
      '25',
      '-preset',
      'fast',
      '-c:a',
      'aac',
      '-b:a',
      '128k',
      '-movflags',
      '+faststart',
      proxy,
    ])
  for (const ext of repo ? ['vtt'] : ['mp4', 'vtt', 'png']) {
    const base =
      ext === 'png'
        ? file.startsWith('trailer')
          ? file.replace('trailer', 'poster')
          : 'poster-' + file
        : file
    const encoded = await readFile(ext === 'mp4' ? proxy : 'dist/media/' + base + '.' + ext, 'base64')
    movies.push(`<script type="text/plain" id="${file}-${ext}">${encoded}</script>`)
  }
}
const notices = await read('dist/NOTICES.txt')
const html = (await read('index.html'))
  .replace('./logo.svg', logo)
  .replace(/\s*<meta property="og:image".*?\/>/, '')
  .replace('</head>', () => '<style>' + css + '</style></head>')
  .replace(
    /<script type="module".*?<\/script>/,
    () => `
    ${movies.join('\n')}
    <script type="text/plain" id="licenses">${notices}</script>
    <script>${bundle.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')}</script>`
  )
if (repo) {
  await writeFile('DoodleShift.html', html)
  console.log('Built DoodleShift.html for the source ZIP')
  process.exit(0)
}
await mkdir('release', { recursive: true })
await writeFile('release/DoodleShift.html', html)
// The release download is self-contained. Its media does not depend on the source tree.
if (filenames.length !== 2 || !['trailer', 'trailer-zh'].every(name => filenames.includes(name))) {
  throw Error('The public download includes only the English and Chinese main films.')
}
await writeFile(
  'release/DoodleShift.zip',
  zipSync({ 'DoodleShift.html': new TextEncoder().encode(html) }, { level: 6 })
)
const files = {}
async function walk(dir = '') {
  for (const item of await readdir(join('dist', dir), { withFileTypes: true })) {
    const path = dir + item.name
    if (item.isDirectory()) await walk(path + '/')
    else files[path] = await readFile(join('dist', path))
  }
}
await walk()
await writeFile('release/DoodleShift-site.zip', zipSync(files, { level: 1 }))
console.log('Built the offline release DoodleShift.zip, DoodleShift.html and DoodleShift-site.zip')
