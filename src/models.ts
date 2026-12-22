import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { pi } from './island.ts'

const wood = 0x965431,
  brass = 0xf2ac48,
  iron = 0x243345,
  steel = 0x506079,
  red = 0xcc3927,
  cream = 0xffefca,
  rock = 0x62637a
export const flat = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: T.DoubleSide })
export const plain = (color: number) => new T.MeshBasicMaterial({ color })
const paints = new Map<number, T.MeshLambertMaterial>()
export function part(
  parent: T.Object3D,
  geometry: T.BufferGeometry,
  c: number | T.Material,
  x: number,
  y: number,
  z: number,
) {
  if (typeof c === 'number' && !paints.has(c))
    paints.set(c, new T.MeshLambertMaterial({ color: c, flatShading: true }))
  const m = new T.Mesh(geometry, typeof c === 'number' ? paints.get(c) : c)
  m.position.set(x, y, z)
  parent.add(m)
  return m
}
export const box = (
  p: T.Object3D,
  c: number | T.Material,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
) => part(p, new T.BoxGeometry(w, h, d), c, x, y, z)
export const cyl = (
  p: T.Object3D,
  c: number | T.Material,
  x: number,
  y: number,
  z: number,
  top: number,
  base: number,
  h: number,
  n = 12,
) => part(p, new T.CylinderGeometry(top, base, h, n), c, x, y, z)
export function stone(
  p: T.Object3D,
  c: number,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  turn = 0,
) {
  const m = part(p, new T.DodecahedronGeometry(1), c, x, y, z)
  m.scale.set(w, h, d)
  m.rotation.set(0.12, turn, 0.16)
  return m
}
export function post(p: T.Object3D, c: number, a: number[], b: number[], r: number, n = 6) {
  const start = new T.Vector3(...a),
    end = new T.Vector3(...b)
  const mid = start.clone().lerp(end, 0.5)
  const m = cyl(p, c, mid.x, mid.y, mid.z, r, r, start.distanceTo(end), n)
  m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), end.sub(start).normalize())
  return m
}
export function group(parent: T.Object3D, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  g.position.set(x, y, z)
  parent.add(g)
  return g
}
// Bake the little hand-built details into one draw call per moving assembly.
export function bake(root: T.Group) {
  root.updateMatrixWorld()
  const geos: T.BufferGeometry[] = []
  root.traverse((obj) => {
    if (!(obj instanceof T.Mesh)) return
    const g = obj.geometry.index ? obj.geometry.toNonIndexed() : obj.geometry
    g.applyMatrix4(obj.matrixWorld)
    g.deleteAttribute('uv')
    const colors = new Float32Array(g.attributes.position.count * 3)
    for (let i = 0; i < colors.length; i += 3) obj.material.color.toArray(colors, i)
    g.setAttribute('color', new T.BufferAttribute(colors, 3))
    geos.push(g)
  })
  const mesh = new T.Mesh(mergeGeometries(geos), flat)
  mesh.castShadow = mesh.receiveShadow = true
  return mesh
}
export function pine(p: T.Group, x: number, y: number, z: number, h: number, seed: number) {
  const g = group(p, x, y, z)
  g.rotation.z = Math.sin(seed) * 0.09
  cyl(g, 0x653d31, 0, h * 0.2, 0, h * 0.031, h * 0.056, h * 0.48, 6)
  const palette = [
    [0x10514a, 0x12705b, 0x2a8b61],
    [0x16454a, 0x155349, 0x177859],
    [0x1b624b, 0x268156, 0x4c9956],
  ][seed % 3]
  for (let i = 0; i < 3; i++) {
    cyl(
      g,
      palette[i],
      0,
      h * (0.41 + i * 0.205),
      0,
      0.001,
      h * (0.268 - i * 0.052),
      h * (0.51 - i * 0.04),
      7,
    ).rotation.y = i * 0.65 + seed
  }
}
export const lampY = 4.12
export function lighthouse() {
  const g = new T.Group()
  cyl(g, rock, 0, 0.14, 0, 0.91, 1.03, 0.28, 16)
  cyl(g, iron, 0, 0.29, 0, 0.86, 0.9, 0.1, 16)
  for (let i = 0; i < 5; i++)
    cyl(g, i % 2 ? red : cream, 0, 0.64 + i * 0.6, 0, 0.79 - (i + 1) * 0.058, 0.79 - i * 0.058, 0.601, 24)
  cyl(g, cream, 0, 3.37, 0, 0.77, 0.5, 0.18, 20)
  cyl(g, iron, 0, 3.52, 0, 0.87, 0.82, 0.14, 20)
  cyl(g, brass, 0, 3.61, 0, 0.86, 0.86, 0.046, 20)
  cyl(g, iron, 0, 3.71, 0, 0.5, 0.56, 0.18, 16)
  cyl(g, 0xffcb58, 0, lampY, 0, 0.42, 0.42, 0.73)
  for (let i = 0; i < 16; i++) {
    const a = (i * pi) / 8,
      b = ((i + 1) * pi) / 8
    const x = Math.cos(a),
      z = Math.sin(a)
    cyl(g, iron, x * 0.798, 3.8, z * 0.798, 0.021, 0.027, 0.42, 5)
    post(g, iron, [0.8 * x, 4, z * 0.8], [0.8 * Math.cos(b), 4, 0.8 * Math.sin(b)], 0.031)
    if (i % 2 === 0) cyl(g, iron, x * 0.445, 4.1, z * 0.445, 0.035, 0.035, 0.76, 6)
  }
  cyl(g, iron, 0, 4.5, 0, 0.61, 0.61, 0.105, 16)
  cyl(g, red, 0, 4.74, 0, 0.085, 0.65, 0.43, 16)
  cyl(g, iron, 0, 5.1, 0, 0.023, 0.045, 0.41, 8)
  stone(g, brass, 0, 4.97, 0, 0.116, 0.116, 0.116)
  for (let i = 0; i < 3; i++) {
    const groupW = group(g)
    groupW.rotation.y = [1.09, -0.45, 0.67][i]
    const y = 1.21 + i * 0.79,
      r = 0.728 - i * 0.078
    box(groupW, iron, 0, y, r, 0.18, 0.34, 0.072)
    box(groupW, 0xffac38, 0, y, r + 0.043, 0.096, 0.23, 0.01)
    box(groupW, rock, 0, y - 0.163, r + 0.028, 0.255, 0.045, 0.115)
  }
  const door = group(g)
  door.rotation.y = 0.08
  box(door, iron, 0, 0.51, 0.77, 0.42, 0.77, 0.12)
  box(door, wood, 0, 0.5, 0.84, 0.32, 0.66, 0.045)
  box(door, brass, 0, 0.66, 0.865, 0.19, 0.17, 0.02)
  for (let i = 0; i < 3; i++) box(door, rock, 0, 0.055 + i * 0.1, 1.19 - i * 0.14, 0.62, 0.11, 0.18)
  const house = group(g, -1.43, 0.04, 0.11)
  house.rotation.y = -0.37
  box(house, cream, 0, 0.46, 0, 1.64, 0.91, 1.08)
  box(house, rock, 0, 0.08, 0, 1.73, 0.19, 1.16)
  for (const s of [-1, 1]) {
    box(house, 0xad3524, 0, 1.13, s * 0.345, 1.98, 0.14, 0.88).rotation.x = s * 0.62
    box(house, 0x743627, 0, 0.89, s * 0.703, 2, 0.13, 0.105)
    for (let i = -3; i <= 3; i++)
      box(house, red, i * 0.275, 1.19, s * 0.386, 0.042, 0.047, 0.91).rotation.x = s * 0.62
    box(house, iron, 0.44 * s, 0.51, 0.55, 0.34, 0.45, 0.05)
    box(house, 0xffb641, 0.44 * s, 0.5, 0.59, 0.248, 0.32, 0.029)
    box(house, wood, 0.44 * s, 0.5, 0.619, 0.03, 0.34, 0.028)
  }
  box(house, 0x753e35, -0.56, 1.47, -0.2, 0.23, 0.7, 0.22)
  box(house, 0x422f34, -0.56, 1.85, -0.2, 0.31, 0.11, 0.29)
  box(house, wood, 0, 0.43, 0.57, 0.32, 0.69, 0.09)
  return bake(g)
}

