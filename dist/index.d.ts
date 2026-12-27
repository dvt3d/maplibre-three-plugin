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
     * @param frame The near and far planes of the frame MapLibre is drawing, from the custom layer's render call.
     * Between frames the last ones are kept.
     */
    syncCamera(frame?: {
        nearZ: number;
        farZ: number;
    }): void;
    dispose(): void;
}

export declare class Creator {
    /**
     *
     * @param center
     * @param rotation
     * @param scale
     */
    static createRTCGroup(center: number[], rotation: number[], scale: number[]): Group;
    /**
     *
     * @param center
     * @param rotation
     * @param scale
     */
    static createMercatorRTCGroup(center: number[], rotation: number[], scale: number[]): Group;
    /**
     *
     * @param center
     * @param width
     * @param height
     * @returns {Mesh}
     */
    static createShadowGround(center: number[], width?: number, height?: number): Mesh;
}

/**
 * Frame state information passed to event listeners
 */
declare interface IFrameState {
    /** Current map center coordinates */
    center: {
        lng: number;
        lat: number;
    };
    /** Three.js Scene instance */
    scene: Scene;
    /** Three.js PerspectiveCamera instance */
    camera: PerspectiveCamera;
    /** Three.js WebGLRenderer instance */
    renderer: WebGLRenderer;
}

/**
 * Extended Three.js Light interface with optional delegate
 */
declare interface ILight extends Light {
    /** Optional delegate light source */
    delegate?: Light;
}

declare interface IMap {
    on(type: string, listener: Listener): any;
    off(type: string, listener: Listener): any;
    getCanvas(): HTMLCanvasElement;
    getLayer(id: string): any;
    addLayer(options: any): any;
    getCenter(): {
        lng: number;
        lat: number;
    };
    getZoom(): number;
    getMaxZoom(): number;
    getPitch(): number;
    getBearing(): number;
    getPadding(): {
        top: number;
        bottom: number;
        left: number;
        right: number;
    };
    getVerticalFieldOfView?(): number;
    getCenterElevation?(): number;
    once(type: string, completed: any): void;
    flyTo(param: {
        center: any[];
        zoom: number;
        bearing: number;
        pitch: number;
        duration: number;
    }): void;
    moveLayer(id: String, beforeId?: String): void;
}

/**
 * Event types and their payloads for MapScene events
 */
declare interface IMapSceneEvent {
    /** Dispatched after resetting the renderer state */
    postReset: {
        frameState: IFrameState;
    };
    /** Dispatched before rendering the scene */
    preRender: {
        frameState: IFrameState;
    };
    /** Dispatched before resetting the renderer state */
    preReset: {
        frameState: IFrameState;
    };
    /** Dispatched after rendering the scene */
    postRender: {
        frameState: IFrameState;
    };
}

/**
 * Configuration options for initializing a MapScene
 */
declare interface IMapSceneOptions {
    /** Existing Three.js Scene instance (optional) */
    scene: null | Scene;
    /** Existing Three.js PerspectiveCamera instance (optional) */
    camera: null | PerspectiveCamera;
    /** Existing Three.js WebGLRenderer instance (optional) */
    renderer: null | WebGLRenderer;
    /** Custom render loop function (optional) */
    renderLoop: null | ((mapScene: MapScene) => void);
    /**
     * Whether to preserve the drawing buffer.
     * When enabled, the canvas content will be retained after rendering,
     * which is useful for screenshots or readPixels operations.
     * Note: Enabling this may have a performance impact.
     */
    preserveDrawingBuffer: boolean;
    /**
     * Whether to enable post-processing rendering.
     * When enabled, Three.js content will be rendered through
     * an offscreen render target before being composited onto the map.
     * When disabled, Three.js renders directly into the shared MapLibre canvas
     * for maximum performance and stability.
     */
    enablePostProcessing: boolean;
}

/**
 * Extended Three.js Object3D interface with optional delegate and size
 */
