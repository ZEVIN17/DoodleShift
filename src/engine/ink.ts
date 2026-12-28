import { getStroke } from 'perfect-freehand'
import type { Drawing, Stroke } from './types'

/** Origin for replaying a drawing with Actor.paint({ ...inkBounds(drawing), wake: 0 }). */
export function inkBounds(drawing: Drawing) {
  let left = Infinity,
    right = -Infinity,
    top = Infinity,
    bottom = -Infinity
  for (const { points, size } of drawing) {
    const r = size / 2
    for (const [x, y] of points) {
      left = Math.min(left, x - r)
      right = Math.max(right, x + r)
      top = Math.min(top, y - r)
      bottom = Math.max(bottom, y + r)
    }
  }
  if (left === Infinity) return { x: 0, y: 0, size: 1, width: 1, height: 1 }
  const width = right - left,
    height = bottom - top
  return { x: (left + right) / 2, y: bottom, size: Math.max(width, height, 1e-6), width, height }
}

/** Build this path lazily so computing a character and its traits also works in Node. */
function pathFor({ points, size }: Stroke) {
  const path = new Path2D()
  if (!points.length) return path
  const start = points[0]
  if (points.every(([x, y]) => Math.hypot(x - start[0], y - start[1]) < size * 0.02)) {
    path.arc(start[0], start[1], size / 2, 0, Math.PI * 2)
  } else {
    // Keep deliberately sharp corners when pointer events are far apart. Two
    // extra knots bound the smoothing radius without subdividing the whole line.
    const knots = [start]
    for (let i = 1; i < points.length; i++) {
      const [x, y] = points[i - 1],
        [u, v] = points[i]
      const dx = u - x,
        dy = v - y,
        d = Math.hypot(dx, dy)
      if (d > 1.6 * size) {
        const a = (0.62 * size) / d
        knots.push([x + dx * a, y + dy * a], [u - dx * a, v - dy * a])
      }
      knots.push(points[i])
    }
    const ring = getStroke(knots, {
      size,
      last: true,
      thinning: 0.19,
      smoothing: 0.32,
      streamline: 0.24,
    })
    if (ring.length) {
      const [x, y] = ring[ring.length - 1]
      path.moveTo((x + ring[0][0]) / 2, (y + ring[0][1]) / 2)
      for (let i = 0; i < ring.length; i++) {
        const [px, py] = ring[i],
          next = ring[(i + 1) % ring.length]
        path.quadraticCurveTo(px, py, (next[0] + px) / 2, (next[1] + py) / 2)
      }
      path.closePath()
    }
  }
  return path
}

export function paintInk(ctx: CanvasRenderingContext2D, drawing: Drawing, cache?: Path2D[]) {
  ctx.save()
  for (let i = 0; i < drawing.length; i++) {
    ctx.fillStyle = drawing[i].color
    const path = cache?.[i] ?? pathFor(drawing[i])
    if (cache) cache[i] = path
    ctx.fill(path)
  }
  ctx.restore()
}
