import * as T from 'three'
import {
  bake,
  box,
  brass,
  cream,
  cyl,
  group,
  iron,
  part,
  post,
  red,
  ring,
  rock,
  stone,
  turn,
  wood,
  lifebelt,
} from './models.ts'
import { pi } from './island.ts'

export const lampY = 4.12
export function lighthouse() {
  const g = new T.Group()
  cyl(g, iron, 0, 0.14, 0, 0.925, 1.03, 0.28, 16)
  for (let i = 0; i < 16; i++) {
    const slab = group(g)
    slab.rotation.y = (i * pi) / 8
    box(slab, [0x697279, 0x82868a, 0x9a9484][i % 3], 0, 0.145, 0.932, 0.364, 0.234, 0.122)
  }
  ring(g, 0xb6a990, 0, 0.268, 0, 0.893, 0.046)
  cyl(g, iron, 0, 0.29, 0, 0.86, 0.9, 0.1, 16)
  for (let i = 0; i < 5; i++)
    cyl(g, i % 2 ? red : cream, 0, 0.64 + i * 0.6, 0, 0.79 - (i + 1) * 0.058, 0.79 - i * 0.058, 0.601, 24)
  // Shallow bands of render, masonry repairs and corbels under the gallery.
  for (let i = 0; i < 4; i++)
    ring(g, i % 2 ? 0xb52e24 : 0xe6cd9d, 0, 0.939 + i * 0.6, 0, 0.724 - i * 0.058, 0.018, 24)
  for (let i = 0; i < 26; i++) {
    const patch = group(g)
    patch.rotation.y = i * 2.4
    const row = i % 5
    const y = 0.45 + row * 0.6 + ((i * 7) % 9) * 0.044
    box(
      patch,
      row % 2 ? 0xba3025 : 0xe5d5ac,
      0,
      y,
      0.79 - (y - 0.34) * 0.097,
      0.075 + 0.042 * (i % 3),
      0.064,
      0.016,
    )
  }
  cyl(g, cream, 0, 3.37, 0, 0.77, 0.5, 0.18, 20)
  ring(g, iron, 0, 3.26, 0, 0.518, 0.045)
  for (let i = 0; i < 12; i++) {
    const rib = group(g)
    rib.rotation.y = (i * pi) / 6
    post(rib, iron, [0, 3.12, 0.496], [0, 3.48, 0.803], 0.048, 4)
  }
  cyl(g, iron, 0, 3.52, 0, 0.87, 0.82, 0.14, 20)
  cyl(g, brass, 0, 3.61, 0, 0.86, 0.86, 0.046, 20)
  cyl(g, iron, 0, 3.71, 0, 0.5, 0.56, 0.18, 16)
  cyl(g, 0xffdb74, 0, lampY, 0, 0.42, 0.42, 0.73)
  for (let j = 0; j < 6; j++) ring(g, 0xffefab, 0, 3.87 + j * 0.098, 0, 0.42, 0.025)
  ring(g, iron, 0, 3.816, 0, 0.805, 0.019)
  ring(g, brass, 0, 4.02, 0, 0.8, 0.029)
  for (let i = 0; i < 16; i++) {
    const a = (i * pi) / 8,
      b = ((i + 1) * pi) / 8
    const x = Math.cos(a),
      z = Math.sin(a)
    cyl(g, iron, x * 0.798, 3.8, z * 0.798, 0.021, 0.027, 0.42, 5)
    post(g, iron, [0.8 * x, 4, z * 0.8], [0.8 * Math.cos(b), 4, 0.8 * Math.sin(b)], 0.031)
    if (i % 4 === 0) stone(g, brass, x * 0.798, 4.04, z * 0.798, 0.055, 0.062, 0.055)
    if (i % 2 === 0) cyl(g, iron, x * 0.445, 4.1, z * 0.445, 0.035, 0.035, 0.76, 6)
  }
  cyl(g, iron, 0, 4.5, 0, 0.61, 0.61, 0.105, 16)
  turn(
    g,
    red,
    [
      [0.55, 4.54],
      [0.666, 4.57],
      [0.6, 4.65],
      [0.476, 4.835],
      [0.26, 4.96],
      [0.03, 5.018],
    ],
    16,
  )
  for (let i = 0; i < 8; i++) {
    const rib = group(g)
    rib.rotation.y = (i * pi) / 4
    post(rib, 0xa92a1a, [0, 4.59, 0.646], [0, 4.84, 0.472], 0.018)
    post(rib, 0xf27830, [0, 4.84, 0.472], [0, 5.02, 0.046], 0.016)
  }
  ring(g, brass, 0, 4.554, 0, 0.625, 0.035)
  cyl(g, iron, 0, 5.34, 0, 0.023, 0.042, 0.75, 8)
  stone(g, brass, 0, 5.032, 0, 0.11, 0.11, 0.11)
  stone(g, brass, 0, 5.718, 0, 0.061, 0.066, 0.061)
  for (let i = 0; i < 6; i++) {
    const groupW = group(g)
    groupW.rotation.y = [1.09, -0.45, 0.67][i % 3] + (i >= 3 ? pi : 0)
    const y = 1.25 + (i % 3) * 0.79,
      r = 0.716 - (i % 3) * 0.078
    box(groupW, iron, 0, y, r, 0.206, 0.35, 0.082)
    box(groupW, 0xffac38, 0, y, r + 0.043, 0.128, 0.26, 0.024)
    box(groupW, iron, 0, y, r + 0.062, 0.142, 0.028, 0.018)
    box(groupW, cream, 0, y + 0.18, r + 0.018, 0.248, 0.046, 0.106)
    box(groupW, rock, 0, y - 0.163, r + 0.028, 0.255, 0.045, 0.115)
  }
  const door = group(g)
  door.rotation.y = 0.08
  box(door, iron, 0, 0.51, 0.77, 0.42, 0.77, 0.12)
  box(door, wood, 0, 0.5, 0.84, 0.32, 0.66, 0.045)
  box(door, brass, 0, 0.66, 0.865, 0.19, 0.17, 0.02)
  for (let i = 0; i < 3; i++) box(door, rock, 0, 0.055 + i * 0.1, 1.19 - i * 0.14, 0.62, 0.11, 0.18)
  ring(door, brass, 0, 0.66, 0.89, 0.072, 0.017, 10).rotation.x = 0
  stone(door, brass, 0.102, 0.389, 0.882, 0.034, 0.035, 0.025)
  box(door, iron, 0, 0.935, 0.816, 0.55, 0.076, 0.33).rotation.x = 0.2
  for (const side of [-1, 1]) {
    const bracket = group(door, side * 0.325, 0.72, 0.702)
    cyl(bracket, iron, 0, 0, 0, 0.057, 0.077, 0.25, 6)
    cyl(bracket, 0xffba38, 0, 0, 0, 0.074, 0.078, 0.14, 6)
  }
  const house = group(g, -1.43, 0.04, 0.11)
  house.rotation.y = -0.37
  box(house, cream, 0, 0.46, 0, 1.64, 0.91, 1.08)
  box(house, rock, 0, 0.08, 0, 1.73, 0.19, 1.16)
  for (const s of [-1, 1]) {
    box(house, 0xad3524, 0, 1.13, s * 0.345, 1.98, 0.14, 0.88).rotation.x = s * 0.62
    box(house, 0x743627, 0, 0.89, s * 0.703, 2, 0.13, 0.105)
    const roof = group(house, 0, 1.13, s * 0.345)
    roof.rotation.x = s * 0.62
    for (let row = 0; row < 4; row++)
      for (let j = 0; j < 8; j++) {
        const tile = box(
          roof,
          [0xd23d24, 0xb4311e, 0xec5532, 0xc23927][(row * 3 + j * 7 + j * row) % 4],
          (j - 3.5) * 0.248,
          0.081 + 0.005 * (3 - row),
          s * (row - 1.5) * 0.221,
          0.243,
          0.055,
          0.236,
        )
        tile.rotation.x = s * 0.11
      }
    const wall = group(house, 0.821 * s, 0, 0)
    wall.rotation.y = (s * pi) / 2
    box(wall, cream, 0, 0.949, 0, 0.78, 0.29, 0.018)
    box(wall, cream, 0, 1.18, 0, 0.38, 0.19, 0.018)
    box(wall, wood, 0, 0.86, 0, 1.1, 0.073, 0.06)
    ring(wall, iron, 0, 0.57, 0.045, 0.14, 0.033).rotation.x = 0
    cyl(wall, 0xffae2c, 0, 0.57, 0.04, 0.119, 0.119, 0.036).rotation.x = pi / 2
    for (const dx of [-1, 1]) box(house, 0x246569, 0.44 * s + dx * 0.187, 0.52, 0.589, 0.071, 0.362, 0.064)
    box(house, cream, 0.44 * s, 0.275, 0.6, 0.43, 0.066, 0.15)
    box(house, wood, 0.44 * s, 0.5, 0.612, 0.24, 0.031, 0.03)
    box(house, wood, 0.761 * s, 0.51, 0.526, 0.079, 0.84, 0.074)
    box(house, iron, 0.44 * s, 0.5, -0.55, 0.32, 0.41, 0.07)
    box(house, 0xffb641, 0.44 * s, 0.5, -0.592, 0.24, 0.3, 0.025)
    box(house, iron, 0.44 * s, 0.51, 0.55, 0.34, 0.45, 0.05)
    box(house, 0xffb641, 0.44 * s, 0.5, 0.59, 0.248, 0.32, 0.029)
    box(house, wood, 0.44 * s, 0.5, 0.619, 0.03, 0.34, 0.028)
  }
  box(house, red, 0, 1.43, 0, 2.06, 0.111, 0.145)
  box(house, 0x753e35, -0.56, 1.47, -0.2, 0.23, 0.7, 0.22)
  box(house, 0x422f34, -0.56, 1.85, -0.2, 0.31, 0.11, 0.29)
  box(house, wood, 0, 0.43, 0.57, 0.32, 0.69, 0.09)
  box(house, 0x1a5964, 0, 0.45, 0.62, 0.239, 0.633, 0.024)
  box(house, brass, 0, 0.62, 0.636, 0.145, 0.132, 0.018)
  lifebelt(house, -0.833, 0.39, 0.19, 0.146).rotation.y = -pi / 2
  for (const side of [-1, 1]) box(house, rock, 0, 0.068, side * 0.78, 0.462, 0.095, 0.26)
  return bake(g)
}

