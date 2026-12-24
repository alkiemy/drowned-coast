import * as T from 'three'
import { pi } from './island.ts'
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
} from './models.ts'

const dark = 0x10172b,
  bone = 0xc5e4cc,
  fire = 0xff5324,
  verdigris = 0x167172,
  wine = 0x962538
export const crewScale = [1, 0.88, 1.23, 1.9]

function skull(p: T.Group, admiral: boolean) {
  stone(p, bone, 0, 0.633, 0.03, 0.249, 0.21, 0.219)
  box(p, bone, 0, 0.534, 0.147, 0.236, 0.125, 0.116)
  for (const s of [-1, 1]) {
    stone(p, dark, s * 0.096, 0.636, 0.206, 0.103, 0.093, 0.06).rotation.z = s * 0.16
    box(p, fire, s * 0.093, 0.638, 0.256, 0.066, 0.054, 0.022).rotation.z = s * 0.18
    box(p, cream, s * 0.093, 0.64, 0.269, 0.022, 0.042, 0.008)
    box(p, iron, s * 0.047, 0.494, 0.205, 0.016, 0.051, 0.012)
    if (admiral || s === 1) ring(p, brass, s * 0.222, 0.56, 0.061, 0.043, 0.012, 8).rotation.x = 0
  }
  cyl(p, dark, 0, 0.556, 0.221, 0.005, 0.028, 0.05, 3)
}

function bicorne(g: T.Group) {
  cyl(g, dark, 0, 0.851, 0, 0.204, 0.283, 0.216, 9)
  for (const s of [-1, 1]) {
    // The rolled brim turns up at each end for the admiral's profile.
    const brim = group(g, 0, 0.746, 0.169 * s)
    brim.rotation.x = s * 0.22
    box(brim, iron, 0, 0.071, 0, 0.53, 0.178, 0.147)
    for (const d of [-1, 1]) {
      box(brim, iron, d * 0.287, 0.109, 0, 0.257, 0.179, 0.127).rotation.z = d * 0.381
      post(brim, brass, [d * 0.15, 0.157, 0], [d * 0.382, 0.247, 0], 0.027)
    }
    post(brim, brass, [-0.17, 0.155, 0], [0.17, 0.155, 0], 0.026)
    box(brim, brass, 0, 0, s * 0.081, 0.502, 0.027, 0.019)
  }
  const badge = group(g, 0, 0.864, 0.293)
  for (const s of [-1, 1]) box(badge, brass, 0, 0, 0, 0.203, 0.025, 0.013).rotation.z = s * 0.65
  stone(badge, cream, 0, 0.013, 0.02, 0.068, 0.057, 0.027)
  for (const s of [-1, 1]) box(badge, dark, s * 0.026, 0.017, 0.045, 0.028, 0.023, 0.008)
  stone(g, red, -0.263, 0.996, -0.069, 0.068, 0.191, 0.049).rotation.z = 0.65
  stone(g, fire, -0.365, 1.112, -0.079, 0.056, 0.143, 0.037).rotation.z = 1.22
}

function divingSuit(g: T.Group) {
  for (const s of [-1, 1]) {
    const tank = group(g, s * 0.117, 0.424, -0.204)
    cyl(tank, verdigris, 0, 0, 0, 0.092, 0.092, 0.433, 7)
    for (const y of [-0.163, 0.164]) cyl(tank, brass, 0, y, 0, 0.096, 0.096, 0.038, 7)
    post(tank, iron, [0, 0.215, 0], [s * 0.087, 0.296, 0.14], 0.032)
    stone(g, verdigris, s * 0.267, 0.413, 0, 0.152, 0.142, 0.174)
    cyl(g, brass, s * 0.273, 0.397, 0, 0.136, 0.145, 0.047, 8)
    stone(g, steel, s * 0.337, 0.258, 0.113, 0.113, 0.121, 0.132)
  }
  cyl(g, brass, 0, 0.507, 0, 0.316, 0.298, 0.068)
  const helmet = group(g, 0, 0.708, 0)
  stone(helmet, 0xd58438, 0, 0, 0, 0.315, 0.298, 0.3)
  ring(helmet, brass, 0, 0.213, 0, 0.175, 0.025, 10)
  cyl(helmet, verdigris, 0, 0.239, 0, 0.121, 0.153, 0.055, 10)
  for (const s of [-1, 1]) {
    post(helmet, brass, [s * 0.2, 0, 0], [s * 0.305, 0, 0], 0.115, 8)
    post(helmet, iron, [s * 0.305, 0, 0], [s * 0.328, 0, 0], 0.071, 8)
  }
  const port = group(helmet, 0, 0, 0.241)
  port.rotation.x = pi / 2
  cyl(port, dark, 0, 0, 0, 0.18, 0.196, 0.065)
  ring(port, brass, 0, 0.039, 0, 0.183, 0.028)
  for (const s of [-1, 1]) {
    box(port, fire, s * 0.075, 0.041, 0, 0.084, 0.01, 0.084)
    post(port, 0x95552e, [s * 0.113, 0.048, -0.121], [s * 0.113, 0.048, 0.121], 0.014)
  }
  post(port, brass, [0, 0.05, -0.167], [0, 0.05, 0.168], 0.018)
}

