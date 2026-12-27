import { DirectionalLight } from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { EventDispatcher } from 'three';
import { Group } from 'three';
import { HemisphereLight } from 'three';
import { Light } from 'three';
import { Matrix4 } from 'three';
import { Mesh } from 'three';
import { Object3D } from 'three';
import { Object3DEventMap } from 'three';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { Pass } from 'three/addons/postprocessing/Pass.js';
import { PerspectiveCamera } from 'three';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { Scene } from 'three';
import { Vector3 } from 'three';
import { WebGLRenderer } from 'three';

/** Aligns a Three.js perspective camera and world group with a Mercator map. */
declare class CameraSync {
    _map: IMap;
    _world: Group;
    _camera: PerspectiveCamera;
    _translateCenter: Matrix4;
    _worldSizeRatio: number;
    _nearZ: number | undefined;
    _farZ: number | undefined;
    _onMapChange: () => void;
    constructor(map: IMap, world: Group, camera: PerspectiveCamera);
    /**
     * Reuse the last clipping planes during move and resize events.
     * ThreeLayer resolves the clipping planes for each MapLibre render pass.
     */
    syncCamera(frame?: IClippingPlanes): void;
    dispose(): void;
}

export declare class Creator {
    /** Anchor a local model at a geographic position with latitude-dependent scaling. */
    static createRTCGroup(center: number[], rotation: number[], scale: number[]): Group;
    /** Use equatorial scale horizontally and local meter scale vertically by default. */
    static createMercatorRTCGroup(center: number[], rotation: number[], scale: number[]): Group;
    /** Create a shadow receiver centered at the supplied geographic position. */
    static createShadowGround(center: number[], width?: number, height?: number): Mesh;
}

/** Distances to the clipping planes for one MapLibre render pass. */
declare interface IClippingPlanes {
    nearZ: number
    farZ: number
}

/**
 * Frame state information passed to event listeners
 */
declare interface IFrameState {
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
declare interface ILight extends Light {
    /** Optional delegate light source */
    delegate?: Light
}

declare interface IMap {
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
 * Event types and their payloads for MapScene events
 */
declare interface IMapSceneEvent {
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
 * Configuration options for initializing a MapScene
 */
declare interface IMapSceneOptions {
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
 * Extended Three.js Object3D interface with optional delegate and size
 */
declare interface IObject3D {
    /** Optional delegate object */
    delegate: Object3D
    /** Optional size vector */
    size?: Vector3
}

declare type Listener = (a: any) => any

/** Manages Three.js rendering on the map canvas and its shared WebGL context. */
export declare class MapScene {
    _map: IMap;
    _options: IMapSceneOptions;
    _canvas: HTMLCanvasElement;
    _scene: Scene;
    _camera: PerspectiveCamera;
    _renderer: WebGLRenderer;
    _lights: Group;
    _world: Group;
    _composer: EffectComposer | undefined;
    _renderPass: RenderPass | undefined;
    _outputPass: OutputPass | undefined;
    _cameraSync: CameraSync;
    _event: EventDispatcher<IMapSceneEvent>;
    constructor(map: IMap, options?: Partial<IMapSceneOptions>);
    get map(): IMap;
    get canvas(): HTMLCanvasElement;
    get camera(): PerspectiveCamera;
    get scene(): Scene;
    get lights(): Group< Object3DEventMap>;
    get world(): Group< Object3DEventMap>;
    get renderer(): WebGLRenderer;
    get cameraSync(): CameraSync;
    get composer(): EffectComposer | undefined;
    get renderPass(): RenderPass | undefined;
    get outputPass(): OutputPass | undefined;
    _onMapRender(): void;
    _onResize(): void;
    render(): this;
    /** Attach a light or its delegate to the scene lighting group. */
    addLight(light: ILight): this;
    /** Detach a light from the lighting group. */
    removeLight(light: ILight): this;
    /** Add an object outside the map-relative world transform. */
    addSceneObject(object: Object3D): this;
    /** Detach a direct child of the scene without disposing its resources. */
    removeSceneObject(object: Object3D): this;
    /** Attach an object to the group that follows map movement and zoom. */
    addObject(object: IObject3D | Object3D): this;
    /** Detach a map object and dispose geometry and materials in its subtree. */
    removeObject(object: IObject3D | Object3D): this;
    /** Estimate the viewing height in meters above the map center. */
    getViewPosition(): {
        position: number[];
        heading: number;
        pitch: number;
    };
    /** Fit the map to an object using its size or its computed bounding box. */
    flyTo(target: {
        position: {
            x: number;
            y: number;
            z: number;
        };
        size?: any;
        delegate?: any;
    }, duration?: number, completed?: () => void): this;
    /** Request a zero-duration flight to the target object. */
    zoomTo(target: {
        position: {
            x: number;
            y: number;
            z: number;
        };
        size?: any;
        delegate?: any;
    }, completed?: () => void): this;
    /** Convert height in meters to zoom and animate for the given duration in seconds. */
    flyToPosition(position: number[], hpr?: number[], completed?: () => void, duration?: number): this;
    /** Move to a geographic position without animation. */
    zoomToPosition(position: any, hpr?: number[], completed?: () => void): this;
    /** Subscribe to a render lifecycle event. */
    on(type: string, callback: (event: {
        frameState: IFrameState;
    }) => void): this;
    /** Remove a previously registered render listener. */
    off(type: string, callback: () => void): this;
    /** Move the custom layer before another style layer or to the top. */
    layerBeforeTo(beforeId?: String): this;
    /** Insert a post-processing pass before the final output pass. */
    addPass(pass: Pass): this;
    /** Detach a post-processing pass without disposing it. */
    removePass(pass: Pass): this;
}

export declare class SceneTransform {
    /** Return the equatorial scale in plugin world units per meter. */
    static projectedMercatorUnitsPerMeter(): number;
    /** Account for Mercator scale distortion at the given latitude in degrees. */
    static projectedUnitsPerMeter(lat: number): number;
    /** Convert longitude, latitude and optional altitude in meters to plugin coordinates. */
    static lngLatToVector3(lng: number | number[], lat?: number, alt?: number): Vector3;
    /** Recover longitude, latitude and altitude in meters from plugin coordinates. */
    static vector3ToLngLat(v: {
        x: number;
        y: number;
        z: number;
    }): number[];
}

declare interface ShadowOptions {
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

/** Combines directional sunlight and ambient sky lighting for the map center. */
export declare class Sun {
    _delegate: Group;
    _sunLight: DirectionalLight;
    _hemiLight: HemisphereLight;
    _currentTime: string | number | Date;
    constructor();
    get delegate(): Group< Object3DEventMap>;
    set castShadow(castShadow: boolean);
    get castShadow(): boolean;
    set currentTime(currentTime: string | number | Date);
    get currentTime(): string | number | Date;
    get sunLight(): DirectionalLight;
    get hemiLight(): HemisphereLight;
    /** Configure the directional light shadow map and camera bounds. */
    setShadow(shadow?: Partial<ShadowOptions>): Sun;
    /** Update light direction and intensity for the current date and map center. */
    update(frameState: IFrameState): void;
}

export { }