declare interface IObject3D {
    /** Optional delegate object */
    delegate: Object3D;
    /** Optional size vector */
    size?: Vector3;
}

declare type Listener = (a: any) => any;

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
    /**
     * @param light
     * @returns {MapScene}
     */
    addLight(light: ILight): this;
    /**
     * @param light
     * @returns {MapScene}
     */
    removeLight(light: ILight): this;
    /**
     * @param object
     * @returns {MapScene}
     */
    addSceneObject(object: Object3D): this;
    /**
     * @param object
     * @returns {MapScene}
     */
    removeSceneObject(object: Object3D): this;
    /**
     * @param object
     * @returns {MapScene}
     */
    addObject(object: IObject3D | Object3D): this;
    /**
     * @param object
     * @returns {MapScene}
     */
    removeObject(object: IObject3D | Object3D): this;
    /**
     *
     * @returns {{position: *[], heading: *, pitch}}
     */
    getViewPosition(): {
        position: number[];
        heading: number;
        pitch: number;
    };
    /**
     *
     * @param target
     * @param completed
     * @param duration
     * @returns {MapScene}
     */
    flyTo(target: {
        position: {
            x: number;
            y: number;
            z: number;
        };
        size?: any;
        delegate?: any;
    }, duration?: number, completed?: () => void): this;
    /**
     *
     * @param target
     * @param completed
     * @returns {MapScene}
     */
    zoomTo(target: {
        position: {
            x: number;
            y: number;
            z: number;
        };
        size?: any;
        delegate?: any;
    }, completed?: () => void): this;
    /**
     *
     * @returns {MapScene}
     */
    flyToPosition(position: number[], hpr?: number[], completed?: () => void, duration?: number): this;
    /**
     *
     * @returns {MapScene}
     */
    zoomToPosition(position: any, hpr?: number[], completed?: () => void): this;
    /**
     *
     * @param type
     * @param callback
     * @returns {MapScene}
     */
    on(type: string, callback: (event: {
        frameState: IFrameState;
    }) => void): this;
    /**
     *
     * @param type
     * @param callback
     * @returns {MapScene}
     */
    off(type: string, callback: () => void): this;
    /**
     *
     * @param beforeId
     * @returns {MapScene}
     */
    layerBeforeTo(beforeId?: String): this;
    /**
     * @param pass
     * @returns {MapScene}
     */
    addPass(pass: Pass): this;
    /**
     *
     * @param pass
     * @returns {MapScene}
     */
    removePass(pass: Pass): this;
}

export declare class SceneTransform {
    /**
     *
     * @returns {number}
     */
    static projectedMercatorUnitsPerMeter(): number;
    /**
     *
     * @param lat
     * @returns {number}
     */
    static projectedUnitsPerMeter(lat: number): number;
    /**
     *
     * @param lng
     * @param lat
     * @param alt
     * @returns {Vector3}
     */
    static lngLatToVector3(lng: number | number[], lat?: number, alt?: number): Vector3;
    /**
     *
     * @param v
     * @returns {number[]}
     */
    static vector3ToLngLat(v: {
        x: number;
        y: number;
        z: number;
    }): number[];
}

declare interface ShadowOptions {
    /** Blur radius for shadow edges */
    radius: number;
    /** Width and height of the shadow map */
    mapSize: [number, number];
    /** Top and right boundaries of the shadow camera frustum */
    topRight: number;
    /** Bottom and left boundaries of the shadow camera frustum */
    bottomLeft: number;
    /** Near clipping plane of the shadow camera */
    near: number;
    /** Far clipping plane of the shadow camera */
    far: number;
}

/**
 *
 */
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
    /**
     *
     * @param shadow
     * @returns {Sun}
     */
    setShadow(shadow?: Partial<ShadowOptions>): Sun;
    /**
     *
     * @param frameState
     */
    update(frameState: IFrameState): void;
}

export { }
