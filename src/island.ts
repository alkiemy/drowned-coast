export const clamp = (n: number, min = 0, max = 1) => Math.min(max, Math.max(min, n))
export type Point = { x: number; z: number }
export const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z)
export const beacon = { x: -0.72, z: -1.12 }
export const bearing = (p: Point) => Math.atan2(p.z - beacon.z, p.x - beacon.x)
export const pi = Math.PI
export const tideNames = ['High Tide', 'Falling Tide', 'Half Tide', 'Ebb Tide', 'Low Tide']
export const seas = [0, -0.92, -1.82, -2.72, -3.62]
export const levels = [1.12, -0.45, -1.35, -2.25, -3.15]
export const radius = (level: number) => 6.65 + level * 1.94
export const edge = (a: number) =>
  0.39 * Math.sin(5 * a + 2) + 0.29 * Math.cos(3 * a) + 0.18 * Math.cos(9 * a + 1) + 0.14 * Math.sin(14 * a)
export function radial(x: number, z: number) {
  return Math.hypot(x, z / 0.76) - edge(Math.atan2(z / 0.76, x))
}
export type Site = Point & { level: number; high: boolean }
export const sites: Site[] = [
  [-4.12, -0.17, 0, 0],
  [-1.84, 2.97, 0, 0],
  [1.83, -1.39, 0, 1],
  [4.24, 1.42, 0, 0],
  [-6.52, 2.48, 1, 0],
  [6.22, -2.38, 1, 0],
  [-6.12, 5.7, 2, 1],
  [9.55, 1.25, 2, 0],
  [-10.38, 2.5, 3, 0],
  [8.42, -5.61, 3, 1],
  [-9.36, 6.89, 4, 0],
  [13.52, -1.58, 4, 0],
].map(([x, z, level, h]) => ({ x, z, level, high: !!h }))

// Roads are measured outwards from the door. Distance left is also the
// targeting priority and stays comparable when a new landing opens.
function road(knots: number[][]) {
  const points: (Point & { d: number })[] = []
  const blend = (a: number, b: number, c: number, d: number, t: number) =>
    b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)))
  for (let i = 0; i < knots.length - 1; i++) {
    const [a, b, c, d] = [knots[i - 1] || knots[i], knots[i], knots[i + 1], knots[i + 2] || knots[i + 1]]
    for (let j = 0; j < 20; j++) {
      const [x, z] = [0, 1].map((k) => blend(a[k], b[k], c[k], d[k], j / 20))
      const prev = points.at(-1)
      points.push({ x, z, d: prev ? prev.d + dist(prev, { x, z }) : 0 })
    }
  }
  // Intersect the grade with each water plane. The last shelf drops much
  // further than the others, so a fixed radial offset would spawn units underwater.
  const ends = seas.map((sea) => {
    const i = points.findIndex((p) => ground(p.x, p.z) <= sea)
    let lo = points[i - 1].d,
      hi = points[i].d
    for (let j = 0; j < 14; j++) {
      const d = (lo + hi) / 2,
        p = at(d)
      if (ground(p.x, p.z) > sea) lo = d
      else hi = d
    }
    return { ...at(lo), d: lo }
  })
  function at(distance: number) {
    let l = 0,
      r = points.length - 1
    while (r - l > 1) {
      const m = (l + r) >> 1
      if (points[m].d < distance) l = m
      else r = m
    }
    const a = points[l],
      b = points[r],
      t = Math.min(1, Math.max(0, (distance - a.d) / (b.d - a.d)))
    return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t }
  }
  return { points, ends, at }
}
const gate = [
  [-0.62, -0.37],
  [0.02, 0.44],
  [1.68, 0.58],
]
export const roads = [
  road([
    ...gate,
    [2.12, 1.44],
    [1.28, 2.26],
    [0.12, 2.13],
    [-1.85, 1.18],
    [-3.17, 1.4],
    [-4.37, 2.74],
    [-4.68, 4.04],
    [-5.38, 4.32],
    [-7.8, 3.64],
    [-9, 4],
    [-10.2, 5.52],
    [-12.45, 5.4],
    [-15, 6.6],
    [-17, 6],
  ]),
  road([
    ...gate,
    [3.63, -0.24],
    [5.26, -0.05],
    [6.96, -0.45],
    [7.95, -1.97],
    [9.72, -2.75],
    [11.45, -2.95],
    [12.77, -3.61],
    [15.95, -3.24],
    [18, -3],
  ]),
]
export function ground(x: number, z: number) {
  const r = radial(x, z)
  let h = levels[0]
  // Wider gradients near the road cuts make walkable ramps through the cliffs.
  const near = (x < 0 && z > 1 && z < 6.45) || (x > 2 && z < 0.65 && z > -4.6)
  const width = near ? 1.28 : 0.44
  for (let i = 0; i < levels.length; i++) {
    const t = clamp((r - radius(i) + width) / width)
    if (!t) break
    h += ((levels[i + 1] ?? -5) - levels[i]) * t
  }
  return h
}
