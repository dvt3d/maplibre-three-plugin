import { degrees, legs } from './geometry.js'

export default {
  name: 'Slope',
  min: 2,
  fixed: true,
  next: 'Pick the endpoint. Uphill is positive, downhill is negative.',
  calculate(points) {
    const { corner, length } = legs(points)
    const rise = points[1].z - points[0].z
    const angle = Math.atan2(rise, length)
    const grade =
      length < 1e-6 ? 'Vertical' : ((100 * rise) / length).toFixed(2) + '%'
    return { value: degrees(angle) + ' · ' + grade, angle, corner }
  },
}
