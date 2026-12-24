import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { pi } from './island.ts'

export const wood = 0x945034,
  brass = 0xffb747,
  iron = 0x1a3041,
  steel = 0x506079,
  red = 0xdf3924,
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
    // Paint a cooler, darker foot on each carved piece. The gradient lives in
    // the merged vertex buffer so a whole miniature still uses one material.
    const p = g.attributes.position
    const cap = obj.userData.cap as T.Color | undefined
    let low = Infinity,
      high = -Infinity
    for (let j = 0; j < p.count; j++) {
      low = Math.min(low, p.getY(j))
      high = Math.max(high, p.getY(j))
    }
    const height = Math.max(0.12, high - low)
    for (let j = 0; j < p.count; j++) {
      const { r, g: green, b } = cap && g.attributes.normal.getY(j) > 0.54 ? cap : obj.material.color
      const shade = (high - p.getY(j)) / height
      colors[3 * j] = r * (1 - 0.33 * shade)
      colors[3 * j + 1] = green * (1 - 0.26 * shade)
      colors[3 * j + 2] = b * (1 - 0.13 * shade)
    }
    g.setAttribute('color', new T.BufferAttribute(colors, 3))
    geos.push(g)
  })
  const mesh = new T.Mesh(mergeGeometries(geos), flat)
  mesh.castShadow = mesh.receiveShadow = true
  return mesh
}
// Revolved profiles let the lantern, gun barrels and brass fittings have
// flared rims and bevels without stacks of overlapping caps.
export function turn(p: T.Object3D, color: number, profile: [number, number][], sides = 16) {
  return part(
    p,
    new T.LatheGeometry(
      profile.map(([r, h]) => new T.Vector2(r, h)),
      sides,
    ),
    color,
    0,
    0,
    0,
  )
}
export function ring(
  p: T.Object3D,
  color: number,
  x: number,
  y: number,
  z: number,
  r: number,
  thickness: number,
  segments = 16,
) {
  const m = part(p, new T.TorusGeometry(r, thickness, 5, segments), color, x, y, z)
  m.rotation.x = pi / 2
  return m
}
export function lifebelt(p: T.Object3D, x: number, y: number, z: number, r: number) {
  const belt = group(p, x, y, z)
  ring(belt, red, 0, 0, 0, r, 0.29 * r).rotation.x = 0
  for (let i = 0; i < 4; i++) {
    const band = group(belt)
    band.rotation.z = pi * (0.25 + i * 0.5)
    box(band, cream, 0, r, 0, 0.49 * r, 0.61 * r, 0.61 * r)
  }
  return belt
}
export function pine(p: T.Group, x: number, y: number, z: number, h: number, seed: number, biome: number) {
  const g = group(p, x, y, z)
  g.rotation.z = Math.sin(seed) * 0.09
  cyl(g, 0x653d31, 0, h * 0.2, 0, h * 0.031, h * 0.056, h * 0.48, 6)
  const palette =
    biome === 1
      ? [
          [0x9a3220, 0xd64520, 0xfe8e21],
          [0xa95316, 0xe68e15, 0xffc335],
          [0x5d311e, 0xb23720, 0xed4922],
        ][seed % 3]
      : biome === 2
        ? [0x16515b, 0x3f8c96, 0xf1ffff]
        : [
            [0x10514a, 0x12705b, 0x2a8b61],
            [0x16454a, 0x155349, 0x177859],
            [0x1b624b, 0x268156, 0x4c9956],
          ][seed % 3]
  // Alternating long and short boughs give each tier a broken hem.
  for (let i = 0; i < 4; i++) {
    const crown = i === 3
    const radius = h * (0.289 - i * 0.043)
    const tier = cyl(
      g,
      palette[Math.min(i, 2)],
      0,
      h * (0.352 + i * 0.161),
      0,
      0,
      radius,
      h * (0.475 - i * 0.026),
      14,
    )
    tier.rotation.y = seed + i * 0.74
    const v = tier.geometry.attributes.position
    for (let k = 0; k < v.count; k++) {
      const a = Math.atan2(v.getX(k), v.getZ(k))
      if (v.getY(k) > 0) {
        v.setX(k, crown ? 0.031 * h : 0)
      } else if (Math.hypot(v.getX(k), v.getZ(k)) > 0) {
        const lobe = Math.cos(a * 7) > 0
        const reach = (lobe ? 1 : 0.726) + 0.065 * Math.sin(3 * a + seed)
        v.setXYZ(k, v.getX(k) * reach, v.getY(k) + (lobe ? 0.014 : 0.117) * h, v.getZ(k) * reach)
      }
    }
  }
}

// Wings hinge at the shoulder. Dark primaries stay visible against foam.
export function gull() {
  const bird = new T.Group()
  for (const d of [-1, 1]) {
    const wing = new T.Group()
    stone(wing, cream, d * 0.139, 0, 0, 0.178, 0.028, 0.085).rotation.set(0, -d * 0.18, d * 0.16)
    stone(wing, cream, d * 0.285, -0.004, -0.005, 0.15, 0.023, 0.06).rotation.set(0, d * 0.43, -d * 0.26)
    stone(wing, iron, d * 0.391, -0.037, -0.059, 0.091, 0.017, 0.039).rotation.set(0, d * 0.58, -d * 0.27)
    bird.add(bake(wing))
  }
  const body = new T.Group()
  stone(body, 0xf5f0e0, 0, 0, 0, 0.053, 0.048, 0.151)
  stone(body, cream, 0, 0.031, 0.113, 0.046, 0.048, 0.053)
  post(body, brass, [0, 0.025, 0.135], [0, 0.018, 0.208], 0.019, 4)
  stone(body, 0xe1e8f1, 0, 0, -0.156, 0.073, 0.017, 0.095)
  bird.add(bake(body))
  bird.traverse((m) => (m.castShadow = false))
  return bird
}
