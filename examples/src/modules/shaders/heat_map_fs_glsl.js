export default /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D heatMap;
  uniform vec3 u_color;
  uniform float u_opacity;
  void main() {
    vec4 color = vec4(u_color, u_opacity) * texture2D(heatMap, vUv);
    if (color.a <= 0.0) discard;
    gl_FragColor = color;
  }
`
