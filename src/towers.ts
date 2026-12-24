import * as T from 'three'
import { pi } from './island.ts'
import type { Path } from './game.ts'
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
  steel,
  stone,
  turn,
  wood,
} from './models.ts'

const dark = 0x0c2030,
  turquoise = 0x0ab0a4,
  mint = 0xb8fff2,
  cobalt = 0x2e589e,
  electric = 0x4feaff
const paint = [red, turquoise, cobalt]

export function pad(high: boolean) {
  const g = new T.Group()
  turn(
    g,
    0x50526a,
    [
      [0.96, -0.81],
      [0.89, -0.064],
      [0.866, 0.067],
      [0.788, 0.128],
      [0, 0.128],
    ],
    12,
  )
  cyl(g, iron, 0, 0.147, 0, 0.777, 0.81, 0.065, 12)
  for (let i = 0; i < 12; i++) {
    const s = group(g)
    s.rotation.y = (i * pi) / 6
    box(s, i % 2 ? 0xe3c998 : 0xffe9bb, 0, 0.185, 0.763, 0.386, 0.142, 0.158)
    if (i % 3 === 0) {
      box(s, high ? brass : steel, 0, 0.135, 0.854, 0.135, 0.221, 0.044)
      box(s, high ? brass : steel, 0, 0.257, 0.766, 0.128, 0.021, 0.167)
      cyl(s, cream, 0, 0.275, 0.759, 0.031, 0.031, 0.021, 6)
    }
    box(s, high ? brass : 0xd9c39d, 0, 0.238, 0.527, 0.022, 0.014, i % 3 ? 0.046 : 0.083)
  }
  cyl(g, high ? brass : 0xb2895f, 0, 0.188, 0, 0.638, 0.65, 0.057, 24)
  cyl(g, high ? 0x164651 : 0x294350, 0, 0.223, 0, 0.587, 0.598, 0.022, 24)
  // Inlaid compass rose and a gold double chevron on high ground.
  for (let i = 0; i < 8; i++) {
    const s = group(g)
    s.rotation.y = (i * pi) / 4
    const tip = part(
      s,
      new T.OctahedronGeometry(1),
      i % 2 ? 0x9e845d : high ? brass : 0xe2bd79,
      0,
      0.235,
      i % 2 ? 0.132 : 0.203,
    )
    tip.scale.set(0.087, 0.016, i % 2 ? 0.179 : 0.239)
  }
  cyl(g, iron, 0, 0.242, 0, 0.081, 0.088, 0.021, 8)
  if (high)
    for (const y of [-0.225, -0.09])
      for (const d of [-1, 1]) box(g, brass, d * 0.122, y, 0.897, 0.292, 0.074, 0.056).rotation.z = -d * 0.42
  return bake(g)
}

function carriage(kind: number, rank: number) {
  const g = new T.Group()
  turn(
    g,
    iron,
    [
      [0.497, 0],
      [0.567, 0.055],
      [0.544, 0.127],
      [0.453, 0.283],
      [0.511, 0.35],
      [0.465, 0.4],
      [0, 0.4],
    ],
    12,
  )
  for (let i = 0; i < 10; i++) {
    const block = group(g)
    block.rotation.y = (i * pi) / 5
    box(block, rank === 3 ? paint[kind] : wood, 0, 0.194, 0.483, 0.294, 0.231, 0.063).rotation.x = -0.315
    if (rank > 1) {
      box(block, rank === 3 ? brass : steel, 0, 0.193, 0.521, 0.091, 0.217, 0.04).rotation.x = -0.315
      post(block, rank === 3 ? cream : brass, [0, 0.201, 0.526], [0, 0.201, 0.562], 0.027)
    }
  }
  cyl(g, rank > 1 ? brass : steel, 0, 0.064, 0, 0.573, 0.571, 0.056, 10)
  cyl(g, brass, 0, 0.315, 0, 0.514, 0.501, 0.046)
  ring(g, rank === 3 ? cream : paint[kind], 0, 0.388, 0, 0.431, 0.031, 12)
  return bake(g)
}

