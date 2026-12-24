import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { lighthouse, lampY } from '../src/beacon.ts'
import { enemyModel } from '../src/crew.ts'
import { foes, paths } from '../src/game.ts'
import { landmarks } from '../src/island.ts'
import { landmark } from '../src/landmarks.ts'
import { gull } from '../src/models.ts'
import { foePrint } from '../src/prints.ts'
import { pad, towerModel } from '../src/towers.ts'

function checkModel(root: T.Object3D) {
  root.traverse((piece) => {
    if (!(piece instanceof T.Mesh)) return
    const { position, color, normal } = piece.geometry.attributes
    assert.ok(position.count > 0)
    for (const attribute of [position, color, normal]) {
      assert.equal(attribute.count, position.count)
      assert.ok(attribute.array.every(Number.isFinite))
    }
  })
  const bounds = new T.Box3().setFromObject(root)
  assert.ok(!bounds.isEmpty())
  return bounds
}

test('all tower assemblies aim independently and fit the footings', () => {
  for (const high of [false, true]) {
    const top = checkModel(pad(high)).max.y
    assert.ok(Math.abs(top - 0.255) < 0.04)
  }
  for (const [kind, branches] of paths.entries()) {
    for (const model of [
      towerModel(kind, 1),
      ...branches.flatMap(({ name }) => [towerModel(kind, 2, name), towerModel(kind, 3, name)]),
    ]) {
      const head = model.children[0]
      assert.ok(head instanceof T.Mesh)
      const bounds = checkModel(model)
      const clone = model.clone()
      clone.children[0].rotation.y = 1
      assert.equal(head.rotation.y, 0)
      assert.ok(Math.abs(bounds.min.y) < 0.01)
      assert.ok(bounds.max.y < 2)
      assert.ok(bounds.min.x > -0.9 && bounds.max.x < 0.9)
    }
  }
})

test('every enemy has grounded boots and a distinct report portrait', () => {
  const portraits = new Set<string>()
  for (const kind of foes.keys()) {
    const model = enemyModel(kind)
    const bounds = checkModel(model)
    assert.ok(Math.abs(bounds.min.y) < 0.01)
    assert.equal(model.children.length, 2)
    const portrait = foePrint(kind)
    assert.doesNotMatch(portrait, /undefined/)
    portraits.add(portrait)
  }
  assert.equal(portraits.size, foes.length)
})

test('the beacon, seabirds and all five discoveries have complete geometry', () => {
  const bounds = checkModel(lighthouse())
  assert.ok(bounds.max.y > lampY && bounds.min.y < lampY)
  checkModel(gull())
  for (const site of landmarks) checkModel(landmark(site))
})