// Keep the only moving parts out of the cached terrain.
export function keeperLife(scene: T.Scene, base: T.Vector3) {
  const g = group(scene, base.x, base.y, base.z)
  const flag = new T.PlaneGeometry(1, 0.35, 10, 2)
  flag.translate(0.5, 0, 0)
  const p = flag.attributes.position
  const colors = []
  for (let i = 0; i < p.count; i++)
    colors.push(...new T.Color(p.getX(i) < 0.16 ? 0xffdd83 : 0xf34521).toArray())
  flag.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  const cloth = part(g, flag, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }), 0, 5.43, 0)
  cloth.rotation.y = -0.26
  const smoke = new T.InstancedMesh(
    new T.IcosahedronGeometry(1),
    new T.MeshBasicMaterial({ color: 0xffedd7, transparent: true, opacity: 0.31, depthWrite: false }),
    6,
  )
  g.add(smoke)
  const m = new T.Matrix4()
  return (time: number) => {
    for (let i = 0; i < p.count; i++) {
      const u = (i % 11) / 10,
        v = 1 - Math.floor(i / 11)
      p.setXYZ(
        i,
        u * (0.83 + 0.2 * Math.abs(v)),
        v * 0.17 + 0.069 * Math.sin(6 * u - 4 * time) * u - 0.069 * u,
        0.12 * Math.sin(u * 8 - 5 * time) * u,
      )
    }
    p.needsUpdate = true
    for (let i = 0; i < 6; i++) {
      const f = (time * 0.32 + i / 6) % 1
      const r = 0.128 * Math.sin(f * pi) ** 0.67
      m.makeScale(r * 1.6, r, r).setPosition(-1.88 + f * f * 1.55, 1.92 + f * 1.39, -0.27 + f * 0.18)
      smoke.setMatrixAt(i, m)
    }
    smoke.instanceMatrix.needsUpdate = true
  }
}
