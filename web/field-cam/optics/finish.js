import { ShaderMaterial, Vector3 } from 'three';

/** 砂纹、布面和边缘磨损跟随物体移动，主要反光来自场景左侧的窗户。 */
export function createFinish(metal, normalMap) {
  return new ShaderMaterial({
    uniforms: { metal, normalMap, sun: { value: 1 }, keyLight: { value: new Vector3() } },
    vertexShader: `
      attribute vec3 tint;
      attribute float textile;
      varying vec3 surface, pigment, positionLocal, viewPoint;
      varying float finish, wear;
      void main() {
        vec4 eye = modelViewMatrix * vec4(position, 1.);
        viewPoint = -eye.xyz;
        positionLocal = position;
        surface = normalMatrix * normal;
        pigment = tint;
        finish = textile;
        vec3 a = abs(normal);
        wear=smoothstep(.025,.27,1.-max(a.x,max(a.y,a.z)));
        gl_Position = projectionMatrix * eye;
      }`,
    fragmentShader: `
      uniform sampler2D metal, normalMap;
      uniform float sun;
      uniform vec3 keyLight;
      varying vec3 surface, pigment, positionLocal, viewPoint;
      varying float finish, wear;
      float sat(float a){return clamp(a,0.,1.);}
      void main(){
        vec3 v=normalize(viewPoint);
        vec2 p=positionLocal.xy+positionLocal.z*vec2(.71,.83);
        vec3 grain=texture2D(metal,4.17*p).rgb;
        vec3 fleck=texture2D(metal,p*26.1+vec2(.11,.43)).rgb;
        vec2 roughness=texture2D(normalMap,12.63*p).rg-.5;
        float cloth=step(.5,finish)*(1.-step(1.5,finish));
        float plastic=step(3.5,finish);
        float machined=step(2.5,finish)-plastic;
        vec3 n=normalize(surface+vec3(roughness*.43,0.));
        float frequency=length(fwidth(p));
        float weave=cos(1350.*(p.x+p.y))*sin(1830.*(p.x-p.y))*(1.-smoothstep(.0005,.002,frequency));
        float textureWeight=(.34+grain.g*.62+fleck.g*.56)*(1.+cloth*weave*.23);
        float patina=pow(sat(1.27-grain.r),3.);
        float scratches=smoothstep(.69,.87,fleck.g);
        float abrasion=wear*(1.-cloth)*(1.-plastic)*(.045+.078*patina+.19*scratches);
        vec3 diffuse=pigment*textureWeight+vec3(.84,.82,.73)*abrasion;
        vec3 key=vec3(.57,.72,.91)*sat(dot(n,keyLight))*(sun+.08);
        vec3 bounce=vec3(.24,.16,.082)*sat(dot(n,vec3(.78,.53,.17)));
        vec3 color=diffuse*(vec3(.37,.397,.43)+key+bounce+.14*max(n.y,0.));
        float grazing=pow(1.-sat(dot(v,n)),3.);
        vec3 sky=normalize(vec3(keyLight.x*.55,.89,.32));
        float highlight=pow(sat(dot(normalize(v+sky),n)),mix(23.,78.,machined));
        float rim=pow(sat(dot(n,normalize(vec3(-.27,.83,-.42)))),8.);
        vec3 reflected=reflect(-v,n);
        float window=smoothstep(.57,.95,dot(reflected,keyLight))*smoothstep(-.32,.6,reflected.y);
        float band=.55+.45*smoothstep(.01,.14,abs(fract(reflected.y*6.)-.5));
        float strength=.84+.6*machined-.64*cloth-.51*plastic;
        vec3 sheen=vec3(.74,.87,1.)*(.185*highlight+.09*rim+.125*grazing+.21*window*band)*sun;
        color+=sheen*strength*mix(.5,1.4,fleck.r);
        color+=vec3(.64,.72,.79)*scratches*(.058+.088*machined);
        if(finish>1.5&&finish<2.5)color=pigment*(.61+.12*sun+.2*grain.r);
        gl_FragColor=vec4(color,.66);
      }`,
  });
}
