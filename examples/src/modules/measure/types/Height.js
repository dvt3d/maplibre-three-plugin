import { legs, meters } from './geometry.js'

export default {
  name: 'Height',
  min: 2,
  fixed: true,
  first: 'Pick the reference point.',
  next: 'Pick the target to measure the height difference.',
  calculate(points) {
    const { height, corner } = legs(points)
    return { value: 'Height ' + meters(height), height, corner }
  },
}
