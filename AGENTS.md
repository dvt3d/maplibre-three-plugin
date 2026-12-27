# Coding guidelines

Follow these conventions when editing `@dvt3d/maplibre-three-plugin`. Keep
changes local to the feature or fix. Leave unrelated formatting and existing
naming exceptions alone.

## TypeScript and formatting

- Write library code in strict TypeScript under `src/`. Use ES modules and
  ES2022-compatible syntax. Keep types erasable. Avoid TypeScript enums,
  constructor parameter properties, and other syntax that requires transformation.
- Follow `.prettierrc` and the surrounding file. Use two spaces, single quotes,
  no trailing semicolons, and trailing commas in multiline objects and imports.
- Use PascalCase for classes and their files, camelCase for methods and local
  variables, and UPPER_SNAKE_CASE for shared constants. Prefix internal instance
  fields and handlers with `_`, as in `_camera` and `_onMapChange`.
- Declare typed fields before the constructor. Initialize instance state in the
  constructor. Use getters for exposed state and return `this` from chainable
  methods such as `addObject` and `removeObject`.
- Type parameters and public method returns explicitly. Let TypeScript infer
  obvious local types. Use `import type` or inline `type` for type-only imports.
  Prefer narrowing and precise interfaces over new `any` or `@ts-ignore` uses.
- Write concise English JSDoc for public methods and options. Document units,
  defaults, and disposal behavior where relevant. Explain the reason for
  projection math and compatibility fallbacks in nearby comments.

## Modules and public API

- Keep each class in its feature directory under `src/modules/`. Follow the
  existing export style. `MapScene` uses a named export and most other classes
  use a default export. Use relative, extensionless imports within `src/`.
- Expose public symbols through `src/modules/index.ts`, re-exported by
  `src/index.ts`. Preserve the named exports `MapScene`, `SceneTransform`,
  `Creator`, and `Sun`. Keep implementation helpers internal.
- Define shared interfaces in `src/types/index.d.ts` using the existing `I`
  prefix. When changing options or events, update the corresponding interface,
  runtime defaults or payloads, and affected README examples together.
- Import Three.js classes from `three` and addons from `three/addons/...`
  with the `.js` suffix. Keep both external to the ESM bundle. Keep demo-only
  loaders, overlays, and integrations in `examples/src/`.
- Edit source files directly. Generate `dist/index.js` and `dist/index.d.ts`
  through the build. Check for existing edits before rebuilding because Vite
  clears the tracked `dist/` directory.

## Rendering and coordinate conventions

- Read public map methods through `IMap` and `Util.getCameraState`. Preserve
  fallbacks for optional methods. Use CSS pixels for camera dimensions and
  padding. Apply device pixel ratio when sizing the renderer.
- Keep MapLibre frame parsing in `ThreeLayer`. Support direct frame options,
  a matrix followed by options, and matrix-only Mercator frames. Accept only
  finite planes with `0 < nearZ < farZ`. Pass `undefined` when recovery fails
  so `CameraSync` can reuse cached planes or apply its defaults.
- Synchronize the camera before drawing. Preserve the shared WebGL context and
  `autoClear = false`. Keep the default sequence in `MapScene.render()` as
  `preReset` → `resetState()` → `postReset` → `preRender` → composer or direct
  draw → `postRender`. A custom `renderLoop` replaces this entire sequence.
- Use `SceneTransform` for geographic conversions and reuse values from
  `src/modules/constants/`. Coordinate arrays use longitude and latitude in
  degrees followed by optional altitude in meters. Preserve the axis signs
  and latitude-dependent scale. In `Creator`, keep local RTC scaling distinct
  from Mercator RTC scaling, which uses equatorial scale on the horizontal axes.
- Keep map-relative objects in `_world` and direct scene objects in `_scene`.
  Preserve delegate handling. `removeObject` traverses the subtree and disposes
  geometries, materials (including arrays), and direct texture properties.
  `removeSceneObject` only detaches the object.

## Verification

- Run `yarn typecheck` after TypeScript changes. It covers `src/` only.
- For layer or clipping changes, run `node --test tests/three-layer.test.mjs`
  with Node.js 22.18+ and add regression cases using `node:test` and
  `node:assert/strict`. Use explicit `.ts` extensions for direct Node imports.
- For public API or packaging changes, run `yarn build` and inspect both
  generated exports and declarations.
- For visual changes, rebuild with `yarn build` or watch with `yarn dev`.
  Serve the repository root over HTTP separately. Open the relevant
  `examples/*.html` page and check alignment during pan, zoom, pitch,
  rotation, and resize.
