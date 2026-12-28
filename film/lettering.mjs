// Executed inside the isolated render page. Collect optical ink bounds after
// applying each shot's pan, zoom and rotation. Animated props crossing a word
// still need the human readback pass in review.mjs.
export function inspectLettering({ name, lang, frames, fps, tagline, url }) {
  const canvas = document.querySelector('canvas')
  const ctx = canvas.getContext('2d', { alpha: false })
  const paint = ctx.fillText
  const transcript = new Map()
  const outside = []
  const language = []
  const held = new Set()
  let frame = 0
  ctx.fillText = function (text, x, y, ...rest) {
    paint.call(this, text, x, y, ...rest)
    if (this.globalAlpha < 0.08 || !text.trim()) return
    const m = this.measureText(text),
      transform = this.getTransform()
    const points = []
    const factor = rest.length && m.width > 0 ? Math.min(1, rest[0] / m.width) : 1
    for (const dx of [-m.actualBoundingBoxLeft, m.actualBoundingBoxRight])
      for (const dy of [-m.actualBoundingBoxAscent, m.actualBoundingBoxDescent])
        points.push(new DOMPoint(x + dx * factor, y + dy).matrixTransform(transform))
    const minX = Math.min(...points.map(p => p.x)),
      maxX = Math.max(...points.map(p => p.x))
    const minY = Math.min(...points.map(p => p.y)),
      maxY = Math.max(...points.map(p => p.y))
    if (maxY - minY < 5) return
    if (text === url && this.globalAlpha === 1) held.add(frame)
    if (!transcript.has(text)) transcript.set(text, { first: frame, last: frame })
    transcript.get(text).last = frame
    if (
      lang === 'en'
        ? /\p{Script=Han}/u.test(text)
        : /[A-Za-z]{2,}/.test(text) && !['Pip', 'Pip 钓到的答案', 'DoodleShift', url].includes(text)
    )
      language.push({ text, frame })
    if (name !== 'preview' && (minX < 0 || minY < 0 || maxX > canvas.width || maxY > canvas.height)) {
      outside.push({ frame, text, minX, minY, maxX, maxY })
    }
  }
  try {
    for (; frame < frames; frame++) Stage.paint(ctx, name, frame / fps)
  } finally {
    ctx.fillText = paint
  }
  if (tagline) {
    const address = transcript.get(url),
      words = transcript.get(tagline)
    const brand = transcript.get('DoodleShift')
    if (!brand || brand.first !== 0 || brand.last !== frames - 1)
      throw Error(name + ' needs the brand on the first and last frame')
    if (
      !address ||
      held.size !== 5 * fps ||
      address.first !== frames - 5 * fps ||
      address.last !== frames - 1 ||
      !words ||
      words.first > frames - 4 * fps ||
      words.last !== frames - 1
    )
      throw Error(name + ' ending must hold both tagline and address')
  }
  return { name, lang, frames, transcript: Object.fromEntries(transcript), outside, language }
}
