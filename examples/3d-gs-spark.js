import * as THREE from 'three'
import * as MTP from '@dvt3d/maplibre-three-plugin'
import { SplatMesh } from '@sparkjsdev/spark'
import { MapSparkRenderer } from './src/modules/renderer/index.js'

const map = window.map

map.setMaxZoom(30)

const mapScene = new MTP.MapScene(map)

mapScene.addLight(new THREE.AmbientLight())
let rtc = MTP.Creator.createMercatorRTCGroup(
  [120, 31, 2],
  [-Math.PI / 2, Math.PI / 2]
)
mapScene.addObject(rtc)
const spark = new MapSparkRenderer(mapScene, { anchor: rtc })
mapScene.addSceneObject(spark)

const butterfly = new SplatMesh({
  url: 'https://sparkjs.dev/assets/splats/butterfly.spz',
})
butterfly.scale.set(100, 100, 100)
rtc.add(butterfly)
mapScene.flyTo(rtc)
