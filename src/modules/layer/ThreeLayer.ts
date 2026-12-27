import type { MapScene } from '../scene/MapScene'
import type { IClippingPlanes } from '../../types'

function validPlanes({ nearZ, farZ }: IClippingPlanes): boolean {
  return (
    nearZ > 0 && farZ > nearZ && Number.isFinite(farZ) && Number.isFinite(nearZ)
  )
}

/** Runs Three.js inside the MapLibre custom 3D layer pass. */
class ThreeLayer {
  _id: string
  _mapScene: MapScene | null

  constructor(id: string, mapScene: MapScene) {
    this._id = id
    this._mapScene = mapScene
  }

  get id() {
    return this._id
  }

  get type() {
    return 'custom'
  }

  get renderingMode() {
    return '3d'
  }

  onAdd() {
    this._mapScene!.cameraSync.syncCamera()
  }

  /** Read explicit frame data first, then handle matrix-only Mercator layers. */
  _getClippingPlanes(
    input: ArrayLike<number> | IClippingPlanes,
    options?: IClippingPlanes
  ): IClippingPlanes | undefined {
    if (options && validPlanes(options)) return options
    if ('nearZ' in input) return validPlanes(input) ? input : undefined
    if (input.length !== 16) return undefined

    // For a perspective matrix times an affine transform, clipZ = a * clipW + b.
    // Use the largest W coefficient to avoid division by zero at steep pitches.
    let i = 3
    if (Math.abs(input[7]) > Math.abs(input[i])) i = 7
    if (Math.abs(input[11]) > Math.abs(input[i])) i = 11
    if (!input[i]) return undefined
    const a = input[i - 1] / input[i]
    if (a <= 1) return undefined
    const b = input[14] - a * input[15]
    const planes = { nearZ: -b / (a + 1), farZ: -b / (a - 1) }
    return validPlanes(planes) ? planes : undefined
  }

  // MapLibre 5+ passes options directly. Older versions pass a matrix
  // followed by optional frame data (e.g. 4.7.1).
  render(
    _gl: WebGL2RenderingContext,
    input: ArrayLike<number> | IClippingPlanes,
    options?: IClippingPlanes
  ) {
    this._mapScene!.cameraSync.syncCamera(
      this._getClippingPlanes(input, options)
    )
    this._mapScene!.render()
  }

  onRemove() {
    this._mapScene = null
  }
}

export default ThreeLayer
