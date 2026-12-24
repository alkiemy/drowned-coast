import { enemyModel, crewScale } from './crew.ts'
import * as T from 'three'
import { beacon, clamp, levels, pi, seas, type Island, type Point, type Site } from './island.ts'
import { type Enemy, Game, type Shot, type Tower } from './game.ts'
import { Attacks } from './attacks.ts'
import { makeIsland } from './land.ts'
import { landmark } from './landmarks.ts'
import { makeSea } from './sea.ts'
import { lampY, lighthouse, keeperLife } from './beacon.ts'
import { pad, towerModel } from './towers.ts'
import { box, group, part, plain, gull } from './models.ts'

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
const siteHeight = (s: Site) => levels[s.level] + (s.high ? 0.27 : 0)
const v = (p: Point, h: number) => new T.Vector3(p.x, h, p.z)
const yLamp = levels[0] + lampY
const screenVec = new T.Vector3()
const danger = plain(0xfe5746)
const chilled = plain(0x38cedf)
const barBack = plain(0x142338)
const barShape = new T.BoxGeometry(1, 1, 1)
const shadow = new T.Mesh(
  new T.PlaneGeometry(1.43, 1.07),
  new T.MeshBasicMaterial({ color: 0x221930, transparent: true, map: halo, depthWrite: false }),
)
shadow.rotation.x = -pi / 2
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
  animateLight: ReturnType<typeof keeperLife>
  pads: T.Mesh[] = []
  finds: T.Group[] = []
  beams = [shaft(), shaft()]
  units = new Map<Enemy, T.Group>()
  batteries = new Map<Tower, T.Group>()
  attacks = new Attacks()
  markers: T.Group[] = []
  gulls: T.Group[] = []
  ring = new T.Group()
  preview = new T.Group()
  padScreen: { x: number; y: number }[] = []
  heading = 0
  zoom = 1
  pan = new T.Vector3()
  scale = 1
  time = 0
  width = 0
  height = 0
  constructor(
    canvas: HTMLCanvasElement,
    readonly island: Island,
  ) {
    const { sites, roads, ground } = island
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
    const { reefs, boat } = makeIsland(this.scenery, island)
    this.sea = makeSea(reefs, ground)
    this.boat = boat
    boat.castShadow = false
    scene.add(boat)
    this.scenery.add(this.sea)
    const light = lighthouse()
    light.position.copy(v(beacon, levels[0]))
    this.scenery.add(light)
    this.animateLight = keeperLife(scene, light.position)
    glow(scene, 0xff9416, 3.75, beacon.x, yLamp, beacon.z + 0.36)
    glow(scene, 0xffea89, 1.55, beacon.x, yLamp, beacon.z + 0.47)
    for (const p of this.beams) {
      p.position.copy(v(beacon, yLamp))
      scene.add(p)
    }
    for (const s of sites) {
      const m = instance('pad' + s.high, () => pad(s.high))
      m.position.copy(v(s, siteHeight(s)))
      this.scenery.add(m)
      this.pads.push(m)
    }
    for (const d of island.discoveries) {
      const model = group(this.scenery, d.x, levels[d.level], d.z)
      model.add(landmark(d.kind))
      const color = d.kind === 'shrine' ? 0x25ffeb : 0xffb535
      const x = d.kind === 'wreck' ? -0.8 : 0
      glow(model, color, 2, x, d.kind === 'shrine' ? 1.38 : 1.02, 0.48)
      const sparks = group(model)
      const dust = plain(0xffe590)
      for (let i = 0; i < 19; i++) {
        const a = i * 2.4
        const f = part(
          sparks,
          new T.OctahedronGeometry(0.021 + (i % 4) * 0.007),
          dust,
          Math.sin(a) * 1.51,
          0.42 + ((i * 11) % 19) * 0.096,
          Math.cos(a) * 0.84,
        )
        f.scale.y = 1.78
      }
      this.finds.push(model)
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
    scene.add(this.ring, this.preview)
    for (let i = 0; i < 3; i++) {
      const model = instance('tower' + i + ':1', () => towerModel(i, 1))
      model.traverse((m) => (m.castShadow = false))
      this.preview.add(model)
    }
    const arrow = plain(0xfff0b6)
    for (const r of roads) {
      const path = group(scene)
      for (let d = 2.1; d < r.points.at(-1)!.d; d += 0.82) {
        const p = r.at(d),
          next = r.at(d - 0.19),
          pos = this.pointAt(p, 0.114)
        const g = group(path, pos.x, pos.y, pos.z)
        g.userData.d = d
        g.rotation.y = Math.atan2(next.x - p.x, next.z - p.z)
        for (const s of [-1, 1]) box(g, arrow, s * 0.074, 0, 0, 0.068, 0.027, 0.214).rotation.y = -s * 0.87
      }
      this.markers.push(path)
    }
    const seabird = gull()
    for (let i = 0; i < 6; i++) {
      const bird = seabird.clone()
      scene.add(bird)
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
    this.attacks.resize(this.width, this.height, this.renderer.getPixelRatio())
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
  pointAt(p: Point, offset: number) {
    return v(p, this.island.ground(p.x, p.z) + offset)
  }
  landing(lane: number, level: number) {
    const p = this.island.roads[lane].ends[level]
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
    const { sites } = this.island
    const t = g.phase === 'tide' ? g.tide : 1
    const k = g.level - 1 + t * t * (3 - 2 * t)
    const mobile = this.width < 700 && this.height > this.width
    const find = g.phase === 'discovery' ? g.discovery : undefined
    const portrait = this.width <= 720 && this.height > this.width
    const h = find
      ? Math.max(5.48, ((portrait ? 4.35 : 8.25) * this.height) / this.width)
      : Math.max(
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
    const pitch = find ? 0.42 : 0.664
    if (find) {
      const x = portrait ? 0 : w * 0.224
      const y = portrait ? (h * 0.291) / Math.cos(pitch) : 0
      target.set(find.x + x, levels[find.level] + 1.05 - y, find.z)
    }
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
    const floating = clamp((this.sea.position.y + 1.27) * 4)
    const bob = Math.sin(this.time * 1.92) * floating
    this.boat.position.set(3.55, Math.max(-1.27, this.sea.position.y + 0.013 + bob * 0.027), 6.57)
    this.boat.rotation.set(0.062 * bob, 0, 0.032 * floating * Math.sin(this.time * 1.33))
    this.padScreen = this.pads.map((m) => this.project(m.position.clone().add(new T.Vector3(0, 0.31, 0))))
    for (let i = 0; i < sites.length; i++) {
      const visible = levels[sites[i].level] > this.sea.position.y
      if (this.pads[i].visible !== visible) this.renderer.shadowMap.needsUpdate = true
      this.pads[i].visible = visible
    }
    this.finds.forEach((model, i) => {
      const d = this.island.discoveries[i]
      const visible = levels[d.level] > this.sea.position.y
      if (model.visible !== visible) this.renderer.shadowMap.needsUpdate = true
      model.visible = visible
      model.children[1].visible = model.children[2].visible = g.discoveries[d.kind] === undefined
    })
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
    const { sites } = this.island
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
        obj.position.copy(v(sites[t.site], siteHeight(sites[t.site]) + 0.255))
        obj.add(
          instance('tower' + t.kind + ':' + t.rank + (t.path ?? ''), () =>
            towerModel(t.kind, t.rank, t.path),
          ),
        )
        glow(obj, 0xffb117, 2, 0, 0.88, 0)
        this.batteries.set(t, obj)
        this.renderer.shadowMap.needsUpdate = true
      }
      const head = obj.children[0].children[0]
      head.rotation.y = t.path === 'Maelstrom' ? this.time * 1.65 : t.angle
      const kick = clamp(1 - (g.time - (obj.userData.fired ?? -1)) / 0.24)
      const offset = t.kind === 2 ? 0 : -kick * kick * (t.kind === 0 ? 0.16 : 0.075)
      head.position.set(Math.sin(t.angle) * offset, 0, Math.cos(t.angle) * offset)
      head.scale.y = 1 - kick * 0.09
      obj.children[1].visible = t.charged && g.phase === 'fight'
    }
    for (const [e, obj] of this.units)
      if (!g.enemies.includes(e)) {
        this.scene.remove(obj)
        if (e.d > 0 && e.hp <= 0) this.attacks.splash(e, g.time, crewScale[e.kind])
        const flash = obj.children[2]
        ;(flash as T.Sprite).material.dispose()
        this.units.delete(e)
      }
    for (const e of g.enemies) {
      let obj = this.units.get(e)
      if (!obj) {
        obj = group(this.scene)
        const body = instance('enemy' + e.kind, () => enemyModel(e.kind))
        obj.add(body)
        const scale = crewScale[e.kind]
        const bar = group(obj, 0, [1.17, 1.04, 1.51, 2.63][e.kind], 0)
        const width = 0.69 * scale
        part(bar, barShape, barBack, 0, 0, 0).scale.set(width + 0.056, 0.122, 0.018)
        part(bar, barShape, danger, 0, 0, 0.015).scale.set(width, 0.069, 0.015)
        glow(obj, 0xff942c, 1.16 * scale, 0, 0.45 * scale, 0)
        const contact = shadow.clone()
        contact.scale.setScalar(scale)
        obj.add(contact)
        this.units.set(e, obj)
      }
      obj.position.copy(this.pointAt(e, 0.044))
      const [body, bar, flash] = obj.children
      flash.visible = e.hit > 0
      const next = this.island.roads[e.road].at(e.d - 0.12)
      body.rotation.y = Math.atan2(next.x - e.x, next.z - e.z)
      const stride = Math.sin((e.d * 7) / crewScale[e.kind])
      body.rotation.order = 'YXZ'
      body.rotation.z = stride * 0.073
      body.rotation.x = e.kind === 1 ? 0.195 : 0.023
      body.position.y = 0.047 * Math.abs(stride)
      body.children[0].rotation.x = stride * 0.68
      body.children[1].rotation.x = -stride * 0.68
      bar.quaternion.copy(this.camera.quaternion)
      const health = bar.children[1] as T.Mesh
      const width = bar.children[0].scale.x - 0.056
      health.scale.x = width * clamp(e.hp / e.max)
      health.position.x = (health.scale.x - width) / 2
      health.material = e.slow > 0 || (e.snare ?? 0) > 0 ? chilled : danger
    }
  }
  shot(shot: Shot) {
    const site = this.island.sites[shot.site]
    const target = shot.targets[0]
    const forward = new T.Vector3(target.x - site.x, 0, target.z - site.z).normalize()
    const side = new T.Vector3(forward.z, 0, -forward.x)
    const tip =
      shot.path === 'Bombard' ? [0.57, 1.28] : shot.path === 'Hullbreaker' ? [1.08, 0.85] : [0.73, 0.95]
    const [reach, height] = shot.kind === 0 ? tip : shot.kind === 1 ? [0.81, 0.91] : [0, 1.35]
    const muzzle = v(site, siteHeight(site) + 0.255 + height).addScaledVector(forward, reach)
    if (shot.kind === 1) muzzle.addScaledVector(side, shot.barrel * 0.21)
    for (const [t, obj] of this.batteries) if (t.site === shot.site) obj.userData.fired = shot.fired
    this.attacks.launch(shot, muzzle, side)
  }
  draw(g: Game, dt: number, rangeSite: number, rangeKind: number) {
    const { sites } = this.island
    this.time += dt
    this.frame(g)
    this.animateLight(this.time)
    this.updateUnits(g)
    this.attacks.draw(this, g.time)
    this.ring.visible = rangeSite >= 0 && rangeKind >= 0
    this.preview.visible = this.ring.visible && g.phase === 'plan' && g.free(rangeSite)
    if (this.preview.visible) {
      this.preview.position.copy(v(sites[rangeSite], siteHeight(sites[rangeSite]) + 0.29))
      this.preview.children.forEach((m, i) => (m.visible = i === rangeKind))
    }
    if (this.ring.visible) {
      this.ring.position.copy(v(sites[rangeSite], siteHeight(sites[rangeSite]) + 0.18))
      this.ring.scale.setScalar(g.range(rangeKind, rangeSite))
    }
    this.markers.forEach((path, i) => {
      path.visible = g.phase === 'plan' && (!i || g.level >= g.secondLanding)
      if (!path.visible) return
      for (const m of path.children) {
        m.visible = m.userData.d < this.island.roads[i].ends[g.level].d - 0.59
        m.scale.setScalar(0.75 + 0.24 * Math.sin(this.time * 3 + m.userData.d * 1.31))
      }
    })
    this.gulls.forEach((bird, i) => {
      const a = this.time * 0.055 + (i < 3 ? 2.75 : -0.63) + i * 0.071
      const r = 8.87 + (i % 3) * 0.59
      bird.position.set(r * Math.cos(a), 2.66 + 0.32 * Math.sin(i * 4 + this.time), r * Math.sin(a) * 0.88)
      bird.rotation.y = -a
      const flap = 0.36 * Math.sin(this.time * 5 + i) * clamp(1.44 * Math.sin(0.93 * this.time + i))
      bird.children[0].rotation.z = -0.085 - flap
      bird.children[1].rotation.z = -bird.children[0].rotation.z
    })
    if (this.backdrop) this.cacheScenery(g.phase === 'discovery')
    this.renderer.render(this.scene, this.camera)
  }
  // On software WebGL, reuse a full-resolution landscape while actors move.
  // A new camera or tide invalidates the landscape, independent of simulation speed.
  cacheScenery(closeUp: boolean) {
    const canvas = this.backdrop!
    const key = [
      closeUp,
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
