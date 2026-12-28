import { readFile, readdir, writeFile } from 'node:fs/promises'
// Static link previews for sharing one language, while index.html stays automatic.
const original = await readFile('dist/index.html', 'utf8')
const zh = original
  .replace('<html lang="en">', '<html lang="zh-CN">')
  .replaceAll('Draw a little guy. Give it a job.', '随手画个小家伙，给它找份工作。')
  .replace(
    'Draw a buddy. Focus together, let it pick lunch and direct your first little show.',
    '我画了个搭子，陪我专注，帮我钓午饭，还演了部小电影。'
  )
  .replace(
    'Bring a doodle to life with Focus buddy, Decision pond and Pocket stage. Take it to a terminal or your own site. No account. Runs locally.',
    '随手画个搭子，带它去小窗里陪你专注，去钓答案选午饭，在口袋片场当导演。还能带去终端和自己的网站。本机运行，无需账号。'
  )
  .replace('media/social.png', 'media/social-zh.png')
  .replace(
    'This paper needs a little JavaScript for the ink to move.',
    '请开启 JavaScript，让纸上的小家伙动起来。'
  )
if (!zh.includes('我画了个搭子') || !zh.includes('social-zh.png') || !zh.includes('带它去小窗'))
  throw new Error('Update the localised landing page')
await writeFile('dist/zh.html', zh)
await writeFile('dist/en.html', original)

// Only the published site has a fixed origin. Local previews and forks stay portable.
if (process.argv.includes('--github')) {
  // Vite copies even gitignored files from public/. Keep social cuts out of Pages.
  const media = (await readdir('dist', { recursive: true }))
    .map(path => path.replaceAll('\\', '/'))
    .filter(path => /\.(mp4|webm|mov|m4v|vtt|srt)$/i.test(path))
  const expected = ['trailer', 'trailer-zh'].flatMap(name =>
    ['mp4', 'vtt', 'srt'].map(extension => `media/${name}.${extension}`)
  )
  if (media.length !== expected.length || expected.some(name => !media.includes(name))) {
    throw new Error('Pages requires just the two main films and their SRT and VTT captions.')
  }
  const { homepage } = JSON.parse(await readFile('package.json', 'utf8'))
  for (const [filename, html] of [
    ['index.html', original],
    ['en.html', original],
    ['zh.html', zh],
  ]) {
    const canonical = new URL(filename === 'index.html' ? './' : filename, homepage)
    const absolute = html.replace(
      /(<meta property="og:image" content=")\.\/(media\/[^"]+)"/,
      (_, start, image) => start + new URL(image, homepage).href + '"'
    )
    const links = [
      `<link rel="canonical" href="${canonical.href}" />`,
      `<meta property="og:url" content="${canonical.href}" />`,
      `<meta property="og:type" content="website" />`,
      ...['en', 'zh'].map(
        lang =>
          `<link rel="alternate" hreflang="${lang === 'zh' ? 'zh-CN' : lang}" href="${new URL(lang + '.html', homepage)}" />`
      ),
    ]
    await writeFile(
      'dist/' + filename,
      absolute.replace('</head>', () => links.join('\n    ') + '\n  </head>')
    )
  }
  await writeFile('dist/.nojekyll', '')
}
