// The published films have independently timed narration. The earlier animation
// timeline in timing.mjs still drives the original render and its proof frames.
import { readFileSync } from 'node:fs'
import { taglines } from './timing.mjs'
export { url, cuesFor } from './timing.mjs'

export const movies = ['trailer', 'trailer-zh']
export const cuts = {}
const seconds = stamp => {
  const [h, m, s] = stamp.split(':').map(Number)
  return h * 3600 + m * 60 + s
}
for (const movie of movies) {
  const zh = movie.endsWith('-zh')
  const tagline = taglines.trailer[Number(zh)]
  const vtt = readFileSync(new URL('../public/media/' + movie + '.vtt', import.meta.url), 'utf8')
  const cues = vtt
    .trim()
    .split(/\r?\n\r?\n/)
    .slice(1)
    .map(block => {
      const [times, ...lines] = block.split(/\r?\n/)
      const [start, end] = times.split(' --> ').map(seconds)
      const text = lines.join('\n')
      return [start, end, zh ? '' : text, zh ? text : '']
    })
  const common = { width: 1920, height: 1080, lang: zh ? 'zh' : 'en', tagline }
  cuts[movie] = {
    ...common,
    kind: 'movie',
    name: 'DoodleShift | ' + tagline,
    duration: 43,
    fps: 30,
    cues,
    upperCues: [],
  }
  cuts[movie.replace('trailer', 'poster')] = { ...common, kind: 'poster' }
}
