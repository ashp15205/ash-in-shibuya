import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { streetGraph } from '../src/streetGraph.js'
import { dist } from '../src/geometry.js'
import { route } from '../src/motion.js'
import { drivetrain } from '../src/drivetrain.js'
import { stops } from '../src/stops.js'

const load = name => JSON.parse(readFileSync(new URL('../src/' + name + '.json', import.meta.url)))
const roads = load('roads')
const tags = load('streetData')
for (const drive of [true, false]) {
  const graph = streetGraph(roads, tags, drive)
  for (const [name, target] of Object.entries(stops)) {
    test((drive ? 'Drive' : 'Walk') + ' to ' + name, () => {
      const points = graph.route([0, 0], target)
      const trip = route(points)
      const reach = drive ? 65 : 35
      assert.ok(trip.length > 0)
      assert.ok(dist(trip.at(0), [0, 0]) <= reach)
      assert.ok(dist(trip.at(trip.length), target) <= reach)
      for (const [i, metres] of trip.marks.entries())
        assert.ok(dist(trip.at(metres), points[i]) < 1e-6)
    })
  }
}
test('Gear changes and idle reset', () => {
  const engine = drivetrain()
  engine.step(18, .016, true)
  assert.equal(engine.gear, 2)
  engine.step(0, .016, false)
  assert.equal(engine.gear, 1)
  assert.equal(engine.rpm, 850)
})
