// Shared uniforms, the wave function (identical on CPU and GPU), GLSL snippets, material patching.
import * as THREE from 'three';
export const V3 = (x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
export const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
export const lerp=(a,b,t)=>a+(b-a)*t;
export const smooth=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
export const damp=(a,b,k,dt)=>lerp(a,b,1-Math.exp(-k*dt));
export function rng(seed){let s=seed>>>0;return()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

export const U={
  uTime:{value:0}, uSunDir:{value:V3(0,.3,-1).normalize()}, uSunCol:{value:new THREE.Color(1,1,1)},
  uFogCol:{value:new THREE.Color()}, uFogSun:{value:new THREE.Color()}, uFogD:{value:.004},
  uFlame:{value:V3()}, uFlameI:{value:1}, uWave:{value:1}, uFlash:{value:0}, uBend:{value:0},
};
// dir x, dir z, wavenumber, speed, amplitude
export const WAVES=[[.35,.94,.11,.9,.62],[-.62,.78,.19,1.2,.36],[.91,.41,.31,1.5,.2],[-.2,-.98,.47,1.9,.12],[.77,-.63,.83,2.4,.06],[-.95,.3,1.3,3.1,.035]];
const WM=WAVES.reduce((s,w)=>s+w[4]*.466,0);
export function wave(x,z,t,out){let h=0,gx=0,gz=0;const A=U.uWave.value;
  for(const w of WAVES){const p=(x*w[0]+z*w[1])*w[2]+t*w[3],e=Math.exp(Math.sin(p)-1)*w[4],d=e*Math.cos(p)*w[2];h+=e;gx+=d*w[0];gz+=d*w[1]}
  if(out){out.gx=gx*A;out.gz=gz*A}return(h-WM)*A}
const f=n=>n.toFixed(4);
export const GL_WAVE=`uniform float uWave;
vec3 waves(vec2 p,float t){vec3 r=vec3(0.);float a,e,d;
${WAVES.map(w=>`a=dot(p,vec2(${f(w[0])},${f(w[1])}))*${f(w[2])}+t*${f(w[3])};e=exp(sin(a)-1.)*${f(w[4])};d=e*cos(a)*${f(w[2])};r+=vec3(e,d*${f(w[0])},d*${f(w[1])});`).join('\n')}
r.x-=${f(WM)};return r*uWave;}`;
export const GL_NOISE=`
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float hash3(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vnoise(vec2 p){vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),u.x),u.y);}
float vnoise3(vec3 p){vec3 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
 return mix(mix(mix(hash3(i),hash3(i+vec3(1,0,0)),u.x),mix(hash3(i+vec3(0,1,0)),hash3(i+vec3(1,1,0)),u.x),u.y),
 mix(mix(hash3(i+vec3(0,0,1)),hash3(i+vec3(1,0,1)),u.x),mix(hash3(i+vec3(0,1,1)),hash3(i+vec3(1,1,1)),u.x),u.y),u.z);}
float fbm3(vec3 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*vnoise3(p);p=p*2.03+vec3(7.1,3.3,5.7);a*=.5;}return s;}`;
export const GL_FOG=`uniform vec3 uFogCol,uFogSun,uSunDir,uSunCol;uniform float uFogD,uFlash;
vec3 fogTint(vec3 d){float s=pow(max(dot(normalize(vec3(d.x,max(d.y,0.),d.z)),uSunDir),0.),5.);return mix(uFogCol,uFogSun,s)+uFlash*.12;}
vec3 fogged(vec3 c,vec3 wp){vec3 d=wp-cameraPosition;float l=length(d);float k=1.-exp(-pow(l*uFogD,1.35)*exp(-max(wp.y,0.)*.012));return mix(c,fogTint(d/l),k);}`;

// Adds our fog and a subsurface-scattering term to a physically based material.
// sss: {col, thin (how much sun leaks through), flame (how much the candle leaks through)}
export function patch(m,o={}){
  m.fog=false;const s=o.sss;
  const u={uSss:{value:new THREE.Color(s?s.col:0)},uThin:{value:s?s.thin:0},uFl:{value:s?s.flame||0:0}};
  m.userData.u=u;
  m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U,u);
    sh.vertexShader=sh.vertexShader.replace('#include <common>',`#include <common>
varying vec3 vWP;uniform float uTime,uBend;`)
     .replace('#include <begin_vertex>',`#include <begin_vertex>
${o.whale?'float wz=position.z/12.;transformed.y+=sin(wz*1.6-uTime*2.2)*wz*wz*1.1*uBend;':''}`)
     .replace('#include <project_vertex>',`#include <project_vertex>
vec4 wp4=vec4(transformed,1.);
#ifdef USE_INSTANCING
wp4=instanceMatrix*wp4;
#endif
vWP=(modelMatrix*wp4).xyz;`);
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vWP;${GL_FOG}uniform vec3 uSss,uFlame;uniform float uThin,uFl,uFlameI;`)
     .replace('#include <opaque_fragment>',`${s?`{
vec3 wN=inverseTransformDirection(normal,viewMatrix),wV=normalize(cameraPosition-vWP);
// light that enters the far side and leaks out toward the eye
float back=pow(clamp(dot(wV,-normalize(uSunDir+wN*.35)),0.,1.),3.)+.35*clamp(dot(-wN,uSunDir)*.6+.4,0.,1.);
outgoingLight+=uSss*uSunCol*back*uThin*diffuseColor.rgb;
vec3 fl=uFlame-vWP;float fd=length(fl);
float tr=exp(-fd*1.35)*(.55+.45*clamp(dot(-wN,fl/fd),0.,1.));
outgoingLight+=uSss*vec3(1.,.52,.18)*tr*uFl*uFlameI*diffuseColor.rgb;}`:''}
#include <opaque_fragment>`)
     .replace('#include <tonemapping_fragment>','gl_FragColor.rgb=fogged(gl_FragColor.rgb,vWP);');
  };
  m.customProgramCacheKey=()=>(s?'s':'')+(o.whale?'w':'')+'p';
  return m;
}
