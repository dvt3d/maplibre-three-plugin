import * as THREE from 'three'
import * as MTP from '@dvt3d/maplibre-three-plugin'
import { fetchCesiumToken } from './config/index.js'
import { ModelLoader, Tileset } from './src/index.js'

const map = window.map

const apiToken = await fetchCesiumToken()
const mapScene = new MTP.MapScene(map)

mapScene.addLight(new THREE.AmbientLight())

ModelLoader.setDracoLoader({
  path: 'https://cdn.jsdelivr.net/npm/three/examples/jsm/libs/draco/',
})

ModelLoader.setKtx2loader({
  path: 'https://cdn.jsdelivr.net/npm/three/examples/jsm/libs/basis/',
  renderer: mapScene.renderer,
})

let tileset = new Tileset(40866, {
  dracoLoader: ModelLoader.getDracoLoader(),
  ktxLoader: ModelLoader.getKtx2loader(),
  cesiumIon: { apiToken },
})

tileset.autoDisableRendererCulling = true
tileset.on('loaded', () => {
  mapScene.addObject(tileset)
  tileset.setHeight(-70)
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
