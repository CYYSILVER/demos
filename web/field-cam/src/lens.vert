#ifdef VIEW_MODEL
uniform vec2 hudPoint;
#else
uniform sampler2D depthMap;
uniform mat4 lightToCamera;
#endif
uniform bool reticleVisible;
uniform float warp;
uniform vec2 resolution;
varying vec2 tex, spot;

vec2 hudCenter(){
#ifdef VIEW_MODEL
  vec2 ndc = hudPoint;
#else
  // 手电版根据灯光空间深度还原光斑的屏幕位置。
  float depth = textureLod(depthMap, vec2(.5), 0.).x;
  vec4 hit = lightToCamera * vec4(0., 0., depth*2.-1., 1.);
  if(hit.w <= 0. || depth >= 1.) return vec2(-2.);
  vec2 ndc = hit.xy / hit.w;
#endif
  if(warp > 0.) {
    // 反解镜头片元中的采样函数，保证两个入口的 HUD 都与畸变后的画面重合。
    vec2 radial = ndc * resolution/max(resolution.x, resolution.y);
    float a = .19 * warp * dot(radial, radial);
    float b = 1. - .222 * warp;
    float scale = 1.;
    for(int i=0;i<4;i++){
      float k = a*scale*scale;
      scale -= (scale*(k+b)-1.)/(3.*k+b);
    }
    ndc *= scale;
  }
  return ndc*.5+.5;
}
void main(){
  tex = uv;
  spot = reticleVisible ? hudCenter() : vec2(-2.);
  gl_Position=vec4(position.xy,0.,1.);
}
