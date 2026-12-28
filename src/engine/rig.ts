import type { Drawing, Point } from './types'
import { inkBounds } from './ink'

const res = 144,
  pad = 4,
  n = res + pad * 2
const pixel = (i: number) => (i + 0.5 - n / 2) / res

/**
 * Build a small occupancy map from the centerlines. No canvas readback, no dependence
 * on DPI. The extra fringe seals gaps smaller than a pen wobble. The map only decides
 * where white paper can remain and where to attach features. Ink uses the original paths.
 */
function raster(drawing: Drawing, b: ReturnType<typeof inkBounds>) {
  const map = new Uint8Array(n * n)
  const scale = res / b.size
  const stamped = new Uint8Array(map.length)
  for (const { points, size } of drawing) {
    const radius = (size * scale) / 2 + 0.92
    let prevX = 0,
      prevY = 0
    for (let i = 0; i < points.length; i++) {
      const x = (points[i][0] - b.x) * scale + n / 2
      const y = (points[i][1] - b.y + b.height / 2) * scale + n / 2
      const dx = x - prevX,
        dy = y - prevY
      const count = i ? Math.max(1, Math.ceil(Math.hypot(dx, dy) / Math.max(0.8, radius / 2))) : 1
      for (let j = 0; j < count; j++) {
        const cx = x - (dx * j) / count,
          cy = y - (dy * j) / count
        // Tiny repeated taps can each cover the whole normalized drawing.
        // Revisit a cell only if the new pen would increase its coverage.
        const cell = Math.floor(cy) * n + Math.floor(cx)
        if (stamped[cell] >= radius) continue
        stamped[cell] = Math.ceil(radius)
        const bottom = Math.floor(cy + radius)
        for (let row = Math.floor(cy - radius); row <= bottom; row++) {
          const span = radius * radius - (row + 0.5 - cy) ** 2
          if (span <= 0) continue
          const d = Math.sqrt(span)
          map.fill(1, n * row + Math.round(cx - d), n * row + Math.round(cx + d))
        }
      }
      prevX = x
      prevY = y
    }
  }

  // Exterior flood fill. 2 = exterior, 1 = pen, 0 = enclosed paper.
  const queue = new Uint16Array(map.length)
  let head = 0,
    tail = 0
  function visit(i: number) {
    if (map[i] === 0) {
      map[i] = 2
      queue[tail++] = i
    }
  }
  visit(0)
  while (head < tail) {
    const i = queue[head++]
    visit(i - 1)
    visit(i + 1)
    visit(i - n)
    visit(i + n)
  }
  return map
}

// Avoid planting a foot on a detached fleck of ink. When there is no main
// island, every part can still participate in the pose.
function mainIsland(map: Uint8Array) {
  const labels = new Uint16Array(map.length)
  const queue = new Uint16Array(map.length)
  let total = 0,
    biggest = 0,
    main = 0,
    id = 0
  for (let i = 0; i < map.length; i++) {
    if (map[i] === 2 || labels[i]) continue
    let head = 0,
      tail = 0
    id++
    function visit(p: number) {
      if (map[p] !== 2 && !labels[p]) {
        labels[p] = id
        queue[tail++] = p
      }
    }
    visit(i)
    while (head < tail) {
      const p = queue[head++]
      visit(p - 1)
      visit(p + 1)
      visit(p - n)
      visit(p + n)
    }
    total += tail
    if (tail > biggest) {
      biggest = tail
      main = id
    }
  }
  if (id > 1 && biggest > total * 0.65) {
    for (let i = 0; i < map.length; i++) if (labels[i] !== main) map[i] = 2
    return false
  }
  return id > 1
}

// Two compact marks inside a closed contour often indicate eyes. Use that
// placement when unambiguous. If a mouth was drawn too, keep the original grin.
function features(drawing: Drawing, b: ReturnType<typeof inkBounds>, map: Uint8Array) {
  if (drawing.length < 3 || drawing.length > 32) return
  const inside = (x: number, y: number) =>
    map[Math.floor(y * res + n / 2) * n + Math.floor(x * res + n / 2)] === 0
  const parts = drawing.map(stroke => {
    const box = inkBounds([stroke])
    return {
      x: (box.x - b.x) / b.size,
      y: (box.y - box.height / 2 - b.y + b.height / 2) / b.size,
      w: box.width / b.size,
      h: box.height / b.size,
    }
  })
  const eyes = parts.filter(({ x, y, w, h }) => {
    if (y < -0.218 || y > 0.086 || w > 0.29 || h > 0.29 || w > 2 * h || h > 2 * w) return false
    return (
      inside(x + Math.sign(x) * (w / 2 + 0.023), y) &&
      inside(x, y - h / 2 - 0.023) &&
      inside(x, y + h / 2 + 0.023)
    )
  })
  if (eyes.length < 2 || eyes.length > 3) return
  eyes.sort((a, b) => a.x - b.x)
  const l = eyes[0],
    r = eyes[eyes.length - 1]
  // A short V-shaped mouth may itself be a candidate for an eye.
  if (
    eyes.length === 3 &&
    (eyes[1].y <= Math.max(l.y, r.y) + 0.043 || Math.abs(eyes[1].x - (l.x + r.x) / 2) > 0.11)
  )
    return
  const x = (l.x + r.x) / 2,
    y = (l.y + r.y) / 2,
    dx = r.x - l.x,
    dy = r.y - l.y
  if (Math.abs(x) > 0.17 || dx < 0.156 || dx > 0.45 || Math.abs(dy) > 0.08) return
  const mouth = parts.some(
    part =>
      part !== l &&
      part !== r &&
      part.w < 0.6 &&
      part.h < 0.3 &&
      Math.abs(part.x - x) < 0.11 &&
      part.y > y + 0.043 &&
      part.y < y + 0.385 &&
      part.w > 0.05
  )
  return { x, y, spacing: Math.hypot(dx, dy), angle: Math.atan2(dy, dx), mouth }
}