function cannon(g: T.Group, path?: Path) {
  const mortar = path === 'Bombard',
    heavy = path === 'Hullbreaker'
  const spread = mortar ? 0.378 : 0.277
  for (const d of [-1, 1]) {
    const cheek = group(g, d * spread, 0.401, 0)
    box(cheek, wood, 0, 0.111, -0.058, 0.143, 0.22, 0.744)
    box(cheek, red, 0, 0.219, 0, 0.148, 0.313, 0.521).rotation.x = 0.14
    box(cheek, brass, 0, 0.371, 0.017, 0.152, 0.037, 0.541).rotation.x = 0.14
    post(cheek, iron, [0, 0.277, 0], [d * 0.105, 0.277, 0], 0.137, 10)
    post(cheek, brass, [d * 0.105, 0.277, 0], [d * 0.135, 0.277, 0], 0.098, 10)
    post(cheek, steel, [d * 0.135, 0.277, 0], [d * 0.153, 0.277, 0], 0.05)
    for (const z of [-0.29, 0.192]) post(cheek, brass, [0, 0.1, z], [d * 0.094, 0.1, z], 0.031)
  }
  const gun = group(g, 0, mortar ? 0.742 : 0.711, 0.092)
  gun.rotation.x = mortar ? 0.715 : heavy ? 1.43 : 1.2
  const radius = mortar ? 1.39 : heavy ? 0.94 : 1
  gun.scale.set(radius, heavy ? 1.52 : mortar ? 1.087 : 1, radius)
  turn(
    gun,
    iron,
    [
      [0.001, -0.469],
      [0.175, -0.41],
      [0.294, -0.282],
      [0.278, -0.054],
      [0.209, 0.413],
      [0.248, 0.538],
      [0.241, 0.613],
      [0.157, 0.613],
      [0.158, 0.45],
    ],
    14,
  )
  cyl(gun, 0x040918, 0, 0.449, 0, 0.163, 0.164, 0.013, 14)
  cyl(gun, brass, 0, -0.451, 0, 0.068, 0.074, 0.092, 8)
  for (const [y, r] of [
    [-0.277, 0.301],
    [0.015, 0.282],
    [0.47, 0.239],
  ])
    cyl(gun, brass, 0, y, 0, r, r, 0.049, 14)
  turn(
    gun,
    mortar ? red : steel,
    [
      [0.243, 0.484],
      [0.263, 0.529],
      [0.263, 0.614],
      [0.241, 0.646],
      [0.158, 0.646],
      [0.156, 0.61],
    ],
    14,
  )
  cyl(gun, 0x060e1c, 0, 0.595, 0, 0.157, 0.157, 0.014, 14)
  ring(gun, brass, 0, 0.635, 0, 0.225, 0.025, 14)
  box(gun, brass, 0, 0.58, -0.252, 0.066, 0.076, 0.101)
  if (heavy) {
    for (const d of [-1, 1]) {
      box(gun, red, d * 0.246, 0.177, 0, 0.085, 0.397, 0.152)
      box(gun, brass, d * 0.292, 0.175, 0, 0.019, 0.336, 0.042)
    }
  }
  if (mortar)
    for (let i = 0; i < 8; i++) {
      const rib = group(gun)
      rib.rotation.y = (pi * i) / 4
      box(rib, brass, 0, 0.232, 0.241, 0.033, 0.447, 0.042).rotation.x = -0.143
    }
}

