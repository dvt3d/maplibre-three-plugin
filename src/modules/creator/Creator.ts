/**
 * @Author: Caven Chen
 */
import { Group, Mesh, PlaneGeometry, ShadowMaterial } from 'three'
import SceneTransform from '../transform/SceneTransform'

class Creator {
  /** Anchor a local model at a geographic position with latitude-dependent scaling. */
  static createRTCGroup(
    center: number[],
    rotation: number[],
    scale: number[]
  ): Group {
    const group = new Group()
    group.name = 'rtc'
    group.position.copy(SceneTransform.lngLatToVector3(center))

    if (rotation) {
      group.rotation.set(rotation[0] || 0, rotation[1] || 0, rotation[2] || 0)
    } else {
      group.rotation.set(Math.PI / 2, Math.PI, 0)
    }

    if (scale) {
      group.scale.set(scale[0] || 1, scale[1] || 1, scale[2] || 1)
    } else {
      let lat_scale = 1
      if (Array.isArray(center)) {
        lat_scale = SceneTransform.projectedUnitsPerMeter(center[1])
      }
      group.scale.set(lat_scale, lat_scale, lat_scale)
    }
    return group
  }

  /** Use equatorial scale horizontally and local meter scale vertically by default. */
  static createMercatorRTCGroup(
    center: number[],
    rotation: number[],
    scale: number[]
  ): Group {
    const group = new Group()
    group.name = 'rtc'
    group.position.copy(SceneTransform.lngLatToVector3(center))

    if (rotation) {
      group.rotation.set(rotation[0] || 0, rotation[1] || 0, rotation[2] || 0)
    } else {
      group.rotation.set(Math.PI / 2, Math.PI, 0)
    }

    if (scale) {
      group.scale.set(scale[0] || 1, scale[1] || 1, scale[2] || 1)
    } else {
      let lat_scale = 1
      let mercator_scale = SceneTransform.projectedMercatorUnitsPerMeter()
      if (Array.isArray(center)) {
        lat_scale = SceneTransform.projectedUnitsPerMeter(center[1])
      }
      group.scale.set(mercator_scale, mercator_scale, lat_scale)
    }
    return group
  }

  /** Create a shadow receiver centered at the supplied geographic position. */
  static createShadowGround(
    center: number[],
    width?: number,
    height?: number
  ): Mesh {
    const geo = new PlaneGeometry(width || 100, height || 100)
    const mat = new ShadowMaterial({
      opacity: 0.5,
      transparent: true,
    })
    let mesh = new Mesh(geo, mat)
    mesh.position.copy(SceneTransform.lngLatToVector3(center))
    mesh.receiveShadow = true
    mesh.name = 'shadow-ground'
    return mesh
  }
}

export default Creator
