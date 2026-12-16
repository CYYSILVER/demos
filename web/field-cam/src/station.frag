uniform sampler2D concrete, concreteNormal, metal, wall, wood, floorMap, floorNormal, irradiance, signs, reflection, depthMap;
uniform mat4 reflected, lightSpace;
uniform vec3 torchPosition, torchDirection;
uniform float time, torchPower, focus, mirrorView;
varying vec3 wPos, wNorm, pigment, flags;
varying vec2 vUv, vChart;

float sat(float x){return clamp(x,0.,1.);}
float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
float surfaceLuma(vec3 color){return dot(color,vec3(.26,.61,.13));}
vec3 square(vec3 v){return v*v;}
float lamp(vec3 delta, float dist, vec3 dir){
  float angle=max(0.,2.-2.*dot(dir,torchDirection));
  float radius=angle*mix(1.,1.63,focus);
  float beam=.12*exp(-radius*3.4)+.19*exp(-radius*21.)+.55*(1.-smoothstep(.029,.044,radius))+.46*exp(-radius*80.);
  beam+=.05*exp(-abs(radius-.077)*189.);
  float power=beam*torchPower*mix(1.,1.2,focus)*106./(dist*dist+17.5);
  if(power<.002)return 0.;
  vec4 samplePoint=lightSpace*vec4(wPos,1.);
  vec3 p=samplePoint.xyz/samplePoint.w*.5+.5;
  if(any(greaterThan(abs(p.xy-.5),vec2(.5))))return 0.;
  float bias=.00038+.00026*(1.-abs(dot(dir,wNorm)));
  float size=float(textureSize(depthMap,0).x);
  vec2 grid=p.xy*size-.5;
  vec2 f=fract(grid); vec2 base=(floor(grid)+.5)/size;
  vec4 z=vec4(texture2D(depthMap,base).x,texture2D(depthMap,base+vec2(1./size,0.)).x,
    texture2D(depthMap,base+vec2(0.,1./size)).x,texture2D(depthMap,base+vec2(1./size)).x);
  vec4 ok=step(vec4(p.z-bias),z);
  return power*mix(mix(ok.x,ok.y,f.x),mix(ok.z,ok.w,f.x),f.y);
}
float haze(vec3 origin,vec3 ray,float lengthToSurface) {
  float volume=0.;
  float bound=min(lengthToSurface,16.);
  float jitter=hash(gl_FragCoord.xy);
  for(int i=0;i<10;i++){
    vec3 samplePosition=origin+ray*((float(i)+jitter)*bound*.1);
    float distanceFromWindow=samplePosition.x+8.;
    float y=samplePosition.y+distanceFromWindow*.56;
    float z=samplePosition.z-distanceFromWindow*.45;
    float bay=abs(mod(z,5.)-2.5);
    float sunlight=smoothstep(1.3,1.55,y)*(1.-smoothstep(4.45,4.71,y))*(1.-smoothstep(2.1,2.32,bay));
    sunlight*=.45+.55*smoothstep(.004,.086,abs(mod(z-2.135,.73)-.365));
    volume+=sunlight*sat(1.-distanceFromWindow*.135);
  }
  return bound*.1*volume*.021;
}
void main(){
  if(flags.y>.5 && distance(vUv,vec2(.5))>.5) discard;
  int kind=int(flags.x+.5);
  vec3 n=normalize(wNorm);
  vec3 delta=wPos-cameraPosition;
  float dist=length(delta);
  vec3 view=delta/max(.001,dist);
  vec3 an=abs(n);
  vec2 plane=an.y>.7?wPos.xz:(an.z>.64?wPos.xy:wPos.zy);
  vec3 tangent=an.y>.7?vec3(1,0,0):(an.z>.64?vec3(1,0,0):vec3(0,0,1));
  vec3 bitangent=an.y>.7?vec3(0,0,1):vec3(0,1,0);
  vec3 base=pigment;
  vec3 flux=texture2D(irradiance,vChart).rgb;
  vec3 light=12.*square(flux);
  light*=mix(.51,1.,smoothstep(.0,.75,light.g));
  vec2 tiled=plane*.246;
  vec3 structure=texture2D(concrete,tiled).rgb;
  vec3 grunge=texture2D(wall,plane*.33).rgb;
  vec3 rust=texture2D(metal,plane*.54).rgb;
  vec2 bump=texture2D(concreteNormal,tiled).rg-.5;
  float gloss=.022;
  float wet=0.;
  if(kind==0){
    base*=mix(vec3(1.),structure*vec3(2.1,2.22,2.47),.87)*(.49+.63*grunge.g);
    base*=.88+.17*smoothstep(.18,.55,structure.g);
  }else if(kind==1||kind==7){
    base*=mix(rust*1.62,vec3(1.),.27)*(.71+.4*grunge.r);
    if(kind==7 && fract((plane.x+plane.y)*4.7)<.48)base*=.16;
    gloss=.15;
    bump*=.54;
  }else if(kind==2){
    vec3 floorColor=texture2D(floorMap,wPos.xz*.204).rgb;
    vec2 tile=abs(fract(wPos.xz/vec2(3.12,4.2)+.27)-.5);
    float seam=smoothstep(.0001,.0018,min(tile.x,tile.y));
    float wetField=texture2D(floorMap,wPos.zx*.087+.18).g;
    base*=mix(surfaceLuma(floorColor)*2.42,floorColor.g*2.55,.51)*(.65+wetField*.88)*(.65+seam*.35);
    wet=smoothstep(.306,.381,wetField+.51*(floorColor.g-.36));
    bump=texture2D(floorNormal,wPos.xz*.204).rg-.5;
    bump*=mix(.58,.19,wet);
    gloss=.04+.13*wet;
  }else if(kind==8){
    vec3 plank=texture2D(wood,plane*.68).rgb;
    base=plank*1.79*(.65+.56*grunge.g);
    gloss=.013;
    bump*=.42;
  }else if(kind==4){
    base*=mix(vec3(.55),grunge,.82)*1.33;
  }else if(kind==5){
    vec4 paint=texture2D(signs,vUv);
    if(paint.a<.35)discard;
    base=paint.rgb*(.64+.64*structure.g);
    if(flags.z>.5)light+=1.2;
  }
  if(kind!=2 && kind!=3)base*=.59+.41*smoothstep(.0,.48,wPos.y);
  n=normalize(n+(tangent*bump.x+bitangent*bump.y)*1.2);
  vec3 sun=normalize(vec3(-1.,.56,-.45));
  light*=clamp(1.+.83*dot(n-wNorm,sun),.63,1.53);
#ifdef AMBIENT_ONLY
  vec3 color=square(base)*light;
#else
  vec3 beamDelta=wPos-torchPosition;
  float beamDist=length(beamDelta);
  vec3 beamDir=beamDelta/max(.001,beamDist);
  float spot=lamp(beamDelta,beamDist,beamDir);
  float diffuse=max(0.,dot(-beamDir,n));
  light+=spot*(.075+.925*diffuse)*vec3(1.,.949,.852);
  vec3 color=square(base)*light;
  color+=gloss*spot*pow(sat(dot(n,normalize(-beamDir-view))),22.)*.65;
#endif
  vec3 reflectedRay=reflect(view,n);
  float window=pow(sat(-reflectedRay.x),5.)*smoothstep(-.1,.15,reflectedRay.y);
  color+=gloss*(.13+light.b*.2)*window*vec3(.58,.84,1.);
  if(kind==2){
    vec4 uvRef=reflected*vec4(wPos,1.);
    vec2 uv=uvRef.xy/uvRef.w*.5+.5;
    vec2 noise=bump*.15;
    vec3 mirrored=textureLod(reflection,clamp(uv+noise,.004,.996),mix(3.4,.92,wet)).rgb;
    float fresnel=pow(1.-abs(view.y),3.);
    float amount=(.012+.44*wet+fresnel*.29);
    color=mix(color,square(mirrored)*1.92,amount);
    color*=.51+.49*smoothstep(.09,.55,length(cameraPosition.xz-wPos.xz));
  }
  if(kind==3)color=3.5*square(pigment);
  if(kind==6){
    float dirt=grunge.g*.42+.64*structure.g;
    float bright=2.65+3.8*smoothstep(1.37,3.94,wPos.y);
    float pane=hash(floor((wPos.zy-vec2(2.5,1.27))/vec2(.731,.863)));
    color=vec3(.62,.85,1.)*bright*(.21+dirt*dirt)*(.6+pane*.72);
  }
  vec3 origin=cameraPosition;
  if(mirrorView>.5) origin.y=abs(origin.y);
  float mist=haze(origin,normalize(wPos-origin),dist);
  color+=mist*vec3(.64,.83,1.);
  float fog=1.-exp(-.00091*dist*dist);
  color=mix(color,vec3(.066,.088,.106),fog);
  // 暂存压缩后的线性高光，在镜头阶段做最终调色。
  gl_FragColor=vec4(sqrt(color/(color+1.12)),1.);
}
