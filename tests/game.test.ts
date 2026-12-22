import test from 'node:test'
import assert from 'node:assert/strict'
import { Game, type Relic } from '../src/game.ts'
import { bearing, dist, ground, roads, seas, sites } from '../src/island.ts'

function finish(g: Game) {
  for (let step = 0; step < 60 * 100; step++) {
    if (g.phase !== 'fight' && g.phase !== 'tide') return
    g.tick(1 / 60)
  }
  assert.fail('wave failed to finish within 100 simulated seconds')
}

test('new sites are dry, clear of the roads and initially submerged', () => {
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
  const g = new Game()
  assert.equal(g.build(1, 4), false)
  assert.ok(g.build(1, 0))
  assert.equal(g.build(0, 0), false)
  const t = g.towers[0]
  assert.ok(g.manage(t, 'upgrade'))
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
  const g = new Game()
  g.build(1, 0)
  g.build(2, 3)
  g.start()
  g.focus(bearing(sites[0]))
  g.focus(bearing(sites[3]))
  assert.equal(g.energy, 50)
  assert.deepEqual(
    g.towers.map((t) => t.charged),
    [true, false],
  )
  g.towers[0].charged = false
  g.tick(1 / 60)
  assert.ok(g.energy > 50)
  assert.equal(g.towers[0].charged, false)
})

test('leaks end an undefended run and freeze the result', () => {
  const g = new Game()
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
  const g = new Game()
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
    if (i >= 3) for (const t of g.towers) g.manage(t, 'upgrade')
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
  assert.deepEqual(g.discoveries, [0, 0])
  assert.equal(g.beams.length, 2)
  assert.equal(g.phase, 'won')
  assert.equal(g.kills, 94)
})
