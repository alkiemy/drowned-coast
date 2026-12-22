import * as T from 'three'
import { beacon, ground, levels, pi, roads, seas, sites, type Point } from './island.ts'
import { type Enemy, Game, type Shot, type Tower } from './game.ts'
import { makeIsland } from './land.ts'
import { makeSea } from './sea.ts'
import { box, enemyModel, group, lampY, lighthouse, pad, part, plain, towerModel } from './models.ts'

function haloTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const ctx = canvas.getContext('2d')!
  const shade = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  for (const [r, a] of [
    [0, 1],
    [0.065, 0.98],
    [0.17, 0.64],
    [0.35, 0.28],
    [0.72, 0.07],
    [1, 0],
  ])
    shade.addColorStop(r, 'rgba(255,255,255,' + a + ')')
  ctx.fillStyle = shade
  ctx.fillRect(0, 0, 128, 128)
  return new T.CanvasTexture(canvas)
}
const halo = haloTexture()
function glow(parent: T.Object3D, color: number, size: number, x = 0, y = 0, z = 0) {
  const m = new T.Sprite(
    new T.SpriteMaterial({ map: halo, color, blending: T.AdditiveBlending, depthWrite: false }),
  )
  m.position.set(x, y, z)
  m.scale.set(size, size, 1)
  m.renderOrder = 4
  parent.add(m)
  return m
}
function shaft() {
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
    vertexShader: `varying vec2 v;
    void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 v;
    void main(){
      float r=abs(v.y-.5)*2.;
      float fade=pow(1.-v.x,1.19);
      gl_FragColor=vec4(1.,.75,.29,fade*(.062+.21*(1.-r)+.33*pow(1.-r,4.)+.016*step(.974,r)));
    }`,
  })
  const geo = new T.PlaneGeometry(1, 1, 1, 1)
  const p = geo.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) + 0.5
    p.setXYZ(i, x, p.getY(i) * (0.42 + 5.5 * x), 0)
  }
  const ray = new T.Mesh(geo, mat)
  ray.renderOrder = 3
  const sheet = ray.clone()
  sheet.rotation.x = pi / 2
  ray.add(sheet)
  return ray
}
const siteHeight = (i: number) => levels[sites[i].level] + (sites[i].high ? 0.27 : 0)
const v = (p: Point, h: number) => new T.Vector3(p.x, h, p.z)
const pointAt = (p: Point, offset = 0) => v(p, ground(p.x, p.z) + offset)
const yLamp = levels[0] + lampY
const screenVec = new T.Vector3()
const danger = plain(0xfe5746)
const modelCache = new Map<string, T.Mesh>()
function instance(key: string, make: () => T.Mesh) {
  if (!modelCache.has(key)) modelCache.set(key, make())
  return modelCache.get(key)!.clone()
}
export class View {
  renderer: T.WebGLRenderer
  backdrop?: HTMLCanvasElement
  scenery = new T.Group()
  lastFrame = ''
  scene = new T.Scene()
  camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 130)
  boat: T.Mesh
  sea: ReturnType<typeof makeSea>
  pads: T.Mesh[] = []
  beams = [shaft(), shaft()]
  units = new Map<Enemy, T.Group>()
  batteries = new Map<Tower, T.Group>()
  effects: { root: T.Group; life: number; duration: number }[] = []
  markers: T.Group[] = []
  gulls: T.Group[] = []
  ring = new T.Group()
  padScreen: { x: number; y: number }[] = []
  heading = 0
  zoom = 1
  pan = new T.Vector3()
  scale = 1
  time = 0
  width = 0
  height = 0
  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new T.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    })
    const gl = this.renderer.getContext()
    const extension = gl.getExtension('WEBGL_debug_renderer_info')
    const software =
      extension && /swiftshader|llvmpipe|software/i.test(gl.getParameter(extension.UNMASKED_RENDERER_WEBGL))
    if (software) {
      this.backdrop = document.createElement('canvas')
      this.backdrop.id = 'backdrop'
      canvas.before(this.backdrop)
    }
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = software ? T.BasicShadowMap : T.PCFShadowMap
    this.renderer.shadowMap.autoUpdate = false
    const scene = this.scene
    scene.add(this.scenery)
    scene.add(new T.HemisphereLight(0xfff7ef, 0xa6c8f5, 1.62))
    const sun = new T.DirectionalLight(0xffecc5, 2.24)
    sun.position.set(-8, 13, 6)
    sun.castShadow = true
    Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 0.3, far: 45 })
    sun.shadow.mapSize.set(2048, 2048)
    sun.shadow.bias = -0.0003
    sun.shadow.normalBias = 0.022
    scene.add(sun)
    const { reefs, boat } = makeIsland(this.scenery)
    this.sea = makeSea(reefs)
    this.boat = boat
    this.scenery.add(boat)
    this.scenery.add(this.sea)
    const light = lighthouse()
    light.position.copy(v(beacon, levels[0]))
    this.scenery.add(light)
    glow(scene, 0xffa120, 4.2, beacon.x, yLamp, beacon.z + 0.36)
    glow(scene, 0xffe77c, 1.87, beacon.x, yLamp, beacon.z + 0.47)
    for (const p of this.beams) {
      p.position.copy(v(beacon, yLamp))
      scene.add(p)
    }
    for (const [i, s] of sites.entries()) {
      const m = instance('pad' + s.high, () => pad(s.high))
      m.position.copy(v(s, siteHeight(i)))
      this.scenery.add(m)
      this.pads.push(m)
    }
    const border = new T.MeshBasicMaterial({
      color: 0xffe4a2,
      transparent: true,
      opacity: 0.93,
      depthTest: false,
      depthWrite: false,
    })
    const fill = border.clone()
    fill.opacity = 0.12
    part(this.ring, new T.RingGeometry(0.99, 1, 80), border, 0, 0, 0).rotation.x = -pi / 2
    part(this.ring, new T.CircleGeometry(1, 80), fill, 0, 0, 0).rotation.x = -pi / 2
    this.ring.children.forEach((c) => (c.renderOrder = 5))
    scene.add(this.ring)
    const arrow = plain(0xfff0b6)
    for (const r of roads) {
      const path = group(scene)
      for (let d = 2.1; d < r.points.at(-1)!.d; d += 0.82) {
        const p = r.at(d),
          next = r.at(d - 0.19),
          pos = pointAt(p, 0.114)
        const g = group(path, pos.x, pos.y, pos.z)
        g.userData.d = d
        g.rotation.y = Math.atan2(next.x - p.x, next.z - p.z)
        for (const s of [-1, 1]) box(g, arrow, s * 0.074, 0, 0, 0.068, 0.027, 0.214).rotation.y = -s * 0.87
      }
      this.markers.push(path)
    }
    const wing = plain(0xfff8de)
    for (let i = 0; i < 6; i++) {
      const bird = group(scene)
      for (const side of [-1, 1]) {
        const half = group(bird)
        box(half, wing, side * 0.122, 0, 0, 0.26, 0.03, 0.066)
        box(half, wing, side * 0.312, -0.034, 0.031, 0.172, 0.022, 0.048).rotation.z = -side * 0.42
      }
      this.gulls.push(bird)
    }
    this.renderer.shadowMap.needsUpdate = true
    this.resize()
  }
  resize() {
    this.width = innerWidth
    this.height = innerHeight
    this.renderer.setPixelRatio(
      Math.min(window.devicePixelRatio, 1.7, (this.backdrop ? 1470 : 2200) / this.width),
    )
    this.renderer.setSize(this.width, this.height, false)
  }
  reset() {
    this.heading = 0
    this.zoom = 1
    this.pan.set(0, 0, 0)
  }
  project(point: T.Vector3) {
    const { x, y } = screenVec.copy(point).project(this.camera)
    return { x: (x * 0.5 + 0.5) * this.width, y: (0.5 - y * 0.5) * this.height }
  }
  landing(lane: number, level: number) {
    const p = roads[lane].ends[level]
    return this.project(v(p, seas[level] + 0.38))
  }
  atScreen(x: number, y: number) {
    const p = new T.Vector3((x / this.width) * 2 - 1, 1 - (y / this.height) * 2, 0).unproject(this.camera)
    const dir = this.camera.getWorldDirection(new T.Vector3())
    const plane = levels[0] - 0.12
    return p.addScaledVector(dir, (plane - p.y) / dir.y)
  }
  move(dx: number, dy: number) {
    const delta = new T.Vector3(-dx, 0, -dy / 0.625).applyAxisAngle(new T.Vector3(0, 1, 0), this.heading)
    this.pan.addScaledVector(delta, 1 / this.scale).clampLength(0, 11)
  }
  frame(g: Game) {
    const t = g.phase === 'tide' ? g.tide : 1
    const k = g.level - 1 + t * t * (3 - 2 * t)
    const mobile = this.width < 700 && this.height > this.width
    const h =
      Math.max(
        (13.55 + 2.88 * k) * (this.height < 580 ? 1.15 : 1),
        ((17.5 + 4.28 * k) * this.height) / this.width,
      ) / this.zoom
    const w = (h * this.width) / this.height,
      c = this.camera
    this.scale = this.height / h
    c.left = -w / 2
    c.right = w / 2
    c.top = h / 2
    c.bottom = -h / 2
    c.updateProjectionMatrix()
    const target = new T.Vector3(0, 1.24 - 0.55 * k - (mobile ? 0.045 * h : 0), 0.24 + k * 0.32).add(this.pan)
    const pitch = 0.664
    c.position
      .set(
        Math.sin(this.heading) * Math.cos(pitch),
        Math.sin(pitch),
        Math.cos(this.heading) * Math.cos(pitch),
      )
      .multiplyScalar(56)
      .add(target)
    c.lookAt(target)
    c.updateMatrixWorld()
    this.sea.position.y = T.MathUtils.lerp(seas[Math.max(0, g.level - 1)], seas[g.level], t * t * (3 - 2 * t))
    this.sea.material.uniforms.time.value = this.time
    this.boat.position.set(3.55, Math.max(-1.27, this.sea.position.y + 0.022), 6.57)
    this.padScreen = this.pads.map((m) => this.project(m.position.clone().add(new T.Vector3(0, 0.31, 0))))
    for (let i = 0; i < sites.length; i++) {
      const visible = levels[sites[i].level] > this.sea.position.y
      if (this.pads[i].visible !== visible) this.renderer.shadowMap.needsUpdate = true
      this.pads[i].visible = visible
    }
    const beams = g.beams
    this.beams.forEach((m, i) => {
      m.visible = i < beams.length
      if (!m.visible) return
      const len = 11 + 2 * k
      m.rotation.order = 'YXZ'
      m.rotation.y = -beams[i]
      m.rotation.z = -Math.atan2(yLamp - this.sea.position.y, len * 1.19)
      m.scale.set(len * 1.44, g.focused ? 1.5 : 1, 1)
    })
  }
  updateUnits(g: Game) {
    for (const [t, obj] of this.batteries)
      if (!g.towers.includes(t) || obj.userData.rank !== t.rank || obj.userData.site !== t.site) {
        this.scene.remove(obj)
        ;(obj.children[1] as T.Sprite).material.dispose()
        this.batteries.delete(t)
        this.renderer.shadowMap.needsUpdate = true
      }
    for (const t of g.towers) {
      let obj = this.batteries.get(t)
      if (!obj) {
        obj = group(this.scene)
        obj.userData = { rank: t.rank, site: t.site }
        obj.position.copy(v(sites[t.site], siteHeight(t.site) + 0.255))
        obj.add(instance('tower' + t.kind + ':' + t.rank, () => towerModel(t.kind, t.rank)))
        glow(obj, 0xffb117, 2, 0, 0.88, 0)
        this.batteries.set(t, obj)
        this.renderer.shadowMap.needsUpdate = true
      }
      obj.rotation.y = t.angle
      obj.children[1].visible = t.charged && g.phase === 'fight'
    }
    for (const [e, obj] of this.units)
      if (!g.enemies.includes(e)) {
        this.scene.remove(obj)
        const [, bar, flash] = obj.children
        for (const m of bar.children)
          if (m instanceof T.Mesh) {
            m.geometry.dispose()
            if (m.material !== danger) m.material.dispose()
          }
        ;(flash as T.Sprite).material.dispose()
        this.units.delete(e)
      }
    for (const e of g.enemies) {
      let obj = this.units.get(e)
      if (!obj) {
        obj = group(this.scene)
        const body = instance('enemy' + e.kind, () => enemyModel(e.kind))
        body.castShadow = false
        obj.add(body)
        const bar = group(obj, 0, [1, 0.89, 1.27, 2.16][e.kind], 0)
        const width = e.kind === 3 ? 1.55 : 0.73
        box(bar, plain(0x172331), 0, 0, 0, width + 0.06, 0.14, 0.023)
        box(bar, danger, 0, 0, 0.02, width, 0.081, 0.02)
        glow(obj, 0xff942c, 1.16, 0, 0.45, 0)
        this.units.set(e, obj)
      }
      obj.position.copy(pointAt(e, 0.044))
      const [body, bar, flash] = obj.children
      flash.visible = e.hit > 0
      const next = roads[e.road].at(e.d - 0.12)
      body.rotation.y = Math.atan2(next.x - e.x, next.z - e.z)
      body.position.y = 0.08 * Math.abs(Math.sin(e.d * 6))
      bar.quaternion.copy(this.camera.quaternion)
      bar.children[1].scale.x = Math.max(0, e.hp / e.max)
    }
  }
  shot(shot: Shot) {
    const root = group(this.scene)
    let from = v(sites[shot.site], siteHeight(shot.site) + 1.17)
    const color = [0xffac42, 0xfff1c2, 0x75efff][shot.kind]
    for (const p of shot.targets) {
      const to = pointAt(p, 0.37)
      const points = [from]
      if (shot.kind === 2)
        for (let i = 1; i < 8; i++)
          points.push(
            from
              .clone()
              .lerp(to, i / 8)
              .add(new T.Vector3((Math.random() - 0.5) * 0.32, Math.random() * 0.35, Math.random() * 0.22)),
          )
      points.push(to)
      const line = new T.CatmullRomCurve3(points)
      part(root, new T.TubeGeometry(line, 12, shot.charged ? 0.055 : 0.03, 4, false), plain(color), 0, 0, 0)
      glow(root, color, shot.charged ? 2.74 : 1.64, to.x, to.y, to.z)
      from = to
    }
    const duration = shot.kind === 2 ? 0.26 : 0.17
    this.effects.push({ root, duration, life: duration })
  }
  draw(g: Game, dt: number, rangeSite: number, rangeKind: number) {
    this.time += dt
    this.frame(g)
    this.updateUnits(g)
    this.effects = this.effects.filter((f) => {
      f.life -= dt
      if (f.life <= 0) {
        this.scene.remove(f.root)
        for (const m of f.root.children) {
          if (m instanceof T.Mesh) m.geometry.dispose()
          if (m instanceof T.Mesh || m instanceof T.Sprite) m.material.dispose()
        }
        return false
      }
      for (const m of f.root.children) if (m instanceof T.Sprite) m.material.opacity = f.life / f.duration
      return true
    })
    this.ring.visible = rangeSite >= 0 && rangeKind >= 0
    if (this.ring.visible) {
      this.ring.position.copy(v(sites[rangeSite], siteHeight(rangeSite) + 0.18))
      this.ring.scale.setScalar(g.range(rangeKind, rangeSite))
    }
    this.markers.forEach((path, i) => {
      path.visible = g.phase === 'plan' && (!i || g.level >= 2)
      if (!path.visible) return
      for (const m of path.children) {
        m.visible = m.userData.d < roads[i].ends[g.level].d - 0.59
        m.scale.setScalar(0.75 + 0.24 * Math.sin(this.time * 3 + m.userData.d * 1.31))
      }
    })
    this.gulls.forEach((bird, i) => {
      const a = this.time * 0.055 + (i < 3 ? 2.75 : -0.63) + i * 0.071
      const r = 8.87 + (i % 3) * 0.59
      bird.position.set(r * Math.cos(a), 2.66 + 0.32 * Math.sin(i * 4 + this.time), r * Math.sin(a) * 0.88)
      bird.rotation.y = -a
      bird.children[0].rotation.z = -0.32 * Math.sin(this.time * 5 + i)
      bird.children[1].rotation.z = -bird.children[0].rotation.z
    })
    if (this.backdrop) this.cacheScenery()
    this.renderer.render(this.scene, this.camera)
  }
  // On software WebGL, reuse a full-resolution landscape while actors move.
  // A new camera or tide invalidates the landscape, independent of simulation speed.
  cacheScenery() {
    const canvas = this.backdrop!
    const key = [
      this.width,
      this.height,
      this.heading,
      this.zoom,
      this.pan.x,
      this.pan.z,
      Math.round(this.sea.position.y * 5),
      this.pads.filter((m) => m.visible).length,
    ].join('/')
    if (this.lastFrame === key) return
    this.lastFrame = key
    const visible = this.scene.children.filter((obj) => obj.visible && !(obj instanceof T.Light))
    visible.forEach((obj) => (obj.visible = false))
    this.scenery.visible = true
    this.renderer.render(this.scene, this.camera)
    canvas.width = this.renderer.domElement.width
    canvas.height = this.renderer.domElement.height
    canvas.getContext('2d')!.drawImage(this.renderer.domElement, 0, 0)
    visible.forEach((obj) => (obj.visible = true))
    this.scenery.visible = false
  }
}