export function pad(high: boolean) {
  const g = new T.Group()
  cyl(g, 0x424258, 0, -0.38, 0, 0.867, 0.97, 0.91, 10)
  cyl(g, 0x9e8971, 0, 0.087, 0, 0.85, 0.885, 0.14, 10)
  cyl(g, 0x4b5057, 0, 0.167, 0, 0.762, 0.762, 0.035, 20)
  for (let i = 0; i < 10; i++) {
    const a = (i * pi) / 5
    const s = group(g)
    s.rotation.y = a
    box(s, i % 2 === 0 ? 0xffdc95 : 0xd9c39d, 0, 0.205, 0.717, 0.426, 0.115, 0.151)
    if (i % 5 === 0) box(s, high ? brass : 0x948770, 0, 0.12, 0.859, 0.18, 0.17, 0.038)
  }
  cyl(g, high ? brass : 0xba925c, 0, 0.203, 0, 0.57, 0.57, 0.04, 20)
  cyl(g, 0x44423d, 0, 0.234, 0, 0.53, 0.53, 0.04, 20)
  return bake(g)
}
export function towerModel(kind: number, rank: number) {
  const g = new T.Group()
  cyl(g, wood, 0, 0.17, 0, 0.45, 0.55, 0.34, 8)
  cyl(g, iron, 0, 0.34, 0, 0.47, 0.51, 0.11)
  for (let i = 0; i < rank; i++)
    cyl(g, brass, 0, 0.075 + i * 0.085, 0, 0.55 - i * 0.024, 0.558 - i * 0.024, 0.04, 8)
  if (kind === 0) {
    for (const s of [-1, 1]) {
      box(g, wood, 0.295 * s, 0.56, 0, 0.129, 0.465, 0.67)
      post(g, brass, [s * 0.3, 0.66, 0], [s * 0.398, 0.66, 0], 0.104)
    }
    const barrel = group(g, 0, 0.717, 0.11)
    barrel.rotation.x = pi * 0.39
    cyl(barrel, iron, 0, 0.11, 0, 0.201, 0.297, 1.06)
    for (const y of [-0.29, 0.11, 0.61]) cyl(barrel, brass, 0, y, 0, 0.29 - y * 0.09, 0.29 - y * 0.09, 0.084)
    cyl(barrel, 0x0a0e19, 0, 0.66, 0, 0.152, 0.152, 0.029)
  } else if (kind === 1) {
    cyl(g, wood, 0, 0.593, 0, 0.13, 0.26, 0.4)
    post(g, iron, [0, 0.75, -0.51], [0, 0.88, 0.79], 0.093)
    cyl(g, 0xc6f8ee, 0, 0.91, 0.81, 0.005, 0.179, 0.47, 4).rotation.x = 1.46
    for (const s of [-1, 1]) {
      post(g, brass, [0, 0.75, 0.26], [s * 0.65, 0.77, 0], 0.066)
      post(g, cream, [s * 0.65, 0.77, 0], [0, 0.75, -0.473], 0.015)
    }
  } else {
    cyl(g, steel, 0, 0.66, 0, 0.16, 0.297, 0.57, 7)
    for (const y of [0.48, 0.64, 0.8, 0.96]) cyl(g, brass, 0, y, 0, 0.321, 0.321, 0.06)
    part(g, new T.OctahedronGeometry(0.316), 0x58ebff, 0, 1.32, 0).scale.y = 1.53
    for (const s of [-1, 1]) post(g, brass, [s * 0.2, 0.94, 0], [s * 0.387, 1.35, 0], 0.042)
  }
  return bake(g)
}
export function enemyModel(kind: number) {
  const g = new T.Group()
  const large = kind >= 2
  cyl(g, [0x443758, 0x8b2d4e, iron, 0x622041][kind], 0, 0.243, 0, 0.196, 0.24, 0.45, 7)
  stone(g, large ? steel : 0x4e6579, 0, 0.51, 0, 0.247, 0.245, 0.23)
  box(g, iron, 0, 0.507, 0.157, 0.353, 0.14, 0.116)
  for (const s of [-1, 1]) {
    box(g, 0xff6323, 0.082 * s, 0.516, 0.221, 0.062, 0.08, 0.03)
    stone(g, large ? steel : 0x5c4560, s * 0.224, 0.322, 0, 0.12, 0.16, 0.16)
  }
  if (large) cyl(g, brass, 0, 0.591, 0, 0.26, 0.265, 0.047)
  if (kind === 3) {
    box(g, iron, 0, 0.71, 0, 0.77, 0.113, 0.283)
    box(g, iron, 0, 0.79, 0, 0.485, 0.129, 0.279)
    box(g, brass, 0, 0.794, 0.16, 0.118, 0.11, 0.03)
    post(g, brass, [0.28, 0.13, 0], [0.36, 0.85, 0], 0.039)
  }
  g.scale.setScalar([1, 0.83, 1.25, 2][kind])
  return bake(g)
}
