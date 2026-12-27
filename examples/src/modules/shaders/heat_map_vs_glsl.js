export default /* glsl */ `
  varying vec2 vUv;
  uniform sampler2D heatMap;
  void main() {
    vUv = uv;
    float intensity = texture2D(heatMap, uv).a;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position.xy, intensity, 1.0);
  }
`
