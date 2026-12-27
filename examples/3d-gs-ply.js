import * as THREE from 'three'
import * as MTP from '@dvt3d/maplibre-three-plugin'
import { SplatMesh } from '@sparkjsdev/spark'
import { MapSparkRenderer } from './src/modules/renderer/index.js'

const map = window.map
map.setMaxZoom(30)
const mapScene = new MTP.MapScene(map)
// add light
mapScene.addLight(new THREE.AmbientLight())
const rtc = MTP.Creator.createMercatorRTCGroup(
  [113.03932757890647, 28.294469403362328, 2],
  [-Math.PI / 2, Math.PI / 2]
)
mapScene.addObject(rtc)
const spark = new MapSparkRenderer(mapScene, { anchor: rtc })
mapScene.addSceneObject(spark)
const splatMesh = new SplatMesh({
  url: 'http://localhost:8080/ggy.ply',
})
rtc.add(splatMesh)
mapScene.flyTo(rtc)
