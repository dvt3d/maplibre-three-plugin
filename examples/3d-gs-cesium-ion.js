import * as THREE from 'three'
import * as MTP from '@dvt3d/maplibre-three-plugin'
import { fetchCesiumToken } from './config/index.js'
import { MapSparkRenderer, Tileset } from './src/index.js'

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

tileset.on('loaded', () => {
  mapScene.addObject(tileset)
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
