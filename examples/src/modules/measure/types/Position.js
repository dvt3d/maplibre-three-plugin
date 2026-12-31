import { meters } from './geometry.js'

export default {
  name: 'Coordinates',
  min: 1,
  fixed: true,
  first: 'Click the model to read coordinates and elevation.',
  calculate([point], toGeographic) {
    if (!toGeographic) {
      return { value: [point.x, point.y, point.z].map(meters).join(', ') }
    }
    const [lng, lat, height] = toGeographic(point)
    return {
      value: `Longitude ${lng.toFixed(6)}° · Latitude ${lat.toFixed(
        6
      )}° · Elevation ${meters(height)}`,
      label: `${lng.toFixed(6)}°, ${lat.toFixed(6)}° · ${meters(height)}`,
      lng,
      lat,
      height,
    }
  },
}
