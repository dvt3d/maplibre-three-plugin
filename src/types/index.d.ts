import type {
  Light,
  Object3D,
  PerspectiveCamera,
  Scene,
  Vector3,
  WebGLRenderer,
} from 'three'
import type { MapScene } from '../modules/scene/MapScene'

type Listener = (a: any) => any

/** Distances to the clipping planes for one MapLibre render pass. */
export interface IClippingPlanes {
  nearZ: number
  farZ: number
}

export interface IMap {
  on(type: string, listener: Listener): any
  off(type: string, listener: Listener): any
  getCanvas(): HTMLCanvasElement
  getLayer(id: string): any
  addLayer(options: any): any
  getCenter(): { lng: number; lat: number }
  getZoom(): number
  getMaxZoom(): number
  getPitch(): number
  getBearing(): number
  getPadding(): { top: number; bottom: number; left: number; right: number }
  getVerticalFieldOfView?(): number
  getCenterElevation?(): number
  once(type: string, completed: any): void
  flyTo(param: {
    center: any[]
    zoom: number
    bearing: number
    pitch: number
    duration: number
  }): void
  moveLayer(id: String, beforeId?: String): void
}

/**
 * Configuration options for initializing a MapScene
 */
export interface IMapSceneOptions {
  /** Existing Three.js Scene instance (optional) */
  scene: null | Scene
  /** Existing Three.js PerspectiveCamera instance (optional) */
  camera: null | PerspectiveCamera
  /** Existing Three.js WebGLRenderer instance (optional) */
  renderer: null | WebGLRenderer
  /** Custom render loop function (optional) */
  renderLoop: null | ((mapScene: MapScene) => void)
  /**
   * Whether to preserve the drawing buffer.
   * When enabled, the canvas content will be retained after rendering,
   * which is useful for screenshots or readPixels operations.
   * Note: Enabling this may have a performance impact.
   */
  preserveDrawingBuffer: boolean
  /**
   * Whether to enable post-processing rendering.
   * When enabled, Three.js content will be rendered through
   * an offscreen render target before being composited onto the map.
   * When disabled, Three.js renders directly into the shared MapLibre canvas
   * for maximum performance and stability.
   */
  enablePostProcessing: boolean
}

/**
 * Event types and their payloads for MapScene events
 */
export interface IMapSceneEvent {
  /** Dispatched after resetting the renderer state */
  postReset: { frameState: IFrameState }
  /** Dispatched before rendering the scene */
  preRender: { frameState: IFrameState }
  /** Dispatched before resetting the renderer state */
  preReset: { frameState: IFrameState }
  /** Dispatched after rendering the scene */
  postRender: { frameState: IFrameState }
}

/**
 * Frame state information passed to event listeners
 */
export interface IFrameState {
  /** Current map center coordinates */
  center: { lng: number; lat: number }
  /** Three.js Scene instance */
  scene: Scene
  /** Three.js PerspectiveCamera instance */
  camera: PerspectiveCamera
  /** Three.js WebGLRenderer instance */
  renderer: WebGLRenderer
}

/**
 * Extended Three.js Light interface with optional delegate
 */
export interface ILight extends Light {
  /** Optional delegate light source */
  delegate?: Light
}

/**
 * Extended Three.js Object3D interface with optional delegate and size
 */
export interface IObject3D {
  /** Optional delegate object */
  delegate: Object3D
  /** Optional size vector */
  size?: Vector3
}

/**
 * The map's camera, read through MapLibre's public API
 */
export interface ICameraState {
  center: { lng: number; lat: number }
  zoom: number
  maxZoom: number
  pitch: number
  bearing: number
  /** Vertical field of view in degrees */
  fov: number
  width: number
  height: number
  /** Offset of the padded center from the canvas center, in pixels */
  centerOffset: { x: number; y: number }
  cameraToCenterDistance: number
  tileSize: number
  worldSize: number
  scale: number
  elevation: number
}

