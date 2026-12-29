// Render a deterministic frame at a time, in one tab. No dev server or network.
import { build } from 'esbuild'
import { chromium } from '@playwright/test'
import ffmpeg from '@ffmpeg-installer/ffmpeg'
import ffprobe from '@ffprobe-installer/ffprobe'
import { spawn, execFileSync } from 'node:child_process'
import { once } from 'node:events'
import { existsSync, mkdirSync, readFileSync, writeFileSync, renameSync, statSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { cuts as originals, strips, url, cuesFor } from './timing.mjs'
import { mix } from './sound.mjs'
import { inspectLettering } from './lettering.mjs'

process.chdir(fileURLToPath(new URL('..', import.meta.url)))
const bonus = process.argv[2] === 'jobs'
if (bonus) process.argv.splice(2, 1)
const cuts = bonus ? strips : originals
const tmp = '.lab/v4/film'
// Keep the original cut available for study without replacing the narrated masters.
const dest = bonus && process.env.FILM_STAGE !== '1' ? 'public/media' : tmp + '/out'
for (const path of [tmp, dest]) mkdirSync(path, { recursive: true })
const [action = 'all', ...args] = process.argv.slice(2)
const proof = action === 'proof'
const survey = action === 'lettering'
const names =
  action === 'all' || survey ? Object.keys(cuts) : proof ? args.slice(0, 1) : [action, ...args]
if (!names.length || !names.every(n => Object.hasOwn(cuts, n))) {
  throw Error(
    'Use all, lettering, proof <cut> [seconds...], or one or more of ' + Object.keys(cuts).join(', ')
  )
}
const bundle = await build({
  entryPoints: [bonus ? 'film/jobs.ts' : 'film/stage.ts'],
  bundle: true,
  write: false,
  format: 'iife',
  globalName: 'Stage',
  target: 'es2022',
})
const fonts = [
  ['"Fredoka Variable"', '300 700', '@fontsource-variable/fredoka/files/fredoka-latin-wght-normal'],
  ['Fredoka', '300 700', '@fontsource-variable/fredoka/files/fredoka-latin-wght-normal'],
  ['"Nunito Variable"', '200 1000', '@fontsource-variable/nunito/files/nunito-latin-wght-normal'],
  ['Nunito', '200 1000', '@fontsource-variable/nunito/files/nunito-latin-wght-normal'],
  ['Kalam', '700', '@fontsource/kalam/files/kalam-latin-700-normal'],
]
  .map(([family, weight, file]) => {
    const data = readFileSync('node_modules/' + file + '.woff2').toString('base64')
    return `@font-face{font-family:${family};font-weight:${weight};src:url(data:font/woff2;base64,${data})}`
  })
  .join('')

const family = 'node_modules/@fontsource/zcool-kuaile/'
const chineseFonts = readFileSync(family + 'index.css', 'utf8')
  .replace(/font-family:[^;]+;/g, 'font-family:ZCool;')
  .replace(
    /url\(([^)]*)\)/g,
    (_, file) => 'url(data:font/woff2;base64,' + readFileSync(family + file).toString('base64') + ')'
  )
