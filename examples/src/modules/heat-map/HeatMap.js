import {
  Box3,
  CanvasTexture,
  Mesh,
  PlaneGeometry,
  Sphere,
  Vector3,
} from 'three'
import { HeatMapMaterial } from '../material/index.js'
import { SceneTransform } from '@dvt3d/maplibre-three-plugin'
import { Util } from '../utils/index.js'

const DEF_OPTS = {
  h337: null,
  width: 256,
  height: 256,
  radius: 10,
  // Maximum elevation in meters. Fall back to the original projected units.
  maxHeight: undefined,
  heightFactor: 10,
  pad: 0.05,
  clamp: false,
  gradient: {
    0.2: '#24d560',
    0.4: '#9cd522',
    0.6: '#f1e12a',
    0.8: '#ffbf3a',
    1.0: '#ff0000',
  },
}

class HeatMap {
  constructor(container, options = {}) {
    if (!container) {
      throw 'container is required'
    }

    if (!options.h337) {
      throw 'heatmap h337 is required'
    }

    this._options = {
      ...DEF_OPTS,
      ...options,
    }

    const { width, height, radius, gradient, h337 } = this._options
    container.setAttribute('id', Util.uuid())
    container.style.cssText = 'visibility:hidden;pointer-events:none;'
    this._colorMap = h337.create({
      container,
      width,
      height,
      backgroundColor: 'rgba(0,0,0,0)',
      radius,
      gradient,
    })

    const canvas = this._colorMap._renderer.canvas
    this._colorTexture = new CanvasTexture(canvas)
    // Sample at least four intervals per radius, up to the texture resolution.
    const step = Math.max(1, Math.min(2, radius / 4))
    const segments = (pixels) => Math.ceil(pixels / step)
    const geometry = new PlaneGeometry(1, 1, segments(width), segments(height))
    // Include the vertex shader's displacement in the culling bounds.
    geometry.computeBoundingBox()
    geometry.boundingBox.max.z = 1
    geometry.boundingSphere = geometry.boundingBox.getBoundingSphere(
      new Sphere()
    )

    const material = new HeatMapMaterial({
      ...this._options,
      colorTexture: this._colorTexture,
    })
    // Uniform textures need explicit disposal when MapScene removes the mesh.
    material.addEventListener('dispose', () => {
      this._colorTexture.dispose()
      canvas.remove()
    })
    this._delegate = new Mesh(geometry, material)
    this._delegate.visible = false
    this._bounds = new Box3()
    this._position = new Vector3()
    this._size = new Vector3()
  }

  get delegate() {
    return this._delegate
  }

  get position() {
    return this._position
  }

  /** Dimensions in meters for MapScene.flyTo, measured at the center latitude. */
  get size() {
    return this._size
  }

  /** Replace weighted geographic points. An empty array hides the heat map. */
  setPoints(points) {
    const { width, height, pad, clamp, maxHeight, heightFactor } = this._options
    const bounds = this._bounds.makeEmpty()
    const data = []
    let min = Infinity
    let max = -Infinity
    for (const { lng, lat, value } of points) {
      if (
        !Number.isFinite(lng) ||
        !Number.isFinite(lat) ||
        !Number.isFinite(value)
      ) {
        continue
      }
      const point = SceneTransform.lngLatToVector3(lng, lat)
      if (!Number.isFinite(point.x) || !Number.isFinite(point.y)) continue
      bounds.expandByPoint(point)
      min = Math.min(min, value)
      max = Math.max(max, value)
      // h337 treats a zero weight as one.
      if (value !== 0) data.push({ x: point.x, y: point.y, value })
    }

    this._delegate.visible = data.length > 0
    if (!data.length) {
      this._size.set(0, 0, 0)
      return this
    }

    bounds.getCenter(this._position)
    const [, latitude] = SceneTransform.vector3ToLngLat(this._position)
    const units = SceneTransform.projectedUnitsPerMeter(latitude)
    const span = bounds.getSize(this._size)
    // Keep line and single-point datasets drawable, with one meter per pixel
    // when there is no geographic extent on either axis.
    const pixelSize = span.x / width || span.y / height || units
    const w = (span.x || width * pixelSize) * (1 + 2 * pad)
    const h = (span.y || height * pixelSize) * (1 + 2 * pad)
    const z = maxHeight == null ? heightFactor : maxHeight * units

    // Use the same padded rectangle for texture coordinates and the mesh.
    // Canvas Y runs down while the plane's UV origin is at the bottom.
    for (const point of data) {
      point.x = Math.round((0.5 + (point.x - this._position.x) / w) * width)
      point.y = Math.round((0.5 - (point.y - this._position.y) / h) * height)
      if (clamp) {
        point.x = Math.min(width - 1, Math.max(0, point.x))
        point.y = Math.min(height - 1, Math.max(0, point.y))
      }
    }

    // Equal weights need a nonzero normalization range in h337.
    this._colorMap.setData({
      min: min === max ? max - Math.abs(max) : min,
      max,
      data,
    })
    this._colorTexture.needsUpdate = true
    this._delegate.position.copy(this._position)
    this._delegate.scale.set(w, h, z)
    this._size.copy(this._delegate.scale).divideScalar(units)
    return this
  }
}

export default HeatMap
