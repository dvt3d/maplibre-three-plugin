import { horizontal, meters } from './geometry.js'

export default {
  name: 'Circle',
  min: 2,
  fixed: true,
  first: 'Pick the center.',
  next: 'Pick a point on the circle to set its horizontal radius.',
  calculate([a, b]) {
    const radius = horizontal(a, b)
    const area = Math.PI * radius * radius
    const label = 'Radius ' + meters(radius)
    return {
      value: label + ' · Area ' + area.toFixed(2) + ' m²',
      label,
      radius,
      area,
    }
  },
}