export function rig(drawing: Drawing, b: ReturnType<typeof inkBounds>) {
  const map = raster(drawing, b)
  const h = b.height / b.size,
    w = b.width / b.size
  const spots = new Float32Array(map.length)
  const paper = new Uint8Array(map.length)

  // Distance to the pen, measured in two passes. Favor a little more horizontal room
  // for a pair of eyes, but don't let a distant empty ear steal the face.
  for (let y = 1; y < n - 1; y++) {
    for (let x = 1; x < n - 1; x++) {
      const i = y * n + x
      if (!map[i]) spots[i] = Math.min(spots[i - 1] + 0.8, spots[i - n] + 1)
      const fringe =
        !map[i - 1] ||
        !map[i + 1] ||
        !map[i - n] ||
        !map[i + n] ||
        !map[i - n - 1] ||
        !map[i - n + 1] ||
        !map[i + n - 1] ||
        !map[i + n + 1]
      const thick =
        (!map[i - 2] && map[i + 1] === 1) ||
        (!map[i + 2] && map[i - 1] === 1) ||
        (!map[i - 2 * n] && map[i + n] === 1) ||
        (!map[i + 2 * n] && map[i - n] === 1)
      if (!map[i] || (map[i] === 1 && (fringe || thick))) paper[i] = 1
    }
  }
  let space = 0,
    maxScore = 0
  let face: Point = [0, -0.055 * h]
  for (let i = map.length - n - 1; i >= n; i--) {
    if (!spots[i]) continue
    spots[i] = Math.min(spots[i], spots[i + 1] + 0.8, spots[i + n] + 1)
    const x = pixel(i % n),
      y = pixel(Math.floor(i / n))
    const score = Math.min(0.2, spots[i] / res) - 0.46 * Math.hypot(x, y + 0.055 * h)
    if (score > maxScore) {
      maxScore = score
      space = spots[i] / res
      face = [x, y]
    }
  }

  const marks = features(drawing, b, map)
  const scattered = drawing.length > 1 && mainIsland(map)

  // Attach rubber limbs to actual ink instead of to the corners of a bounding box.
  function nearest(tx: number, ty: number): Point {
    let best = Infinity,
      point: Point = [0, 0]
    for (let i = 0; i < map.length; i++) {
      if (map[i] === 2) continue
      const x = pixel(i % n),
        y = pixel(Math.floor(i / n))
      const d = (x - tx) ** 2 + (y - ty) ** 2
      if (d < best) {
        best = d
        point = [x, y]
      }
    }
    return point
  }
  if (!space) face = nearest(0, -0.045 * h)
  const sides = [-1, 1].map(sign => ({
    sign,
    shoulder: nearest(sign * 0.46 * w, 0.075 * h),
    hip: nearest(sign * 0.145 * w, 0.465 * h),
  }))
  const bridges: Point[] = []
  if (marks) {
    face = [marks.x, marks.y]
  } else if ((scattered || Math.hypot(...face) > 0.25) && !space && drawing.length > 1) {
    // A few isolated dots can leave the center empty. Let the eyes hang between
    // them on thin strands instead of detaching from the rest of the creature.
    face = [0, 0]
    for (const stroke of drawing.slice(0, 12)) {
      const point = stroke.points[0]
      if (point) bridges.push([(point[0] - b.x) / b.size, (point[1] - b.y + b.height / 2) / b.size])
    }
    for (const side of sides) {
      for (const p of [side.shoulder, side.hip, nearest(0, side.sign * 0.5 * h)]) {
        if (bridges.every(([x, y]) => Math.hypot(p[0] - x, p[1] - y) > 0.07)) bridges.push(p)
      }
      if (Math.abs(side.shoulder[1]) > 0.31) side.shoulder = [side.sign * 0.076, 0.018]
      side.hip = [side.sign * 0.064, 0.025]
    }
  }
  const faceScale = marks ? Math.min(1.18, marks.spacing / 0.204) : 0.86 + Math.min(0.23, space * 1.16)
  return { face, faceScale, sides, paper: paper.includes(1) ? paper : null, marks, bridges }
}

// Trace the white silhouette once. A single winding path also avoids hairline
// seams between scanlines when the character rotates or fills a whole frame.
export function cutout(paper: Uint8Array) {
  const path = new Path2D()
  const edges = new Uint8Array(paper.length)
  const steps = [1, n, -1, -n]
  for (let i = 0; i < paper.length; i++) {
    if (!paper[i]) continue
    if (!paper[i - n]) edges[i] |= 1
    if (!paper[i + 1]) edges[i + 1] |= 2
    if (!paper[i + n]) edges[i + n + 1] |= 4
    if (!paper[i - 1]) edges[i + n] |= 8
  }
  const x = (i: number) => ((i % n) - n / 2) / res
  const y = (i: number) => (Math.floor(i / n) - n / 2) / res
  for (let i = 0; i < edges.length; i++) {
    while (edges[i]) {
      let p = i,
        last = -1
      path.moveTo(x(i), y(i))
      do {
        const direction = 31 - Math.clz32(edges[p])
        edges[p] ^= 1 << direction
        if (direction !== last && last >= 0) path.lineTo(x(p), y(p))
        last = direction
        p += steps[direction]
      } while (p !== i)
      path.closePath()
    }
  }
  return path
}
