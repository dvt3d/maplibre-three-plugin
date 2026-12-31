import { SplatMesh } from '@sparkjsdev/spark'
import * as THREE from 'three'
import * as MTP from '@dvt3d/maplibre-three-plugin'
import { fetchCesiumToken } from './config/index.js'
import { MapSparkRenderer, Measure, Tileset } from './src/index.js'

const map = window.map
map.setMaxZoom(30)

const apiToken = await fetchCesiumToken()
const mapScene = new MTP.MapScene(map)

mapScene.addLight(new THREE.AmbientLight())

const tileset = new Tileset(3667783, {
  lruCache: {
    minSize: 60,
    maxSize: 80,
  },
  cesiumIon: { apiToken },
})

tileset.autoDisableRendererCulling = true

const spark = new MapSparkRenderer(mapScene, { anchor: tileset.delegate })
mapScene.addSceneObject(spark)

const { camera } = mapScene
const canvas = map.getCanvas()
const info = document.querySelector('output')
const hint = document.querySelector('#hint')
const tools = new Map()
const anchor = new THREE.Group()
const finish = document.querySelector('#finish')
const undo = document.querySelector('#undo')
const clear = document.querySelector('#clear')
const raycaster = new THREE.Raycaster()
const mouse = new THREE.Vector2()

for (const [mode, type] of Object.entries(Measure.types)) {
  const item = document.createElement('li')
  const button = document.createElement('button')
  button.textContent = type.name
  button.disabled = true
  item.append(button)
  finish.parentElement.before(item)
  tools.set(mode, button)
}

function pick(point) {
  mouse.set(
    (point.x / canvas.clientWidth) * 2 - 1,
    1 - (point.y / canvas.clientHeight) * 2
  )
  // CameraSync writes the map projection directly, including padding offsets.
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
  raycaster.setFromCamera(mouse, camera)

  const splats = []
  tileset.delegate.traverseVisible((node) => {
    if (node instanceof SplatMesh) splats.push(node)
  })
  const [hit] = raycaster.intersectObjects(splats, false)
  return hit ? anchor.worldToLocal(hit.point) : null
}

tileset.on('loaded', () => {
  mapScene.addObject(tileset)
  // Plugin coordinates increase west and south. Keep measurement axes east,
  // north and up in meters, independent of the tileset's glTF orientation.
  anchor.position.copy(tileset.delegate.position)
  const scale = tileset.delegate.scale.x
  anchor.scale.set(-scale, -scale, scale)
  mapScene.addObject(anchor)
  const measure = new Measure(mapScene, {
    anchor,
    pick,
    toGeographic(point) {
      return MTP.SceneTransform.vector3ToLngLat(
        point.clone().applyMatrix4(anchor.matrix)
      )
    },
    onChange(state) {
      for (const [mode, button] of tools) {
        button.setAttribute('aria-pressed', String(state.mode === mode))
      }
      finish.disabled = !state.ready
      undo.disabled = clear.disabled = state.empty
      info.textContent = state.value
      hint.textContent = state.hint
    },
  })
  for (const [mode, button] of tools) {
    button.disabled = false
    button.onclick = () => measure.start(mode)
  }
  finish.onclick = () => measure.finish()
  undo.onclick = () => measure.undo()
  clear.onclick = () => measure.clear()
  map.once('remove', () => measure.dispose())
  mapScene.flyTo(tileset)
})

mapScene
  .on('preRender', (e) => {
    tileset.update(e.frameState)
  })
  .on('postRender', () => {
    map.triggerRepaint()
  })

// The map may already be idle after the token request.
map.triggerRepaint()
