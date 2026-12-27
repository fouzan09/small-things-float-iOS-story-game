// The sea: analytic waves, two scrolling normal maps, a planar reflection, crest scattering, foam and wake.
import * as THREE from 'three';
import {U,GL_WAVE,GL_FOG,GL_NOISE} from './common.js';
import {T} from './textures.js';
export class Water{
  constructor(){
    const W=150,H=210,g=new THREE.BufferGeometry(),p=[],ix=[];
    for(let j=0;j<=H;j++)for(let i=0;i<=W;i++){const a=i/W*2-1,b=j/H;p.push(Math.sign(a)*(Math.abs(a)*26+Math.pow(Math.abs(a),4)*900),0,22-(b*95+Math.pow(b,5)*1000))}
    for(let j=0;j<H;j++)for(let i=0;i<W;i++){const k=j*(W+1)+i;ix.push(k,k+1,k+W+1,k+1,k+W+2,k+W+1)}
    g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);
    this.lan=Array.from({length:10},()=>new THREE.Vector4());this.obs=Array.from({length:10},()=>new THREE.Vector3(0,9e3,1));
    this.u={...U,uN:{value:T.waterN},uRefl:{value:null},uTM:{value:new THREE.Matrix4()},uDeep:{value:new THREE.Color()},uScat:{value:new THREE.Color()},uRough:{value:.12},uFoam:{value:1},uBoat:{value:new THREE.Vector4()},uLan:{value:this.lan},uObs:{value:this.obs},uRot:{value:new THREE.Vector2(0,1)},uShadow:{value:null},uSM:{value:new THREE.Matrix4()}};
    this.mesh=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:this.u,vertexShader:`${GL_WAVE}uniform float uTime;uniform mat4 uTM;uniform vec2 uRot;varying vec3 vWP;varying vec4 vR;varying float vF;
void main(){vec3 p=position;p.xz=vec2(p.x*uRot.y+p.z*uRot.x,p.z*uRot.y-p.x*uRot.x);vec4 w=modelMatrix*vec4(p,1.);float d=distance(w.xyz,cameraPosition);vF=exp(-d*.0075);w.y=waves(w.xz,uTime).x*vF;vWP=w.xyz;vR=uTM*vec4(w.x,0.,w.z,1.);gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader:`#include <packing>
uniform sampler2D uShadow;uniform mat4 uSM;float shade(vec3 p,vec2 fc){vec4 c=uSM*vec4(p,1.);c.xyz/=c.w;if(any(lessThan(c.xy,vec2(.02)))||any(greaterThan(c.xy,vec2(.98)))||c.z>1.)return 1.;float a=fract(52.98*fract(dot(fc,vec2(.0671,.00584))))*6.28,s=0.;for(int i=0;i<6;i++){float r=sqrt((float(i)+.5)/6.)*.0045;a+=2.4;s+=step(c.z-.0015,unpackRGBAToDepth(textureLod(uShadow,c.xy+vec2(cos(a),sin(a))*r,0.)));}return s/6.;}
${GL_WAVE}${GL_FOG}${GL_NOISE}uniform float uTime,uRough,uFoam,uFlameI;uniform sampler2D uN,uRefl;uniform vec3 uDeep,uScat,uFlame;uniform vec4 uBoat;uniform vec4 uLan[10];uniform vec3 uObs[10];varying vec3 vWP;varying vec4 vR;varying float vF;
float ggx(float nh,float r){float a=r*r;a*=a;float d=nh*nh*(a-1.)+1.;return a/(3.14159*d*d);}
void main(){vec3 V=cameraPosition-vWP;float D=length(V);V/=D;vec3 w=waves(vWP.xz,uTime);
 vec4 n1=texture2D(uN,vWP.xz*.045+uTime*vec2(.012,.02)),n2=texture2D(uN,vWP.zx*.13+uTime*vec2(-.03,.017));
 vec2 nn=(n1.xy-.5)*1.1+(n2.xy-.5)*.8;float calm=clamp(uWave,.12,1.4);
 float fade=1./(1.+D*.022);
 vec3 N=normalize(vec3(-w.y*vF-nn.x*.55*calm*fade,1.,-w.z*vF-nn.y*.55*calm*fade));
 // wake: a V of disturbed water behind the boat (uBoat = x, z, heading slope, speed)
 vec2 b=vWP.xz-uBoat.xy;float back=b.y,side=b.x-b.y*uBoat.z;float wk=0.;
 if(back>-1.2&&back<34.){float hw=.35+max(back,0.)*.21;float arm=exp(-pow((abs(side)-hw)*(3.4/(1.+max(back,0.)*.05)),2.));float mid=exp(-pow(side/(.4+max(back,0.)*.03),2.))*.4*exp(-max(back,0.)*.12);
  wk=(arm+mid)*exp(-max(back,0.)*.085)*smoothstep(-1.2,.6,back)*uBoat.w;N=normalize(N+vec3(sign(side)*arm*.22*uBoat.w*exp(-back*.05),0.,0.));}
 float nv=max(dot(N,V),.02);float F=.02+.98*pow(1.-nv,5.);
 vec2 ruv=vR.xy/vR.w+N.xz*vec2(.16,.22)*mix(1.,.35,smoothstep(20.,200.,D));
 vec3 R=texture2D(uRefl,clamp(ruv,.002,.998)).rgb;
 vec3 L=uSunDir;float sh=shade(vWP,gl_FragCoord.xy);
 // subsurface: sun through the thin top of a wave, seen from the shaded side
 float crest=smoothstep(-.1,.9,w.x/max(uWave,.3)+nn.x*.25);
 float thr=pow(clamp(dot(V,-normalize(L+N*.45)),0.,1.),3.)*crest;
 vec3 body=uDeep+uScat*(.16+.5*crest*clamp(dot(N,L)*.5+.5,0.,1.))*(.25+uSunCol*.14*(.35+.65*sh))+uScat*uSunCol*thr*.85*sh;
 // lamplight in and on the water
 vec3 warm=vec3(1.,.5,.17);vec3 fl=uFlame-vWP;float fd=dot(fl,fl);
 body+=(uScat*.55+.09)*warm*uFlameI*2.6/(1.+fd*.36);
 vec3 sp=vec3(0.);{vec3 l=normalize(fl),h=normalize(l+V);sp+=warm*ggx(max(dot(N,h),0.),.3)*uFlameI*1.7/(1.+fd*.12);}
 for(int i=0;i<10;i++){vec3 q=uLan[i].xyz-vWP;float k=dot(q,q);if(uLan[i].w>0.&&k<260.){body+=(uScat*.5+.07)*warm*uLan[i].w*4./(1.+k*.5);vec3 h=normalize(normalize(q)+V);sp+=warm*ggx(max(dot(N,h),0.),.26)*uLan[i].w*1.2/(1.+k*.2);}}
 vec3 H=normalize(L+V);float ro=uRough+.12*smoothstep(10.,160.,D);
 vec3 S=uSunCol*ggx(max(dot(N,H),0.),ro+.1)*(.04+.96*pow(1.-max(dot(H,V),0.),5.))*max(dot(N,L)+.15,0.)*.8*sh;
 vec3 c=mix(body,R,F)+S+sp*(F+.05);
 float fo=n1.a*.6+n2.a*.55;float lace=smoothstep(.42,.78,fo);
 float foam=smoothstep(.45,1.05,w.x*.9/max(uWave,.6)*step(.5,uWave)+fo*.35-.05)*uFoam*lace+wk*smoothstep(.5,.95,fo+wk*.12)*.8;
 for(int i=0;i<10;i++){float q=length(vWP.xz-uObs[i].xy)-uObs[i].z;foam+=smoothstep(1.3,0.,q+sin(uTime*1.4+q*3.)*.25)*lace*.8;}
 c=mix(c,(uFogCol*.55+uSunCol*.1*max(L.y+.25,.1)+warm*uFlameI*.9/(1.+fd*.3)+uFlash*.3)*1.1,clamp(foam,0.,.85));
 gl_FragColor=vec4(fogged(c,vWP),1.);}`}));
    this.mesh.frustumCulled=false;
    this.rt=new THREE.WebGLRenderTarget(256,256,{type:THREE.HalfFloatType});this.vc=new THREE.PerspectiveCamera();
  }
  reflect(r,scene,cam,hide){ // render the world mirrored in y=0
    const v=this.vc,n=new THREE.Vector3(0,1,0),pos=cam.getWorldPosition(new THREE.Vector3());if(pos.y<.05)return;
    const look=new THREE.Vector3(0,0,-1).applyQuaternion(cam.quaternion).add(pos),up=new THREE.Vector3(0,1,0).applyQuaternion(cam.quaternion);
    v.position.set(pos.x,-pos.y,pos.z);v.up.copy(up.reflect(n));v.lookAt(look.x,-look.y,look.z);v.near=cam.near;v.far=cam.far;v.updateMatrixWorld();v.projectionMatrix.copy(cam.projectionMatrix);
    const m=this.u.uTM.value;m.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(v.projectionMatrix).multiply(v.matrixWorldInverse);
    // oblique near plane so nothing below the surface leaks in
    const pl=new THREE.Plane(n,.12).applyMatrix4(v.matrixWorldInverse),c=new THREE.Vector4(pl.normal.x,pl.normal.y,pl.normal.z,pl.constant),e=v.projectionMatrix.elements,q=new THREE.Vector4((Math.sign(c.x)+e[8])/e[0],(Math.sign(c.y)+e[9])/e[5],-1,(1+e[10])/e[14]);
    c.multiplyScalar(2/c.dot(q));e[2]=c.x;e[6]=c.y;e[10]=c.z+1;e[14]=c.w;v.projectionMatrixInverse.copy(v.projectionMatrix).invert();
    const vis=hide.map(o=>o.visible);hide.forEach(o=>o.visible=false);
    r.setRenderTarget(this.rt);r.clear();r.render(scene,v);r.setRenderTarget(null);hide.forEach((o,i)=>o.visible=vis[i]);
    this.u.uRefl.value=this.rt.texture}
}
