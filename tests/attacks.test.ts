import test from 'node:test'
import assert from 'node:assert/strict'
import { Game, paths, type Shot, type Relic } from '../src/game.ts'
import { bearing } from '../src/island.ts'

test('a refit needs one affordable path, survives relocation and locks the final upgrade', () => {
  for (const [kind, choices] of paths.entries()) {
    for (const [i, path] of choices.entries()) {
      const g = new Game(454545)
      assert.ok(g.build(kind, 0))
      const t = g.towers[0]
      g.gold = 64
      assert.equal(g.manage(t, 'upgrade', i), false)
      assert.equal(t.path, undefined)
      g.gold = 175
      assert.equal(g.manage(t, 'upgrade', 2), false)
      assert.equal(g.manage(t, 'upgrade'), false)
      assert.equal(g.gold, 175)
      assert.ok(g.manage(t, 'upgrade', i))
      assert.equal(t.rank, 2)
      assert.equal(g.gold, 110)
      assert.ok(g.manage(t, 'move', 3))
      assert.equal(g.manage(t, 'upgrade', 1 - i), false)
      assert.ok(g.manage(t, 'upgrade'))
      assert.equal(g.gold, 0)
      assert.equal(t.rank, 3)
      assert.equal(t.path, path.name)
      g.gold = 500
      assert.equal(g.manage(t, 'upgrade'), false)
      assert.ok(g.manage(t, 'sell'))
      assert.equal(g.gold, 500 + Math.floor(t.paid * 0.8))
    }
  }
})

// Fixed distances along the same real road keep neighbors and jump gaps predictable.
function volley(kind: number, branch: number, distances: number[], charged: boolean, relics: Relic[] = []) {
  const g = new Game(454545)
  g.relics = relics
  g.build(kind, 3)
  const tower = g.towers[0]
  if (branch >= 0) assert.ok(g.manage(tower, 'upgrade', branch))
  g.start()
  if (charged) g.focus(bearing(g.island.sites[3]))
  g.next = 10
  for (const d of distances) {
    const point = g.island.roads[0].at(d)
    g.enemies.push({ ...point, d, road: 0, kind: 0, hp: 500, max: 500, slow: 0, hit: 0 })
  }
  const shots: Shot[] = []
  g.onShot = (s) => shots.push(s)
  g.tick(1 / 60)
  const step = (frames: number) => {
    for (let i = 0; i < frames; i++) g.tick(1 / 60)
  }
  const damage = () => g.enemies.map((e) => Math.round((500 - e.hp) * 100) / 100)
  return { g, shots, step, damage }
}

test('a charged cannon commits one charge to three separate impacts', () => {
  const { g, shots, step, damage } = volley(0, -1, [4], true)
  assert.equal(g.towers[0].charged, false)
  assert.equal(shots.length, 3)
  assert.ok(shots.every((s) => s.charged))
  assert.deepEqual(damage(), [0])
  const hits = new Set<number>()
  for (let i = 0; i < 32; i++) {
    step(1)
    hits.add(damage()[0])
  }
  assert.deepEqual([...hits], [0, 23, 46, 69])
})

test('Bombard hits neighbors, Hullbreaker favors direct hits, and Powder Keg doubles blast range', () => {
  const wide = volley(0, 0, [4, 5.1], false)
  const heavy = volley(0, 1, [4, 5.1], false)
  const powder = volley(0, 0, [4, 5.1], false, ['Powder Keg'])
  assert.equal(powder.shots[0].radius, wide.shots[0].radius * 2)
  wide.step(30)
  heavy.step(30)
  assert.deepEqual(wide.damage(), [37.95, 37.95])
  assert.deepEqual(heavy.damage(), [66.41, 0])
})

test('Twin Hooks split between distinct targets and haul both only when illuminated', () => {
  const single = volley(1, 0, [4], true)
  assert.equal(single.shots.length, 1)
  for (const charged of [false, true]) {
    const twins = volley(1, 0, [3, 4.8, 5.1], charged)
    assert.equal(twins.shots.length, 2)
    assert.deepEqual(twins.damage(), [0, 0, 0])
    twins.step(24)
    assert.deepEqual(twins.damage(), [19.8, 13.86, 0])
    assert.equal(twins.g.enemies[0].d > 3, charged)
    assert.equal(twins.g.enemies[1].d > 4.8, charged)
  }
})

test('Keelhaul slows survivors, doubles pull and cannot drag enemies past their landing', () => {
  const base = volley(1, -1, [4], true)
  const tow = volley(1, 1, [4], true, ['Cold Iron'])
  base.step(30)
  tow.step(30)
  assert.ok(tow.g.enemies[0].d > base.g.enemies[0].d + 1.8)
  assert.ok(tow.g.enemies[0].snare! > 0)
  const road = tow.g.island.roads[0]
  const end = road.ends[0].d
  tow.g.enemies[0].d = end - 0.1
  tow.g.enemies[0].pull = 3
  tow.step(10)
  assert.ok(tow.g.enemies[0].d <= end)
})

test('Arc Relay crosses wider gaps and caps the chain at distinct targets, including Storm Bottle', () => {
  const gap = [5, 7.6]
  assert.equal(volley(2, -1, gap, false).shots[0].targets.length, 1)
  assert.equal(volley(2, 0, gap, false).shots[0].targets.length, 2)
  const line = Array.from({ length: 11 }, (_, i) => 3 + i * 0.6)
  assert.equal(volley(2, 0, line, false).shots[0].targets.length, 4)
  assert.equal(volley(2, 0, line, true).shots[0].targets.length, 8)
  const storm = volley(2, 0, line, true, ['Storm Bottle'])
  assert.equal(storm.shots[0].targets.length, 10)
  assert.equal(storm.damage().filter((n) => n > 0).length, 10)
})

test('Maelstrom uses a single radial burst with a larger footprint under the beam', () => {
  const line = [5, 6, 7, 8, 9, 10]
  const pulse = volley(2, 1, line, false)
  const strong = volley(2, 1, line, true)
  const bottle = volley(2, 1, line, false, ['Storm Bottle'])
  assert.equal(pulse.shots[0].radius, 1.6)
  assert.equal(strong.shots[0].radius, 3.2)
  assert.equal(bottle.shots[0].radius, 2.2)
  assert.equal(pulse.shots[0].targets.length, 2)
  assert.equal(strong.shots[0].targets.length, 4)
  assert.equal(bottle.shots[0].targets.length, 3)
})

test('a defeated target pays once and the tide waits for the entire volley', () => {
  const { g, step } = volley(0, -1, [4], true)
  g.spawned = g.wave.length
  g.enemies[0].hp = 1
  step(19)
  assert.equal(g.kills, 1)
  assert.equal(g.phase, 'fight')
  step(16)
  assert.equal(g.kills, 1)
  assert.equal(g.gold, 150 - 70 + 2 + 65)
  assert.equal(g.phase, 'tide')
})
