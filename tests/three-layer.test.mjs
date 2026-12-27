// Run with Node 22.18+ using node --test tests/three-layer.test.mjs
import assert from 'node:assert/strict'
import test from 'node:test'
import ThreeLayer from '../src/modules/layer/ThreeLayer.ts'

function render(...args) {
  const calls = []
  const layer = new ThreeLayer('test', {
    cameraSync: { syncCamera: (frame) => calls.push(frame) },
    render: () => calls.push('render'),
  })
  layer.render(null, ...args)
  assert.deepEqual(calls.slice(1), ['render'])
  return calls[0]
}

test('MapLibre 5 and 6 supply clipping planes as the second argument', () => {
  const frame = { nearZ: 12, farZ: 2601 }
  assert.deepEqual(render(frame), frame)
})

test('MapLibre 4.7.1 supplies the planes after the matrix', () => {
  const frame = { nearZ: 8, farZ: 900 }
  assert.deepEqual(render(new Float64Array(16), frame), frame)
})

test('matrix-only Mercator frames recover depth along any dominant axis', () => {
  // Perspective projection with near = 2 and far = 10, translated by 100.
  for (const index of [3, 7, 11]) {
    const matrix = new Float64Array(16)
    matrix[index] = -4
    matrix[index - 1] = -6
    matrix[15] = 100
    matrix[14] = 145
    assert.deepEqual(render(matrix), { nearZ: 2, farZ: 10 })
  }
})

test('invalid depth data leaves CameraSync in charge of fallback planes', () => {
  for (const input of [
    new Float64Array(16),
    [],
    { nearZ: 0, farZ: 100 },
    { nearZ: 10, farZ: 5 },
    { nearZ: NaN, farZ: Infinity },
  ]) {
    assert.equal(render(input), undefined)
  }
})
