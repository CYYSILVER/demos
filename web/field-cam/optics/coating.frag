uniform vec2 imageOrigin, texelScale, centerPx, eye, coatingShift;
uniform float light, reveal;
uniform bool throughGlass;
float sat(float a){return clamp(a,0.,1.);}
float stroke(float dist,float thickness,float pixel){
  return 1.-smoothstep(thickness-pixel*.6,thickness+pixel*.6,dist);
}
float outline(vec2 point){
  vec2 a=abs(point)-vec2(.878,.586);
  return length(max(a,0.))+min(max(a.x,a.y),0.)-.275;
}
vec3 glints(vec2 p, float edge){
  vec2 q=p+coatingShift;
  float strip=exp(-pow(abs(q.x+.42*q.y+.74)*4.,2.));
  float side=exp(-pow(abs(q.x+.34*q.y+.9)*22.,2.));
  float sky=smoothstep(.08,1.12,q.y-.23*q.x);
  return light*(vec3(.032,.114,.19)*sky+vec3(.04,.085,.093)*strip+vec3(.04,.065,.081)*side
    +vec3(.019,.084,.153)*edge*sky+vec3(.111,.048,.02)*sat(-q.y)*edge);
}
vec3 sampleGlass(sampler2D picture,vec2 p,vec2 field) {
  float radius=length(p);
  float pixel=max(.0003,fwidth(p.x));
  float edge=smoothstep(.66,1.,radius);
  float pupil=length(p-.67*eye);
  float pass=(1.-smoothstep(.86,1.06,pupil+.29*length(eye)))*(1.-smoothstep(.925,1.03,radius))*reveal;
  vec3 color=vec3(.018,.025,.032);
  if(pass>.001){
    vec2 uv=imageOrigin+field*texelScale*(1.+.012*radius*radius*radius*radius);
    vec2 fringe=field*texelScale*edge*.004;
    vec3 view=textureLod(picture,uv,0.).rgb;
    if(edge>.01){
      view.r=textureLod(picture,uv-fringe,0.).r;
      view.b=textureLod(picture,uv+fringe,0.).b;
    }
    view=view*vec3(.984,1.02,1.038)*1.04*(1.-.2*pow(radius,3.));
    if(throughGlass){
      vec2 q=p-eye;
      vec2 a=abs(q);
      float line=max(.002,pixel*.52);
      float crosshair=stroke(min(a.x,a.y),line,pixel)*smoothstep(.04,.052,length(a));
      float thick=stroke(min(a.x,a.y),.008,pixel)*smoothstep(.42,.44,length(a));
      float arc=stroke(abs(length(q)-.103),line,pixel)*smoothstep(.043,.057,min(a.x,a.y));
      float ink=max(max(crosshair,thick),arc);
      view=mix(view,vec3(.014,.021,.023),ink*.94);
      float red=stroke(length(q),max(.011,pixel*1.28),pixel);
      view=mix(view,vec3(1.26,.115,.03),red);
    }
    color=mix(color,view,pass);
  }
  color+=glints(p,edge)*(.19+.58*(1.-pass));
  color+=vec3(.046,.085,.16)*pow(radius,8.)*(.35+.48*sat(coatingShift.x+.5));
  return color;
}