// Load only the Unicode ranges used in the current source and captions.
// The saved product postcard keeps its own system-ui labels.
const glyphs = [
  ...new Set(
    [
      'film/jobs.ts',
      'film/focus.ts',
      'film/stage.ts',
      'film/scenes.ts',
      'film/paper.ts',
      'film/timing.mjs',
      'src/companion/stage.ts',
      'src/companion/postcard.ts',
    ]
      .map(file => readFileSync(file, 'utf8'))
      .join('')
      .match(/[\p{Script=Han}，。？！「」]/gu)
  ),
].join('')
const languages = names.some(n => cuts[n].lang === 'zh')
const useInstalledChrome = !existsSync(chromium.executablePath()) && !process.env.CHROME_PATH
const browser = await chromium.launch({
  channel: useInstalledChrome ? 'chrome' : undefined,
  executablePath: process.env.CHROME_PATH,
  args: ['--disable-background-networking', '--disable-extensions', '--disable-gpu'],
})
const page = await browser.newPage({ offline: true })
page.on('pageerror', e => console.error(e))
try {
  await page.setContent(`<style>${fonts}${languages ? chineseFonts : ''}</style><canvas></canvas>`)
  await page.evaluate(
    async glyphs => {
      await Promise.all(
        ['Fredoka', '"Nunito Variable"', 'Nunito', 'Kalam', '"Fredoka Variable"'].map(f =>
          document.fonts.load('700 48px ' + f)
        )
      )
      if (glyphs) {
        const loaded = await document.fonts.load('400 80px ZCool', glyphs)
        if (!loaded.length) throw Error('Chinese lettering failed to load')
      }
      await document.fonts.ready
    },
    languages ? glyphs : ''
  )
  await page.addScriptTag({ content: bundle.outputFiles[0].text })
  for (const name of names) {
    const { width, height, fps, duration } = cuts[name]
    await page.evaluate(
      ([w, h, lang]) => {
        document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en'
        const canvas = document.querySelector('canvas')
        canvas.width = w
        canvas.height = h
      },
      [width, height, cuts[name].lang]
    )

    if (survey) {
      const data = await page.evaluate(inspectLettering, {
        name,
        lang: cuts[name].lang,
        frames: duration * fps,
        fps,
        url,
        tagline: cuts[name].kind === 'movie' ? cuts[name].tagline : undefined,
      })
      writeFileSync(tmp + '/letters-' + name + '.json', JSON.stringify(data, null, 2) + '\n')
      console.log(
        name,
        data.frames +
          ' frames, ' +
          Object.keys(data.transcript).length +
          ' distinct text runs, ' +
          data.outside.length +
          ' outside, ' +
          data.language.length +
          ' language mismatches'
      )
      if (data.outside.length || data.language.length) process.exitCode = 1
      continue
    }

    const frame = async time =>
      Buffer.from(
        await page.evaluate(
          ([name, t]) => {
            const canvas = document.querySelector('canvas')
            Stage.paint(canvas.getContext('2d', { alpha: false }), name, t)
            return canvas.toDataURL('image/png').split(',')[1]
          },
          [name, time]
        ),
        'base64'
      )

    if (proof) {
      const times =
        args.length > 1
          ? args.slice(1).map(Number)
          : Array.from({ length: Math.ceil(duration) }, (_, i) => i)
      for (const time of times) {
        if (time < 0 || time >= duration || !Number.isFinite(time)) throw Error('Time out of bounds')
        writeFileSync(`${tmp}/${name}-${time.toFixed(3).padStart(6, '0')}.png`, await frame(time))
      }
      console.log(`Wrote ${times.length} proof frames to ${tmp}`)
      continue
    }

    const gif = cuts[name].kind === 'gif'
    const file = name + (cuts[name].kind === 'poster' ? '.png' : gif ? '.gif' : '.mp4')
    const path = `${tmp}/${file}`
    console.time(file)
    if (cuts[name].kind === 'poster') {
      writeFileSync(path, await frame(0))
    } else {
      const input = [
        '-loglevel',
        'error',
        '-y',
        '-filter_threads',
        '1',
        '-filter_complex_threads',
        '1',
        '-threads',
        '1',
        '-f',
        'image2pipe',
        '-framerate',
        String(fps),
        '-vcodec',
        'png',
        '-i',
        'pipe:0',
      ]
      if (!gif && !bonus) {
        const pcm = `${tmp}/${name}.f32`
        const score = existsSync('film/score.m4a')
          ? execFileSync(
              ffmpeg.path,
              [
                '-loglevel',
                'error',
                '-threads',
                '1',
                '-i',
                'film/score.m4a',
                '-ar',
                '48000',
                '-ac',
                '2',
                '-f',
                'f32le',
                '-',
              ],
              { maxBuffer: 32 << 20 }
            )
          : null
        writeFileSync(pcm, mix(cuts[name], score))
        input.push('-f', 'f32le', '-ar', '48000', '-ac', '2', '-i', pcm)
      }
      const filter =
        'split[s][p];[p]palettegen=max_colors=80:stats_mode=diff[pal];[s][pal]paletteuse=dither=none:diff_mode=rectangle'
      const output = gif
        ? [
            '-filter_complex',
            filter,
            '-loop',
            '0',
            '-threads',
            '1',
            ...(bonus ? ['-final_delay', '8'] : []),
          ]
        : [
            '-c:v',
            'libx264',
            '-threads',
            '2',
            '-crf',
            '17',
            '-pix_fmt',
            'yuv420p',
            '-preset',
            'medium',
            '-vf',
            'scale=out_color_matrix=bt709',
            '-colorspace',
            'bt709',
            '-color_primaries',
            'bt709',
            '-color_trc',
            'bt709',
            '-c:a',
            'aac',
            '-b:a',
            '192k',
            '-metadata',
            'title=' + cuts[name].name,
            '-metadata',
            'comment=' + url,
            '-metadata',
            'description=' + cuts[name].tagline,
            '-metadata:s:v:0',
            'language=' + (cuts[name].lang === 'zh' ? 'zho' : 'eng'),
            '-movflags',
            '+faststart',
          ]
      const proc = spawn(ffmpeg.path, [...input, ...output, path], {
        stdio: ['pipe', 'ignore', 'inherit'],
      })
      const done = once(proc, 'close')
      let failure
      proc.stdin.on('error', e => {
        failure = e
      })
      try {
        for (let i = 0; i < duration * fps; i++) {
          if (i % (fps * 5) === 0) console.log(file, i / fps + 's')
          const data = await frame(i / fps)
          if (failure) throw failure
          if (!proc.stdin.write(data)) await once(proc.stdin, 'drain')
        }
      } finally {
        proc.stdin.end()
      }
      if ((await done)[0] !== 0) throw Error('FFmpeg failed')
      const info = JSON.parse(
        execFileSync(
          ffprobe.path,
          ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', path],
          { encoding: 'utf8' }
        )
      )
      const video = info.streams.find(s => s.codec_type === 'video')
      if (
        video.width !== width ||
        video.height !== height ||
        Number(video.nb_frames) !== duration * fps ||
        Math.abs(Number(info.format.duration) - duration) > 0.05 ||
        (!gif && !bonus && !info.streams.some(s => s.codec_type === 'audio'))
      )
        throw Error('Unexpected output')
    }
    if (cuts[name].kind === 'movie') {
      for (const format of ['srt', 'vtt']) {
        const sub = name + '.' + format
        writeFileSync(tmp + '/' + sub, cuesFor(cuts[name], format))
        renameSync(tmp + '/' + sub, dest + '/' + sub)
      }
    }
    renameSync(path, `${dest}/${file}`)
    console.timeEnd(file)
    console.log(Math.round(statSync(`${dest}/${file}`).size / 1024), 'KiB')
  }
} finally {
  await browser.close()
}
