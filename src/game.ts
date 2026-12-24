import {
  bearing,
  clamp,
  dist,
  pi,
  createIsland,
  newSeed,
  randomStream,
  type Island,
  type Landmark,
  type Point,
} from './island.ts'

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
export const paths = [
  [
    { name: 'Bombard', info: 'High arcs. 50% wider explosions.', special: 'Three wide blasts' },
    {
      name: 'Hullbreaker',
      info: '75% more direct damage. Half the blast radius.',
      special: 'Three heavy hits',
    },
  ],
  [
    {
      name: 'Twin Hooks',
      info: 'Fire a second bolt at another target for 70% damage.',
      special: 'Pull both targets',
    },
    { name: 'Keelhaul', info: 'Slow the target by 45% for one second.', special: 'Double the pull distance' },
  ],
  [
    { name: 'Arc Relay', info: 'Hit four foes. Lightning jumps 50% farther.', special: 'Chain to 8 enemies' },
    {
      name: 'Maelstrom',
      info: 'Replace the chain with a shockwave around the target.',
      special: 'Double the shock radius',
    },
  ],
] as const
export type Path = (typeof paths)[number][number]['name']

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
  'Storm Bottle': 'Lightning strikes two extra targets. Maelstrom gains 0.6 radius.',
  Spyglass: 'All towers gain 20% more range.',
  Sunstone: 'Illuminated shots deal 50% more damage.',
  'Ship’s Bell': 'All towers fire 20% faster.',
  'Treasure Map': 'Recover 95 gold immediately.',
  'Cold Iron': 'Every hit slows its target by 25% for a second.',
}
export type Relic = keyof typeof relics
export const rarity = {
  'Broken Lens': 'Legendary',
  'Clockwork Heart': 'Rare',
  'Powder Keg': 'Common',
  'Barbed Steel': 'Rare',
  'Storm Bottle': 'Common',
  Spyglass: 'Rare',
  Sunstone: 'Epic',
  'Ship’s Bell': 'Epic',
  'Treasure Map': 'Common',
  'Cold Iron': 'Legendary',
} as const satisfies Record<Relic, string>
export const weights = { Common: 6, Rare: 4, Epic: 2, Legendary: 1 }
export const keepers = {
  Lamplighter: 'Focus costs 40 energy instead of 50.',
  Shipwright: 'Towers built below the summit deal 15% more damage.',
  Warden: 'Repair 2 health after each of the first four waves.',
}
export type Keeper = keyof typeof keepers
export const conditions = {
  'Clear skies': 'The second landing opens on wave 3.',
  'Sea mist': 'Low platforms lose 10% range. Elevated towers see through the mist.',
  Thunderstorm: 'Enemies move 10% faster. Focus recharges 50% faster.',
  'Spring tide': 'Both shores send attackers from wave 2.',
}
export type Condition = keyof typeof conditions
export const events = {
  wreck: {
    name: 'The Shipwreck',
    story:
      'A brass lantern still burns among the broken spars. The tide will take whatever you leave behind.',
    options: [
      ['Salvage the cargo', 'Gain 80 gold.'],
      ['Save the lantern', 'Double the recharge rate of Focus.'],
    ],
  },
  wall: {
    name: 'The Sea Wall',
    story: 'The old breakwater lies in pieces. There is enough stone for one repair.',
    options: [
      ['Restore the wall', 'Divert every other arrival from the second landing to the first.'],
      ['Repair the beacon', 'Restore up to 10 lighthouse health.'],
    ],
  },
  treasure: {
    name: 'The Smuggler’s Chest',
    story: 'Beneath a false bottom you find a ledger of debts. The harbor guild still honors its seal.',
    options: [
      ['Pocket the coins', 'Gain 65 gold now.'],
      ['Collect the bounty', 'Earn 2 extra gold for every enemy defeated from now on.'],
    ],
  },
  ruins: {
    name: 'The Sunken Foundry',
    story:
      'The old gunsmith’s forge is cold. Its last tools could refit the towers or strengthen the new outposts.',
    options: [
      ['Recover the tools', 'Reduce the cost of every future upgrade by 20 gold.'],
      ['Raise the batteries', 'Towers below the summit gain 25% range.'],
    ],
  },
  shrine: {
    name: 'The Tidemother’s Shrine',
    story: 'A voice in the stone offers to kindle the beam with a piece of the lighthouse flame.',
    options: [
      ['Offer the flame', 'Sacrifice 5 health. Charged shots deal 75% more damage.'],
      ['Take the blessing', 'Restore up to 4 health and refill Focus.'],
    ],
  },
}
export type Tower = {
  site: number
  kind: number
  rank: number
  path?: Path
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
  snare?: number
  pull?: number
  hit: number
}
export type Shot = {
  site: number
  kind: number
  path?: Path
  charged: boolean
  targets: Point[]
  fired: number
  flight: number
  radius: number
  barrel: number
}
type Flight = { shot: Shot; target: Enemy; damage: number }
type Phase = 'plan' | 'fight' | 'tide' | 'draft' | 'discovery' | 'won' | 'lost'
export const waves = [
  [0, 0, 0, 0, 0, 0, 0, 0],
  [0, 0, 1, 1, 0, 0, 1, 1, 0, 0, 1, 1, 0, 0],
  [0, 1, 0, 0, 2, 0, 1, 1, 1, 0, 2, 0, 1, 0, 1, 0, 1, 0],
  [2, 0, 0, 1, 2, 0, 1, 1, 2, 0, 1, 2, 0, 0, 2, 1, 0, 1, 1, 2, 2, 0, 1, 1],
  [2, 0, 0, 2, 0, 1, 3, 2, 0, 1, 1, 1, 0, 0, 2, 1, 2, 0, 1, 1, 2, 2, 1, 0, 1, 1, 2, 1, 1, 0],
]
export const resale = (t: Tower) => Math.floor(t.paid * 0.8)
const speed = (e: Enemy) => foes[e.kind].speed * ((e.snare ?? 0) > 0 ? 0.55 : e.slow > 0 ? 0.75 : 1)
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
  readonly island: Island
  readonly condition: Condition
  keeper: Keeper = 'Lamplighter'
  discoveries: Partial<Record<Landmark, number>> = {}
  private random: () => number
  towers: Tower[] = []
  enemies: Enemy[] = []
  spawned = 0
  next = 0
  time = 0
  private flights: Flight[] = []
  onShot: (shot: Shot) => void = () => {}
  onLeak = () => {}

  constructor(seed = newSeed()) {
    this.island = createIsland(seed)
    this.random = randomStream(seed ^ 0xb37592)
    const weather = Object.keys(conditions) as Condition[]
    this.condition = weather[Math.floor(this.random() * weather.length)]
  }
  get secondLanding() {
    return this.condition === 'Spring tide' ? 1 : 2
  }
  get focusCost() {
    return this.keeper === 'Lamplighter' ? 40 : 50
  }
  get canOfferFlame() {
    return this.hp > 5
  }
  get discovery() {
    return this.island.discoveries.find((d) => d.level === this.level)
  }
  selectKeeper(keeper: Keeper) {
    if (this.phase === 'plan' && this.level === 0) this.keeper = keeper
  }
  upgradePrice(t: Tower) {
    return (t.rank === 1 ? 65 : 110) - (this.discoveries.ruins === 0 ? 20 : 0)
  }
  get wave() {
    return waves[this.level]
  }
  get beams() {
    return this.relics.includes('Broken Lens') ? [this.angle, this.angle + pi] : [this.angle]
  }
  lane(i: number) {
    return this.level >= this.secondLanding && i % 2 === 1 && !(this.discoveries.wall === 0 && i % 4 === 1)
      ? 1
      : 0
  }
  range(kind: number, site: number) {
    const s = this.island.sites[site]
    const visibility = s.high ? 1.16 : this.condition === 'Sea mist' ? 0.9 : 1
    const coast = s.level && this.discoveries.ruins === 1 ? 1.25 : 1
    return weapons[kind].range * visibility * coast * (this.relics.includes('Spyglass') ? 1.2 : 1)
  }
  free(site: number) {
    return this.island.sites[site]?.level <= this.level && !this.towers.some((t) => t.site === site)
  }
  build(kind: number, site: number) {
    if (this.phase !== 'plan' || !this.free(site) || this.gold < weapons[kind].price) return false
    const paid = weapons[kind].price
    this.gold -= paid
    this.towers.push({ site, kind, rank: 1, paid, priority: 0, charged: false, cool: 0, angle: 0 })
    return true
  }
  manage(t: Tower, action: 'sell' | 'upgrade' | 'move', choice = -1) {
    if (this.phase !== 'plan' || !this.towers.includes(t)) return false
    if (action === 'sell') {
      this.gold += resale(t)
      this.towers.splice(this.towers.indexOf(t), 1)
    } else if (action === 'upgrade') {
      const cost = this.upgradePrice(t)
      if (t.rank >= 3 || this.gold < cost) return false
      if (t.rank === 1) {
        const path = paths[t.kind][choice]
        if (!path) return false
        t.path = path.name
      } else if (choice !== -1) return false
      this.gold -= cost
      t.paid += cost
      t.rank++
    } else {
      if (this.relocated || !this.free(choice)) return false
      this.relocated = true
      t.site = choice
    }
    return true
  }
  start() {
    if (this.phase !== 'plan') return
    this.phase = 'fight'
    this.flights = []
    this.spawned = this.next = 0
    this.towers.forEach((t) => {
      t.cool = 0
      t.charged = false
    })
  }
  focus(angle: number) {
    if (this.phase !== 'fight' || this.energy < this.focusCost || this.focused > 0) return
    this.energy -= this.focusCost
    this.focused = 2
    this.angle = angle
    for (const t of this.towers)
      if (this.beams.some((a) => Math.cos(bearing(this.island.sites[t.site]) - a) > Math.cos(0.28)))
        t.charged = true
  }
  choose(index: number) {
    if (this.phase === 'draft' && this.choices[index]) {
      const r = this.choices[index]
      this.relics.push(r)
      if (r === 'Treasure Map') this.gold += 95
      this.phase = this.discovery ? 'discovery' : 'plan'
    } else if (this.phase === 'discovery' && this.discovery && [0, 1].includes(index)) {
      const { kind } = this.discovery
      if (kind === 'shrine' && index === 0 && !this.canOfferFlame) return
      this.discoveries[kind] = index
      if (kind === 'wreck' && index === 0) this.gold += 80
      if (kind === 'wall' && index === 1) this.hp = Math.min(20, this.hp + 10)
      if (kind === 'treasure' && index === 0) this.gold += 65
      if (kind === 'shrine') {
        if (index === 0) this.hp -= 5
        else {
          this.hp = Math.min(20, this.hp + 4)
          this.energy = 100
        }
      }
      this.phase = 'plan'
    }
  }
  private draft() {
    const pool = (Object.keys(relics) as Relic[]).filter((r) => !this.relics.includes(r))
    return Array.from({ length: 3 }, () => {
      let roll = this.random() * pool.reduce((sum, r) => sum + weights[rarity[r]], 0)
      const i = pool.findIndex((r) => (roll -= weights[rarity[r]]) < 0)
      return pool.splice(i, 1)[0]
    })
  }
  private fire(t: Tower) {
    const origin = this.island.sites[t.site],
      w = weapons[t.kind],
      range = this.range(t.kind, t.site)
    const score = (e: Enemy) => [e.d, -e.d, -e.hp, e.hp, dist(e, origin)][t.priority]
    const inRange = this.enemies
      .filter((e) => e.hp > 0 && dist(e, origin) <= range)
      .sort((a, b) => score(a) - score(b))
    const target = inRange[0]
    if (!target) return
    const charged = t.charged
    const has = (r: Relic) => this.relics.includes(r)
    const bonus = this.keeper === 'Shipwright' && origin.level > 0 ? 1.15 : 1
    const offering = charged && this.discoveries.shrine === 0 ? 1.75 : 1
    const damage =
      bonus * offering * w.damage * [1, 1.65, 2.55][t.rank - 1] * (charged && has('Sunstone') ? 1.5 : 1)
    t.angle = Math.atan2(target.x - origin.x, target.z - origin.z)
    t.cool = w.delay / (has('Ship’s Bell') ? 1.2 : 1)
    t.charged = false

    // Keep a reference to a moving target until impact. Salvos share a
    // cooldown and one beam charge, but each shell has its own flight.
    const launch = (enemy: Enemy, flight: number, radius: number, strength: number, barrel = 0) => {
      const shot: Shot = {
        site: t.site,
        kind: t.kind,
        path: t.path,
        charged,
        targets: [enemy],
        fired: this.time,
        flight,
        radius,
        barrel,
      }
      const attack = { shot, target: enemy, damage: damage * strength }
      if (flight) this.flights.push(attack)
      else this.impact(attack)
      this.onShot(shot)
    }
    if (t.kind === 0) {
      const blast = t.path === 'Bombard' ? 1.5 : t.path === 'Hullbreaker' ? 0.5 : 1
      const flight = 0.19 + dist(target, origin) * 0.045
      const radius = blast * (has('Powder Keg') ? 1.8 : 0.9)
      launch(target, flight, radius, 1)
      if (charged) {
        launch(target, flight + 0.068, radius, 1, -1)
        launch(target, flight + 0.136, radius, 1, 1)
      }
    } else if (t.kind === 1) {
      const steel = has('Barbed Steel') ? 1.65 : 1
      const twin = t.path === 'Twin Hooks'
      launch(target, 0.145, 0, steel, twin ? -1 : 0)
      if (twin && inRange[1]) launch(inRange[1], 0.145, 0, steel * 0.7, 1)
    } else {
      const pulse = t.path === 'Maelstrom' ? (charged ? 3.2 : 1.6) + (has('Storm Bottle') ? 0.6 : 0) : 0
      launch(target, 0, pulse, 1)
    }
  }
  private impact({ shot, target, damage }: Flight) {
    const live = this.enemies.filter((e) => e.hp > 0)
    const hit = (e: Enemy, scale = 1) => {
      e.hp -= damage * scale
      e.hit = 0.13
      if (this.relics.includes('Cold Iron')) e.slow = 1
    }
    const points = [target]
    if (shot.radius) {
      for (const e of live) {
        if (dist(e, target) > shot.radius) continue
        hit(e, shot.path === 'Hullbreaker' && e === target ? 1.75 : 1)
        if (shot.kind === 2 && e !== target) points.push(e)
      }
    } else if (shot.kind === 1) {
      if (target.hp > 0) {
        hit(target)
        if (shot.path === 'Keelhaul') target.snare = 1
        if (shot.charged) {
          const distance = (target.kind === 3 ? 0.42 : 1.85) * (shot.path === 'Keelhaul' ? 2 : 1)
          target.pull = (target.pull ?? 0) + distance
        }
      }
    } else {
      const relay = shot.path === 'Arc Relay'
      const count = (relay ? 4 : 3) * (shot.charged ? 2 : 1) + (this.relics.includes('Storm Bottle') ? 2 : 0)
      while (points.length < count) {
        const last = points.at(-1)!
        const next = live
          .filter((e) => !points.includes(e) && dist(last, e) < 2.18 * (relay ? 1.5 : 1))
          .sort((a, b) => dist(a, last) - dist(b, last))[0]
        if (!next) break
        points.push(next)
      }
      for (const e of points) hit(e)
    }
    // Pin the burst to the impact location even after the target moves.
    shot.targets = points.map(({ x, z }) => ({ x, z }))
  }
  tick(dt: number) {
    if (this.phase === 'fight' || this.phase === 'tide' || this.phase === 'plan') this.time += dt
    if (this.phase === 'tide') {
      this.tide = clamp(this.tide + dt / 2.5)
      if (this.tide === 1) {
        this.phase = 'draft'
        this.choices = this.draft()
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
    this.energy = Math.min(
      100,
      this.energy +
        dt * (this.discoveries.wreck === 1 ? 6 : 3) * (this.condition === 'Thunderstorm' ? 1.5 : 1),
    )
    this.focused = Math.max(0, this.focused - dt)
    this.next -= dt
    if (this.spawned < this.wave.length && this.next <= 0) {
      const kind = this.wave[this.spawned],
        road = this.lane(this.spawned++),
        end = this.island.roads[road].ends[this.level]
      const hp = foes[kind].hp * (1 + this.level * 0.18)
      this.enemies.push({ ...end, road, kind, hp, max: hp, slow: 0, hit: 0 })
      this.next = 1.35 - this.level * 0.15
    }
    for (const e of this.enemies) {
      e.slow -= dt
      if (e.snare) e.snare = Math.max(0, e.snare - dt)
      if (e.pull) {
        const step = Math.min(e.pull, dt * 11)
        e.d = Math.min(this.island.roads[e.road].ends[this.level].d, e.d + step)
        e.pull -= step
      }
      e.hit -= dt
      e.d -= speed(e) * dt * (this.condition === 'Thunderstorm' ? 1.1 : 1)
      Object.assign(e, this.island.roads[e.road].at(e.d))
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
    this.flights = this.flights.filter((attack) => {
      if (this.time < attack.shot.fired + attack.shot.flight) return true
      this.impact(attack)
      return false
    })
    for (const t of this.towers) {
      const a = bearing(this.island.sites[t.site])
      if (this.beams.some((b) => (b - a + 4 * pi) % (2 * pi) < rotation)) t.charged = true
      t.cool -= dt
      if (t.cool <= 0) this.fire(t)
    }
    this.enemies = this.enemies.filter((e) => {
      if (e.hp > 0) return true
      if (e.d > 0) {
        this.kills++
        this.gold += this.discoveries.treasure === 1 ? 4 : 2
      }
      return false
    })
    if (!this.enemies.length && !this.flights.length && this.spawned === this.wave.length) {
      this.focused = 0
      if (this.level === waves.length - 1) {
        this.phase = 'won'
        return
      }
      this.gold += 65
      if (this.keeper === 'Warden') this.hp = Math.min(20, this.hp + 2)
      this.relocated = false
      this.phase = 'tide'
      this.tide = 0
      this.level++
    }
  }
}
