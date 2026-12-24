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
// Generate the chart, rewards and scenery with separate streams. Adding a tree
// must never change tomorrow's relics or the positions of the foundations.
export function randomStream(seed: number) {
  let state = seed >>> 0
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 4294967296
  }
}
export const newSeed = () => 100000 + Math.floor(Math.random() * 900000)
export type Site = Point & { level: number; high: boolean }
export type Terrain = (x: number, z: number) => number
export const landmarks = ['wreck', 'wall', 'treasure', 'ruins', 'shrine'] as const
export type Landmark = (typeof landmarks)[number]
export type Discovery = Point & { kind: Landmark; level: number }
export type Island = ReturnType<typeof createIsland>

// Each pair of roads shares the first two segments. The summit determines
// which bends a single tower can cover. The two outer approaches vary separately.
export const summits = [
  {
    gate: [
      [0.02, 0.44],
      [1.68, 0.58],
    ],
    main: [
      [2.12, 1.44],
      [1.28, 2.26],
      [0.12, 2.13],
      [-1.85, 1.18],
      [-3.17, 1.4],
      [-4.37, 2.74],
    ],
    side: [
      [3.63, -0.24],
      [5.18, -0.05],
    ],
    pads: [
      [-4.2, -0.1],
      [-1.8, 3.07],
      [1.83, -1.39],
      [4.24, 1.51],
    ],
  },
  {
    gate: [
      [0.13, 0.52],
      [-0.33, 1.35],
    ],
    main: [
      [-1.5, 2.7],
      [-3.25, 2.48],
      [-3.56, 1.12],
      [-4.98, 0.51],
    ],
    side: [
      [1.42, 1.65],
      [2.12, 0.15],
      [3.35, -0.38],
      [4.25, 0.51],
      [4.84, 1.77],
    ],
    pads: [
      [-4.61, 2.38],
      [-1.94, 0.78],
      [1.51, -1.55],
      [3.06, 2.05],
    ],
  },
  {
    gate: [
      [0.26, 0.49],
      [1.4, 0.76],
    ],
    main: [
      [1.51, 1.98],
      [0.35, 2.87],
      [-1.08, 2.65],
      [-2.15, 0.95],
      [-3.5, 0.53],
      [-4.68, 1.6],
    ],
    side: [
      [2.68, 1.41],
      [4.08, 1.08],
      [4.89, -0.67],
    ],
    pads: [
      [-3.45, 2.37],
      [-0.41, 1.18],
      [1.81, -1.46],
      [3.94, -1.32],
    ],
  },
]
export const names = [
  ['Pinewatch', 'Gullhaven', 'Kelp Sound'],
  ['Ember Cay', 'Redleaf Point', 'Amber Bay'],
  ['Frostholm', 'Winter Reach', 'Glacier Isle'],
]

export function createIsland(seed: number) {
  const random = randomStream(seed)
  // Reject a layout if a bend leaves no usable platform on a shelf.
  for (let i = 0; i < 32; i++) {
    const layout = chart(random)
    if (layout) return { seed, ...layout }
  }
  // The known-good chart also bounds generation time for pathological seeds.
  return { seed, ...chart(randomStream(123456))! }
}