function harpoon(g: T.Group, path?: Path) {
  const twin = path === 'Twin Hooks',
    anchor = path === 'Keelhaul'
  cyl(g, wood, 0, 0.522, 0, 0.24, 0.277, 0.263, 8)
  for (const y of [0.458, 0.568]) cyl(g, turquoise, 0, y, 0, 0.298, 0.298, 0.07, 9)
  post(g, iron, [-0.379, 0.628, -0.197], [0.379, 0.628, -0.197], 0.151, 9)
  const bow = group(g, 0, 0.726, 0)
  bow.rotation.x = -0.096
  box(bow, wood, 0, 0, -0.081, twin ? 0.593 : 0.31, 0.162, 1.122)
  for (const s of [-1, 1]) {
    post(g, brass, [s * 0.326, 0.628, -0.197], [s * 0.405, 0.628, -0.197], 0.162, 9)
    post(g, steel, [s * 0.405, 0.628, -0.197], [s * 0.414, 0.628, -0.197], 0.099, 9)
    post(bow, turquoise, [0, 0, 0.286], [s * 0.477, 0, 0.221], 0.112, 5)
    post(bow, turquoise, [s * 0.468, 0, 0.23], [s * 0.759, 0, -0.031], 0.084, 5)
    post(bow, brass, [s * 0.728, 0, -0.021], [s * 0.812, 0, 0.001], 0.071, 5)
    post(bow, brass, [s * 0.132, 0.082, 0.326], [s * 0.483, 0.072, 0.255], 0.027)
    post(bow, cream, [s * 0.774, 0, -0.016], [0, 0.092, -0.596], 0.015)
  }
  for (const x of twin ? [-0.21, 0.21] : [0]) {
    const bolt = group(bow, x, 0.12, 0)
    box(bolt, iron, 0, 0, -0.039, 0.149, 0.084, 1.21)
    box(bolt, steel, 0, 0.043, 0.102, 0.075, 0.032, 1.044)
    for (const z of [-0.434, 0.41]) box(bolt, brass, 0, 0, z, 0.159, 0.112, 0.083)
    cyl(bolt, anchor ? brass : mint, 0, 0, 0.767, 0.002, 0.17, 0.48, 4).rotation.x = pi / 2
    for (const s of [-1, 1]) {
      post(bolt, anchor ? brass : mint, [0, 0, 0.788], [s * 0.156, 0, 0.509], 0.043, 4)
      box(bolt, turquoise, s * 0.081, 0.046, -0.496, 0.066, 0.082, 0.241).rotation.y = -s * 0.346
      if (anchor) {
        post(bolt, brass, [0, 0, 0.524], [s * 0.338, 0, 0.661], 0.062)
        cyl(bolt, mint, s * 0.334, 0, 0.711, 0.002, 0.104, 0.255, 4).rotation.x = 1.368
      }
    }
  }
}
function storm(g: T.Group, path?: Path) {
  const fork = path === 'Arc Relay',
    vortex = path === 'Maelstrom'
  turn(
    g,
    cobalt,
    [
      [0.364, 0.387],
      [0.29, 0.496],
      [0.164, 0.843],
      [0.286, 0.941],
      [0, 0.986],
    ],
    9,
  )
  for (let i = 0; i < 4; i++) {
    const y = 0.485 + i * 0.133
    cyl(g, brass, 0, y, 0, 0.346 - i * 0.018, 0.369 - i * 0.018, 0.057, 10)
    cyl(g, electric, 0, y + 0.054, 0, 0.278 - i * 0.019, 0.295 - i * 0.019, 0.046, 10)
  }
  for (const s of [-1, 1]) {
    post(g, iron, [s * 0.367, 0.401, 0], [s * 0.352, 0.875, 0], 0.058)
    post(g, brass, [s * 0.352, 0.86, 0], [s * (fork ? 0.554 : 0.392), 1.269, 0], 0.045)
    stone(g, mint, s * (fork ? 0.554 : 0.392), 1.271, 0, 0.07, 0.07, 0.07)
    if (fork) post(g, brass, [0, 0.89, 0], [s * 0.237, 1.116, 0], 0.087)
  }
  for (const x of fork ? [-0.253, 0.253] : [0]) {
    const crystal = group(g, x, 1.335, 0)
    if (fork) crystal.scale.set(0.654, 0.923, 0.654)
    const gem = part(crystal, new T.OctahedronGeometry(0.311), electric, 0, 0, 0)
    gem.scale.y = 1.509
    gem.rotation.y = 0.4
    cyl(crystal, mint, 0, 0.346, 0, 0.004, 0.107, 0.253, 4).rotation.y = 0.4
    ring(crystal, brass, 0, -0.233, 0, 0.173, 0.029, 9)
  }
  if (vortex) {
    const orbit = group(g, 0, 1.38, 0)
    orbit.rotation.set(0.27, 0, -0.307)
    ring(orbit, electric, 0, 0, 0, 0.559, 0.053)
    ring(orbit, brass, 0, 0, 0, 0.461, 0.033)
    for (let i = 0; i < 4; i++) {
      const node = group(orbit)
      node.rotation.y = (i * pi) / 2
      part(node, new T.OctahedronGeometry(0.11), mint, 0, 0, 0.563)
    }
  }
}

// Keep the footing still when the gun tracks a target and recoils.
export function towerModel(kind: number, rank: number, path?: Path) {
  const base = carriage(kind, rank)
  const head = new T.Group()
  ;[cannon, harpoon, storm][kind](head, path)
  base.add(bake(head))
  return base
}
