import { bearing, clamp, dist, pi, roads, sites, type Point } from './island.ts'

export const weapons = [
  {
    name: 'Cannon',
    price: 70,
    range: 3.52,
    damage: 23,
    delay: 1.48,
    info: 'Shells burst in a small area.',
    special: 'Triple barrage',
  },
  {
    name: 'Harpoon',
    price: 55,
    range: 3.28,
    damage: 12,
    delay: 0.58,
    info: 'Fast single-target bolts.',
    special: 'Pull an enemy back',
  },
  {
    name: 'Storm Rod',
    price: 85,
    range: 3.1,
    damage: 13,
    delay: 1.04,
    info: 'Lightning jumps to 3 enemies.',
    special: 'Chain to 6 enemies',
  },
]
export const foes = [
  { name: 'Drowned', hp: 54, speed: 0.79, leak: 2 },
  { name: 'Runner', hp: 36, speed: 1.36, leak: 2 },
  { name: 'Armored', hp: 160, speed: 0.64, leak: 4 },
  { name: 'Admiral', hp: 1160, speed: 0.57, leak: 20 },
]
export const priorities = ['First', 'Last', 'Strongest', 'Weakest', 'Closest']
export const relics = {
  'Broken Lens': 'A second beam shines in the opposite direction.',
  'Clockwork Heart': 'The lighthouse turns 45% faster.',
  'Powder Keg': 'Cannon explosions cover twice the radius.',
  'Barbed Steel': 'Harpoons deal 65% more damage.',
  'Storm Bottle': 'Lightning strikes two extra targets.',
  Spyglass: 'All towers gain 20% more range.',
  Sunstone: 'Illuminated shots deal 50% more damage.',
  'Ship’s Bell': 'All towers fire 20% faster.',
  'Treasure Map': 'Recover 95 gold immediately.',
  'Cold Iron': 'Every hit slows its target by 25% for a second.',
}
export type Relic = keyof typeof relics
export const events = [
  {
    name: 'The Shipwreck',
    story: 'A brass lantern still burns in the wreck. What will you bring ashore?',
    options: [
      ['Salvage the cargo', 'Gain 80 gold.'],
      ['Save the lantern', 'Recharge Focus twice as fast.'],
    ],
  },
  {
    name: 'The Sea Wall',
    story: 'An old breakwater lies in pieces on the eastern shore. Where should the stones go?',
    options: [
      ['Restore the wall', 'Divert every other eastern arrival to the longer western road.'],
      ['Repair the beacon', 'Restore up to 10 health.'],
    ],
  },
]
export type Tower = {
  site: number
  kind: number
  rank: number
  paid: number
  priority: number
  charged: boolean
  cool: number
  angle: number
}
export type Enemy = Point & {
  kind: number
  road: number
  d: number
  hp: number
  max: number
  slow: number
  hit: number
}
export type Shot = { site: number; kind: number; targets: Point[]; charged: boolean }
type Phase = 'plan' | 'fight' | 'tide' | 'draft' | 'discovery' | 'won' | 'lost'
const waves = [
  [0, 0, 0, 0, 0, 0, 0, 0],
  [0, 0, 1, 1, 0, 0, 1, 1, 0, 0, 1, 1, 0, 0],
  [0, 1, 0, 0, 2, 0, 1, 1, 1, 0, 2, 0, 1, 0, 1, 0, 1, 0],
  [2, 0, 0, 1, 2, 0, 1, 1, 2, 0, 1, 2, 0, 0, 2, 1, 0, 1, 1, 2, 2, 0, 1, 1],
  [2, 0, 0, 2, 0, 1, 3, 2, 0, 1, 1, 1, 0, 0, 2, 1, 2, 0, 1, 1, 2, 2, 1, 0, 1, 1, 2, 1, 1, 0],
]
export const upgradePrice = (t: Tower) => (t.rank === 1 ? 65 : 110)
export const resale = (t: Tower) => Math.floor(t.paid * 0.8)
const speed = (e: Enemy) => foes[e.kind].speed * (e.slow > 0 ? 0.75 : 1)
export class Game {
  phase: Phase = 'plan'
  level = 0
  hp = 20
  gold = 150
  kills = 0
  relocated = false
  angle = -0.32
  energy = 100
  focused = 0
  tide = 0
  relics: Relic[] = []
  choices: Relic[] = []
  discoveries: number[] = []
  towers: Tower[] = []
  enemies: Enemy[] = []
  spawned = 0
  next = 0
  onShot: (shot: Shot) => void = () => {}
  onLeak = () => {}
  get wave() {
    return waves[this.level]
  }
  get beams() {
    return this.relics.includes('Broken Lens') ? [this.angle, this.angle + pi] : [this.angle]
  }
  lane(i: number) {
    return this.level >= 2 && i % 2 === 1 && !(this.discoveries[1] === 0 && i % 4 === 1) ? 1 : 0
  }
  range(kind: number, site: number) {
    return weapons[kind].range * (sites[site].high ? 1.16 : 1) * (this.relics.includes('Spyglass') ? 1.2 : 1)
  }
  free(site: number) {
    return sites[site]?.level <= this.level && !this.towers.some((t) => t.site === site)
  }
  build(kind: number, site: number) {
    if (this.phase !== 'plan' || !this.free(site) || this.gold < weapons[kind].price) return false
    const paid = weapons[kind].price
    this.gold -= paid
    this.towers.push({ site, kind, rank: 1, paid, priority: 0, charged: false, cool: 0, angle: 0 })
    return true
  }
  manage(t: Tower, action: 'sell' | 'upgrade' | 'move', site = -1) {
    if (this.phase !== 'plan' || !this.towers.includes(t)) return false
    if (action === 'sell') {
      this.gold += resale(t)
      this.towers.splice(this.towers.indexOf(t), 1)
    } else if (action === 'upgrade') {
      const cost = upgradePrice(t)
      if (t.rank >= 3 || this.gold < cost) return false
      this.gold -= cost
      t.paid += cost
      t.rank++
    } else {
      if (this.relocated || !this.free(site)) return false
      this.relocated = true
      t.site = site
    }
    return true
  }
  start() {
    if (this.phase !== 'plan') return
    this.phase = 'fight'
    this.spawned = this.next = 0
    this.towers.forEach((t) => {
      t.cool = 0
      t.charged = false
    })
  }
  focus(angle: number) {
    if (this.phase !== 'fight' || this.energy < 50 || this.focused > 0) return
    this.energy -= 50
    this.focused = 2
    this.angle = angle
    for (const t of this.towers)
      if (this.beams.some((a) => Math.cos(bearing(sites[t.site]) - a) > Math.cos(0.28))) t.charged = true
  }
  choose(index: number) {
    if (this.phase === 'draft' && this.choices[index]) {
      const r = this.choices[index]
      this.relics.push(r)
      if (r === 'Treasure Map') this.gold += 95
      this.phase = this.level === 2 || this.level === 3 ? 'discovery' : 'plan'
    } else if (this.phase === 'discovery' && [0, 1].includes(index)) {
      this.discoveries.push(index)
      if (this.level === 2 && index === 0) this.gold += 80
      if (this.level === 3 && index === 1) this.hp = Math.min(20, this.hp + 10)
      this.phase = 'plan'
    }
  }
  private fire(t: Tower) {
    const origin = sites[t.site],
      w = weapons[t.kind],
      range = this.range(t.kind, t.site)
    const score = (e: Enemy) => [e.d, -e.d, -e.hp, e.hp, dist(e, origin)][t.priority]
    const live = this.enemies.filter((e) => e.hp > 0)
    const target = live.filter((e) => dist(e, origin) <= range).sort((a, b) => score(a) - score(b))[0]
    if (!target) return
    const charged = t.charged
    const has = (r: Relic) => this.relics.includes(r)
    const damage = w.damage * [1, 1.65, 2.55][t.rank - 1] * (charged && has('Sunstone') ? 1.5 : 1)
    const hurt = (e: Enemy, n: number) => {
      e.hp -= n
      e.hit = 0.13
      if (has('Cold Iron')) e.slow = 1
    }
    const targets = [target]
    t.angle = Math.atan2(target.x - origin.x, target.z - origin.z)
    if (t.kind === 0) {
      for (const e of live)
        if (dist(e, target) < (has('Powder Keg') ? 1.8 : 0.9)) hurt(e, damage * (charged ? 3 : 1))
    } else if (t.kind === 1) {
      hurt(target, damage * (has('Barbed Steel') ? 1.65 : 1))
      if (charged)
        target.d = Math.min(
          roads[target.road].ends[this.level].d,
          target.d + (target.kind === 3 ? 0.42 : 1.85),
        )
    } else {
      const count = (charged ? 6 : 3) + (has('Storm Bottle') ? 2 : 0)
      while (targets.length < count) {
        const last = targets.at(-1)!
        const next = live
          .filter((e) => !targets.includes(e) && dist(last, e) < 2.18)
          .sort((a, b) => dist(a, last) - dist(b, last))[0]
        if (!next) break
        targets.push(next)
      }
      for (const e of targets) hurt(e, damage)
    }
    t.cool = w.delay / (has('Ship’s Bell') ? 1.2 : 1)
    t.charged = false
    this.onShot({ site: t.site, kind: t.kind, charged, targets: targets.map(({ x, z }) => ({ x, z })) })
  }
  tick(dt: number) {
    if (this.phase === 'tide') {
      this.tide = clamp(this.tide + dt / 2.5)
      if (this.tide === 1) {
        this.phase = 'draft'
        const pool = (Object.keys(relics) as Relic[]).filter((r) => !this.relics.includes(r))
        this.choices = Array.from(
          { length: 3 },
          () => pool.splice(Math.floor(Math.random() * pool.length), 1)[0],
        )
      }
      return
    }
    if (this.phase !== 'fight' && this.phase !== 'plan') return
    const rotation =
      this.focused > 0
        ? 0
        : dt * (this.relics.includes('Clockwork Heart') ? 1.45 : 1) * (this.phase === 'plan' ? 0.29 : 0.88)
    this.angle = (this.angle + rotation) % (2 * pi)
    if (this.phase !== 'fight') return
    this.energy = Math.min(100, this.energy + dt * (this.discoveries[0] === 1 ? 6 : 3))
    this.focused = Math.max(0, this.focused - dt)
    this.next -= dt
    if (this.spawned < this.wave.length && this.next <= 0) {
      const kind = this.wave[this.spawned],
        road = this.lane(this.spawned++),
        end = roads[road].ends[this.level]
      const hp = foes[kind].hp * (1 + this.level * 0.18)
      this.enemies.push({ ...end, road, kind, hp, max: hp, slow: 0, hit: 0 })
      this.next = 1.35 - this.level * 0.15
    }
    for (const e of this.enemies) {
      e.slow -= dt
      e.hit -= dt
      e.d -= speed(e) * dt
      Object.assign(e, roads[e.road].at(e.d))
      if (e.d <= 0) {
        this.hp = Math.max(0, this.hp - foes[e.kind].leak)
        e.hp = 0
        this.onLeak()
        if (!this.hp) {
          this.phase = 'lost'
          return
        }
      }
    }
    for (const t of this.towers) {
      const a = bearing(sites[t.site])
      if (this.beams.some((b) => (b - a + 4 * pi) % (2 * pi) < rotation)) t.charged = true
      t.cool -= dt
      if (t.cool <= 0) this.fire(t)
    }
    this.enemies = this.enemies.filter((e) => {
      if (e.hp > 0) return true
      if (e.d > 0) {
        this.kills++
        this.gold += 2
      }
      return false
    })
    if (!this.enemies.length && this.spawned === this.wave.length) {
      this.focused = 0
      if (this.level === waves.length - 1) {
        this.phase = 'won'
        return
      }
      this.gold += 65
      this.relocated = false
      this.phase = 'tide'
      this.tide = 0
      this.level++
    }
  }
}
