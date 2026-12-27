import {
  Group,
  PerspectiveCamera,
  Scene,
  WebGLRenderer,
  EventDispatcher,
  Box3,
  Vector3,
  NormalBlending,
} from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { Pass } from 'three/addons/postprocessing/Pass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import type { Object3D } from 'three'
import type {
  IMap,
  IMapSceneOptions,
  IMapSceneEvent,
  IFrameState,
  ILight,
  IObject3D,
} from '../../types'
import ThreeLayer from '../layer/ThreeLayer'
import { WORLD_SIZE } from '../constants'
import Util from '../utils/Util'
import SceneTransform from '../transform/SceneTransform'
import CameraSync from '../camera/CameraSync'

const DEF_OPTS = {
  scene: null,
  camera: null,
  renderer: null,
  preserveDrawingBuffer: false,
  renderLoop: null,
  enablePostProcessing: false,
  updateProjectionOnMove: false,
}

const DEF_LAYER_ID = 'map_scene_layer'

/** Manages Three.js rendering on the map canvas and its shared WebGL context. */
export class MapScene {
  _map: IMap
  _options: IMapSceneOptions
  _canvas: HTMLCanvasElement
  _scene: Scene
  _camera: PerspectiveCamera
  _renderer: WebGLRenderer
  _lights: Group
  _world: Group
  _composer: EffectComposer | undefined
  _renderPass: RenderPass | undefined
  _outputPass: OutputPass | undefined
  _cameraSync: CameraSync
  _event: EventDispatcher<IMapSceneEvent>

  constructor(map: IMap, options: Partial<IMapSceneOptions> = {}) {
    if (!map) {
      throw 'missing  map'
    }
    this._map = map
    this._options = {
      ...DEF_OPTS,
      ...options,
    }
    this._canvas = map.getCanvas()
    this._scene = this._options.scene || new Scene()
    const cameraState = Util.getCameraState(map)
    this._camera =
      this._options.camera ||
      new PerspectiveCamera(
        cameraState.fov,
        cameraState.width / cameraState.height,
        0.001,
        1e21
      )
    this._camera.matrixAutoUpdate = false
    this._renderer =
      this._options.renderer ||
      new WebGLRenderer({
        alpha: true,
        antialias: true,
        preserveDrawingBuffer: this._options.preserveDrawingBuffer,
        canvas: this._canvas,
        context: this._canvas.getContext('webgl2')!,
      })
    this._renderer.setPixelRatio(window.devicePixelRatio)
    this._renderer.setSize(this._canvas.clientWidth, this._canvas.clientHeight)
    this._renderer.autoClear = false

    // Keep lights independent of the map zoom and translation.
    this._lights = new Group()
    this._lights.name = 'lights'
    this._scene.add(this._lights)

    // CameraSync writes the world matrix directly on each map update.
    this._world = new Group()
    this._world.name = 'world'
    this._world.userData = {
      isWorld: true,
      name: 'world',
    }
    this._world.position.set(WORLD_SIZE / 2, WORLD_SIZE / 2, 0)
    this._world.matrixAutoUpdate = false
    this._scene.add(this._world)
    if (this._options.enablePostProcessing) {
      // Composite the transparent offscreen scene over the map.
      this._composer = new EffectComposer(this._renderer)
      this._composer.setSize(
        this._canvas.clientWidth,
        this._canvas.clientHeight
      )
      this._composer.renderTarget1.depthBuffer = true
      this._composer.renderTarget2.depthBuffer = true
      this._renderPass = new RenderPass(this._scene, this._camera)
      this._renderer.setClearColor(0x000000, 0)
      this._composer.addPass(this._renderPass)

      this._outputPass = new OutputPass()
      this._outputPass.renderToScreen = true
      this._outputPass.material.transparent = true
      this._outputPass.material.blending = NormalBlending
      this._outputPass.clear = false
      this._composer.addPass(this._outputPass)
    }

    this._cameraSync = new CameraSync(this._map, this._world, this._camera)
    this._map.on('render', this._onMapRender.bind(this))
    this._map.on('resize', this._onResize.bind(this))
    this._event = new EventDispatcher()
  }

  get map() {
    return this._map
  }

  get canvas() {
    return this._canvas
  }

  get camera() {
    return this._camera
  }

  get scene() {
    return this._scene
  }

  get lights() {
    return this._lights
  }

  get world() {
    return this._world
  }

  get renderer() {
    return this._renderer
  }

  get cameraSync() {
    return this._cameraSync
  }

  get composer() {
    return this._composer
  }

  get renderPass() {
    return this._renderPass
  }

  get outputPass() {
    return this._outputPass
  }

  // A style replacement can remove the custom layer while the scene stays alive.
  _onMapRender() {
    if (!this._map.getLayer(DEF_LAYER_ID)) {
      this._map.addLayer(new ThreeLayer(DEF_LAYER_ID, this))
    }
  }

  _onResize() {
    const width = this._canvas.clientWidth
    const height = this._canvas.clientHeight
    this._renderer.setPixelRatio(window.devicePixelRatio)
    this._renderer.setSize(width, height, false)
    if (this._composer) {
      this._composer.setSize(width, height)
    }
  }

  render(): this {
    if (this._options.renderLoop) {
      this._options.renderLoop(this)
    } else {
      const frameState = {
        center: this._map.getCenter(),
        scene: this._scene,
        camera: this._camera,
        renderer: this._renderer,
      }
      this._event.dispatchEvent({
        type: 'preReset',
        frameState,
      })
      // MapLibre may have changed WebGL state since the previous Three.js draw.
      this.renderer.resetState()
      this._event.dispatchEvent({
        type: 'postReset',
        frameState,
      })
      this._event.dispatchEvent({
        type: 'preRender',
        frameState,
      })
      if (this._composer) {
        this._composer.render()
      } else {
        this._renderer.render(this._scene, this._camera)
      }
      this._event.dispatchEvent({
        type: 'postRender',
        frameState,
      })
    }
    return this
  }

