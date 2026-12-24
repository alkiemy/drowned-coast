import test from 'node:test'
import assert from 'node:assert/strict'
import { Game, type Relic } from '../src/game.ts'
import { bearing, createIsland, dist, seas, levels, landmarks } from '../src/island.ts'

function finish(g: Game) {
  for (let step = 0; step < 60 * 100; step++) {
    if (g.phase !== 'fight' && g.phase !== 'tide') return
    g.tick(1 / 60)
  }
  assert.fail('wave failed to finish within 100 simulated seconds')
}

test('new sites are dry, clear of the roads and initially submerged', () => {
  const { sites, roads, ground } = createIsland(123456)
  for (const s of sites) {
    const h = ground(s.x, s.z)
    assert.ok(h > seas[s.level])
    if (s.level) assert.ok(h < seas[s.level - 1])
    for (const road of roads) assert.ok(road.points.every((p) => dist(p, s) > 1.25))
  }
  for (const r of roads) {
    r.ends.forEach(({ d, x, z }, i) => {
      assert.ok(i === 0 || d > r.ends[i - 1].d)
      assert.ok(dist({ x, z }, r.at(d)) < 0.001)
      assert.ok(Math.abs(ground(x, z) - seas[i]) < 0.001)
    })
  }
})

test('building, moving, selling and upgrading respect planning and funds', () => {
  const g = new Game(123456)
  assert.equal(g.build(1, 4), false)
  assert.ok(g.build(1, 0))
  assert.equal(g.build(0, 0), false)
  const t = g.towers[0]
  assert.ok(g.manage(t, 'upgrade', 0))
  assert.equal(g.manage(t, 'upgrade'), false)
  assert.ok(g.manage(t, 'move', 2))
  assert.equal(t.rank, 2)
  assert.equal(g.manage(t, 'move', 1), false)
  assert.ok(g.range(t.kind, t.site) > g.range(t.kind, 0))
  assert.ok(g.manage(t, 'sell'))
  assert.equal(g.gold, 126)
  assert.equal(g.manage(t, 'sell'), false)
  g.start()
  assert.equal(g.build(1, 0), false)
})

test('Focus charges an aimed tower once and cannot be spammed', () => {
  const g = new Game(123456)
  g.build(1, 0)
  g.build(2, 3)
  g.start()
  g.focus(bearing(g.island.sites[0]))
  g.focus(bearing(g.island.sites[3]))
  assert.equal(g.energy, 60)
  assert.deepEqual(
    g.towers.map((t) => t.charged),
    [true, false],
  )
  g.towers[0].charged = false
  g.tick(1 / 60)
  assert.ok(g.energy > 60)
  assert.equal(g.towers[0].charged, false)
})

test('leaks end an undefended run and freeze the result', () => {
  const g = new Game(123456)
  g.start()
  finish(g)
  assert.equal(g.hp, 4)
  assert.equal(g.phase, 'draft')
  g.choose(0)
  g.start()
  finish(g)
  assert.equal(g.phase, 'lost')
  assert.equal(g.hp, 0)
  g.start()
  assert.equal(g.phase, 'lost')
})

test('a complete defense encounters both discoveries and beats the Admiral', () => {
  const g = new Game(123456)
  const picks: Relic[] = ['Broken Lens', 'Barbed Steel', 'Clockwork Heart', 'Cold Iron']
  const specials = new Set<number>()
  g.onShot = (shot) => {
    if (shot.charged) specials.add(shot.kind)
  }
  g.build(0, 0)
  g.build(1, 1)
  for (let i = 0; i < 5; i++) {
    assert.equal(g.level, i)
    assert.equal(g.phase, 'plan')
    if (i === 1) assert.ok(g.build(2, 2))
    if (i === 2) assert.ok(g.build(0, 3))
    if (i >= 3) for (const t of g.towers) g.manage(t, 'upgrade', t.rank === 1 ? 0 : -1)
    assert.equal(
      g.wave.some((_, j) => g.lane(j) === 1),
      i >= 2,
    )
    g.start()
    finish(g)
    if (i === 4) break
    assert.equal(g.phase, 'draft')
    assert.equal(new Set(g.choices).size, 3)
    assert.ok(g.choices.every((r) => !g.relics.includes(r)))
    // Fix only the reward to keep the combat scenario reproducible.
    g.choices = [picks[i]]
    g.choose(0)
    if (i === 1 || i === 2) {
      assert.equal(g.phase, 'discovery')
      g.choose(0)
    }
  }
  assert.deepEqual(specials, new Set([0, 1, 2]))
  assert.deepEqual(g.discoveries, { wall: 0, shrine: 0 })
  assert.equal(g.beams.length, 2)
  assert.equal(g.phase, 'won')
  assert.equal(g.kills, 94)
})