function chart(random: () => number) {
  const pick = (n: number) => Math.floor(random() * n)
  const biome = pick(3)
  const shape = pick(summits.length)
  const summit = summits[shape]
  const flip = random() < 0.5 ? 1 : -1
  const phases = Array.from({ length: 4 }, () => random() * 2 * pi)
  // The jetty is anchored in the same small inlet on every island.
  const edge = (a: number) => {
    const coast =
      0.65 * Math.sin(3 * a + phases[0]) +
      0.45 * Math.sin(5 * a + phases[1]) +
      0.23 * Math.cos(8 * a + phases[2]) +
      0.11 * Math.sin(14 * a + phases[3])
    return coast * clamp((Math.abs(a - 1.32) - 0.1) * 3.4)
  }
  const ground = (x: number, z: number) => {
    const r = Math.hypot(x, z / 0.76) - edge(Math.atan2(z / 0.76, x))
    let h = levels[0]
    const width = 0.54 + 0.49 * clamp(Math.abs(x) - 2)
    for (let i = 0; i < levels.length; i++) {
      const t = clamp((r - radius(i) + width) / width)
      if (!t) break
      h += ((levels[i + 1] ?? -5) - levels[i]) * t
    }
    return h
  }
  const roads = [summit.main, summit.side].map((path, i) => {
    const dir = i ? 1 : -1
    const start = path.at(-1)![1]
    const bend = (random() - 0.5) * 3.7
    const end = (random() - 0.5) * 9.4
    const outer = [6.48, 8.55, 10.62, 12.76, 15.2, 17.5].map((x, j) => [
      dir * x,
      start + ((end - start) * j) / 5 + bend * Math.sin((j + 1) * 1.58),
    ])
    const knots = [...summit.gate, ...path, ...outer].map(([x, z]) => [x * flip, z])
    return road([[-0.62, -0.37], ...knots], ground)
  })
  const sites: Site[] = []
  const dock = { x: 1.9, z: 4.75 }
  const nearest = (p: Point, lane: number, limit = Infinity) => {
    let d = Infinity
    for (const q of roads[lane].points) {
      if (q.d > limit) break
      d = Math.min(d, (q.x - p.x) ** 2 + (q.z - p.z) ** 2)
    }
    return Math.sqrt(d)
  }
  // Prefer positions near a road, on flat ground, with enough room for the
  // model and a separate hit target in the default camera projection.
  function place(level: number, lane: number, candidates: Point[], target?: Point) {
    let best: Point | undefined
    let score = Infinity
    for (const p of candidates) {
      if (Math.abs(ground(p.x, p.z) - levels[level]) > 0.025) continue
      if (dist(p, dock) < 1.9 || dist(p, beacon) < 2.05) continue
      if (Math.abs(p.x + 2.18) < 1.86 && Math.abs(p.z + 1.05) < 1.65) continue
      if (sites.some((s) => dist(s, p) < 2.03)) continue
      const d = nearest(p, lane)
      if (d < 1.36 || nearest(p, 1 - lane) < 1.36) continue
      const projected = (q: Point, height: number) =>
        Math.hypot(p.x - q.x, (p.z - q.z) * 0.62 + (height - levels[level]) * 0.79)
      if (sites.some((s) => projected(s, levels[s.level] + (s.high ? 0.27 : 0)) < 1.56)) continue
      const crowded = roads.some((r) => r.ends.some((e, i) => i >= level && projected(e, seas[i]) < 1.6))
      const reach = nearest(p, lane, roads[lane].ends[level].d)
      if (reach > 2.7) continue
      const cost = (crowded ? 2.6 : 0) + (target ? dist(p, target) : Math.abs(reach - 1.95) + random() * 0.76)
      if (cost < score) {
        score = cost
        best = p
      }
    }
    if (!best) return false
    sites.push({ ...best, level, high: [2, 6, 9].includes(sites.length) })
    return true
  }
  const summitSites: Point[] = []
  for (let x = -5; x <= 5; x += 0.24) for (let z = -2.4; z <= 3.8; z += 0.24) summitSites.push({ x, z })
  for (const [i, [x, z]] of summit.pads.entries()) {
    const target = { x: (i === 2 ? x : x * flip) + random() - 0.5, z: z + random() - 0.5 }
    if (!place(0, i < 2 ? 0 : 1, summitSites, target)) return
  }
  function shelf(level: number, angle: number, offset = random()) {
    const r = radius(level) + edge(angle) - 1.23 - offset * 0.48
    return { x: Math.cos(angle) * r, z: Math.sin(angle) * r * 0.76 }
  }
  for (let level = 1; level < levels.length; level++) {
    for (const lane of [0, 1]) {
      const angle = roads[lane].ends[level].x < 0 ? pi : 0
      if (
        !place(
          level,
          lane,
          Array.from({ length: 110 }, (_, i) => shelf(level, angle + (i - 55) * 0.018)),
        )
      )
        return
    }
  }
  const pool = [...landmarks]
  const discoveries: Discovery[] = []
  for (const level of [2, 3]) {
    const kind = pool.splice(pick(pool.length), 1)[0]
    // Prefer opposite shores. If the jetty or a hairpin leaves too little
    // space, search the other side of the island using the same offsets.
    const side = level === 2 ? flip : Math.sign(discoveries[0].x)
    const offsets = Array.from({ length: 50 }, () => random())
    let best: Point | undefined
    for (const direction of [side, -side]) {
      let score = 2.1
      for (const [i, offset] of offsets.entries()) {
        const p = shelf(level, pi / 2 + direction * (0.06 + i * 0.018), offset)
        const clearance = Math.min(
          nearest(p, 0),
          nearest(p, 1),
          ...sites.map((s) => dist(p, s)),
          ...discoveries.map((d) => dist(p, d) - 0.8),
          dist(p, { x: 2.1, z: 6.3 }),
          dist(p, { x: 3.55, z: 6.57 }),
        )
        if (clearance > score) {
          score = clearance
          best = p
        }
      }
      if (best) break
    }
    if (!best) return
    discoveries.push({ ...best, kind, level })
  }
  return {
    biome,
    name: names[biome][shape],
    edge,
    ground,
    roads,
    sites,
    discoveries,
    shores: flip === 1 ? ['West', 'East'] : ['East', 'West'],
  }
}

// Roads are measured outwards from the door. Distance left is also the
// targeting priority and stays comparable when a new landing opens.
function road(knots: number[][], ground: Terrain) {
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
