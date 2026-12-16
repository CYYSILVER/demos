uniform sampler2D depthMap;
uniform mat4 lightToCamera;
uniform bool reticleVisible;
uniform float warp;
uniform vec2 resolution;
varying vec2 tex, spot;

// 读取手电轴线照到的第一个表面，把命中点从灯光空间变换到相机画面。
vec2 lightCenter(){
  float depth = textureLod(depthMap, vec2(.5), 0.).x;
  vec4 hit = lightToCamera * vec4(0., 0., depth*2.-1., 1.);
  if(hit.w <= 0. || depth >= 1.) return vec2(-2.);
  vec2 ndc = hit.xy / hit.w;
  if(warp > 0.) {
    // 镜头片元使用逆向纹理采样，这里求反函数，让准心和畸变后的光斑重合。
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
  spot = reticleVisible ? lightCenter() : vec2(-2.);
  gl_Position=vec4(position.xy,0.,1.);
}
