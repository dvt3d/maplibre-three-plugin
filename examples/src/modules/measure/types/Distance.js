import { horizontal, meters, spatial } from './geometry.js'

function line(name, length) {
  return {
    name,
    min: 2,
    calculate(points) {
      const segments = points.slice(1).map((p, i) => length(points[i], p))
      const total = segments.reduce((a, b) => a + b, 0)
      return { value: meters(total), segments }
    },
  }
}

export const distance = line('3D distance', spatial)
export const horizontalDistance = line('2D distance', horizontal)
