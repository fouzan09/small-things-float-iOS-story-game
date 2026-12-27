// A procedural HDR sky: baked to a 2048x1024 half-float equirect (a generated HDRI), which then lights the whole scene.
import * as THREE from 'three';
import {U,GL_NOISE,GL_FOG} from './common.js';
export class Sky{
  constructor(renderer){this.r=renderer;this.pm=new THREE.PMREMGenerator(renderer);
    this.rt=new THREE.WebGLRenderTarget(2048,1024,{type:THREE.HalfFloatType,depthBuffer:false});
    const t=this.rt.texture;t.wrapS=THREE.RepeatWrapping;t.mapping=THREE.EquirectangularReflectionMapping;t.minFilter=t.magFilter=THREE.LinearFilter;
    this.u={uZen:{value:new THREE.Color()},uHor:{value:new THREE.Color()},uLow:{value:new THREE.Color()},uHalo:{value:new THREE.Color()},uCloudLit:{value:new THREE.Color()},uCloudDark:{value:new THREE.Color()},uCover:{value:.5},uSeed:{value:0},uSunDir:U.uSunDir};
    this.bakeMat=new THREE.ShaderMaterial({uniforms:this.u,depthTest:false,depthWrite:false,vertexShader:'varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`varying vec2 vU;uniform vec3 uZen,uHor,uLow,uHalo,uCloudLit,uCloudDark,uSunDir;uniform float uCover,uSeed;${GL_NOISE}
float dens(vec3 q){vec3 w=vec3(fbm3(q*.7+uSeed),fbm3(q*.7+9.+uSeed),0.)-.5;return smoothstep(1.-uCover,1.-uCover+.34,fbm3(q+w*1.7+uSeed));}
void main(){float a=(vU.x-.5)*6.2831853,b=(vU.y-.5)*3.14159265;vec3 d=vec3(cos(a)*cos(b),sin(b),sin(a)*cos(b));
 float h=max(d.y,0.),mu=max(dot(d,uSunDir),0.);
 vec3 c=mix(uHor,uZen,1.-pow(1.-h,3.2));
 c=mix(c,uLow,smoothstep(.0,-.25,d.y));
 c+=uHalo*(pow(mu,6.)*.18+pow(mu,40.)*.5+pow(mu,420.)*2.2);
 if(d.y>.005){vec3 q=vec3(d.xz/(d.y+.16)*.95,uSeed);float k=dens(q);
  vec3 sd=vec3(normalize(uSunDir.xz+1e-4)*.16,0.);float sh=clamp(dens(q+sd)*.7+dens(q+sd*2.2)*.5,0.,1.);
  vec3 cc=mix(uCloudLit,uCloudDark,sh*.85);cc+=uHalo*pow(mu,9.)*(1.-sh)*.75; // silver lining
  c=mix(c,cc,k*smoothstep(.005,.16,d.y)*.93);}
 gl_FragColor=vec4(max(c,0.),1.);}`});
    this.scene=new THREE.Scene();const q=new THREE.Mesh(new THREE.PlaneGeometry(2,2),this.bakeMat);q.frustumCulled=false;this.scene.add(q);this.cam=new THREE.Camera();
    this.lu={uMap:{value:t},uStars:{value:0},uAurora:{value:0},uDisc:{value:new THREE.Color()},uDiscR:{value:.9994},uGain:{value:1},...U};
    this.mesh=new THREE.Mesh(new THREE.SphereGeometry(900,48,32),new THREE.ShaderMaterial({uniforms:this.lu,side:THREE.BackSide,depthWrite:false,
     vertexShader:'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
     fragmentShader:`varying vec3 vD;uniform sampler2D uMap;uniform float uTime,uStars,uAurora,uDiscR,uGain;uniform vec3 uDisc;${GL_FOG}${GL_NOISE}
void main(){vec3 d=normalize(vD);vec2 e=vec2(atan(d.z,d.x)*.15915494+.5+sin(uTime*.013)*.0025,asin(clamp(d.y,-1.,1.))*.31830989+.5);
 vec3 c=textureLod(uMap,e,0.).rgb*uGain;float lum=dot(c,vec3(.3,.5,.2)),up=smoothstep(-.02,.12,d.y);
 if(uStars>0.){
  vec3 mw=normalize(vec3(.55,.35,.76));float band=exp(-pow(dot(d,mw)*4.2,2.));float dust=fbm3(d*5.+3.);
  c+=uStars*up*band*mix(vec3(.10,.13,.26),vec3(.32,.22,.28),dust)*smoothstep(.3,.75,dust)*.42;
  for(int i=0;i<2;i++){float sc=i==0?95.:190.;vec3 q=d*sc,id=floor(q),f=fract(q)-.5;float r=hash3(id+float(i)*17.);
   if(r>.972-band*.03){vec3 o=vec3(hash3(id+1.),hash3(id+2.),hash3(id+3.))-.5;float s=length(f-o*.55);
    float tw=.65+.35*sin(uTime*(1.+r*4.)+r*900.);c+=uStars*up*tw*smoothstep(.13,.0,s)*mix(vec3(1.,.72,.5),vec3(.62,.8,1.4),hash3(id+5.))*(i==0?3.4:1.3)*exp(-lum*3.);}}}
 if(uAurora>0.&&d.y>.02){vec3 a=vec3(0.);for(int i=0;i<14;i++){float h=.7+float(i)*.1;vec2 p=d.xz*(h/(d.y+.12));
   float w=vnoise(p*.55+vec2(uTime*.03,0.))*2.6;float ln=abs(sin(p.x*.62+w+p.y*.23+uTime*.05));float k=pow(1.-ln,9.);
   float ray=.45+.55*vnoise(vec2(p.x*5.+w*3.,p.y*1.2+uTime*.25));
   a+=k*ray*mix(vec3(.06,1.,.48),vec3(.62,.16,1.),float(i)/13.)*exp(-float(i)*.13);}
  c+=a*uAurora*.32*smoothstep(.02,.24,d.y);}
 float m=dot(d,uSunDir);c+=uDisc*smoothstep(uDiscR,uDiscR+.00012,m)*(.86+.14*vnoise3(d*60.));
 c+=uFlash*vec3(.5,.6,.9)*(.25+textureLod(uMap,e,0.).b*3.)*(.4+.6*vnoise(d.xz*3.+floor(uTime*3.)));
 c=mix(c,fogTint(d),exp(-max(d.y,0.)*26.)*.75*clamp(uFogD*130.,0.,1.));
 gl_FragColor=vec4(c,1.);}`}));this.mesh.frustumCulled=false;this.mesh.renderOrder=-10;
  }
  bake(p,scene){const u=this.u;u.uZen.value.setRGB(...p.zen);u.uHor.value.setRGB(...p.hor);u.uLow.value.setRGB(...p.low);u.uHalo.value.setRGB(...p.halo);u.uCloudLit.value.setRGB(...p.cl);u.uCloudDark.value.setRGB(...p.cd);u.uCover.value=p.cover;u.uSeed.value=p.seed||0;
    this.lu.uStars.value=p.stars||0;this.lu.uAurora.value=p.aurora||0;this.lu.uDisc.value.setRGB(...(p.disc||[0,0,0]));this.lu.uDiscR.value=p.discR||.9994;
    this.r.setRenderTarget(this.rt);this.r.render(this.scene,this.cam);this.r.setRenderTarget(null);
    const old=this.env;this.env=this.pm.fromEquirectangular(this.rt.texture);scene.environment=this.env.texture;scene.environmentIntensity=p.env||1;if(old)old.dispose()}
}