export interface ShadowOptions {
  /** Blur radius for shadow edges */
  radius: number
  /** Width and height of the shadow map */
  mapSize: [number, number]
  /** Top and right boundaries of the shadow camera frustum */
  topRight: number
  /** Bottom and left boundaries of the shadow camera frustum */
  bottomLeft: number
  /** Near clipping plane of the shadow camera */
  near: number
  /** Far clipping plane of the shadow camera */
  far: number
}

/**
 * Interface defining SunCalc methods
 */
export interface ISunCalc {
  /**
   * Calculates sun position for a given date and latitude/longitude
   * @param {Date} date - The date to calculate sun position for
   * @param {number} lat - Latitude in degrees
   * @param {number} lng - Longitude in degrees
   * @returns {{azimuth: number, altitude: number}} Sun position with azimuth and altitude in radians
   */
  getPosition: (
    date: Date,
    lat: number,
    lng: number
  ) => { azimuth: number; altitude: number }
  /**
   * Sun times configuration
   */
  times: Array<[number, string, string]>
  /**
   * Adds a custom time to the times config
   * @param {number} angle - The angle for the custom time
   * @param {string} riseName - Name for the rise time
   * @param {string} setName - Name for the set time
   */
  addTime: (angle: number, riseName: string, setName: string) => void
  /**
   * Calculates sun times for a given date, latitude/longitude, and observer height
   * @param {Date} date - The date to calculate sun times for
   * @param {number} lat - Latitude in degrees
   * @param {number} lng - Longitude in degrees
   * @param {number} height - Observer height in meters (default: 0)
   * @returns {Record<string, Date>} Object with sun times
   */
  getTimes: (
    date: Date,
    lat: number,
    lng: number,
    height: number
  ) => Record<string, Date>
  /**
   * Calculates moon position for a given date and latitude/longitude
   * @param {Date} date - The date to calculate moon position for
   * @param {number} lat - Latitude in degrees
   * @param {number} lng - Longitude in degrees
   * @returns {IMoonPosition} Moon position information
   */
  getMoonPosition: (date: Date, lat: number, lng: number) => IMoonPosition
  /**
   * Calculates moon illumination parameters
   * @param {Date} date - The date to calculate moon illumination for
   * @returns {IMoonIllumination} Moon illumination information
   */
  getMoonIllumination: (date: Date) => IMoonIllumination
  /**
   * Calculates moon rise/set times
   * @param {Date} date - The date to calculate moon times for
   * @param {number} lat - Latitude in degrees
   * @param {number} lng - Longitude in degrees
   * @param {boolean} inUTC - Whether to use UTC time (default: false)
   * @returns {IMoonTimes} Moon times information
   */
  getMoonTimes: (
    date: Date,
    lat: number,
    lng: number,
    inUTC: boolean
  ) => IMoonTimes
}

/**
 * Interface for moon coordinates result
 */
export interface MoonCoordsResult {
  /** Right ascension in radians */
  ra: number
  /** Declination in radians */
  dec: number
  /** Distance to the moon in km */
  dist: number
}

/**
 * Interface for moon position result
 */
export interface IMoonPosition {
  /** Azimuth in radians */
  azimuth: number
  /** Altitude in radians */
  altitude: number
  /** Distance to the moon in km */
  distance: number
  /** Parallactic angle in radians */
  parallacticAngle: number
}

/**
 * Interface for moon illumination result
 */
export interface IMoonIllumination {
  /** Illumination fraction (0-1) */
  fraction: number
  /** Moon phase (0-1) */
  phase: number
  /** Phase angle in radians */
  angle: number
}

/**
 * Interface for moon times result
 */
export interface IMoonTimes {
  /** Moon rise time */
  rise: Date
  /** Moon set time */
  set: Date
  /** Whether the moon is always up */
  alwaysUp?: boolean
  /** Whether the moon is always down */
  alwaysDown?: boolean
}
