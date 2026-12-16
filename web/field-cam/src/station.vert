attribute vec3 tint;
attribute vec2 chart;
attribute vec3 info;
varying vec3 wPos, wNorm, pigment, flags;
varying vec2 vUv, vChart;
void main() {
  wPos=position;
  wNorm=normal;
  pigment=tint;
  flags=info;
  vUv=uv;
  vChart=chart;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}
