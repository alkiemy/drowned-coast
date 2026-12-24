import * as T from 'three'
import { bake, box, cyl, group, part, post, stone, cream, ring, red, turn } from './models.ts'
import { pi, type Landmark } from './island.ts'

const gold = 0xf8b546,
  timber = 0x89452b,
  dark = 0x492a25,
  iron = 0x273450
const granite = 0x52596a,
  marble = 0xddd4b9,
  moss = 0x579450,
  ember = 0xffd45c

function wreck(root: T.Group) {
  // A split hull, with open ribs at the broken end.
  const hull = group(root, 0, 0.12, 0)
  hull.rotation.set(0.08, -0.24, -0.12)
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const z = side * (0.32 + i * 0.081),
        y = 0.16 * i
      box(hull, i === 3 ? gold : timber, -0.22, y, z, 1.82 - i * 0.066, 0.14, 0.09)
      post(hull, i === 3 ? gold : timber, [-1.08, y, z], [-1.47, y + 0.35, 0], 0.082)
    }
    for (let i = 0; i < 5; i++) {
      const x = -1 + i * 0.52
      post(hull, dark, [x, -0.05, 0], [x, 0.53 - 0.06 * i, side * 0.5], 0.064)
    }
  }
  box(hull, dark, -0.32, 0.12, 0, 1.72, 0.18, 0.69)
  const mast = group(hull, -0.23, 0.18, 0)
  mast.rotation.z = -0.35
  cyl(mast, dark, 0, 1, 0, 0.05, 0.094, 2, 7)
  box(mast, timber, 0, 1.56, 0, 1.68, 0.075, 0.075)
  for (let i = 0; i < 7; i++) {
    const h = [0.61, 0.8, 0.12, 0.27, 0.83, 0.54, 0.69][i]
    box(mast, i % 2 ? 0xd64025 : 0xffe1ae, (i - 3) * 0.197, 1.52 - h / 2, 0.06, 0.2, h, 0.04).rotation.x =
      -0.18
  }
  for (const side of [-1, 1]) {
    post(mast, dark, [side * 0.804, 1.56, 0], [0, 1.938, 0], 0.016)
    for (const y of [1.45, 1.66, 1.94]) cyl(mast, gold, 0, y, 0, 0.069, 0.069, 0.035, 8)
    for (const x of [-0.79, -0.395, 0, 0.395]) {
      post(hull, iron, [x, 0.29, side * 0.464], [x, 0.29, side * 0.522], 0.09, 9)
      ring(hull, gold, x, 0.29, side * 0.527, 0.09, 0.016, 10).rotation.x = 0
    }
    for (const x of [-0.92, -0.72])
      post(hull, gold, [x, 0.589, 0.37 + side * 0.081], [x, 0.956, 0.37 + side * 0.081], 0.013)
  }
  ring(hull, gold, -0.82, 1.07, 0.37, 0.084, 0.024, 9).rotation.x = 0
  cyl(hull, iron, -0.82, 1, 0.37, 0.064, 0.195, 0.09, 6)
  box(mast, red, 0.161, 1.881, 0, 0.326, 0.158, 0.024)
  for (let i = 0; i < 4; i++) {
    const rope = group(hull, -1.24 + i * 0.24, 0.767 + i * 0.128, 0.05)
    rope.rotation.z = 0.5
    post(rope, cream, [0, -0.05, 0], [0, 0.05, 0], 0.023)
  }
  post(hull, dark, [-1.48, 0.77, 0], [0.41, 1.93, 0], 0.018)
  for (const y of [0.57, 0.94]) cyl(hull, iron, -0.82, y, 0.37, 0.19, 0.19, 0.085, 6)
  cyl(hull, ember, -0.82, 0.76, 0.37, 0.134, 0.134, 0.34, 6)
  for (const x of [0.81, 1.08, 1.3]) box(root, timber, x, 0.1, 0.32, 0.17, 0.15, 0.98).rotation.y = x * 0.42
}
function wall(root: T.Group) {
  for (const sign of [-1, 1]) {
    const half = group(root, sign * 0.81, 0, 0)
    half.rotation.y = -sign * 0.29
    for (let row = 0; row < 4; row++) {
      for (let i = 0; i < 3; i++) {
        if (i + row > 3 || (sign === 1 && row > 1 && i === 1)) continue
        box(
          half,
          [granite, 0x8d8a85, 0xb2a99b][(row + i) % 3],
          sign * (0.42 - i * 0.47),
          0.13 + row * 0.28,
          0,
          0.46,
          0.27,
          0.54,
        )
      }
    }
    for (const y of [0.12, 1.29]) cyl(half, granite, sign * 0.27, y, 0, 0.43, 0.47, 0.25, 8)
    cyl(half, 0xb7a58d, sign * 0.27, 0.75, 0, 0.348, 0.42, 1.07, 8)
    cyl(half, moss, sign * 0.27, 1.42, 0, 0.32, 0.4, 0.085, 8)
    const fort = group(half, sign * 0.27, 0, 0)
    for (let i = 0; i < 6; i++) {
      const merlon = group(fort)
      merlon.rotation.y = (i * pi) / 3
      if (sign < 0 || i !== 2) box(merlon, marble, 0, 1.493, 0.344, 0.229, 0.207, 0.172)
      box(merlon, granite, 0, 0.683, 0.373, 0.101, 0.397, 0.044)
      box(merlon, iron, 0, 0.683, 0.397, 0.061, 0.305, 0.035)
    }
    for (const y of [0.384, 1.04]) cyl(fort, 0xd0b994, 0, y, 0, 0.414, 0.421, 0.059, 8)
    for (let i = 0; i < 4; i++) {
      const chain = ring(half, iron, -sign * 0.124, 0.887 - 0.158 * i, 0.309, 0.113, 0.018, 8)
      chain.rotation.x = 0
      chain.rotation.y = i % 2 ? 0.84 : -0.6
    }
    box(half, red, sign * 0.27, 1.077, 0.448, 0.267, 0.42, 0.031)
    box(half, gold, sign * 0.27, 1.092, 0.47, 0.131, 0.131, 0.036).rotation.z = pi / 4
  }
  for (let i = 0; i < 6; i++)
    stone(root, granite, Math.sin(i * 2) * 0.5, 0.09, Math.cos(i * 2) * 0.45, 0.29, 0.21, 0.22, i)
  cyl(root, timber, -1.12, 1.96, 0, 0.033, 0.045, 1.33)
  stone(root, gold, -1.12, 2.589, 0, 0.082, 0.106, 0.082)
  box(root, 0xbd3826, -0.77, 2.32, 0, 0.66, 0.38, 0.04)
  box(root, gold, -0.77, 2.32, 0.03, 0.19, 0.19, 0.035).rotation.z = pi / 4
}
function treasure(root: T.Group) {
  const chest = group(root, 0, 0.15, 0)
  chest.rotation.y = -0.25
  box(chest, dark, 0, 0.35, 0, 1.76, 0.69, 1.03)
  for (let i = 0; i < 3; i++) box(chest, timber, 0, 0.15 + 0.21 * i, 0, 1.8, 0.18, 1.06)
  const lid = group(chest, 0, 0.71, -0.5)
  lid.rotation.x = -1.1
  box(lid, timber, 0, 0, 0.5, 1.8, 0.3, 1.06)
  for (const x of [-0.67, 0.67]) {
    box(chest, gold, x, 0.35, 0, 0.17, 0.79, 1.12)
    box(lid, gold, x, 0, 0.5, 0.17, 0.36, 1.11)
  }
  box(lid, dark, 0, -0.158, 0.51, 1.176, 0.055, 0.863)
  box(lid, red, 0, -0.201, 0.561, 1.061, 0.054, 0.72)
  box(lid, gold, 0, -0.246, 0.591, 0.256, 0.041, 0.256).rotation.y = 0.785
  box(lid, gold, 0, -0.128, 1.074, 0.274, 0.173, 0.243)
  for (const s of [-1, 1]) {
    for (const y of [0.112, 0.361, 0.597])
      post(chest, iron, [s * 0.67, y, 0.54], [s * 0.67, y, 0.586], 0.041, 6)
    for (const y of [0.094, 0.657]) box(chest, gold, s * 0.848, y, 0.544, 0.154, 0.099, 0.051)
    ring(chest, gold, s * 0.922, 0.392, 0, 0.189, 0.029, 10).rotation.z = pi / 2
    box(chest, iron, s * 0.924, 0.534, 0, 0.068, 0.124, 0.209)
  }
  // Pearls drape across the lip next to the guild's wax seal.
  for (let i = 0; i < 14; i++) {
    const u = i / 13
    stone(
      chest,
      cream,
      -0.761 + 0.604 * u,
      0.812 - 0.369 * Math.sin(u * pi),
      0.612 - 0.218 * Math.pow(2 * u - 1, 6),
      0.056,
      0.057,
      0.051,
    )
  }
  box(chest, iron, 0, 0.337, 0.612, 0.071, 0.174, 0.029)
  box(chest, gold, 0, 0.46, 0.56, 0.32, 0.35, 0.075)
  cyl(chest, iron, 0, 0.47, 0.603, 0.061, 0.061, 0.024).rotation.x = pi / 2
  for (let i = 1; i < 38; i++) {
    const x = Math.sin(i * 8) * 0.67,
      z = Math.cos(i * 5) * 0.38
    const spill = i > 28
    cyl(
      chest,
      i % 3 ? gold : ember,
      spill ? x * 1.46 : x,
      spill ? 0.03 : 0.73 + 0.22 * Math.abs(x + z),
      spill ? 0.94 + z * 0.47 : z,
      0.123,
      0.123,
      0.07,
      9,
    ).rotation.z = Math.sin(i) * 0.53
  }
  for (const x of [-0.27, 0.44])
    part(chest, new T.OctahedronGeometry(0.25), x < 0 ? 0x24dfdf : 0xe83451, x, 1, 0.14)
}
function ruins(root: T.Group) {
  for (const x of [-1.01, 1.01]) {
    const h = x < 0 ? 1.86 : 1.21
    for (const y of [0.14, h]) box(root, marble, x, y, 0, 0.57, 0.24, 0.57)
    cyl(root, 0xc0af95, x, h / 2, 0, 0.19, 0.27, h, 8)
    for (const y of [0.32, h - 0.17]) cyl(root, gold, x, y, 0, 0.255, 0.255, 0.079, 8)
    box(root, moss, x, h + 0.145, 0, 0.45, 0.078, 0.39)
    for (let i = 0; i < 8; i++) {
      const a = (i * pi) / 4
      post(
        root,
        marble,
        [x + 0.23 * Math.sin(a), 0.284, 0.23 * Math.cos(a)],
        [x + 0.184 * Math.sin(a), h - 0.213, 0.184 * Math.cos(a)],
        0.038,
      )
    }
    for (let i = 0; i < 5; i++)
      stone(root, moss, x + 0.167 * Math.sin(i * 2), h + 0.117 - i * 0.077, 0.236, 0.076, 0.126, 0.071)
    box(root, granite, x, h, 0.291, 0.165, 0.157, 0.027).rotation.z = pi / 4
    box(root, gold, x, h, 0.313, 0.09, 0.09, 0.026).rotation.z = pi / 4
  }
  cyl(root, granite, 0, 0.28, 0.14, 0.53, 0.66, 0.57, 7)
  cyl(root, ember, 0, 0.56, 0.14, 0.47, 0.47, 0.05)
  for (let i = 0; i < 3; i++) box(root, iron, 0, 0.66 + i * 0.16, 0.14, [0.73, 0.43, 1.05][i], 0.16, 0.41)
  for (const y of [0.173, 0.481]) cyl(root, iron, 0, y, 0.14, 0.622 - 0.14 * y, 0.641 - 0.14 * y, 0.056, 8)
  for (let i = 0; i < 8; i++) {
    const stud = group(root, 0, 0, 0.14)
    stud.rotation.y = (i * pi) / 4
    post(stud, gold, [0, 0.317, 0.533], [0, 0.317, 0.576], 0.052)
  }
  box(root, 0x8695a0, 0, 1.066, 0.14, 1.057, 0.051, 0.432)
  cyl(root, iron, -0.599, 0.962, 0.14, 0.191, 0.005, 0.337, 6).rotation.z = -pi / 2
  box(root, gold, 0, 0.86, 0.354, 0.129, 0.129, 0.029).rotation.z = pi / 4
  const grip = group(root, 0.329, 1.587, 0.16)
  grip.rotation.z = -0.64
  box(grip, dark, 0, -0.394, 0, 0.108, 0.395, 0.119)
  for (const s of [-1, 1]) {
    box(grip, gold, s * 0.167, 0, 0, 0.044, 0.284, 0.29)
    box(grip, 0xafb9bc, s * 0.275, 0, 0, 0.064, 0.272, 0.298)
  }
  box(root, timber, 0.1, 1.25, 0.16, 0.088, 0.86, 0.1).rotation.z = -0.64
  box(root, granite, 0.32, 1.59, 0.16, 0.55, 0.27, 0.28).rotation.z = -0.64
}
function shrine(root: T.Group) {
  for (let i = 0; i < 3; i++)
    cyl(root, i === 1 ? gold : granite, 0, 0.11 + i * 0.15, 0, 1.02 - i * 0.17, 1.12 - i * 0.17, 0.17, 8)
  const arch = part(root, new T.TorusGeometry(0.83, 0.144, 6, 16), marble, 0, 1.36, 0)
  arch.scale.y = 1.09
  for (let i = 0; i < 9; i++) {
    const a = (i * pi) / 8
    const ray = box(
      root,
      gold,
      1.08 * Math.cos(a),
      1.36 + 1.17 * Math.sin(a),
      0,
      0.13,
      i % 2 ? 0.32 : 0.55,
      0.12,
    )
    ray.rotation.z = a - pi / 2
  }
  const inner = ring(root, gold, 0, 1.36, 0.042, 0.651, 0.036, 20)
  inner.rotation.x = 0
  inner.scale.y = 1.09
  for (let i = 0; i < 12; i++) {
    const rune = group(root, 0, 1.36, 0)
    rune.rotation.z = (pi * i) / 6
    const y = 0.822 + 0.07 * Math.cos((pi * i) / 6) ** 2
    box(rune, gold, 0, y, 0.14, 0.134, 0.134, 0.039).rotation.z = pi / 4
    box(rune, iron, 0, y, 0.168, 0.072, 0.072, 0.018).rotation.z = pi / 4
  }
  for (const x of [-0.459, 0.459]) {
    post(root, gold, [x, 1.866, 0.094], [x, 1.484, 0.094], 0.013)
    part(root, new T.OctahedronGeometry(0.097), 0x22c8d4, x, 1.397, 0.094).scale.y = 1.72
    box(root, marble, x, 0.367, 0.659, 0.19, 0.16, 0.151).rotation.y = x * 0.72
  }
  turn(
    root,
    0x297684,
    [
      [0.422, 0.477],
      [0.487, 0.538],
      [0.382, 0.637],
      [0, 0.637],
    ],
    9,
  )
  ring(root, gold, 0, 0.64, 0, 0.393, 0.029)
  const gem = part(root, new T.OctahedronGeometry(0.38), 0x1affe8, 0, 1.38, 0.12)
  gem.scale.y = 1.59
  for (const x of [-1.13, 1.13]) {
    cyl(root, granite, x, 0.35, 0.06, 0.19, 0.3, 0.68, 6)
    cyl(root, gold, x, 0.72, 0.06, 0.24, 0.18, 0.13, 6)
    stone(root, ember, x, 0.93, 0.06, 0.13, 0.23, 0.13)
  }
}

export function landmark(kind: Landmark) {
  const root = new T.Group()
  // A wide stone plinth beds the ruin into the irregular slope of its shelf.
  cyl(root, 0x625d59, 0, -0.46, 0, 1.37, 1.58, 1, 10).scale.z = 0.62
  cyl(root, 0xc19a65, 0, 0.02, 0, 1.36, 1.41, 0.13, 10).scale.z = 0.62
  for (let i = 0; i < 10; i++) {
    const angle = (2 * pi * i) / 10
    const x = 1.265 * Math.sin(angle),
      z = 0.786 * Math.cos(angle)
    stone(root, i % 2 ? 0x83786a : 0xab835f, x, -0.011, z, 0.282, 0.124, 0.176, angle)
    if (i % 3 === 1)
      for (const side of [-1, 1]) {
        const stem = cyl(root, side > 0 ? 0x287367 : moss, x, 0.169, z, 0.012, 0.058, 0.271, 5)
        stem.rotation.z = side * 0.531
      }
  }
  const make = { wreck, wall, treasure, ruins, shrine }
  make[kind](root)
  return bake(root)
}
