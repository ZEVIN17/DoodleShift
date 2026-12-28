import { readFile, writeFile } from 'node:fs/promises'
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
