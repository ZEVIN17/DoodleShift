import { BLUE, RED, GREEN, GOLD, PINK, INK, type Point, type Drawing, type Stroke } from './types'

// Samples are pen paths like any other drawing. The control points are in a
// little 240-unit sketchbook, so the same ink works at avatar and poster scale.
function stroke(color: string, knots: Point[], size = 8, closed = true): Stroke {
  const points: Point[] = []
  const n = knots.length
  const at = (i: number) => knots[closed ? (i + n) % n : Math.min(n - 1, Math.max(i, 0))]
  for (let i = 0; i < n - (closed ? 0 : 1); i++) {
    const a = at(i - 1),
      b = at(i),
      c = at(i + 1),
      d = at(i + 2)
    const steps = Math.max(3, Math.ceil(Math.hypot(b[0] - c[0], b[1] - c[1]) / 4))
    for (let j = 0; j < steps; j++) {
      const t = j / steps
      points.push(
        [0, 1].map(
          k =>
            Math.round(
              (b[k] +
                0.5 *
                  t *
                  (c[k] -
                    a[k] +
                    t *
                      (2 * a[k] -
                        5 * b[k] +
                        4 * c[k] -
                        d[k] +
                        t * (-a[k] + 3 * b[k] - 3 * c[k] + d[k]))) +
                0.36 * Math.sin((points.length + 4 * k) * 0.76)) *
                10
            ) / 10
        ) as Point
      )
    }
  }
  points.push(closed ? knots[0] : knots[n - 1])
  return { color, size, points }
}
export const samples: { name: string; drawing: Drawing }[] = [
  {
    name: 'Pip',
    drawing: [
      stroke(
        BLUE,
        [
          [50, 90],
          [48, 73],
          [41, 45],
          [44, 27],
          [57, 19],
          [73, 24],
          [88, 44],
          [96, 62],
          [117, 58],
          [143, 58],
          [154, 38],
          [169, 21],
          [183, 19],
          [194, 28],
          [195, 52],
          [189, 79],
          [204, 97],
          [216, 124],
          [218, 147],
          [211, 166],
          [190, 180],
          [167, 184],
          [126, 187],
          [94, 186],
          [65, 184],
          [39, 176],
          [28, 164],
          [22, 142],
          [26, 123],
          [36, 105],
        ],
        8
      ),
    ],
  },
  {
    name: 'Ziggy',
    drawing: [
      stroke(
        RED,
        [
          [51, 116],
          [10, 83],
          [58, 87],
          [37, 42],
          [91, 67],
          [100, 12],
          [132, 61],
          [170, 20],
          [171, 70],
          [221, 52],
          [195, 100],
          [234, 115],
          [191, 140],
          [218, 174],
          [167, 164],
          [165, 206],
          [126, 176],
          [101, 217],
          [79, 172],
          [36, 191],
          [54, 152],
          [6, 148],
        ],
        7
      ),
    ],
  },
  {
    name: 'Sprout',
    drawing: [
      stroke(GREEN, [
        [36, 158],
        [50, 118],
        [77, 86],
        [117, 76],
        [143, 82],
        [175, 100],
        [202, 141],
        [205, 171],
        [192, 184],
        [155, 189],
        [124, 189],
        [85, 191],
        [50, 184],
      ]),
      stroke(
        GREEN,
        [
          [120, 78],
          [115, 51],
          [95, 28],
          [67, 25],
          [76, 44],
          [111, 53],
          [129, 48],
          [156, 23],
          [181, 20],
          [172, 46],
          [140, 56],
          [118, 56],
        ],
        6,
        false
      ),
    ],
  },
  {
    name: 'Loopy',
    drawing: [
      stroke(
        INK,
        [
          [13, 109],
          [51, 56],
          [77, 39],
          [83, 68],
          [61, 156],
          [46, 178],
          [31, 147],
          [60, 70],
          [105, 35],
          [158, 33],
          [183, 65],
          [201, 163],
          [172, 185],
          [139, 204],
          [74, 193],
          [48, 162],
          [63, 99],
          [116, 50],
          [200, 21],
          [226, 54],
          [201, 92],
          [150, 129],
          [127, 179],
          [153, 202],
          [222, 163],
        ],
        6,
        false
      ),
    ],
  },
  {
    name: 'Butter',
    drawing: [
      stroke(GOLD, [
        [90, 84],
        [79, 43],
        [86, 25],
        [103, 19],
        [121, 25],
        [131, 51],
        [131, 83],
        [157, 47],
        [176, 45],
        [186, 56],
        [181, 83],
        [173, 101],
        [192, 131],
        [186, 178],
        [150, 194],
        [96, 196],
        [62, 182],
        [48, 147],
        [53, 116],
        [62, 98],
        [46, 72],
        [48, 52],
        [63, 52],
      ]),
    ],
  },
  {
    name: 'Peep',
    drawing: [
      stroke(PINK, [
        [20, 134],
        [52, 118],
        [64, 73],
        [81, 62],
        [92, 96],
        [128, 27],
        [147, 24],
        [158, 39],
        [135, 88],
        [200, 74],
        [205, 96],
        [185, 107],
        [221, 122],
        [216, 146],
        [174, 148],
        [178, 181],
        [149, 194],
        [107, 179],
        [71, 182],
        [43, 169],
        [16, 156],
      ]),
      stroke(
        RED,
        [
          [53, 139],
          [49, 147],
        ],
        5,
        false
      ),
      stroke(
        RED,
        [
          [64, 139],
          [59, 149],
        ],
        5,
        false
      ),
    ],
  },
]
