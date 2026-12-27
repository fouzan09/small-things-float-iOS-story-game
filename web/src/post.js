// Post: ambient occlusion, volumetric light with real shadows, bloom, camera motion blur, tone map, colour grade, FXAA, grain.
import * as THREE from 'three';
import {U,GL_NOISE} from './common.js';
const VS='varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}';
const H=THREE.HalfFloatType;
export class Post{
  constructor(r){this.r=r;this.scene=new THREE.Scene();this.cam=new THREE.Camera();
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));g.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,2,0,0,2],2));
    this.q=new THREE.Mesh(g);this.q.frustumCulled=false;this.scene.add(this.q);
    this.main=new THREE.WebGLRenderTarget(8,8,{type:H});this.main.depthTexture=new THREE.DepthTexture(8,8,THREE.UnsignedIntType);
    const mk=(o={})=>new THREE.WebGLRenderTarget(8,8,{type:H,depthBuffer:false,...o});
    this.ao=mk({type:THREE.UnsignedByteType});this.ao2=mk({type:THREE.UnsignedByteType});this.vol=mk();this.vol2=mk();this.ldr=mk({type:THREE.UnsignedByteType});
    this.mips=Array.from({length:6},()=>mk());this.ups=Array.from({length:5},()=>mk());
    this.quality=2;const D={uDepth:{value:this.main.depthTexture},uInv:{value:new THREE.Matrix4()},uCam:{value:new THREE.Vector3()}};this.D=D;
    const M=(u,f,x={})=>new THREE.ShaderMaterial({uniforms:u,vertexShader:VS,fragmentShader:f,depthTest:false,depthWrite:false,...x});
    const POS='uniform sampler2D uDepth;uniform mat4 uInv;uniform vec3 uCam;varying vec2 vU;vec3 wpos(vec2 u,float d){vec4 p=uInv*vec4(vec3(u,d)*2.-1.,1.);return p.xyz/p.w;}';
    const IGN='float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}';
    this.mAO=M({...D,uVP:{value:new THREE.Matrix4()}},`${POS}${IGN}uniform mat4 uVP;
void main(){vec2 px=1./vec2(textureSize(uDepth,0)),uv=(floor(vU/px)+.5)*px;float d=textureLod(uDepth,uv,0.).x;if(d>.99999){gl_FragColor=vec4(1.);return;}vec3 p=wpos(uv,d);
 vec3 a=wpos(uv+vec2(px.x,0),textureLod(uDepth,uv+vec2(px.x,0),0.).x)-p,a2=p-wpos(uv-vec2(px.x,0),textureLod(uDepth,uv-vec2(px.x,0),0.).x);
 vec3 b=wpos(uv+vec2(0,px.y),textureLod(uDepth,uv+vec2(0,px.y),0.).x)-p,b2=p-wpos(uv-vec2(0,px.y),textureLod(uDepth,uv-vec2(0,px.y),0.).x);
 if(dot(a2,a2)<dot(a,a))a=a2;if(dot(b2,b2)<dot(b,b))b=b2;vec3 n=normalize(cross(a,b));float D=distance(p,uCam);
 float R=clamp(D*.055,.35,2.6),o=0.,ph=ign(gl_FragCoord.xy)*6.283;
 for(int i=0;i<10;i++){float t=(float(i)+.5)/10.,an=ph+float(i)*2.39996;vec3 h=normalize(vec3(cos(an)*sqrt(t),sin(an)*sqrt(t),.35+t));
  vec3 T=normalize(abs(n.y)<.9?cross(n,vec3(0,1,0)):cross(n,vec3(1,0,0))),B=cross(n,T);vec3 s=p+n*.09*R+(T*h.x+B*h.y+n*h.z)*R*(.15+.85*t*t);
  vec4 c=uVP*vec4(s,1.);vec2 u=c.xy/c.w*.5+.5;float sd=distance(wpos(u,textureLod(uDepth,u,0.).x),uCam),me=distance(s,uCam);
  o+=step(sd,me-.07*R)*smoothstep(R*2.2,R*.4,me-sd);}
 o*=1.-smoothstep(.75,.95,n.y)*step(p.y,1.2);
 gl_FragColor=vec4(vec3(clamp(1.-o/10.*1.35,0.,1.)),1.);}`);
    // half-res pair packed: blur weights by depth so light and occlusion stay behind edges
    this.mBlur=M({tA:{value:null},uDepth:D.uDepth,uDir:{value:new THREE.Vector2()}},`uniform sampler2D tA,uDepth;uniform vec2 uDir;varying vec2 vU;float lz(float d){return .1/(1.0001-d);}
void main(){float c=lz(textureLod(uDepth,vU,0.).x),w=0.;vec4 s=vec4(0.);for(int i=-3;i<=3;i++){vec2 u=vU+uDir*float(i);float z=lz(textureLod(uDepth,u,0.).x);float k=exp(-float(i*i)*.16)*exp(-abs(z-c)/(c*.12+.05));s+=texture2D(tA,u)*k;w+=k;}gl_FragColor=s/w;}`);
    this.mVol=M({...D,...U,uShadow:{value:null},uSM:{value:new THREE.Matrix4()},uVol:{value:1},uShaft:{value:1},uB0:{value:new THREE.Vector3()},uBD:{value:new THREE.Vector3(1,0,0)},uBI:{value:0}},`#include <packing>
${POS}${IGN}${GL_NOISE}uniform sampler2D uShadow;uniform mat4 uSM;uniform vec3 uSunDir,uSunCol,uFogCol,uFlame,uB0,uBD;uniform float uTime,uVol,uShaft,uFlameI,uFlash,uBI;
float lit(vec3 p){vec4 c=uSM*vec4(p,1.);c.xyz/=c.w;if(any(lessThan(c.xy,vec2(.01)))||any(greaterThan(c.xy,vec2(.99)))||c.z>1.)return 1.;return step(c.z-.002,unpackRGBAToDepth(textureLod(uShadow,c.xy,0.)));}
// closed-form glow of a point light through even haze
float glow(vec3 o,vec3 d,float m,vec3 l){vec3 q=o-l;float b=dot(d,q),h=sqrt(max(dot(q,q)-b*b,.02));return(atan((m+b)/h)-atan(b/h))/h;}
vec3 beam(vec3 o,vec3 d,float m,vec3 ax){vec3 w=o-uB0;float b=dot(d,ax),D=dot(d,w),E=dot(ax,w),k=1.-b*b;float t=k<1e-4?0.:(b*E-D)/k;t=clamp(t,0.,m);float s=E+b*t;s=max(s,0.);
 t=clamp(dot(uB0+ax*s-o,d),0.,m);vec3 p=o+d*t;float r=.7+s*.055,q=distance(p,uB0+ax*s);float n=.55+.9*vnoise3(p*.12+vec3(uTime*.35,0.,uTime*.2));
 return vec3(1.,.83,.55)*exp(-q*q/(r*r)*1.6)*n*exp(-s*.011)*(.35+.65*smoothstep(0.,3.,s))/(.35+sqrt(k)*.9)*(1.+2.*pow(max(-b,0.),12.));}
void main(){float z=textureLod(uDepth,vU,0.).x;vec3 e=wpos(vU,z),d=e-uCam;float m=length(d);d/=m;float M=min(m,95.);
 float j=ign(gl_FragCoord.xy);float mu=dot(d,uSunDir);float ph=.12+.9*pow(max(mu,0.),5.)+1.4*pow(max(mu,0.),40.);
 float a=0.;const int N=STEPS;for(int i=0;i<N;i++){float t=M*pow((float(i)+j)/float(N),1.4);float dt=M*(pow((float(i)+1.)/float(N),1.4)-pow(float(i)/float(N),1.4));vec3 p=uCam+d*t;
  float n=.35+1.3*vnoise3(p*vec3(.09,.16,.09)+vec3(uTime*.12,0.,uTime*.3));a+=lit(p)*n*exp(-max(p.y,0.)*.055)*dt;}
 vec3 c=uSunCol*a*ph*.0036*uShaft;
 c+=vec3(1.,.5,.18)*glow(uCam,d,m,uFlame)*uFlameI*.04*(.6+uVol*.4);
 if(uBI>0.)c+=(beam(uCam,d,m,uBD)+beam(uCam,d,m,-uBD))*uBI;
 gl_FragColor=vec4(c*uVol,1.);}`,{defines:{STEPS:14}});
    this.mDown=M({tA:{value:null},uPx:{value:new THREE.Vector2()},uFirst:{value:0}},`uniform sampler2D tA;uniform vec2 uPx;uniform float uFirst;varying vec2 vU;
vec3 S(vec2 o){vec3 c=min(texture2D(tA,vU+o*uPx).rgb,vec3(40.));if(uFirst>.5){float l=max(c.r,max(c.g,c.b));c*=smoothstep(.55,2.,l)/(1.+l*.06);}return c;}
void main(){gl_FragColor=vec4(S(vec2(0))*.25+(S(vec2(1,1))+S(vec2(-1,1))+S(vec2(1,-1))+S(vec2(-1,-1)))*.125+(S(vec2(2,0))+S(vec2(-2,0))+S(vec2(0,2))+S(vec2(0,-2)))*.0625,1.);}`);
    this.mUp=M({tA:{value:null},tB:{value:null},uPx:{value:new THREE.Vector2()}},`uniform sampler2D tA,tB;uniform vec2 uPx;varying vec2 vU;
void main(){vec3 s=texture2D(tA,vU).rgb*4.;for(int i=-1;i<=1;i+=2)for(int j=-1;j<=1;j+=2)s+=texture2D(tA,vU+vec2(i,j)*uPx).rgb;s+=(texture2D(tA,vU+vec2(uPx.x,0)).rgb+texture2D(tA,vU-vec2(uPx.x,0)).rgb+texture2D(tA,vU+vec2(0,uPx.y)).rgb+texture2D(tA,vU-vec2(0,uPx.y)).rgb)*2.;gl_FragColor=vec4(s/16.*.85+texture2D(tB,vU).rgb,1.);}`);
    this.mComp=M({...D,tS:{value:null},tAO:{value:null},tV:{value:null},tB:{value:null},uPrev:{value:new THREE.Matrix4()},uFocus:{value:new THREE.Vector4(0,0,0,4)},uMB:{value:1},uExp:{value:1},uLift:{value:new THREE.Vector3()},uGain:{value:new THREE.Vector3(1,1,1)},uGam:{value:new THREE.Vector3(1,1,1)},uSat:{value:1},uCon:{value:1},uVig:{value:.5},uAO:{value:1},uBl:{value:.095},uFade:{value:0},uFadeC:{value:new THREE.Color(0,0,0)},uAsp:{value:1}},`${POS}${IGN}uniform sampler2D tS,tAO,tV,tB;uniform mat4 uPrev;uniform vec4 uFocus;uniform float uMB,uExp,uSat,uCon,uVig,uAO,uBl,uFade,uAsp;uniform vec3 uLift,uGain,uGam,uFadeC;
vec3 aces(vec3 v){v=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*v;vec3 a=v*(v+.0245786)-.000090537,b=v*(.983729*v+.4329510)+.238081;return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*(a/b),0.,1.);}
void main(){float z=textureLod(uDepth,vU,0.).x;vec3 p=wpos(vU,z);vec3 c;
 if(uMB>0.){vec4 q=uPrev*vec4(p,1.);vec2 v=(vU-(q.xy/q.w*.5+.5))*uMB;float l=length(v);v*=min(1.,.035/max(l,1e-5));
  v*=smoothstep(uFocus.w*.5,uFocus.w*1.6,distance(p,uFocus.xyz)); // keep the boat crisp
  float j=ign(gl_FragCoord.xy)-.5;c=vec3(0.);for(int i=0;i<8;i++)c+=min(texture2D(tS,vU+v*((float(i)+.5+j)/8.-.5)).rgb,vec3(60.));c/=8.;}
 else c=texture2D(tS,vU).rgb;
 float l0=dot(c,vec3(.3,.6,.1));c*=mix(1.,mix(texture2D(tAO,vU).r,1.,smoothstep(1.,4.,l0)),uAO); // glowing things are not occluded
 c+=texture2D(tV,vU).rgb;c=mix(c,texture2D(tB,vU).rgb*.22,uBl);
 c*=uExp;vec2 g=(vU-.5)*vec2(mix(1.,uAsp,.45),1.);c*=mix(1.,exp(-dot(g,g)*2.6),uVig);
 c=aces(c*1.55);c=pow(c,vec3(1./2.2));
 // grade: lift, gamma, gain, contrast, saturation
 c=c*(uGain-uLift)+uLift;c=pow(max(c,0.),1./uGam);c=(c-.5)*uCon+.5;c=max(mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,uSat),0.);
 c=mix(c,uFadeC,uFade);gl_FragColor=vec4(c,1.);}`);
    this.mOut=M({tA:{value:null},uPx:{value:new THREE.Vector2()},uTime:U.uTime},`uniform sampler2D tA;uniform vec2 uPx;uniform float uTime;varying vec2 vU;${GL_NOISE}
float L(vec3 c){return dot(c,vec3(.299,.587,.114));}
void main(){vec3 m=texture2D(tA,vU).rgb;float nw=L(texture2D(tA,vU+vec2(-1,-1)*uPx).rgb),ne=L(texture2D(tA,vU+vec2(1,-1)*uPx).rgb),sw=L(texture2D(tA,vU+vec2(-1,1)*uPx).rgb),se=L(texture2D(tA,vU+vec2(1,1)*uPx).rgb),lm=L(m);
 float mn=min(lm,min(min(nw,ne),min(sw,se))),mx=max(lm,max(max(nw,ne),max(sw,se)));vec2 d=vec2(-((nw+ne)-(sw+se)),(nw+sw)-(ne+se));float r=max((nw+ne+sw+se)*.03125,.0078);float k=1./(min(abs(d.x),abs(d.y))+r);d=clamp(d*k,-8.,8.)*uPx;
 vec3 a=.5*(texture2D(tA,vU+d*(-.1666)).rgb+texture2D(tA,vU+d*.1666).rgb),b=a*.5+.25*(texture2D(tA,vU-d*.5).rgb+texture2D(tA,vU+d*.5).rgb);float lb=L(b);vec3 c=(lb<mn||lb>mx)?a:b;
 c+=(hash(gl_FragCoord.xy+fract(uTime)*311.)-.5)*.028*(1.-L(c)*.6);gl_FragColor=vec4(c,1.);}`);
    this.prev=new THREE.Matrix4();this.first=true;
  }
  resize(w,h){this.w=w;this.h=h;const s=(t,k)=>t.setSize(Math.max(2,w*k|0),Math.max(2,h*k|0));s(this.main,1);s(this.ldr,1);const k=this.quality>0?.5:.34;s(this.ao,k);s(this.ao2,k);s(this.vol,k);s(this.vol2,k);
    this.mips.forEach((m,i)=>s(m,.5**(i+1)));this.ups.forEach((m,i)=>s(m,.5**(i+1)));this.first=true}
  pass(m,t){this.q.material=m;this.r.setRenderTarget(t);this.r.render(this.scene,this.cam)}
  render(scene,cam,light){const r=this.r,vp=new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
    r.setRenderTarget(this.main);r.clear();r.render(scene,cam);
    this.D.uInv.value.copy(vp).invert();this.D.uCam.value.copy(cam.position);const kw=this.vol.width,kh=this.vol.height;
    const bl=(a,b)=>{const u=this.mBlur.uniforms;u.tA.value=a.texture;u.uDir.value.set(1/kw,0);this.pass(this.mBlur,b);u.tA.value=b.texture;u.uDir.value.set(0,1/kh);this.pass(this.mBlur,a)};
    if(this.quality>0){this.mAO.uniforms.uVP.value.copy(vp);this.pass(this.mAO,this.ao);bl(this.ao,this.ao2)}
    const v=this.mVol.uniforms;v.uShadow.value=light.shadow.map?light.shadow.map.texture:null;v.uSM.value.copy(light.shadow.matrix);this.pass(this.mVol,this.vol);bl(this.vol,this.vol2);
    let s=this.main;this.mips.forEach((m,i)=>{const u=this.mDown.uniforms;u.tA.value=s.texture;u.uPx.value.set(1/s.width,1/s.height);u.uFirst.value=i?0:1;this.pass(this.mDown,m);s=m});
    let up=this.mips[5];for(let i=4;i>=0;i--){const u=this.mUp.uniforms;u.tA.value=up.texture;u.tB.value=this.mips[i].texture;u.uPx.value.set(1/up.width,1/up.height);this.pass(this.mUp,this.ups[i]);up=this.ups[i]}
    const c=this.mComp.uniforms;c.tS.value=this.main.texture;c.tAO.value=this.ao.texture;c.uAO.value=this.quality>0?1:0;c.tV.value=this.vol.texture;c.tB.value=up.texture;c.uPrev.value.copy(this.first?vp:this.prev);c.uAsp.value=this.w/this.h;this.pass(this.mComp,this.ldr);
    this.mOut.uniforms.tA.value=this.ldr.texture;this.mOut.uniforms.uPx.value.set(1/this.w,1/this.h);this.pass(this.mOut,null);this.prev.copy(vp);this.first=false}
  setQuality(q){this.quality=q;this.mVol.defines.STEPS=[7,10,14][q];this.mVol.needsUpdate=true}
}
