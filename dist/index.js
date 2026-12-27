import { Box3 as e, Color as t, DirectionalLight as n, EventDispatcher as r, Group as i, HemisphereLight as a, Matrix4 as o, Mesh as s, NormalBlending as c, PerspectiveCamera as l, PlaneGeometry as u, Scene as d, ShadowMaterial as f, Vector3 as p, WebGLRenderer as m } from "three";
import { EffectComposer as h } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass as g } from "three/addons/postprocessing/RenderPass.js";
import "three/addons/postprocessing/Pass.js";
import { OutputPass as _ } from "three/addons/postprocessing/OutputPass.js";
// src/modules/layer/ThreeLayer.ts
function v({ nearZ: e, farZ: t }) {
	return e > 0 && t > e && Number.isFinite(t) && Number.isFinite(e);
}
var y = class {
	_id;
	_mapScene;
	constructor(e, t) {
		this._id = e, this._mapScene = t;
	}
	get id() {
		return this._id;
	}
	get type() {
		return "custom";
	}
	get renderingMode() {
		return "3d";
	}
	onAdd() {
		this._mapScene.cameraSync.syncCamera();
	}
	_getClippingPlanes(e, t) {
		if (t && v(t)) return t;
		if ("nearZ" in e) return v(e) ? e : void 0;
		if (e.length !== 16) return;
		let n = 3;
		if (Math.abs(e[7]) > Math.abs(e[n]) && (n = 7), Math.abs(e[11]) > Math.abs(e[n]) && (n = 11), !e[n]) return;
		let r = e[n - 1] / e[n];
		if (r <= 1) return;
		let i = e[14] - r * e[15], a = {
			nearZ: -i / (r + 1),
			farZ: -i / (r - 1)
		};
		return v(a) ? a : void 0;
	}
	render(e, t, n) {
		this._mapScene.cameraSync.syncCamera(this._getClippingPlanes(t, n)), this._mapScene.render();
	}
	onRemove() {
		this._mapScene = null;
	}
}, b = 1024e3, x = 6371008.8, S = 2 * Math.PI * x, C = Math.PI / 180, w = b / S, ee = 36.86989764584402, T = class {
	static getCameraState(e) {
		let t = e.getCanvas(), n = t.clientWidth, r = t.clientHeight, i = e.getVerticalFieldOfView?.() ?? ee, a = e.getPadding(), o = e.getZoom(), s = 2 ** o;
		return {
			center: e.getCenter(),
			zoom: o,
			maxZoom: e.getMaxZoom(),
			pitch: e.getPitch(),
			bearing: e.getBearing(),
			fov: i,
			width: n,
			height: r,
			centerOffset: {
				x: (a.left - a.right) / 2,
				y: (a.top - a.bottom) / 2
			},
			cameraToCenterDistance: .5 / Math.tan(i * C / 2) * r,
			tileSize: 512,
			worldSize: 512 * s,
			scale: s,
			elevation: e.getCenterElevation?.() ?? 0
		};
	}
	static clamp(e, t, n) {
		return Math.min(n, Math.max(t, e));
	}
	static makePerspectiveMatrix(e, t, n, r) {
		let i = 1 / Math.tan(e / 2), a = 1 / (n - r);
		return [
			i / t,
			0,
			0,
			0,
			0,
			i,
			0,
			0,
			0,
			0,
			(r + n) * a,
			-1,
			0,
			0,
			2 * r * n * a,
			0
		];
	}
	static mercatorXFromLng(e) {
		return (180 + e) / 360;
	}
	static mercatorYFromLat(e) {
		return (180 - 180 / Math.PI * Math.log(Math.tan(Math.PI / 4 + e * Math.PI / 360))) / 360;
	}
	static getViewInfo(e, t, n) {
		let r = e.fov * C, i = e.pitch * C, a = null;
		if (Array.isArray(t) && (a = {
			lng: t[0],
			lat: t[1],
			alt: t[2] || 0
		}), typeof t == "string") {
			let e = t.split(",");
			a = {
				lng: +e[0],
				lat: +e[1],
				alt: +e[2] || 0
			};
		}
		let o = Math.max(n.x, n.y, n.z) / (2 * Math.tan(r / 2)) * Math.cos(i) + a.alt, s = Math.abs(Math.cos(i) * e.cameraToCenterDistance), c = S * Math.abs(Math.cos(a.lat * C)), l = s / o * c, u = Math.round(Math.log2(l / e.tileSize));
		return {
			center: [a.lng, a.lat],
			cameraHeight: o,
			zoom: Math.min(u, e.maxZoom)
		};
	}
	static getHeightByZoom(e, t, n, r) {
		let i = Math.abs(Math.cos(r * C) * e.cameraToCenterDistance), a = S * Math.abs(Math.cos(n * C)), o = 2 ** t * e.tileSize;
		return i * a / o;
	}
	static getZoomByHeight(e, t, n, r) {
		let i = Math.abs(Math.cos(r * C) * e.cameraToCenterDistance), a = S * Math.abs(Math.cos(n * C)), o = i / t * a;
		return Math.round(Math.log2(o / e.tileSize));
	}
}, E = class {
	static projectedMercatorUnitsPerMeter() {
		return this.projectedUnitsPerMeter(0);
	}
	static projectedUnitsPerMeter(e) {
		return Math.abs(b / Math.cos(C * e) / S);
	}
	static lngLatToVector3(e, t, n) {
		let r = [
			0,
			0,
			0
		];
		return Array.isArray(e) ? (r = [-x * C * e[0] * w, -x * Math.log(Math.tan(Math.PI * .25 + .5 * C * e[1])) * w], e[2] ? r.push(e[2] * this.projectedUnitsPerMeter(e[1])) : r.push(0)) : (r = [-x * C * e * w, -x * Math.log(Math.tan(Math.PI * .25 + .5 * C * (t || 0))) * w], n ? r.push(n * this.projectedUnitsPerMeter(t || 0)) : r.push(0)), new p(r[0], r[1], r[2]);
	}
	static vector3ToLngLat(e) {
		let t = [
			0,
			0,
			0
		];
		return e && (t[0] = -e.x / (x * C * w), t[1] = 2 * (Math.atan(Math.exp(e.y / (w * -x))) - Math.PI / 4) / C, t[2] = e.z / this.projectedUnitsPerMeter(t[1])), t;
	}
}, D = new o(), O = new o(), te = 85.051129, ne = class {
	_map;
	_world;
	_camera;
	_translateCenter;
	_worldSizeRatio;
	_nearZ;
	_farZ;
	_onMapChange;
	constructor(e, t, n) {
		this._map = e, this._world = t, this._camera = n, this._translateCenter = new o().makeTranslation(b / 2, -b / 2, 0), this._worldSizeRatio = 512 / b, this._onMapChange = () => this.syncCamera(), this._map.on("move", this._onMapChange), this._map.on("resize", this._onMapChange);
	}
	syncCamera(e) {
		let t = T.getCameraState(this._map), n = t.pitch * C, r = t.bearing * C, i = t.fov * C, a = t.centerOffset;
		this._camera.aspect = t.width / t.height, e && (this._nearZ = e.nearZ, this._farZ = e.farZ), D.elements = T.makePerspectiveMatrix(i, this._camera.aspect, this._nearZ ?? t.height / 50, this._farZ ?? t.cameraToCenterDistance * 100), this._camera.projectionMatrix = D, this._camera.projectionMatrix.elements[8] = -a.x * 2 / t.width, this._camera.projectionMatrix.elements[9] = a.y * 2 / t.height, O.makeTranslation(0, 0, t.cameraToCenterDistance);
		let s = new o().premultiply(O).premultiply(new o().makeRotationX(n)).premultiply(new o().makeRotationZ(-r));
		t.elevation && (s.elements[14] = t.cameraToCenterDistance * Math.cos(n)), this._camera.matrixWorld.copy(s);
		let c = t.scale * this._worldSizeRatio, l = new o().makeScale(c, c, c), u = t.center, d = T.clamp(u.lat, -85.051129, te), f = T.mercatorXFromLng(u.lng) * t.worldSize, p = T.mercatorYFromLat(d) * t.worldSize, m = new o().makeTranslation(-f, p, 0), h = new o().makeRotationZ(Math.PI);
		this._world.matrix = new o().premultiply(h).premultiply(this._translateCenter).premultiply(l).premultiply(m);
	}
	dispose() {
		this._map && (this._map.off("move", this._onMapChange), this._map.off("resize", this._onMapChange));
	}
}, re = {
	scene: null,
	camera: null,
	renderer: null,
	preserveDrawingBuffer: !1,
	renderLoop: null,
	enablePostProcessing: !1,
	updateProjectionOnMove: !1
}, k = "map_scene_layer", ie = class {
	_map;
	_options;
	_canvas;
	_scene;
	_camera;
	_renderer;
	_lights;
	_world;
	_composer;
	_renderPass;
	_outputPass;
	_cameraSync;
	_event;
	constructor(e, t = {}) {
		if (!e) throw "missing  map";
		this._map = e, this._options = {
			...re,
			...t
		}, this._canvas = e.getCanvas(), this._scene = this._options.scene || new d();
		let n = T.getCameraState(e);
		this._camera = this._options.camera || new l(n.fov, n.width / n.height, .001, 1e21), this._camera.matrixAutoUpdate = !1, this._renderer = this._options.renderer || new m({
			alpha: !0,
			antialias: !0,
			preserveDrawingBuffer: this._options.preserveDrawingBuffer,
			canvas: this._canvas,
			context: this._canvas.getContext("webgl2")
		}), this._renderer.setPixelRatio(window.devicePixelRatio), this._renderer.setSize(this._canvas.clientWidth, this._canvas.clientHeight), this._renderer.autoClear = !1, this._lights = new i(), this._lights.name = "lights", this._scene.add(this._lights), this._world = new i(), this._world.name = "world", this._world.userData = {
			isWorld: !0,
			name: "world"
		}, this._world.position.set(b / 2, b / 2, 0), this._world.matrixAutoUpdate = !1, this._scene.add(this._world), this._options.enablePostProcessing && (this._composer = new h(this._renderer), this._composer.setSize(this._canvas.clientWidth, this._canvas.clientHeight), this._composer.renderTarget1.depthBuffer = !0, this._composer.renderTarget2.depthBuffer = !0, this._renderPass = new g(this._scene, this._camera), this._renderer.setClearColor(0, 0), this._composer.addPass(this._renderPass), this._outputPass = new _(), this._outputPass.renderToScreen = !0, this._outputPass.material.transparent = !0, this._outputPass.material.blending = c, this._outputPass.clear = !1, this._composer.addPass(this._outputPass)), this._cameraSync = new ne(this._map, this._world, this._camera), this._map.on("render", this._onMapRender.bind(this)), this._map.on("resize", this._onResize.bind(this)), this._event = new r();
	}
	get map() {
		return this._map;
	}
	get canvas() {
		return this._canvas;
	}
	get camera() {
		return this._camera;
	}
	get scene() {
		return this._scene;
	}
	get lights() {
		return this._lights;
	}
	get world() {
		return this._world;
	}
	get renderer() {
		return this._renderer;
	}
	get cameraSync() {
		return this._cameraSync;
	}
	get composer() {
		return this._composer;
	}
	get renderPass() {
		return this._renderPass;
	}
	get outputPass() {
		return this._outputPass;
	}
	_onMapRender() {
		this._map.getLayer(k) || this._map.addLayer(new y(k, this));
	}
	_onResize() {
		let e = this._canvas.clientWidth, t = this._canvas.clientHeight;
		this._renderer.setPixelRatio(window.devicePixelRatio), this._renderer.setSize(e, t, !1), this._composer && this._composer.setSize(e, t);
	}
	render() {
		if (this._options.renderLoop) this._options.renderLoop(this);
		else {
			let e = {
				center: this._map.getCenter(),
				scene: this._scene,
				camera: this._camera,
				renderer: this._renderer
			};
			this._event.dispatchEvent({
				type: "preReset",
				frameState: e
			}), this.renderer.resetState(), this._event.dispatchEvent({
				type: "postReset",
				frameState: e
			}), this._event.dispatchEvent({
				type: "preRender",
				frameState: e
			}), this._composer ? this._composer.render() : this._renderer.render(this._scene, this._camera), this._event.dispatchEvent({
				type: "postRender",
				frameState: e
			});
		}
		return this;
	}
	addLight(e) {
		return this._lights.add(e.delegate || e), this;
	}
	removeLight(e) {
		return this._lights.remove(e.delegate || e), this;
	}
	addSceneObject(e) {
		return this._scene.add(e), this;
	}
	removeSceneObject(e) {
		return this._scene.remove(e), this;
	}
	addObject(e) {
		let t = "delegate" in e ? e.delegate : e;
		return this._world.add(t), this;
	}
	removeObject(e) {
		let t = "delegate" in e ? e.delegate : e;
		return this._world.remove(t), t.traverse((e) => {
			e.geometry && e.geometry.dispose(), e.material && (Array.isArray(e.material) ? e.material.forEach((e) => e.dispose()) : e.material.dispose()), e.texture && e.texture.dispose();
		}), this;
	}
	getViewPosition() {
		let e = T.getCameraState(this._map), t = e.center;
		return {
			position: [
				t.lng,
				t.lat,
				T.getHeightByZoom(e, e.zoom, t.lat, e.pitch)
			],
			heading: e.bearing,
			pitch: e.pitch
		};
	}
	flyTo(t, n, r) {
		if (t && t.position) {
			r && this._map.once("moveend", r);
			let i = t.size;
			i || (i = new p(), new e().setFromObject(t.delegate || t, !0).getSize(i));
			let a = T.getViewInfo(T.getCameraState(this._map), E.vector3ToLngLat(t.position), i);
			this._map.flyTo({
				center: a.center,
				zoom: a.zoom,
				duration: (n || 3) * 1e3
			});
		}
		return this;
	}
	zoomTo(e, t) {
		return this.flyTo(e, 0, t);
	}
	flyToPosition(e, t = [
		0,
		0,
		0
	], n, r = 3) {
		return n && this._map.once("moveend", n), this._map.flyTo({
			center: [e[0], e[1]],
			zoom: T.getZoomByHeight(T.getCameraState(this._map), e[2], e[1], t[1] || 0),
			bearing: t[0],
			pitch: t[1],
			duration: r * 1e3
		}), this;
	}
	zoomToPosition(e, t = [
		0,
		0,
		0
	], n) {
		return this.flyToPosition(e, t, n, 0);
	}
	on(e, t) {
		return this._event.addEventListener(e, t), this;
	}
	off(e, t) {
		return this._event.removeEventListener(e, t), this;
	}
	layerBeforeTo(e) {
		return this._map.moveLayer(k, e), this;
	}
	addPass(e) {
		if (!this._options.enablePostProcessing) return console.warn("[MapScene] PostProcessing is disabled."), this;
		if (!e || !this._composer || this._composer.passes.includes(e)) return this;
		let t = this._outputPass ? this._composer.passes.indexOf(this._outputPass) : -1;
		return t >= 0 ? this._composer.insertPass(e, t) : this._composer.addPass(e), this;
	}
	removePass(e) {
		return this._options.enablePostProcessing ? (!e || !this._composer || this._composer.removePass(e), this) : (console.warn("[MapScene] PostProcessing is disabled."), this);
	}
}, A = Math.PI, j = Math.sin, M = Math.cos, N = Math.tan, P = Math.asin, F = Math.atan2, I = Math.acos, L = A / 180, R = 864e5, z = 2440588, B = 2451545;
function ae(e) {
	return e.valueOf() / R - .5 + z;
}
function V(e) {
	return /* @__PURE__ */ new Date((e + .5 - z) * R);
}
function H(e) {
	return ae(e) - B;
}
var U = L * 23.4397;
function W(e, t) {
	return F(j(e) * M(U) - N(t) * j(U), M(e));
}
function G(e, t) {
	return P(j(t) * M(U) + M(t) * j(U) * j(e));
}
function K(e, t, n) {
	return F(j(e), M(e) * j(t) - N(n) * M(t));
}
function q(e, t, n) {
	return P(j(t) * j(n) + M(t) * M(n) * M(e));
}
function J(e, t) {
	return L * (280.16 + 360.9856235 * e) - t;
}
function oe(e) {
	return e < 0 && (e = 0), 2967e-7 / Math.tan(e + .00312536 / (e + .08901179));
}
function Y(e) {
	return L * (357.5291 + .98560028 * e);
}
function X(e) {
	let t = L * (1.9148 * j(e) + .02 * j(2 * e) + 3e-4 * j(3 * e)), n = L * 102.9372;
	return e + t + n + A;
}
function se(e) {
	let t = X(Y(e));
	return {
		dec: G(t, 0),
		ra: W(t, 0)
	};
}
var Z = {};
Z.getPosition = function(e, t, n) {
	let r = L * -n, i = L * t, a = H(e), o = se(a), s = J(a, r) - o.ra;
	return {
		azimuth: K(s, i, o.dec),
		altitude: q(s, i, o.dec)
	};
};
var Q = Z.times = [
	[
		-.833,
		"sunrise",
		"sunset"
	],
	[
		-.3,
		"sunriseEnd",
		"sunsetStart"
	],
	[
		-6,
		"dawn",
		"dusk"
	],
	[
		-12,
		"nauticalDawn",
		"nauticalDusk"
	],
	[
		-18,
		"nightEnd",
		"night"
	],
	[
		6,
		"goldenHourEnd",
		"goldenHour"
	]
];
Z.addTime = function(e, t, n) {
	Q.push([
		e,
		t,
		n
	]);
};
var ce = 9e-4;
function le(e, t) {
	return Math.round(e - ce - t / (2 * A));
}
function ue(e, t, n) {
	return ce + (e + t) / (2 * A) + n;
}
function de(e, t, n) {
	return B + e + .0053 * j(t) - .0069 * j(2 * n);
}
function fe(e, t, n) {
	return I((j(e) - j(t) * j(n)) / (M(t) * M(n)));
}
function pe(e) {
	return -2.076 * Math.sqrt(e) / 60;
}
function me(e, t, n, r, i, a, o) {
	return de(ue(fe(e, n, r), t, i), a, o);
}
Z.getTimes = function(e, t, n, r = 0) {
	let i = L * -n, a = L * t, o = pe(r), s = le(H(e), i), c = ue(0, i, s), l = Y(c), u = X(l), d = G(u, 0), f = de(c, l, u), p, m, h, g, _, v, y = {
		solarNoon: V(f),
		nadir: V(f - .5)
	};
	for (p = 0, m = Q.length; p < m; p += 1) h = Q[p], g = (h[0] + o) * L, _ = me(g, i, a, d, s, l, u), v = f - (_ - f), y[h[1]] = V(v), y[h[2]] = V(_);
	return y;
};
function he(e) {
	let t = L * (218.316 + 13.176396 * e), n = L * (134.963 + 13.064993 * e), r = L * (93.272 + 13.22935 * e), i = t + L * 6.289 * j(n), a = L * 5.128 * j(r), o = 385001 - 20905 * M(n);
	return {
		ra: W(i, a),
		dec: G(i, a),
		dist: o
	};
}
Z.getMoonPosition = function(e, t, n) {
	let r = L * -n, i = L * t, a = H(e), o = he(a), s = J(a, r) - o.ra, c = q(s, i, o.dec), l = F(j(s), N(i) * M(o.dec) - j(o.dec) * M(s));
	return c += oe(c), {
		azimuth: K(s, i, o.dec),
		altitude: c,
		distance: o.dist,
		parallacticAngle: l
	};
}, Z.getMoonIllumination = function(e) {
	let t = H(e || /* @__PURE__ */ new Date()), n = se(t), r = he(t), i = 149598e3, a = I(j(n.dec) * j(r.dec) + M(n.dec) * M(r.dec) * M(n.ra - r.ra)), o = F(i * j(a), r.dist - i * M(a)), s = F(M(n.dec) * j(n.ra - r.ra), j(n.dec) * M(r.dec) - M(n.dec) * j(r.dec) * M(n.ra - r.ra));
	return {
		fraction: (1 + M(o)) / 2,
		phase: .5 + .5 * o * (s < 0 ? -1 : 1) / Math.PI,
		angle: s
	};
};
function $(e, t) {
	return new Date(e.valueOf() + t * R / 24);
}
Z.getMoonTimes = function(e, t, n, r = !1) {
	let i = new Date(e);
	r ? i.setUTCHours(0, 0, 0, 0) : i.setHours(0, 0, 0, 0);
	let a = .133 * L, o = Z.getMoonPosition(i, t, n).altitude - a, s, c, l, u, d, f, p, m, h, g, _, v, y;
	for (let e = 1; e <= 24 && (s = Z.getMoonPosition($(i, e), t, n).altitude - a, c = Z.getMoonPosition($(i, e + 1), t, n).altitude - a, d = (o + c) / 2 - s, f = (c - o) / 2, p = -f / (2 * d), m = (d * p + f) * p + s, h = f * f - 4 * d * s, g = 0, h >= 0 && (y = Math.sqrt(h) / (Math.abs(d) * 2), _ = p - y, v = p + y, Math.abs(_) <= 1 && g++, Math.abs(v) <= 1 && g++, _ < -1 && (_ = v)), g === 1 ? o < 0 ? l = e + _ : u = e + _ : g === 2 && (l = e + (m < 0 ? v : _), u = e + (m < 0 ? _ : v)), !(l && u)); e += 2) o = c;
	let b = {};
	return l && (b.rise = $(i, l)), u && (b.set = $(i, u)), !l && !u && (b[m > 0 ? "alwaysUp" : "alwaysDown"] = !0), b;
};
// src/modules/sun/Sun.ts
var ge = class {
	_delegate;
	_sunLight;
	_hemiLight;
	_currentTime;
	constructor() {
		this._delegate = new i(), this._delegate.name = "Sun", this._sunLight = new n(16777215, 1), this._hemiLight = new a(new t(16777215), new t(16777215), .6), this._hemiLight.color.setHSL(.661, .96, .12), this._hemiLight.groundColor.setHSL(.11, .96, .14), this._hemiLight.position.set(0, 0, 50), this._delegate.add(this._sunLight), this._delegate.add(this._hemiLight), this._currentTime = (/* @__PURE__ */ new Date()).getTime();
	}
	get delegate() {
		return this._delegate;
	}
	set castShadow(e) {
		this._sunLight.castShadow = e;
	}
	get castShadow() {
		return this._sunLight.castShadow;
	}
	set currentTime(e) {
		this._currentTime = e;
	}
	get currentTime() {
		return this._currentTime;
	}
	get sunLight() {
		return this._sunLight;
	}
	get hemiLight() {
		return this._hemiLight;
	}
	setShadow(e = {}) {
		return this._sunLight.shadow.radius = e.radius || 2, this._sunLight.shadow.mapSize.width = e.mapSize ? e.mapSize[0] : 8192, this._sunLight.shadow.mapSize.height = e.mapSize ? e.mapSize[1] : 8192, this._sunLight.shadow.camera.top = this._sunLight.shadow.camera.right = e.topRight || 1e3, this._sunLight.shadow.camera.bottom = this._sunLight.shadow.camera.left = e.bottomLeft || -1e3, this._sunLight.shadow.camera.near = e.near || 1, this._sunLight.shadow.camera.far = e.far || 1e8, this._sunLight.shadow.camera.visible = !0, this;
	}
	update(e) {
		let t = new Date(this._currentTime || (/* @__PURE__ */ new Date()).getTime()), n = e.center, r = Z.getPosition(t, n.lat, n.lng), i = r.altitude, a = Math.PI + r.azimuth, o = Math.sin(i), s = Math.cos(i), c = Math.cos(a) * s, l = Math.sin(a) * s;
		this._sunLight.position.set(l, c, o), this._sunLight.position.multiplyScalar(512e3), this._sunLight.intensity = Math.max(o, 0), this._hemiLight.intensity = Math.max(o * 1, .1), this._sunLight.updateMatrixWorld();
	}
}, _e = class {
	static createRTCGroup(e, t, n) {
		let r = new i();
		if (r.name = "rtc", r.position.copy(E.lngLatToVector3(e)), t ? r.rotation.set(t[0] || 0, t[1] || 0, t[2] || 0) : r.rotation.set(Math.PI / 2, Math.PI, 0), n) r.scale.set(n[0] || 1, n[1] || 1, n[2] || 1);
		else {
			let t = 1;
			Array.isArray(e) && (t = E.projectedUnitsPerMeter(e[1])), r.scale.set(t, t, t);
		}
		return r;
	}
	static createMercatorRTCGroup(e, t, n) {
		let r = new i();
		if (r.name = "rtc", r.position.copy(E.lngLatToVector3(e)), t ? r.rotation.set(t[0] || 0, t[1] || 0, t[2] || 0) : r.rotation.set(Math.PI / 2, Math.PI, 0), n) r.scale.set(n[0] || 1, n[1] || 1, n[2] || 1);
		else {
			let t = 1, n = E.projectedMercatorUnitsPerMeter();
			Array.isArray(e) && (t = E.projectedUnitsPerMeter(e[1])), r.scale.set(n, n, t);
		}
		return r;
	}
	static createShadowGround(e, t, n) {
		let r = new u(t || 100, n || 100), i = new f({
			opacity: .5,
			transparent: !0
		}), a = new s(r, i);
		return a.position.copy(E.lngLatToVector3(e)), a.receiveShadow = !0, a.name = "shadow-ground", a;
	}
};
export { _e as Creator, ie as MapScene, E as SceneTransform, ge as Sun };
