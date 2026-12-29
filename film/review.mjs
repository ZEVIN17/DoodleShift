// Inspect the encoded files from disk. One browser plays one film at a time.
// FFmpeg checks the decoded pixels and audio in a separate, serial pass.
import { chromium } from '@playwright/test'
import { mkdirSync, readFileSync, writeFileSync, statSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { execFileSync, spawnSync } from 'node:child_process'
import { strict as assert } from 'node:assert'
import ffmpeg from '@ffmpeg-installer/ffmpeg'
import ffprobe from '@ffprobe-installer/ffprobe'
const staged = process.env.FILM_STAGE === '1'
const { cuts, movies, cuesFor, url } = await import(staged ? './timing.mjs' : './masters.mjs')

process.chdir(fileURLToPath(new URL('..', import.meta.url)))
const tmp = '.lab/v4/film'
mkdirSync(tmp, { recursive: true })
const media = staged ? tmp + '/out' : 'public/media'
const request = process.argv.slice(2)
const films = request.length ? request : movies
assert.ok(
  films.every(name => movies.includes(name)),
  'Pass movie names only'
)
const html = new URL('../.lab/v4/film/readback.html', import.meta.url)
writeFileSync(
  html,
  '<!doctype html><meta charset=utf-8><style>*{margin:0;background:#232323}video{height:540px;display:block}</style><video muted playsinline></video><canvas></canvas>'
)

// At least one frame per story beat, including a full URL at rest.
function stills(cut) {
  return [...cut.cues.map(([a, b]) => Math.round((a + b) * 500) / 1000), cut.duration - 0.26]
}

function info(path) {
  return JSON.parse(
    execFileSync(ffprobe.path, ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', path], {
      encoding: 'utf8',
    })
  )
}
function inspect(name) {
  const cut = cuts[name]
  const path = media + '/' + name + '.mp4'
  const { format, streams } = info(path)
  const video = streams.find(s => s.codec_type === 'video')
  const audio = streams.find(s => s.codec_type === 'audio')
  assert.equal(format.tags.title, cut.name)
  assert.equal(format.tags.comment, url)
  const zh = cut.lang === 'zh'
  const last = cut.cues.at(-1)[zh ? 3 : 2]
  if (staged) {
    assert.equal(format.tags.description, cut.tagline)
    assert.ok(last.endsWith(url))
  } else {
    assert.equal(cut.cues.length, zh ? 17 : 18)
    assert.equal(last, zh ? '你想让它干点啥？' : 'What would you get yours to do?')
  }
  assert.deepEqual(
    [
      video.width,
      video.height,
      video.r_frame_rate,
      video.codec_name,
      video.pix_fmt,
      (staged ? video : audio).tags.language,
      +video.nb_frames,
    ],
    [
      cut.width,
      cut.height,
      cut.fps + '/1',
      'h264',
      'yuv420p',
      cut.lang === 'zh' ? 'zho' : 'eng',
      cut.duration * cut.fps,
    ]
  )
  assert.deepEqual([audio.codec_name, +audio.sample_rate, audio.channels], ['aac', 48000, 2])
  assert.ok(Math.abs(+format.duration - cut.duration) < 0.04)
  assert.ok(Math.abs(+audio.duration - cut.duration) < 0.04)
  for (const format of ['vtt', 'srt']) {
    assert.equal(readFileSync(media + '/' + name + '.' + format, 'utf8'), cuesFor(cut, format))
  }
  const result = spawnSync(
    ffmpeg.path,
    [
      '-hide_banner',
      '-nostats',
      '-threads',
      '1',
      '-filter_threads',
      '1',
      '-i',
      path,
      '-vf',
      'blackframe=amount=96:threshold=24,freezedetect=n=-65dB:d=0.45',
      '-af',
      'ebur128=peak=true',
      '-f',
      'null',
      '-',
    ],
    { encoding: 'utf8', maxBuffer: 8 << 20, stdio: ['ignore', 'pipe', 'pipe'] }
  )
  if (result.status !== 0) throw Error(result.stderr || 'FFmpeg review failed')
  const log = result.stderr
  writeFileSync(tmp + '/' + name + '-decode.log', log)
  const summary = log.split('Summary:').at(-1)
  const loudness = Number(summary.match(/I:\s*(-?[\d.]+) LUFS/)?.[1])
  const peak = Number(summary.match(/Peak:\s*(-?[\d.]+) dBFS/)?.[1])
  const blackFrames = (log.match(/pblack:/g) || []).length
  const starts = [...log.matchAll(/lavfi\.freezedetect\.freeze_start: ([\d.]+)/g)]
  const ends = [...log.matchAll(/lavfi\.freezedetect\.freeze_end: ([\d.]+)/g)]
  const holds = starts.map((m, i) => [+m[1], ends[i] ? +ends[i][1] : +format.duration])
  assert.ok(Number.isFinite(loudness) && Number.isFinite(peak) && peak < 0, 'Audio peak or loudness')
  return {
    name,
    bytes: statSync(path).size,
    frames: +video.nb_frames,
    duration: +format.duration,
    loudness,
    peak,
    blackFrames,
    holds,
  }
}

