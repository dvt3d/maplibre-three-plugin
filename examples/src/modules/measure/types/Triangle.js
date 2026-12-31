import { legs, meters } from './geometry.js'

export default {
  name: 'Triangle',
  min: 2,
  fixed: true,
  next: 'Pick the endpoint to measure run, rise and slope distance.',
  calculate(points) {
    const { corner, length, height, distance } = legs(points)
    const labels = [
      'Run ' + meters(length),
      'Height ' + meters(height),
      'Slope distance ' + meters(distance),
    ]
    return {
      value: labels.join(' · '),
      corner,
      labels,
      length,
      height,
      distance,
    }
  },
}
