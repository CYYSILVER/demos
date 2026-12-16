uniform sampler2D frame;
uniform vec2 resolution;
uniform float grainTime,warp,finishLevel,exposure;
uniform bool reticleVisible;
uniform float pixelRatio;
varying vec2 tex, spot;
#ifdef VIEW_MODEL
uniform float hudFocus,hudSize;
#endif
vec3 drawReticle(vec3 color){
  vec2 delta = abs((tex-spot)*resolution/pixelRatio);
#ifdef VIEW_MODEL
  // HUD 使用白色短线。开镜时让出中间的红点和刻线，不覆盖镜片图案。
  float diameter=min(resolution.y,resolution.x*1.25)*hudSize/pixelRatio;
  float outside=max(18.,.032*diameter/(1.-.222*warp));
  if(max(delta.x,delta.y)>outside+6.)return color;
  float open=smoothstep(.32,.95,hudFocus);
  float angle=.78539816*open;
  vec2 axis=vec2(cos(angle),sin(angle));
  delta=abs(mat2(axis,vec2(-axis.y,axis.x))*((tex-spot)*resolution/pixelRatio));
  vec2 tick=abs(vec2(max(delta.x,delta.y)-mix(8.,outside,open),min(delta.x,delta.y)))-vec2(2.75,.71);
  float shape=length(max(tick,0.))+min(max(tick.x,tick.y),0.);
  float opacity=mix(1.,.7,open);
  vec3 outlined=mix(color,vec3(.012,.017,.022),opacity*.82*(1.-smoothstep(.4,1.5,shape)));
  return mix(outlined,vec3(1.),opacity*(1.-smoothstep(-.48,.54,shape)));
#else
  if(max(delta.x,delta.y)>13.)return color;
  float dotDistance=length(delta)-1.65;
  vec2 tick=abs(vec2(max(delta.x,delta.y)-7.7,min(delta.x,delta.y)))-vec2(2.85,.79);
  float lineDistance=length(max(tick,0.))+min(max(tick.x,tick.y),0.);
  float shape=min(dotDistance,lineDistance);
  float border=1.-smoothstep(.55,1.7,shape);
  vec3 outlined=mix(color,vec3(.025,.042,.052),.89*border);
  vec3 ink=dotDistance<lineDistance ? vec3(1.,.7,.23) : vec3(1.);
  return mix(outlined,ink,1.-smoothstep(-.48,.52,shape));
#endif
}
float random(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
vec3 sampleColor(vec2 uv){
  vec3 c=texture2D(frame,uv).rgb;
  return c;
}
void main(){
  vec2 pos=tex*2.-1.;
  float aspect=resolution.x/resolution.y;
  vec2 radial=pos*vec2(min(aspect,1.),min(1./aspect,1.));
  float r=dot(radial,radial);
  float edge=dot(pos,pos);
  // 保留中心分辨率，把直线在边缘压成桶形，按径向分离色道。
  vec2 uv=warp>0. ? .5+pos*.5*(1.+warp*(.19*r-.222)) : tex;
  vec2 fringe=pos*r*.00235*warp;
  vec2 pix=1./resolution;
  vec4 sampleFrame=texture2D(frame,uv);
  vec3 c=sampleFrame.rgb;
  vec3 nearby=sampleColor(uv+vec2(pix.x,0.))+sampleColor(uv-vec2(pix.x,0.))
    +sampleColor(uv+vec2(0.,pix.y))+sampleColor(uv-vec2(0.,pix.y));
  vec3 sharpen=(4.*c-nearby)*.085;
  c.r=sampleColor(uv+fringe).r;
  c.b=sampleColor(uv-fringe).b;
  c+=sharpen;
#ifdef VIEW_MODEL
  // 近景单独做轻度柔化。高光、暗角与噪点仍和环境共用同一次后处理。
  if(sampleFrame.a>.42&&sampleFrame.a<.87){
    c=mix(c,nearby*.25,.62);
  }
#endif
#ifdef SAMPLE_GLASS
  if(sampleFrame.a<.35){
    vec3 plane=pixelToLens*vec3(uv*2.-1.,1.);
    c=sampleGlass(frame,plane.xy/(plane.z*.061),uv*resolution-centerPx);
  }
#endif
  float luma=dot(c,vec3(.28,.6,.12));
  vec3 halo=textureLod(frame,uv,3.2).rgb*.42+textureLod(frame,uv,4.9).rgb*.36+textureLod(frame,uv,6.4).rgb*.22;
  c+=max(vec3(0.),halo-.46)*(.29+.38*finishLevel);
  c=mix(vec3(luma),c,1.07-finishLevel*.14);
  c=clamp(c*exposure,0.,1.35);
  c=c*(1.045+.095*finishLevel)-(.012+.024*finishLevel);
  c+=vec3(-.005,.007,.011)*finishLevel*(1.-luma);
  c*=1.-(.055+finishLevel*.13)*r*r;
  float grain=random(gl_FragCoord.xy+grainTime);
  c+=(grain-.5)*(.008+.048*finishLevel)*(1.1-luma*.53);
  float corner=smoothstep(1.48,1.89,edge)*finishLevel;
  float rim=smoothstep(.972,1.012,max(abs(uv.x-.5),abs(uv.y-.5))*2.);
  c*=1.-max(corner,rim*step(.002,warp));
  if(reticleVisible)c=drawReticle(c);
  gl_FragColor=vec4(c,1.);
}