async function play({ src, vtt, seconds, lang, portrait }) {
  const video = document.querySelector('video')
  const canvas = document.querySelector('canvas')
  const [cols, w, h] = portrait ? [6, 202, 360] : [6, 268, 151]
  canvas.width = cols * (w + 5)
  canvas.height = Math.ceil(seconds.length / cols) * (h + 5)
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#24232b'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.imageSmoothingQuality = 'high'
  const track = document.createElement('track')
  track.kind = 'captions'
  track.srclang = lang === 'zh' ? 'zh-CN' : 'en'
  const parsed = new Promise((resolve, reject) => {
    track.onload = () => resolve(track.track.cues.length)
    track.onerror = () => reject(Error('Could not parse WebVTT'))
  })
  const url = URL.createObjectURL(new Blob([vtt], { type: 'text/vtt' }))
  track.src = url
  video.append(track)
  track.track.mode = 'hidden'
  const ended = new Promise((resolve, reject) => {
    video.onended = resolve
    video.onerror = () => reject(Error(video.error?.message || 'Playback failed'))
    setTimeout(() => reject(Error('Playback timeout')), 90000)
  })
  video.src = src
  video.muted = true
  video.playbackRate = 1
  let n = 0
  const samples = []
  function sample(_, frame) {
    if (frame.mediaTime >= seconds[n]) {
      ctx.drawImage(video, (n % cols) * (w + 5), Math.floor(n / cols) * (h + 5), w, h)
      samples.push(Number(frame.mediaTime.toFixed(3)))
      n++
    }
    if (n < seconds.length) video.requestVideoFrameCallback(sample)
  }
  video.requestVideoFrameCallback(sample)
  await video.play()
  const [cues] = await Promise.all([parsed, ended])
  const q = video.getVideoPlaybackQuality()
  URL.revokeObjectURL(url)
  return {
    width: video.videoWidth,
    height: video.videoHeight,
    through: video.played.end(0),
    displayedAndDropped: q.totalVideoFrames,
    dropped: q.droppedVideoFrames,
    samples,
    cues,
  }
}

// Pause on the middle of each cue with Chrome's own playback bar visible.
// Keep this distinct from sampling playback, which must run at speed.
async function checkCaptions(page, cut, name) {
  const portrait = cut.width < cut.height
  const frames = []
  await page.evaluate(
    h => {
      const video = document.querySelector('video')
      video.style.height = h + 'px'
      video.textTracks[0].mode = 'showing'
      video.controls = true
      video.pause()
    },
    portrait ? 640 : 360
  )
  for (const [from, to] of cut.cues) {
    await page.evaluate(
      async ([start, end]) => {
        const video = document.querySelector('video')
        const at = (start + end) / 2
        const decoded = new Promise(resolve => video.requestVideoFrameCallback(resolve))
        await new Promise((resolve, reject) => {
          video.onseeked = resolve
          video.onerror = () => reject(Error('Could not seek to caption'))
          video.currentTime = at
        })
        await decoded
        const cues = video.textTracks[0].activeCues
        if (
          cues.length !== 1 ||
          Math.abs(cues[0].startTime - start) > 0.001 ||
          Math.abs(cues[0].endTime - end) > 0.001
        )
          throw Error('Missing or mistimed caption at ' + at)
      },
      [from, to]
    )
    await page.waitForTimeout(260)
    frames.push(await page.locator('video').screenshot())
  }
  const grid = portrait
    ? `scale=216:384,tile=6x${Math.ceil(frames.length / 6)}:padding=4:margin=4`
    : `scale=380:214,tile=4x${Math.ceil(frames.length / 4)}:padding=4:margin=4`
  execFileSync(
    ffmpeg.path,
    [
      '-y',
      '-loglevel',
      'error',
      '-threads',
      '1',
      '-filter_threads',
      '1',
      '-f',
      'image2pipe',
      '-vcodec',
      'png',
      '-i',
      'pipe:0',
      '-vf',
      grid,
      '-frames:v',
      '1',
      tmp + '/captions-' + name + '.png',
    ],
    { input: Buffer.concat(frames) }
  )
}