function sailor(g: T.Group, kind: number) {
  const captain = kind === 3,
    runner = kind === 1
  skull(g, captain)
  if (captain) bicorne(g)
  else if (runner) {
    stone(g, wine, 0, 0.7, -0.038, 0.287, 0.212, 0.306)
    cyl(g, red, 0, 0.742, 0.006, 0.237, 0.27, 0.087, 9)
    box(g, red, 0, 0.516, 0.188, 0.309, 0.112, 0.132)
    for (const s of [-1, 1]) {
      const sash = group(g, 0.12 * s, 0.527, -0.16)
      sash.rotation.set(0.33 + s * 0.125, -0.267 * s, 0)
      box(sash, red, 0, 0, -0.181, 0.139, 0.042, 0.389)
      box(sash, fire, 0, 0.023, -0.38, 0.136, 0.03, 0.058)
      box(sash, wine, 0, 0, -0.468, 0.123, 0.036, 0.109)
    }
  } else {
    // Salt-stained watch cap and striped jersey
    cyl(g, verdigris, 0, 0.754, 0, 0.25, 0.261, 0.109, 10)
    cyl(g, iron, 0, 0.826, -0.026, 0.175, 0.253, 0.117, 10)
    cyl(g, cream, 0, 0.743, 0, 0.266, 0.265, 0.044, 10)
    stone(g, verdigris, 0, 0.86, -0.076, 0.175, 0.067, 0.159)
    box(g, brass, 0, 0.752, 0.266, 0.063, 0.084, 0.016)
  }
  for (const s of [-1, 1]) {
    stone(g, captain ? brass : runner ? wine : verdigris, s * 0.232, 0.401, 0, 0.105, 0.101, 0.123)
    post(g, captain ? iron : dark, [s * 0.243, 0.384, 0], [s * 0.31, 0.287, 0.135], 0.078)
    stone(g, captain ? brass : bone, s * 0.311, 0.279, 0.137, 0.067, 0.069, 0.079)
    if (captain) {
      for (let i = -1; i <= 1; i++) box(g, brass, s * 0.299, 0.37, 0.061 * i, 0.048, 0.089, 0.034)
      post(g, red, [s * 0.21, 0.477, 0.119], [s * 0.086, 0.251, 0.183], 0.041)
      for (const y of [0.317, 0.403]) box(g, brass, s * 0.05, y, 0.201, 0.029, 0.028, 0.032)
    }
  }
  const sword = group(g, -0.322, 0.287, 0.162)
  sword.rotation.set(runner ? 1.57 : 0.55, 0, 0.25)
  ring(sword, brass, 0, 0.033, 0, 0.083, 0.018, 8)
  const h = captain ? 0.59 : runner ? 0.29 : 0.373
  box(sword, steel, 0, 0.062 + h * 0.405, 0, 0.052, 0.85 * h, 0.082)
  box(sword, cream, 0, 0.063 + h * 0.405, 0.031, 0.056, 0.85 * h, 0.031)
  cyl(sword, cream, 0, 0.063 + h * 0.891, 0, 0.001, 0.062, h * 0.28, 4).rotation.x = 0.31
  if (captain) ring(g, brass, 0.319, 0.255, 0.236, 0.067, 0.019, 9).rotation.x = 0
}

export function enemyModel(kind: number) {
  const body = new T.Group()
  const coat = [0x194760, wine, iron, 0x212745][kind]
  turn(
    body,
    coat,
    [
      [0, 0.105],
      [0.255, 0.105],
      [0.19, 0.252],
      [0.228, 0.411],
      [0.165, 0.478],
      [0, 0.478],
    ],
    9,
  )
  for (const y of [0.228, 0.35])
    cyl(body, kind === 0 ? cream : kind === 1 ? red : brass, 0, y, 0, 0.224, 0.228, 0.044, 9)
  box(body, brass, 0, 0.221, 0.221, 0.094, 0.07, 0.029)
  if (kind === 2) divingSuit(body)
  else sailor(body, kind)
  const model = bake(body)
  for (const s of [-1, 1]) {
    const foot = new T.Group()
    box(foot, kind === 2 ? steel : dark, 0, -0.095, 0.031, 0.142, 0.117, 0.227)
    const boot = bake(foot)
    boot.position.set(0.102 * s, 0.154, 0)
    model.add(boot)
  }
  model.scale.setScalar(crewScale[kind])
  model.traverse((m) => (m.castShadow = false))
  return model
}
