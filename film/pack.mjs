// An offline screening room with native video, captions and download links.
// Only known files are included in the ZIP, even if the user has extra exports.
import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { strict as assert } from 'node:assert'
import { zipSync } from 'fflate'
import { movies, cuts, url, cuesFor } from './masters.mjs'

const dir = 'release/DoodleShift-films'
const files = {},
  catalog = { zh: [], en: [] }
for (const file of movies) {
  const cut = cuts[file],
    lang = cut.lang
  const poster = file.replace('trailer', 'poster') + '.png'
  for (const path of [poster, ...['mp4', 'srt', 'vtt'].map(ext => file + '.' + ext)])
    files[path] = await readFile('public/media/' + path)
  const vtt = files[file + '.vtt'].toString()
  assert.equal(vtt, cuesFor(cut, 'vtt'))
  assert.equal(files[file + '.srt'].toString(), cuesFor(cut, 'srt'))
  const label = lang === 'zh' ? '中文主片' : 'English trailer'
  catalog[lang].push({ file, label, poster, vtt, time: cut.duration, tagline: cut.tagline })
}
const art = await readFile('public/media/wordmark.png', 'base64')
const page = (await readFile('film/catalog.html', 'utf8'))
  .replace('WORDMARK_PNG', art)
  .replaceAll('REPO_LINK', url)
  .replace('FILM_DATA', () => JSON.stringify(catalog).replaceAll('<', '\\u003c'))
files['index.html'] = Buffer.from(page)
await mkdir(dir, { recursive: true })
for (const [key, bytes] of Object.entries(files)) await writeFile(dir + '/' + key, bytes)
await writeFile(dir + '.zip', zipSync(files, { level: 0 }))
console.log(dir + '.zip', movies.length, 'films', Object.keys(files).length, 'files')