const report = { movies: [] }
const browser = await chromium.launch({
  channel: process.env.CHROME_PATH ? undefined : 'chrome',
  executablePath: process.env.CHROME_PATH,
  args: ['--disable-background-networking', '--disable-extensions'],
})
try {
  report.browser = browser.version()
  for (const name of films) {
    const cut = cuts[name]
    const result = inspect(name)
    report.movies.push(result)
    console.log('Decoded', result)
    const page = await browser.newPage({ offline: true, viewport: { width: 1660, height: 1080 } })
    await page.goto(html.href)
    const portrait = cut.width < cut.height
    const seconds = stills(cut)
    const playback = await page.evaluate(play, {
      src: new URL('../' + media + '/' + name + '.mp4', import.meta.url).href,
      vtt: readFileSync(media + '/' + name + '.vtt', 'utf8'),
      seconds,
      lang: cut.lang,
      portrait,
    })
    // A canvas containing file:// video cannot be read back with toDataURL.
    await page.locator('canvas').screenshot({ path: tmp + '/present-' + name + '.png' })
    if (process.env.FILM_CAPTIONS === '1') await checkCaptions(page, cut, name)
    await page.close()
    assert.equal(playback.samples.length, seconds.length)
    assert.equal(playback.cues, cut.cues.length)
    assert.deepEqual([playback.width, playback.height], [cut.width, cut.height])
    assert.ok(Math.abs(playback.through - cut.duration) < 0.04)
    result.playback = playback
    writeFileSync(tmp + '/readback.json', JSON.stringify(report, null, 2) + '\n')
    console.log(
      'Played',
      name,
      playback.through +
        's, ' +
        playback.samples.length +
        ' samples, ' +
        playback.cues +
        ' cues, ' +
        playback.dropped +
        ' dropped frames'
    )
  }
} finally {
  await browser.close()
}
if (!request.length || movies.every(n => films.includes(n))) {
  for (const [name, cut] of Object.entries(cuts).filter(([, c]) => c.kind !== 'movie')) {
    const isLoop = cut.kind === 'gif'
    const path = media + '/' + name + (isLoop ? '.gif' : '.png')
    const data = info(path)
    const image = data.streams[0]
    assert.deepEqual([image.width, image.height], [cut.width, cut.height])
    report[name] = { width: image.width, height: image.height, bytes: statSync(path).size }
    if (isLoop) {
      assert.equal(+image.nb_frames, cut.fps * cut.duration)
      assert.ok(Math.abs(+data.format.duration - cut.duration) < 0.04)
      const gif = readFileSync(path)
      assert.ok(gif.includes(Buffer.from('NETSCAPE2.0\x03\x01\x00\x00')))
      report[name].duration = +data.format.duration
      report[name].frames = +image.nb_frames
    }
  }
}

writeFileSync(tmp + '/readback.json', JSON.stringify(report, null, 2) + '\n')
// The "one more revision?" shot pauses on a typing indicator. The cursor
// blinks between the two holds. Flag every other pause, including a frozen cut.
for (const { name, blackFrames, holds } of report.movies) {
  assert.equal(blackFrames, 0, name + ' has black frames')
  for (const [start, end] of holds) {
    const typing = !staged && start >= 29.2 && end <= 30.61 && end > start && end - start <= 0.8
    assert.ok(typing, name + ' has an unexpected still interval at ' + start + '–' + end)
  }
}
