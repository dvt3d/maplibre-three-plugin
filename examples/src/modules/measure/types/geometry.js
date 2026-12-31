export const meters = (n) => n.toFixed(2) + ' m'
export const degrees = (radians) => ((radians * 180) / Math.PI).toFixed(2) + '°'
export const horizontal = (a, b) => Math.hypot(b.x - a.x, b.y - a.y)
export const spatial = (a, b) => Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z)

// Project the end point onto the horizontal plane through the start point.
export function legs([a, b]) {
  return {
    corner: { x: b.x, y: b.y, z: a.z },
    length: horizontal(a, b),
    height: Math.abs(b.z - a.z),
    distance: spatial(a, b),
  }
}