test('seeded islands match on replay and a new run cannot alter a previous map', () => {
  const a = new Game(454545)
  const b = new Game(865765)
  const replay = new Game(a.island.seed)
  assert.notDeepEqual(a.island.sites, b.island.sites)
  assert.notDeepEqual(a.island.roads[0].points, b.island.roads[0].points)
  assert.notEqual(a.island.edge(0), b.island.edge(0))
  assert.equal(a.condition, replay.condition)
  assert.deepEqual(a.island.sites, replay.island.sites)
  assert.deepEqual(a.island.discoveries, replay.island.discoveries)
  assert.deepEqual(a.island.roads[1].ends, replay.island.roads[1].ends)
  for (let level = 1; level <= 4; level++) {
    for (const g of [a, replay]) {
      g.level = level
      g.phase = 'tide'
      g.tide = 0
      finish(g)
      assert.equal(new Set(g.choices).size, 3)
      assert.ok(g.choices.every((r) => !g.relics.includes(r)))
      g.choose(1)
      if (g.phase === 'discovery') g.choose(1)
    }
    assert.deepEqual(a.choices, replay.choices)
    assert.deepEqual(a.relics, replay.relics)
  }
})

test('the chart generator leaves usable sites, clear discoveries and connected roads at all tides', () => {
  const kinds = new Set<string>()
  const names = new Set<string>()
  const first = new Set<string>()
  for (let i = 0; i < 96; i++) {
    const { sites, roads, ground, discoveries, name, shores } = createIsland((i * 17713) % 1000000)
    names.add(name)
    first.add(shores[0])
    assert.deepEqual(
      sites.map((s) => s.level),
      [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4],
    )
    for (const [index, s] of sites.entries()) {
      assert.ok(Math.abs(ground(s.x, s.z) - levels[s.level]) <= 0.025)
      for (const q of sites.slice(0, index)) assert.ok(dist(q, s) >= 2)
      for (const road of roads) assert.ok(road.points.every((p) => dist(p, s) > 1.3))
      // A Storm Rod in mist has the shortest effective reach.
      const lane = index < 4 ? Number(index >= 2) : index % 2
      const r = roads[lane]
      assert.ok(r.points.some((p) => p.d <= r.ends[s.level].d && dist(p, s) <= 3.1 * 0.9))
    }
    assert.deepEqual(
      discoveries.map((d) => d.level),
      [2, 3],
    )
    assert.notEqual(discoveries[0].kind, discoveries[1].kind)
    for (const d of discoveries) {
      kinds.add(d.kind)
      assert.ok(ground(d.x, d.z) > seas[d.level] && ground(d.x, d.z) < seas[d.level - 1])
      assert.ok(sites.every((p) => dist(p, d) > 1.9))
      for (const r of roads) assert.ok(r.points.every((p) => dist(d, p) > 1.9))
    }
    for (const r of roads) {
      for (const [level, e] of r.ends.entries()) {
        assert.ok(Math.abs(ground(e.x, e.z) - seas[level]) < 0.001)
        assert.ok(!level || e.d > r.ends[level - 1].d)
        assert.ok(r.points.every((p) => p.d >= e.d || ground(p.x, p.z) > seas[level]))
      }
    }
  }
  assert.equal(names.size, 9)
  assert.equal(first.size, 2)
  assert.deepEqual(kinds, new Set(landmarks))
})

function findAt(seed: number, level: number) {
  const g = new Game(seed)
  g.level = level
  g.choices = ['Clockwork Heart']
  g.phase = 'draft'
  g.choose(0)
  assert.equal(g.phase, 'discovery')
  return g
}