  /** Attach a light or its delegate to the scene lighting group. */
  addLight(light: ILight): this {
    this._lights.add(light.delegate || light)
    return this
  }

  /** Detach a light from the lighting group. */
  removeLight(light: ILight): this {
    this._lights.remove(light.delegate || light)
    return this
  }

  /** Add an object outside the map-relative world transform. */
  addSceneObject(object: Object3D): this {
    this._scene.add(object)
    return this
  }

  /** Detach a direct child of the scene without disposing its resources. */
  removeSceneObject(object: Object3D): this {
    this._scene.remove(object)
    return this
  }

  /** Attach an object to the group that follows map movement and zoom. */
  addObject(object: IObject3D | Object3D): this {
    const obj = 'delegate' in object ? object.delegate : object
    this._world.add(obj)
    return this
  }

  /** Detach a map object and dispose geometry and materials in its subtree. */
  removeObject(object: IObject3D | Object3D): this {
    const obj = 'delegate' in object ? object.delegate : object
    this._world.remove(obj)
    obj.traverse((child: any) => {
      // @ts-ignore
      if (child.geometry) child.geometry.dispose()
      // @ts-ignore
      if (child.material) {
        // @ts-ignore
        if (Array.isArray(child.material)) {
          // @ts-ignore
          child.material.forEach((m) => m.dispose())
        } else {
          // @ts-ignore
          child.material.dispose()
        }
      }
      // @ts-ignore
      if (child.texture) child.texture.dispose()
    })
    return this
  }

  /** Estimate the viewing height in meters above the map center. */
  getViewPosition(): { position: number[]; heading: number; pitch: number } {
    const transform = Util.getCameraState(this._map)
    const center = transform.center
    return {
      position: [
        center.lng,
        center.lat,
        Util.getHeightByZoom(
          transform,
          transform.zoom,
          center.lat,
          transform.pitch
        ),
      ],
      heading: transform.bearing,
      pitch: transform.pitch,
    }
  }

  /** Fit the map to an object using its size or its computed bounding box. */
  flyTo(
    target: {
      position: { x: number; y: number; z: number }
      size?: any
      delegate?: any
    },
    duration?: number,
    completed?: () => void
  ): this {
    if (target && target.position) {
      if (completed) {
        this._map.once('moveend', completed)
      }
      let size = target.size
      if (!size) {
        size = new Vector3()
        new Box3().setFromObject(target.delegate || target, true).getSize(size)
      }
      const viewInfo = Util.getViewInfo(
        Util.getCameraState(this._map),
        SceneTransform.vector3ToLngLat(target.position),
        size
      )
      // @ts-ignore
      this._map.flyTo({
        center: viewInfo.center,
        zoom: viewInfo.zoom,
        duration: (duration || 3) * 1000,
      })
    }
    return this
  }

  /** Request a zero-duration flight to the target object. */
  zoomTo(
    target: {
      position: { x: number; y: number; z: number }
      size?: any
      delegate?: any
    },
    completed?: () => void
  ): this {
    return this.flyTo(target, 0, completed)
  }

  /** Convert height in meters to zoom and animate for the given duration in seconds. */
  flyToPosition(
    position: number[],
    hpr: number[] = [0, 0, 0],
    completed?: () => void,
    duration: number = 3
  ): this {
    if (completed) {
      this._map.once('moveend', completed)
    }
    this._map.flyTo({
      center: [position[0], position[1]],
      zoom: Util.getZoomByHeight(
        Util.getCameraState(this._map),
        position[2],
        position[1],
        hpr[1] || 0
      ),
      bearing: hpr[0],
      pitch: hpr[1],
      duration: duration * 1000,
    })
    return this
  }

  /** Move to a geographic position without animation. */
  zoomToPosition(position: any, hpr = [0, 0, 0], completed?: () => void): this {
    return this.flyToPosition(position, hpr, completed, 0)
  }

  /** Subscribe to a render lifecycle event. */
  on(
    type: string,
    callback: (event: { frameState: IFrameState }) => void
  ): this {
    // @ts-ignore
    this._event.addEventListener(type, callback)
    return this
  }

  /** Remove a previously registered render listener. */
  off(type: string, callback: () => void): this {
    // @ts-ignore
    this._event.removeEventListener(type, callback)
    return this
  }

  /** Move the custom layer before another style layer or to the top. */
  layerBeforeTo(beforeId?: String): this {
    this._map.moveLayer(DEF_LAYER_ID, beforeId)
    return this
  }

  /** Insert a post-processing pass before the final output pass. */
  addPass(pass: Pass): this {
    if (!this._options.enablePostProcessing) {
      console.warn('[MapScene] PostProcessing is disabled.')
      return this
    }

    if (!pass || !this._composer) {
      return this
    }

    if (this._composer.passes.includes(pass)) {
      return this
    }

    const outIndex = this._outputPass
      ? this._composer.passes.indexOf(this._outputPass)
      : -1

    if (outIndex >= 0) {
      this._composer.insertPass(pass, outIndex)
    } else {
      this._composer.addPass(pass)
    }
    return this
  }

  /** Detach a post-processing pass without disposing it. */
  removePass(pass: Pass): this {
    if (!this._options.enablePostProcessing) {
      console.warn('[MapScene] PostProcessing is disabled.')
      return this
    }
    if (!pass || !this._composer) {
      return this
    }
    this._composer.removePass(pass)
    return this
  }
}
