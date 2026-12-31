import test from 'node:test'
import assert from 'node:assert/strict'
import { types } from '../examples/src/modules/measure/types/index.js'

const origin = { x: 0, y: 0, z: 0 }
const east = { x: 3, y: 0, z: 0 }
const north = { x: 0, y: 4, z: 0 }
const top = { x: 3, y: 4, z: 12 }

test('metric distances and right triangle components', () => {
  const points = [origin, top]
  assert.equal(types.distance.calculate(points).value, '13.00 m')
  assert.equal(types.horizontalDistance.calculate(points).value, '5.00 m')
  assert.equal(types.height.calculate(points).height, 12)
  const { length, height, distance, corner } = types.triangle.calculate(points)
  assert.deepEqual([length, height, distance], [5, 12, 13])
  assert.deepEqual(corner, { x: 3, y: 4, z: 0 })
  assert.equal(types.distance.calculate([east, origin, north]).value, '7.00 m')
})

test('3D angle is measured at the middle vertex', () => {
  const inclined = [east, origin, { x: 3, y: 0, z: 3 }]
  assert.equal(types.horizontalAngle.calculate(inclined).angle, 0)
  assert.equal(types.angle.calculate([east, origin, north]).angle, Math.PI / 2)
  assert.equal(
    types.angle.calculate([east, origin, { x: 3, y: 0, z: 3 }]).value,
    'Angle 45.00°'
  )
  assert.equal(types.angle.calculate([east, east, origin]).angle, undefined)
})

test('coordinate labels use the geographic conversion supplied by the map', () => {
  const result = types.position.calculate([top], (p) => [120, 31, p.z])
  assert.equal(
    result.value,
    'Longitude 120.000000° · Latitude 31.000000° · Elevation 12.00 m'
  )
})

test('north-based heading and signed slopes', () => {
  for (const [x, y, deg] of [
    [0, 1, 0],
    [1, 0, 90],
    [0, -1, 180],
    [-1, 0, 270],
  ]) {
    assert.equal(
      types.heading.calculate([origin, { x, y, z: 6 }]).heading,
      (deg * Math.PI) / 180
    )
  }
  const high = { x: 3, y: 0, z: 3 }
  assert.equal(types.slope.calculate([high, origin]).angle, -Math.PI / 4)
  assert.equal(types.slope.calculate([origin, high]).angle, Math.PI / 4)
  assert.equal(types.heading.calculate([east, high]).heading, undefined)
  assert.equal(types.slope.calculate([east, high]).angle, Math.PI / 2)
})

test('horizontal and inclined areas, winding, perimeter and circle', () => {
  const ring = [origin, east, { x: 3, y: 4, z: 3 }, { x: 0, y: 4, z: 3 }]
  assert.equal(types.area.calculate(ring).area, 12)
  assert.equal(types.area.calculate(ring).perimeter, 14)
  assert.equal(types.spaceArea.calculate(ring).area, 15)
  assert.equal(types.spaceArea.calculate(ring.reverse()).area, 15)
  assert.equal(types.circle.calculate([origin, top]).area, Math.PI * 25)
})
