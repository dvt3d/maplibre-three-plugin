import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { Creator, MapScene, SceneTransform } from '@dvt3d/maplibre-three-plugin'
import config from './config/index.js'

const map = window.map
const info = document.querySelector('output')
let anchor = [148.9819, -35.39847]
if (!map.getStyle()?.layers?.length) await map.once('style.load')
map.jumpTo({ center: anchor, zoom: 16.8, pitch: 65, bearing: -25 })

map.addSource('dem', {
  type: 'raster-dem',
  url:
    'https://api.maptiler.com/tiles/terrain-rgb-v2/tiles.json?key=' +
    config.maptiler_key,
  tileSize: 256,
})
map.setTerrain({ source: 'dem', exaggeration: 1 })
map.addLayer({ id: 'shading', type: 'hillshade', source: 'dem' })

const mapScene = new MapScene(map)
mapScene.addLight(new THREE.HemisphereLight(0xffffff, 0xb4c4db, 2))
const sun = new THREE.DirectionalLight(0xffffff, 2)
sun.position.set(-1, 2, 3)
mapScene.addLight(sun)

const { scene } = await new GLTFLoader().loadAsync(
  './assets/34M_17/34M_17.gltf'
)
// Align the bottom center of the Y-up model with its geographic anchor.
const bounds = new THREE.Box3().setFromObject(scene, true)
const center = bounds.getCenter(new THREE.Vector3())
scene.position.sub(new THREE.Vector3(center.x, bounds.min.y, center.z))
const root = Creator.createRTCGroup(anchor)
root.add(scene)
mapScene.addObject(root)

function updateGround() {
  const elevation = map.queryTerrainElevation(anchor)
  root.visible = Number.isFinite(elevation)
  if (!root.visible) {
    info.textContent = 'Sampling terrain…'
    return
  }
  const [lng, lat] = anchor
  // CameraSync uses the map center as its vertical origin on terrain.
  const position = SceneTransform.lngLatToVector3(lng, lat, elevation)
  position.z -=
    map.getCenterElevation() *
    SceneTransform.projectedUnitsPerMeter(map.getCenter().lat)
  root.position.copy(position)
  root.scale.setScalar(SceneTransform.projectedUnitsPerMeter(lat))
  const label = `Terrain elevation ${elevation.toFixed(1)} m · Click the map to move the model`
  if (info.textContent !== label) info.textContent = label
}

map.on('click', ({ lngLat }) => {
  anchor = lngLat.toArray()
  map.triggerRepaint()
})
// Re-sample as higher resolution DEM tiles arrive or the map center changes.
mapScene.on('preRender', updateGround)
map.triggerRepaint()
