// Dry, deterministic foley at picture time. The score is a separate recording.
// No sample packs, machine audio, MIDI, or browser audio drivers are needed.
const rate = 48000
const { sin, exp, PI, min, max } = Math
const clamp = x => min(1, max(0, x))
const s = t => Math.round(t * rate)
const arc = u => sin(PI * clamp(u))
const fall = (u, speed) => exp(-speed * u) * clamp(12 * (1 - u))

export function mix({ duration, height, mark: m, score: edit, scenes }, score) {
  const audio = new Float32Array(s(duration) * 2)
  const vertical = height > 1080
  const map = (land, port) => (vertical ? port : land)
  let seed = 20131
  function noise() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 2147483648 - 1
  }

  if (score) {
    const music = new Float32Array(score.buffer, score.byteOffset, score.byteLength / 4)
    let start = 0
    for (const [a, b] of edit) {
      const n = s(b - a)
      if ((start + n) * 2 > audio.length || s(b) * 2 > music.length)
        throw Error('Score is shorter than the edit')
      for (let i = 0; i < n; i++) {
        const time = (start + i) / rate
        const silence = clamp((time - m.wait + 0.043) / 0.13) * clamp((m.bell + 0.12 - time) / 0.17)
        const smooth = clamp(min(i, n - 1 - i) / s(0.012))
        const gain = (1 - 0.75 * silence) * smooth * 2.19
        for (let ch = 0; ch < 2; ch++) audio[(start + i) * 2 + ch] = music[(s(a) + i) * 2 + ch] * gain
      }
      start += n
    }
    if (start !== s(duration)) throw Error('Score edit does not fill picture')
  }

  // A very short ramp on every event prevents a sample discontinuity when
  // cutting even the tiniest click. Panning follows the glove and the basket.
  function layer(start, length, volume, pan, source) {
    const first = s(start),
      n = s(length)
    for (let i = 0; i < n; i++) {
      const at = first + i
      if (at < 0 || at >= audio.length / 2) continue
      const a = 0.8 * source(i / n, i / rate) * volume * clamp(min(i, n - 1 - i) / s(0.0018))
      audio[2 * at] += a * Math.sqrt(1 - pan)
      audio[2 * at + 1] += a * Math.sqrt(1 + pan)
    }
  }

  // Friction from paper, air and felt. Two one-pole filters reject rumble
  // and the very top of the noise. Change bandwidth for each material.
  function brush(start, length, level, pan, width, env) {
    let lo = 0,
      hi = 0
    layer(start, length, level, pan, (u, t) => {
      const x = noise()
      hi += (x - hi) * width
      lo += (hi - lo) * 0.041
      return (hi - lo) * env(u, t)
    })
  }
  function swipe(at, duration, pan = 0, level = 0.34) {
    brush(at - duration * 0.56, duration, level, pan, 0.15, u => arc(u) ** 3)
    brush(at - duration * 0.41, duration * 0.69, level * 0.19, pan, 0.49, u => arc(u) ** 4)
  }
  function squeak(at, duration, pan, level = 0.23, base = 330) {
    let v = 0
    layer(at, duration, level, pan, u => {
      v += ((2 * PI) / rate) * base * (0.71 + 1.84 * u ** 0.66 + 0.087 * sin(u * 9))
      return sin(v + 0.2 * sin(1.99 * v)) * fall(u, 3.9)
    })
  }
  function knock(at, level = 0.39, pan = 0, hz = 130) {
    let v = 0
    layer(at, 0.181, level, pan, u => {
      v += ((2 * PI * hz) / rate) * (0.72 + 2.2 * exp(-u * 14))
      return (sin(v) + 0.23 * sin(2.49 * v)) * fall(u, 8.7)
    })
    brush(at, 0.084, level * 0.97, pan, 0.56, u => fall(u, 8))
    brush(at + 0.012, 0.108, level * 0.21, pan, 0.37, u => fall(u, 7))
  }
  function click(at, level = 1, pan = -0.12) {
    knock(at, 0.217 * level, pan, 801)
    brush(at, 0.039, 0.33 * level, pan, 0.875, u => fall(u, 9))
    knock(at + 0.061, 0.107 * level, pan, 1278)
  }
  function rubber(at, level = 0.33, pan = 0) {
    knock(at, level * 0.56, pan)
    squeak(at + 0.004, 0.135, pan, level, 253)
    squeak(at + 0.055, 0.071, pan, level * 0.29, 544)
  }
  function cart(at) {
    knock(at, 0.3, 0.43)
    const strike = (u, t) =>
      (sin(t * 9113) + 0.33 * sin(t * 17867) + 0.17 * sin(t * 27241)) * fall(u, 5.4)
    layer(at + 0.013, 0.5, 0.142, 0.38, strike)
    brush(at + 0.009, 0.203, 0.24, 0.36, 0.48, u => fall(u, 7))
    for (let i = 1; i < 5; i++) knock(at + i * 0.056, 0.11 / i ** 0.72, 0.41, 900 + noise() * 136)
  }

  brush(0.021, m.ink, 0.128, -0.09, 0.419, (u, t) => {
    const drag = 0.65 + 0.24 * sin(56 * u) + 0.21 * sin(24 * u) + 0.08 * sin(142 * t)
    return drag * clamp(arc(u) ** 0.48 * 1.38)
  })
  swipe(m.ink + 0.05, 0.23, 0.22, 0.17)
  squeak(m.ink - 0.149, 0.121, -0.21, 0.21)
  click(m.wake, 0.97, 0.1)
  rubber(m.wake + map(0.187, 0.107), 0.33, -0.02)
  rubber(m.wake + map(0.293, 0.149), 0.253, 0.07)
  knock(m.wake + map(0.714, 0.271), 0.21, 0, 186)
  const greet = m.shop - m.hello
  squeak(m.hello + 0.069, greet * 0.19, 0, 0.213, 248)
  knock(m.hello + greet * 0.38, 0.41)
  rubber(m.hello + greet * 0.435, 0.24, 0.14)
  if (m.cart) {
    swipe(m.cart, 0.19, 0.16, 0.26)
    click(m.click, 1.25, -0.41)
    swipe((m.click + m.catch) * 0.5, map(0.446, 0.212), -0.29, 0.2)
    knock(m.catch, 0.53, -0.25, 104)
    brush(m.catch + 0.007, 0.15, 0.39, -0.27, 0.253, u => fall(u, 4))
    squeak(m.catch + map(0.22, 0.082), map(0.31, 0.14), -0.22, 0.197, 157)
    const steps = [0.23, 0.57, 0.89]
    steps.forEach((u, n) => {
      const time = m.walk + u * (m.throw - m.walk)
      const pan = -0.32 + u * 0.48
      knock(time, 0.21, pan, n % 2 === 0 ? 102 : 127)
      brush(time - 0.028, 0.097, 0.139, pan, 0.36, u => arc(u))
    })
    swipe(m.throw + 0.09, map(0.42, 0.223), 0.28)
    squeak(m.throw, map(0.34, 0.18), 0.27, 0.127, 279)
    cart(m.goal)
  }
  if (scenes.some(scene => scene.id === 'focus')) {
    swipe(m.desk, 0.241, -0.11, 0.28)
    rubber(m.desk + 0.175, 0.205, -0.2)
    knock(m.desk + 0.56, 0.29, -0.16, 136)
    click(m.focus, 1.23, 0.21)
    swipe(m.window + 0.011, 0.22, 0.045)
    rubber(m.window + 0.094, 0.229, 0.17)
    click(m.start, 1.32, 0.18)
    knock(m.start + 0.108, 0.21, 0.15, 161)
    click(m.close, 1.28, -0.1)
    swipe(m.close + 0.23, 0.391, -0.18, 0.24)
    rubber(m.stays + 0.055, 0.172, -0.06)
    swipe(m.type, 0.258, -0.16, 0.307)

    // Typing occupies the left side of the desk, drawing the right.
    const taps = vertical ? 11 : 7
    for (let n = 0; n < (m.snoop - m.type) * taps; n++) {
      const t = m.type + (n + 0.45) / taps
      const p = vertical ? (n % 2 ? 0.091 : -0.113) : n % 2 ? -0.23 : -0.46
      knock(t, 0.078 + 0.019 * noise(), p, 162 + 69 * noise())
      brush(t, 0.049, 0.141, p, 0.64, u => fall(u, 4))
      knock(t + 0.041, 0.053, p, 566 + 62 * noise())
    }
    function write(t, length, pan, level) {
      brush(t, length, level, pan, 0.443, (u, t) => {
        const scratch = 0.41 + 0.32 * sin(52 * t) + 0.19 * sin(23 * t) + 0.11 * sin(263 * t)
        return scratch * clamp(arc(u) ** 0.51 * 1.47)
      })
    }
    write(m.start + 0.24, (m.close - m.start) * 0.38, 0.27, 0.083)
    write(m.stays + 0.19, (m.type - m.stays) * 0.61, 0.316, 0.102)
    write(m.type + 0.11, (m.snoop - m.type) * 0.81, 0.31, 0.105)
    swipe(m.snoop, 0.221, 0, 0.287)
    const durationDraw = m.wait - m.snoop
    write(m.snoop + 0.064, 0.51 * durationDraw, 0.17, 0.246)
    write(m.snoop + 0.614 * durationDraw, 0.279 * durationDraw, 0.12, 0.213)
    for (let i = 0; i < m.bell - m.wait; i++) {
      const t = m.wait + i
      knock(t, 0.21, 0, 861 - i * 153)
      knock(t + 0.053, 0.078, 0.03, 436 + i * 62)
      write(t + 0.11, 0.44, 0.137, 0.179)
    }
    // Two bell partials plus an aperiodic impact. No melodic cue.
    knock(m.bell, 0.171, 0.065, 712)
    layer(
      m.bell,
      0.825,
      0.152,
      0.05,
      (u, t) =>
        (sin(2 * PI * t * 1324) + 0.299 * sin(2 * PI * t * 3341) + 0.121 * sin(2 * PI * t * 6219)) *
        fall(u, 5.1)
    )
    swipe((m.flip + m.reveal) / 2, vertical ? 0.307 : 0.451, 0.18, 0.329)
    knock(m.reveal, 0.331, 0.15, 103)
    brush(m.reveal, 0.116, 0.313, 0.13, 0.35, u => fall(u, 6))
    rubber(m.me + 0.023, 0.19)
    squeak(m.joke + 0.018, 0.219, -0.021, 0.134, 143)
    rubber(m.camera + 0.021, 0.126)
    if (!vertical) {
      click(m.save, 1.17, 0.21)
      swipe(m.save + 0.14, 0.286, -0.237, 0.249)
      knock(m.save + 0.259, 0.232, -0.21, 158)
    }
  }
  for (const { start, id, long, len } of scenes) {
    if (id === 'cart' || id === 'focus') continue
    swipe(start, 0.31, -0.24, 0.22)
    if (id === 'fish') {
      for (let i = 0; i < 3; i++) {
        const at = start + (long ? 2.25 : 1.85) + i * (long ? 0.81 : 0.58)
        for (let j = 0; j < 3; j++) knock(at + 0.1 + j * 0.13, 0.12, -0.22, 275 + noise() * 120)
      }
      for (const when of [long ? 5.27 : 4.12]) {
        const f = start + when
        click(f, 1.1, -0.14)
        swipe(f + 0.55, 0.38, 0.25)
        const splash = (t, vol) => {
          brush(t, 0.32, vol, 0.29, 0.51, u => fall(u, 5))
          for (let i = 0; i < 7; i++)
            knock(t + i * 0.023, vol * 0.17, 0.25 + 0.21 * noise(), 310 + noise() * 610)
        }
        splash(f + 0.91, 0.25)
        splash(f + 2.78, 0.33)
        rubber(f + 3.25, 0.3, 0.07)
      }
      const bowl = start + (long ? 10.83 : 8.92)
      const slurp = long ? 3.17 : 2.08
      swipe(bowl, 0.34, 0.13, 0.18)
      knock(bowl + slurp * 0.17, 0.32, 0, 750)
      knock(bowl + slurp * 0.17 + 0.044, 0.19, 0.05, 1327)
      brush(
        bowl + slurp * 0.61,
        slurp * 0.31,
        0.23,
        0.16,
        0.29,
        u => arc(u) * (0.78 + 0.17 * sin(32 * u))
      )
      rubber(bowl + slurp * 0.92, 0.16, 0.09)
    }
    if (id === 'show') {
      click(start + 0.69)
      for (const when of [0.69, 6.22]) {
        const f = start + when
        squeak(f + 1, 0.17, 0.19)
        swipe(f + 1.94, 0.46, 0.16, 0.27)
        knock(f + 2.57, 0.27, 0.25)
        rubber(f + 3.27, 0.14, -0.04)
        brush(f + 3.6, 0.64, 0.14, -0.14, 0.14, u => arc(u))
      }
      click(start + 4.21)
      click(start + 6)
      swipe(start + 6, 0.46, 0.08)
      if (long) click(start + 12.05)
    }
    if (id === 'pack') {
      click(start + len * 0.18)
      brush(start + len * 0.32, len * 0.4, 0.13, 0.18, 0.23, u => arc(u))
      knock(start + len * 0.77, 0.34, 0.22)
      rubber(start + len * 0.79, 0.25, 0.14)
    }
    if (id === 'night') {
      const f = start + (long ? 2.11 : 0.47)
      click(f)
      swipe(f + 0.33, 0.6, 0.18, 0.2)
      const land = f + (long ? 3.56 : 1.85)
      rubber(land, 0.27, 0.21)
      if (!long) click(start + 2.41)
    }
  }
  swipe(m.title, 0.4)
  for (let i = 0; i < 8; i++) knock(m.title + 0.043 * i, 0.13, -0.28 + 0.082 * i, 345 + noise() * 42)
  squeak(m.tag - 0.12, 0.16, 0.03, 0.105)
  rubber(m.tag + 0.076, 0.128, 0.02)
  for (let i = 0; i < 3; i++)
    knock(m.last - 0.135 + 0.122 * i, 0.232, i === 1 ? -0.29 : i === 2 ? 0.29 : 0, 128)
  const gain = score ? 1.39 : 1.88
  for (let i = 0; i < audio.length; i++) audio[i] = 0.868 * Math.tanh((gain * audio[i]) / 0.868)
  return Buffer.from(audio.buffer)
}
