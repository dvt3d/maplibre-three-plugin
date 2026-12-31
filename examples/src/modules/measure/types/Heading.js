import { degrees, horizontal } from './geometry.js'

export default {
  name: 'Bearing',
  min: 2,
  fixed: true,
  next: 'Pick a direction. Bearings run clockwise from north (0°).',
  calculate([a, b]) {
    const length = horizontal(a, b)
    if (length < 1e-6) return { value: 'No bearing for a vertical line' }
    const turn = Math.PI * 2
    const heading = (Math.atan2(b.x - a.x, b.y - a.y) + turn) % turn
    return { value: 'Bearing ' + degrees(heading), heading, length }
  },
}
