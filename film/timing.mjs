// Picture seconds. Each story reserves the first four seconds for the pencil
// and the last five for a common, readable address.
export const url = 'https://github.com/ZEVIN17/DoodleShift'
export const title = {
  en: 'I drew a coworker. Look what we did.',
  zh: '我画了个搭子，看看我俩干了啥。',
}
export const jobs = {
  focus: ['Focus buddy', '专注搭子'],
  fish: ['Decision pond', '钓答案'],
  show: ['Pocket stage', '口袋片场'],
  cart: ['Cart courier', '购物车搬运工'],
  pack: ['Photo packer', '照片打包员'],
  night: ['Night flight', '点灯飞行员'],
}
export const taglines = {
  trailer: ['One doodle. Instant buddy!', '随手涂鸦，搭子来啦！'],
  short: ['Pens up. Clock in!', '笔尖一动，搭子开工！'],
  focus: ['I drew Pip. Pip drew me!', '我画搭子，搭子画我！'],
  fish: ['Can’t pick? Cast a line!', '今天吃啥？一钓就知道！'],
  show: ['I direct. My doodle stars!', '我当导演，涂鸦主演！'],
}

const stories = {
  feature: [
    ['focus', 15],
    ['fish', 11],
    ['show', 12],
    ['cart', 3],
    ['pack', 3],
    ['night', 3],
  ],
  focus: [
    ['focus', 14],
    ['cart', 7],
  ],
  fish: [
    ['fish', 14],
    ['night', 7],
  ],
  show: [
    ['show', 14],
    ['pack', 7],
  ],
}

// Each cut shares the product animation, with a different edit for the
// second catch, the casting change and the short montage.
function lines(id, long, tall) {
  switch (id) {
    case 'focus':
      return [
        [0, 'I picked Focus buddy.', '我选了「专注搭子」。'],
        [1.15, 'Thirty seconds. Go!', '先试三十秒！'],
        [2.76, 'I closed the studio.', '我把画室关了。'],
        [4, 'Pip stayed.', '它还在。'],
        [5.15, '[Typing] I got to work.', '［敲键盘］我在赶稿。'],
        [6.65, '[Scribbling] What’s it drawing?', '［沙沙声］它在画什么？'],
        [8.15, '[Tick, tick…]', '［滴答，滴答……］'],
        [10.15, '[Ding! The paper flips.]', '［叮！纸翻过来了］'],
        [
          11.06,
          tall ? 'It drew me?!' : 'It drew me? I’m toast?!',
          tall ? '它画的是我？！' : '它画的是我？我是片吐司？！',
        ],
        [long ? 12.68 : 13.26, 'No camera. Just a guess.', '没开摄像头。它猜的。'],
      ]
    case 'fish':
      return [
        [0, 'What’s for lunch?', '中午吃什么呢'],
        [long ? 2.25 : 1.85, 'I made a menu.', '我写了份菜单'],
        [long ? 4.93 : 3.85, 'I let Pip fish for it.', '我让它来钓'],
        [long ? 10.23 : 8.3, 'Okay, that’s my lunch!', '好，今天就吃这个'],
      ]
    case 'show':
      return [
        [0, long ? 'I’m directing!' : 'My turn to direct.', long ? '今天我当导演！' : '这回换我导演。'],
        [1.64, 'I drag. Pip jumps.', '我一拖，它就飞。'],
        [4.14, 'I said “nap.”', '我喊了声「装睡」。'],
        [6, 'I switched actors.', '我换了个演员。'],
        [7.85, 'Same jump…', '一样的起跳……'],
        [9.97, 'Same nap!', '连睡姿都一样！'],
        ...(long ? [[11.9, 'My friend’s turn!', '发给朋友接着演！']] : []),
      ]
    case 'cart':
      return long
        ? [
            [0, 'Now I want toast.', '我也想吃吐司了。'],
            [2.42, 'Can you carry it?', '这你扛得动吗？'],
            [5.4, '[Clink] Nailed it!', '［叮当］还真送到了！'],
          ]
        : [[0, 'I ordered toast.', '我点了片吐司。']]
    case 'pack':
      return long
        ? [
            [0, 'One last photo.', '我还拍了张剧照。'],
            [2.15, 'Too big to send…', '照片太大了……'],
            [4.85, 'Pip shrank it!', '它帮我压小了！'],
          ]
        : [[0, 'I packed a photo.', '我让它打包照片。']]
    case 'night':
      return long
        ? [
            [0, 'My turn to choose.', '晚上换我选。'],
            [1.9, 'I drew the route.', '我画好航线。'],
            [4.97, 'Pip lit the town!', '它点亮了整座城！'],
          ]
        : [[0, 'What else can we do?', '还有什么新工作？']]
    default:
      throw Error(id)
  }
}

