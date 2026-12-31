import { horizontal, meters, spatial } from './geometry.js'

function polygon(name, planar) {
  return {
    name,
    min: 3,
    closed: true,
    calculate(points) {
      // The sum of oriented cross products also handles concave boundaries.
      // Its magnitude gives planar area, its Z component the XY projection.
      let x = 0,
        y = 0,
        z = 0,
        perimeter = 0
      for (let i = 0; i < points.length; i++) {
        const a = points[i]
        const b = points[(i + 1) % points.length]
        x += a.y * b.z - a.z * b.y
        y += a.z * b.x - a.x * b.z
        z += a.x * b.y - a.y * b.x
        perimeter += planar ? spatial(a, b) : horizontal(a, b)
      }
      const area = (planar ? Math.hypot(x, y, z) : Math.abs(z)) / 2
      const label = area.toFixed(2) + ' m²'
      return {
        value: label + ' · Perimeter ' + meters(perimeter),
        label,
        area,
        perimeter,
      }
    },
  }
}

export const area = polygon('2D area', false)
export const spaceArea = {
  ...polygon('3D area', true),
  first: 'Pick points in order on the same plane.',
}
