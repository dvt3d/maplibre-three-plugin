import { Matrix4, PerspectiveCamera, Vector3 } from 'three'
import { SparkRenderer, SplatGenerator } from '@sparkjsdev/spark'
import { SceneTransform } from '@dvt3d/maplibre-three-plugin'

const UNITS_PER_METER = SceneTransform.projectedMercatorUnitsPerMeter()

/** Render map-relative splats in meters around a shared RTC group or tileset root. */
class MapSparkRenderer extends SparkRenderer {
  constructor(mapScene, { anchor, onDirty, ...options } = {}) {
    super({
      ...options,
      renderer: mapScene.renderer,
      // Spark must sample the local matrices before this draw returns.
      autoUpdate: true,
      preUpdate: true,
      onDirty: () => {
        mapScene.map.triggerRepaint()
        onDirty?.()
      },
    })

    this._world = mapScene.world
    this._anchor = anchor
    this._origin = new Vector3()
    this._toLocal = new Matrix4()
    this._camera = new PerspectiveCamera()
    this._camera.matrixAutoUpdate = false
    this._saved = new WeakMap()
    this._generators = []

    // Three uploads the main camera's projection after onBeforeRender. Give
    // Spark its own uniform so other materials keep the map's pixel units.
    this.uniforms.mapProjection = { value: this._camera.projectionMatrix }
    this.material.vertexShader =
      'uniform mat4 mapProjection;\n' +
      this.material.vertexShader.replace(
        /\bprojectionMatrix\b/g,
        'mapProjection'
      )
  }

  _syncCamera(camera) {
    const local = this._camera
    const pixelsPerMeter =
      this._world.matrixWorld.getMaxScaleOnAxis() * UNITS_PER_METER
    const origin = this._origin.setFromMatrixPosition(this._anchor.matrixWorld)
    const scale = 1 / pixelsPerMeter
    this._toLocal
      .makeScale(scale, scale, scale)
      .setPosition(origin.multiplyScalar(-scale))

    local.layers.mask = camera.layers.mask
    local.matrix.copy(camera.matrixWorld)
    local.position
      .setFromMatrixPosition(camera.matrixWorld)
      .applyMatrix4(this._toLocal)
    local.matrix.setPosition(local.position)
    local.updateMatrixWorld(true)
    local.projectionMatrix.copy(camera.projectionMatrix)
    // Scale the depth translation with view-space distances to preserve clip Z/W.
    const p = local.projectionMatrix.elements
    p[14] *= scale
    local.near = p[14] / (p[10] - 1)
    local.far = p[14] / (p[10] + 1)
    local.projectionMatrixInverse.copy(local.projectionMatrix).invert()
  }

  onBeforeRender(renderer, scene, camera) {
    const generators = this._generators
    this._world.traverse((node) => {
      if (node instanceof SplatGenerator) generators.push(node)
    })
    if (!this._anchor && generators.length) {
      let root = generators[0]
      while (root.parent !== this._world) root = root.parent
      this._anchor = root
    }
    if (!this._anchor) {
      this.geometry.instanceCount = 0
      return
    }

    try {
      this._syncCamera(camera)
      for (const node of generators) {
        let saved = this._saved.get(node)
        if (!saved) {
          saved = { matrix: new Matrix4() }
          this._saved.set(node, saved)
        }
        saved.matrix.copy(node.matrixWorld)
        saved.autoUpdate = node.matrixWorldAutoUpdate
        // Spark calls updateMatrixWorld while generating its cached textures.
        node.matrixWorldAutoUpdate = false
        node.matrixWorld.premultiply(this._toLocal)
      }
      super.onBeforeRender(renderer, scene, this._camera)
    } finally {
      for (const node of generators) {
        const saved = this._saved.get(node)
        node.matrixWorld.copy(saved.matrix)
        node.matrixWorldAutoUpdate = saved.autoUpdate
      }
      generators.length = 0
    }
  }
}

export default MapSparkRenderer
