uniform sampler2D picture;
varying vec2 lensPoint;

float haloMark(vec2 p,float px) {
  float radius=length(p);
  vec2 a=abs(p);
  float line=max(.005,px*.52);
  float dotMark=stroke(radius,max(.016,px*1.28),px);
  float arc=stroke(abs(radius-.167),line,px)*smoothstep(.009,.022,min(a.x,a.y));
  float rays=stroke(min(a.x,a.y),line,px)*stroke(abs(max(a.x,a.y)-.199),.034,px);
  return max(dotMark,max(arc,rays));
}
void main(){
  vec2 p=lensPoint;
  float radius=length(p);
  float pixel=max(.0003,fwidth(p.x));
#ifdef WINDOW
  float border=exp(-max(0.,-outline(p))*13.);
  vec3 glass=vec3(.033,.15,.175)+glints(p,border)*1.25;
  float alpha=.105+.155*border+.13*sat(p.y)+.057*sat(-p.x);
  // 图案在玻璃局部平面上随视点移动，偏出窗口自然被镜框裁掉。
  vec2 offset=p-eye;
  float mark=throughGlass?haloMark(offset,pixel):0.;
  float spread=throughGlass?haloMark(offset,pixel*3.6):0.;
  vec3 color=mix(glass,vec3(1.,.04,.008),spread*.45);
  color=mix(color,vec3(1.32,.095,.026),mark);
  gl_FragColor=vec4(color,max(alpha+spread*.13,mark));
#else
  gl_FragColor=vec4(sampleGlass(picture,p,gl_FragCoord.xy-centerPx),1.);
#endif
}
