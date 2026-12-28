export type Point = [number, number]
/** A round felt-tip stroke in local paper units. A single point makes a dot. */
export type Stroke = { points: Point[]; color: string; size: number }
export type Drawing = Stroke[]
export type Mood =
  | 'curious'
  | 'happy'
  | 'sleep'
  | 'strain'
  | 'panic'
  | 'deadpan'
  | 'proud'
  | 'oops'
  | 'angry'
  | 'surprise'
export type Temper = 'eager' | 'dreamy' | 'grumpy' | 'nervous'
export interface Pose {
  /** Ground contact in canvas coordinates. Size is the LONGER side of the ink body. */
  x: number
  y: number
  size: number
  /** Logical time in seconds. */
  time: number
  mood?: Mood
  /** Each -1 through 1. */
  gaze?: Point
  /** In body widths per second, signed. Stride phase in cycles. */
  speed?: number
  stride?: number
  /** 0 (pure sketch) to 1 (fully alive). */
  wake?: number
  /** Signed clockwise rotation (rad), positive vertical squash fraction and vertical lift in px. */
  tilt?: number
  squash?: number
  lift?: number
  /** Both hands gripping an object centered above the head, bottom at -height. */
  carry?: number
  /** 0 to 1 waving phase for a greeting. */
  wave?: number
  /** Hide the contact shadow. */
  noShadow?: boolean
  /** Optional stage-space grip for a pencil or a page handle. */
  rightGrip?: Point
  leftGrip?: Point
}
export const INK = '#201f25'
export const BLUE = '#3455f5'
export const RED = '#ff594e'
export const GREEN = '#0b996b'
export const GOLD = '#ffb51c'
export const PINK = '#f58bba'