function movie(topic, tall, lang) {
  const main = topic === 'feature'
  const tagline = taglines[main ? (tall ? 'short' : 'trailer') : topic]
  const duration = main ? 56 : 30
  const mark = {
    sketch: 0,
    ink: 1.32,
    wake: 2,
    hello: 2.85,
    shop: 4,
    desk: 4,
    focus: 4.93,
    window: 5.1,
    start: 6.27,
    close: 7.34,
    stays: 8,
    type: 9.15,
    snoop: 10.65,
    wait: 12.15,
    bell: 14.15,
    flip: 14.34,
    reveal: 14.92,
    me: 15.06,
    joke: 16.14,
    camera: main ? 17.26 : 16.68,
    save: 17.87,
    title: duration - 5,
    tag: duration - 4.51,
    last: duration - 2.79,
  }
  let time = 4
  const scenes = stories[topic].map(([id, len]) => {
    const scene = { id, len, start: time, end: time + len, long: !main, lines: lines(id, !main, tall) }
    time += len
    if (id === 'cart') {
      const at = p => scene.start + p * len
      Object.assign(mark, {
        cart: scene.start,
        click: at(0.19),
        catch: at(0.34),
        walk: at(0.42),
        throw: at(0.68),
        goal: at(0.82),
      })
    }
    return scene
  })
  if (time !== mark.title) throw Error(topic + ' timing')
  const cues = [
    [
      0,
      1.96,
      tall ? 'I drew this little guy.' : 'I drew a coworker.',
      tall ? '这只小家伙，我画的。' : '我画了个搭子。',
    ],
    [2, 3.94, '[Click] Hi, Pip!', '［咔嗒］嗨，Pip！'],
  ]
  for (const { id, lines, start, end } of scenes) {
    for (const [i, [at, en, zh]] of lines.entries()) {
      const stop = (lines[i + 1] ? start + lines[i + 1][0] : end) - 0.04
      const label = i === 0 && id !== 'focus' && id !== 'fish'
      cues.push([
        start + at,
        stop,
        label ? jobs[id][0] + ' · ' + en : en,
        label ? jobs[id][1] + ' · ' + zh : zh,
      ])
    }
  }
  cues.push([mark.title, duration - 0.05, tagline[0] + '\n' + url, tagline[1] + '\n' + url])
  return {
    width: tall ? 1080 : 1920,
    height: tall ? 1920 : 1080,
    fps: 30,
    duration,
    lang,
    topic,
    kind: 'movie',
    mark,
    scenes,
    tagline: tagline[Number(lang === 'zh')],
    name: main ? title[lang] : 'DoodleShift · ' + jobs[topic][Number(lang === 'zh')],
    score: main
      ? [
          [0, 24],
          [4, 36],
        ]
      : [
          [0, 18],
          [24, 36],
        ],
    upperCues: tall ? [] : cues.flatMap(([at], i) => (at < 4 || at >= mark.title ? [i] : [])),
    cues,
  }
}
export const cuts = {}
for (const lang of ['en', 'zh']) {
  const suffix = lang === 'zh' ? '-zh' : ''
  const spec = movie('feature', false, lang)
  cuts['trailer' + suffix] = spec
  cuts['poster' + suffix] = { ...spec, kind: 'poster', duration: 1, fps: 1 }
}
export const strips = Object.fromEntries(
  ['trio', 'trio-zh'].map(name => [
    name,
    {
      lang: name.endsWith('-zh') ? 'zh' : 'en',
      width: 900,
      height: 300,
      fps: 12,
      duration: 6,
      kind: 'gif',
    },
  ])
)
export const movies = Object.keys(cuts).filter(key => cuts[key].kind === 'movie')

export function cuesFor(cut, format) {
  let last = 0
  const stamp = time => {
    const str = new Date(Math.round(time * 1000)).toISOString().slice(11, 23)
    return format === 'srt' ? str.replace('.', ',') : str
  }
  const cues = cut.cues.map(([a, b, en, zh], i) => {
    const text = cut.lang === 'zh' ? zh : en
    if (a < last || a < 0 || b <= a || b > cut.duration || !text || text.includes('-->'))
      throw Error('Invalid subtitle ' + (i + 1))
    last = b
    const above = format === 'vtt' && cut.upperCues.includes(i)
    const positions = above ? ' line:0%' : ''
    const lines = above ? text.replace('\n', ' · ') : text
    const number = format === 'srt' ? i + 1 + '\n' : ''
    return number + stamp(a) + ' --> ' + stamp(b) + positions + '\n' + lines + '\n\n'
  })
  return (format === 'vtt' ? 'WEBVTT\n\n' : '') + cues.join('').trimEnd() + '\n'
}
