import { degrees, spatial } from './geometry.js'

export const angle = {
  name: '3D angle',
  min: 3,
  fixed: true,
  first: 'Pick the first endpoint.',
  next: 'Pick the vertex.',
  last: 'Pick the other endpoint.',
  calculate([a, b, c]) {
    const ab = spatial(a, b),
      bc = spatial(b, c)
    if (!ab || !bc) return { value: 'Pick three distinct points.' }
    const dot =
      (a.x - b.x) * (c.x - b.x) +
      (a.y - b.y) * (c.y - b.y) +
      (a.z - b.z) * (c.z - b.z)
    const angle = Math.acos(Math.max(-1, Math.min(1, dot / ab / bc)))
    return { value: 'Angle ' + degrees(angle), angle }
  },
}

export const horizontalAngle = {
  ...angle,
  name: '2D angle',
  calculate(points) {
    return angle.calculate(points.map(({ x, y }) => ({ x, y, z: 0 })))
  },
}