test('the shrine can never spend the last health or grant a reward twice', () => {
  const g = findAt(454545, 2)
  assert.equal(g.discovery?.kind, 'shrine')
  g.hp = 5
  g.energy = 0
  g.choose(0)
  assert.equal(g.phase, 'discovery')
  assert.equal(g.discoveries.shrine, undefined)
  g.choose(1)
  assert.equal(g.hp, 9)
  assert.equal(g.energy, 100)
  g.choose(1)
  assert.equal(g.hp, 9)
  g.choose(0)
  assert.equal(g.discoveries.shrine, 1)
  const risk = findAt(123456, 3)
  risk.choose(0)
  assert.equal(risk.hp, 15)
})

test('salvage and repair take effect immediately, the wall redirects later arrivals', () => {
  const wreck = findAt(865765, 2)
  wreck.choose(0)
  assert.equal(wreck.gold, 230)
  const coins = findAt(865765, 3)
  coins.choose(0)
  assert.equal(coins.gold, 215)
  const repair = findAt(454545, 3)
  repair.hp = 16
  repair.choose(1)
  assert.equal(repair.hp, 20)
  const wall = findAt(123456, 2)
  assert.equal(wall.lane(1), 1)
  wall.choose(0)
  assert.equal(wall.lane(1), 0)
  assert.equal(wall.lane(3), 1)
})

test('foundry choices affect upgrade cost and coastal range independently', () => {
  const tools = findAt(234567, 3)
  tools.choose(0)
  assert.ok(tools.build(1, 4))
  const t = tools.towers[0]
  assert.equal(tools.upgradePrice(t), 45)
  assert.ok(tools.manage(t, 'upgrade', 0))
  assert.equal(tools.gold, 50)
  assert.equal(tools.upgradePrice(t), 90)
  const coast = findAt(234567, 3)
  coast.choose(1)
  assert.equal(coast.range(0, 4), tools.range(0, 4) * 1.25)
  assert.equal(coast.range(0, 0), tools.range(0, 0))
})

test('keepers lock on launch, spring tide opens early and weather changes combat', () => {
  const g = new Game(234567)
  g.selectKeeper('Warden')
  g.start()
  g.selectKeeper('Shipwright')
  assert.equal(g.keeper, 'Warden')
  assert.equal(g.focusCost, 50)
  finish(g)
  assert.equal(g.hp, 6)
  assert.equal(g.lane(1), 1)
  const storm = new Game(454545)
  const fog = new Game(123456)
  for (const run of [storm, fog]) {
    run.start()
    run.energy = 0
    run.tick(0.1)
  }
  assert.equal(storm.energy, fog.energy * 1.5)
  assert.ok(fog.range(0, 0) < storm.range(0, 0))
  assert.equal(fog.range(0, 2), storm.range(0, 2))
  const lamp = findAt(865765, 2)
  lamp.choose(1)
  lamp.start()
  lamp.energy = 0
  lamp.tick(0.1)
  assert.equal(lamp.energy, fog.energy * 2)
})

test('a bounty pays on kills and the shrine and shipwright boost the correct shots', () => {
  const bounty = findAt(865765, 3)
  bounty.choose(1)
  bounty.start()
  bounty.tick(1 / 60)
  bounty.enemies[0].hp = 0
  bounty.tick(1 / 60)
  assert.equal(bounty.gold, 154)

  function firstHit(site: number, offer: number, shipwright: boolean, focused: boolean) {
    const g = new Game(454545)
    if (shipwright) g.selectKeeper('Shipwright')
    g.level = 2
    g.phase = 'discovery'
    g.choose(offer)
    g.build(1, site)
    g.start()
    // Put one target within range of the test battery before the beam sweeps by.
    const r = g.island.roads[0]
    const nearest = r.points.reduce((a, b) =>
      dist(a, g.island.sites[site]) < dist(b, g.island.sites[site]) ? a : b,
    )
    g.next = 1
    g.enemies.push({ ...nearest, kind: 0, road: 0, hp: 100, max: 100, slow: 0, hit: 0 })
    if (focused) g.focus(bearing(g.island.sites[site]))
    for (let i = 0; i < 12; i++) g.tick(1 / 60)
    return Math.round((100 - g.enemies[0].hp) * 100) / 100
  }
  assert.equal(firstHit(0, 0, true, false), 12)
  assert.equal(firstHit(0, 0, false, true), 21)
  assert.equal(firstHit(4, 1, true, false), 13.8)
  assert.equal(firstHit(4, 0, true, true), 24.15)
})
