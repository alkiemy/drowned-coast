import * as T from 'three'
import {
  bake,
  box,
  cyl,
  group,
  pine,
  post,
  stone,
  brass,
  cream,
  red,
  iron,
  ring,
  lifebelt,
  turn,
  wood,
} from './models.ts'
import { beacon, dist, levels, pi, radius, randomStream, type Island } from './island.ts'

export type Reef = { x: number; z: number; w: number; y: number; h: number }
export function makeIsland(scene: T.Group, island: Island) {
  const { ground, edge, sites, roads, discoveries, biome } = island
  const random = randomStream(island.seed ^ 0x592a0)
  const grass = [
    [0x6ba449, 0xb2c853],
    [0xa16b35, 0xf0bf59],
    [0x509a98, 0xd5ece1],
  ][biome]
  const any = (colors: number[]) => colors[Math.floor(random() * colors.length)]
  const detail = new T.Group(),
    reefs: Reef[] = []
  const pos: number[] = [],
    colors: number[] = []
  const tri = (a: number[], b: number[], c: number[], color: T.Color) => {
    pos.push(...a, ...b, ...c)
    for (let i = 0; i < 3; i++) colors.push(color.r, color.g, color.b)
  }
  const sample = (x: number, z: number) => [x, ground(x, z), z]
  const step = 0.205
  let last: number[][] = []
  for (let i = -68; i <= 68; i++) {
    const row: number[][] = []
    for (let j = -83; j <= 83; j++) {
      const x = (j + random() * 0.45) * step,
        z = (i + random() * 0.45) * step
      const a = sample(x, z)
      const k = row.length
      if (last.length && k && Math.hypot(x, z / 0.76) < 16.05) {
        const b = row[k - 1],
          c = last[k],
          d = last[k - 1]
        const paint = (a: number[], b: number[], c: number[]) => {
          const slope = Math.max(a[1], b[1], c[1]) - Math.min(a[1], b[1], c[1])
          const n = 0.5 + 0.2 * Math.sin(x * 2.3 + z) + 0.15 * Math.sin(x - z * 3) + random() * 0.16
          const green = new T.Color(grass[0]).lerp(new T.Color(grass[1]), n)
          const rock = new T.Color([0x676676, 0x856758, 0x46637b][biome])
          const cliff = rock.lerp(new T.Color(0xd6ad79), 0.13 + 0.42 * n)
          const tint =
            slope > 0.15 ? cliff : slope > 0.038 ? new T.Color([0xc7ae79, 0xd59854, 0x88b5bd][biome]) : green
          tri(a, b, c, tint.multiplyScalar(0.92 + random() * 0.14))
        }
        paint(a, c, b)
        paint(b, c, d)
      }
      row.push(a)
    }
    last = row
  }
  for (const [idx, road] of roads.entries()) {
    let prev: number[][] | undefined
    const sand = new T.Color(0xefd191)
    for (let i = idx ? 40 : 0; i < road.points.length - 1; i++) {
      const { x, z } = road.points[i]
      const n = road.points[i + 1],
        l = dist(n, { x, z })
      const strip = [-0.468, -0.344, 0, 0.344, 0.468].map((offset, k) => {
        const w = offset * (1 + 0.04 * Math.sin(i * 2) + 0.035 * random())
        const a = sample(x + ((n.z - z) / l) * w, z - ((n.x - x) / l) * w)
        a[1] += (k === 0 || k === 4 ? 0.032 : 0.058) + (idx ? 0.006 : 0)
        return a
      })
      if (prev)
        for (let k = 0; k < 4; k++) {
          const c = (k === 0 || k === 3 ? new T.Color(0xd5a863) : sand.clone()).multiplyScalar(
            0.97 + random() * 0.073,
          )
          tri(prev[k], strip[k], strip[k + 1], c)
          tri(prev[k], strip[k + 1], prev[k + 1], c)
        }
      prev = strip
      if (i % 3 === 0) {
        const xx = x + random() * 0.5 - 0.25,
          zz = z + random() * 0.4 - 0.2
        if (ground(xx, zz) === levels[0])
          stone(
            detail,
            any([0xe1b370, 0xcba16c, 0xffe5ad]),
            xx,
            levels[0] + 0.064,
            zz,
            0.06 + random() * 0.08,
            0.014,
            0.067,
            random() * 4,
          )
      }
    }
  }
  const shadows = [
    { ...beacon, r: 1.84 },
    { x: -2.16, z: -1.01, r: 1.6 },
    ...sites.map((p) => ({ ...p, r: 1.39 })),
  ]
  function fir(x: number, y: number, z: number, h: number, i: number) {
    pine(detail, x, y, z, h, i, biome)
    shadows.push({ x: x + 0.067 * h, z: z - 0.062 * h, r: h * 0.54 })
  }
  function clear(x: number, z: number, r: number) {
    const p = { x, z }
    return (
      dist(p, beacon) > r + 0.97 &&
      dist(p, { x: -2.22, z: -1.1 }) > r + 0.75 &&
      !sites.some((s) => dist(s, p) < r + 0.9) &&
      !discoveries.some((s) => dist(s, p) < r + 1.37) &&
      !roads.some((road) => road.points.some((q) => dist(q, p) < r + 0.48))
    )
  }
  function rock(x: number, y: number, z: number, w: number, h: number, grass = false) {
    const c = any([0x485262, 0x586170, 0x726e6f, 0x626571, 0x444f61])
    const m = stone(detail, c, x, y, z, w, h, w * 0.91, random() * 6)
    m.rotation.z = random() * 0.41 - 0.205
    if (grass) m.userData.cap = new T.Color([0x89a842, 0xc98331, 0xc3e4df][biome])
    reefs.push({ x, z, w, y, h })
  }
  for (let k = 0; k < 5; k++) {
    const count = 67 + k * 15
    for (let j = 0; j < count; j++) {
      const a = ((j + random() * 0.55) * pi * 2) / count
      const r = radius(k) + edge(a) - 0.27 + random() * 0.37
      const x = Math.cos(a) * r,
        z = Math.sin(a) * r * 0.76
      const w = 0.45 + 0.51 * random()
      if ((x > 0.9 && x < 2.38 && z > 3.6 && k === 0) || !clear(x, z, w * 0.67)) continue
      const h = k === 0 ? 1.15 : 0.7
      rock(x, levels[k] - 0.81 * h - 0.34 * random(), z, w, h * (0.72 + random() * 0.39), random() < 0.56)
      if (j % 2) rock(x * 1.08, levels[k] - h * 0.98, z * 1.08, w * 0.56, h * 0.44)
    }
  }
  // Offshore stacks also give a fixed reference for the changing waterline.
  for (const [x, z, size] of [
    [-8.95, -3.2, 0.89],
    [-9.9, -2.48, 0.32],
    [8.6, 3.57, 0.77],
    [9.22, 3.05, 0.41],
    [7.8, -5.2, 0.54],
    [-8.1, 5.96, 0.4],
    [3, -7.52, 0.36],
    [-14, -6, 0.85],
    [14, 6, 0.86],
    [17, -4, 0.98],
    [-16, 4, 0.65],
    [5, -13, 0.75],
    [-5, 11.45, 0.81],
  ]) {
    for (let i = 0; i < 5; i++) {
      const w = size * (i ? 0.2 + random() * 0.43 : 1)
      const xx = x + (i ? random() * 3 - 1.5 : 0) * size,
        zz = z + (i ? random() * 2 - 1 : 0) * size
      if (!clear(xx, zz, w * 0.84)) continue
      // The discovery camera looks inland from the south. A distant stack
      // can obscure the entire find even when their footprints are disjoint.
      if (discoveries.some((d) => zz > d.z && Math.abs(xx - d.x) < 1.88 + w)) continue
      // Each stack extends down to bedrock, even after the last ebb.
      const floor = ground(xx, zz) - 0.36
      if (floor < -0.21)
        cyl(detail, 0x4c5566, xx, (floor - 0.21) / 2, zz, w * 0.79, w * 1.14, -0.21 - floor, 7)
      rock(xx, -0.21, zz, w, 0.23 + w * (i ? 0.51 : 1.46))
    }
  }
  for (const [i, [x, z, h]] of [
    [-5.34, -0.82, 1.75],
    [-4.88, -1.91, 2.25],
    [-4.28, -2.74, 1.33],
    [-3.57, -2.83, 1.8],
    [-2.86, -2.63, 1.07],
    [0.55, -3, 1.46],
    [1.38, -3.5, 1.06],
    [3.43, -2.21, 2.06],
    [4.41, -1.53, 1.48],
    [3.39, -1.24, 1.12],
    [5.27, -1.32, 2.06],
    [5.83, 0.53, 0.83],
    [3.24, 2.64, 1.04],
    [4.27, 2.77, 1.24],
    [-3.1, 2.83, 1.03],
    [-0.45, 3.76, 0.76],
    [0.25, 4.13, 1.12],
  ].entries()) {
    if (ground(x, z) > 0.8 && clear(x, z, 0.25)) fir(x, ground(x, z) - 0.04, z, h, i)
  }
  for (let i = 0; i < 18; i++) {
    const x = random() * 9.8 - 4.9,
      z = -2.35 - random() * 1.65
    if (ground(x, z) > 1 && clear(x, z, 0.36)) fir(x, 1.04, z, 1.1 + random() * 0.96, i)
  }
  for (let i = 0; i < 2100; i++) {
    const x = random() * 28 - 14,
      z = random() * 21 - 10.5,
      y = ground(x, z)
    const summit = y === levels[0]
    if (z > 3.33 && z < 5.2 && Math.abs(x - 1.32) < 0.79) continue
    if (!levels.some((v) => Math.abs(v - y) < 0.01) || !clear(x, z, 0.09)) continue
    if (!summit && y < -1 && random() < 0.12 && clear(x, z, 0.38)) {
      fir(x, y - 0.08, z, 0.42 + random() * 0.08, i)
    } else if (random() < 0.37) {
      const w = 0.081 + random() * 0.21
      stone(
        detail,
        any(
          [
            [0x3a7535, 0x77a53b, 0x387059, 0x819a36, 0x91b437, 0x878371],
            [0x955738, 0xc8802e, 0x687338, 0x839037, 0xb84916, 0x878371],
            [0x287170, 0x538b7c, 0xaed0c9, 0xf2ffff, 0x46919b, 0x707d89],
          ][biome],
        ),
        x,
        y + 0.012,
        z,
        w,
        w * 0.95,
        w * 0.8,
        i,
      )
    } else {
      for (let j = -1; j <= 1; j++) {
        const h = 0.073 + random() * 0.163
        cyl(
          detail,
          any(
            [
              [0x6f962c, 0xc0ca44, 0x50852b],
              [0x89832d, 0xf1a83c, 0x5b7429],
              [0x238a8f, 0xcee8d8, 0x377478],
            ][biome],
          ),
          x + 0.054 * j,
          y + h / 2,
          z,
          0,
          0.045,
          h,
          4,
        ).rotation.z = -0.32 * j
      }
      if (i % 4 === 0) {
        const bloom = any(
          [
            [0xfffed5, 0xffae12, 0xe53926],
            [0xfff4c8, 0xffae12, 0xe34420],
            [0xff6175, 0x64dcff, 0xf6f6ff],
          ][biome],
        )
        for (const s of [-1, 1]) {
          const stem = group(detail, x + s * 0.046, y, z + s * 0.028)
          stem.rotation.z = -0.24 * s
          const h = s > 0 ? 0.183 : 0.269
          cyl(stem, 0x49784a, 0, h / 2, 0, 0.011, 0.017, h, 4)
          cyl(stem, bloom, 0, h, 0, 0.074, 0.029, 0.085, 5)
          cyl(stem, cream, 0, h + 0.048, 0, 0.031, 0.039, 0.023, 5)
        }
      }
    }
  }
  // Timber fences, warm lanterns, a landing stage and a keeper's skiff.
  function fence(x: number, z: number, dx: number, dz: number, n: number) {
    for (let i = 0; i <= n; i++) if (!clear(x + i * dx, z + i * dz, 0.04)) return
    for (let i = 0; i <= n; i++) {
      const xx = x + i * dx,
        zz = z + i * dz,
        y = ground(xx, zz)
      cyl(detail, 0x825337, xx, y + 0.19, zz, 0.056, 0.071, 0.49, 6)
      if (i)
        for (const h of [0.16, 0.344])
          post(detail, 0xb57c48, [xx, y + h, zz], [xx - dx, ground(xx - dx, zz - dz) + h, zz - dz], 0.041)
    }
  }
  fence(-3.42, 0.84, 0.49, -0.08, 4)
  fence(0.18, 2.88, 0.56, 0.04, 3)
  fence(2.88, 1.49, 0.19, -0.47, 2)
  for (const [x, z] of [
    [-3.36, 2.58],
    [0.57, -0.16],
    [2.57, 2.22],
  ]) {
    if (!clear(x, z, 0.04)) continue
    const y = ground(x, z)
    cyl(detail, 0x67412d, x, y + 0.29, z, 0.043, 0.063, 0.6)
    box(detail, 0xffb737, x, y + 0.657, z, 0.15, 0.195, 0.15)
    cyl(detail, 0x364355, x, y + 0.78, z, 0.054, 0.166, 0.124, 4)
  }
  const dock = group(detail, 1.5, 0.22, 4.94)
  dock.rotation.y = 0.32
  for (let i = 0; i < 10; i++)
    box(dock, i % 3 ? 0xb4713c : 0xc78a49, 0, 0, i * 0.26, 1.28 + random() * 0.09, 0.11, 0.24)
  for (const x of [-0.52, 0.52])
    for (const z of [0.07, 1.27, 2.31]) {
      cyl(dock, 0x674430, x, -0.79, z, 0.086, 0.104, 2.52, 7)
      for (const y of [0.34, 0.39]) cyl(dock, 0xf5c084, x, y, z, 0.103, 0.103, 0.044, 7)
      if (z < 2) {
        const end = z < 1 ? 1.27 : 2.31
        post(dock, 0xffdc97, [x, 0.37, z], [x, 0.246, (z + end) / 2], 0.023)
        post(dock, 0xffdc97, [x, 0.246, (z + end) / 2], [x, 0.37, end], 0.023)
      }
    }
  // Extend the steps beyond the cliff edge to meet the deck.
  let lastPost: number[] | undefined
  for (let i = 0; i < 10; i++) {
    const z = -1.314 + i * 0.165
    const top = 1.017 - Math.max(0, i - 5) * 0.205
    box(dock, i % 2 ? 0xb37140 : 0xd59158, 0, top - 0.127, z, 1.12, 0.254, 0.162)
    if (i % 2 === 0) {
      const cap = [-0.5, top + 0.31, z]
      cyl(dock, wood, -0.5, top + 0.14, z, 0.047, 0.05, 0.397, 6)
      if (lastPost) post(dock, cream, lastPost, cap, 0.024)
      lastPost = cap
    }
  }
  lifebelt(dock, -0.527, 0.326, 2.414, 0.181)
  const keg = group(dock, -0.232, 0.05, 0.58)
  turn(
    keg,
    wood,
    [
      [0.187, 0],
      [0.227, 0.246],
      [0.181, 0.49],
      [0, 0.49],
    ],
    9,
  )
  for (const y of [0.093, 0.387]) ring(keg, iron, 0, y, 0, 0.209, 0.025, 9)
  ring(keg, brass, 0, 0.49, 0, 0.177, 0.017, 9)
  box(keg, cream, 0, 0.243, 0.219, 0.126, 0.126, 0.026).rotation.z = pi / 4

  const boat = new T.Group()
  boat.rotation.y = -1.32
  // A painted clinker hull built up from the keel to a light gunwale.
  for (let i = 0; i < 5; i++) {
    const r = 0.272 + i * 0.036
    const strake = cyl(
      boat,
      [iron, 0x125868, red, red, cream][i],
      0,
      0.029 + i * 0.063,
      0,
      r + 0.041,
      r,
      0.069,
      12,
    )
    const v = strake.geometry.attributes.position
    for (let j = 0; j < v.count; j++) {
      const z = v.getZ(j)
      const bow = Math.max(0, z / 0.46)
      v.setXYZ(j, v.getX(j) * (1 - 0.41 * bow), v.getY(j) + 0.047 * (z / 0.46) ** 2, z * 2.14)
    }
  }
  const inside = cyl(boat, 0x533328, 0, 0.328, 0, 0.406, 0.405, 0.038, 12)
  const rim = inside.geometry.attributes.position
  for (let i = 0; i < rim.count; i++) {
    const z = rim.getZ(i)
    rim.setXYZ(
      i,
      rim.getX(i) * (1 - 0.41 * Math.max(0, z / 0.406)),
      rim.getY(i) + 0.047 * (z / 0.406) ** 2,
      z * 2.143,
    )
  }
  for (const z of [-0.416, 0, 0.373]) box(boat, 0xe9a557, 0, 0.371, z, z === 0 ? 0.814 : 0.689, 0.057, 0.146)
  for (const d of [-1, 1]) {
    post(boat, wood, [0.065 * d, 0.42, -0.619], [0.253 * d, 0.438, 0.52], 0.029)
    box(boat, cream, 0.261 * d, 0.436, 0.531, 0.115, 0.048, 0.341).rotation.y = d * 0.165
    box(boat, red, 0.274 * d, 0.439, 0.599, 0.124, 0.053, 0.066).rotation.y = d * 0.165
  }
  ring(boat, brass, 0, 0.407, -0.569, 0.131, 0.028, 9)
  // Contact shading is painted into the ground once and survives without a shadow map.
  for (const { x, z, r } of shadows) {
    for (let i = 0; i < pos.length; i += 3) {
      const dx = pos[i] - x,
        dz = pos[i + 2] - z
      const d2 = dx * dx + dz * dz
      if (d2 >= r * r) continue
      const amount = 1 - d2 / (r * r)
      colors[i] *= 1 - 0.56 * amount
      colors[i + 1] *= 1 - 0.45 * amount
      colors[i + 2] *= 1 - 0.22 * amount
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.computeVertexNormals()
  const land = new T.Mesh(
    geo,
    new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, flatShading: true }),
  )
  land.receiveShadow = true
  scene.add(land)

  const world = bake(detail)
  scene.add(world)
  return { reefs, boat: bake(boat) }
}
