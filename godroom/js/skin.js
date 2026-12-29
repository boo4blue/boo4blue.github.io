// What surfaces look like: skin with real layers under it, cloth, the inside of a cut limb. Damage comes from two pictures wrapped
// round the whole body (made in wounds.js): D1 = depth, blood, bruise, burn. D2 = scab, scar, frost, how old the bruise is.
import * as THREE from 'three';
import { cuttable } from './cut.js';
import { noiseTex } from './math.js';

export const BLOOD_ON = { value: new THREE.Color(.50, .015, .02) };   // the colour of wet blood, shared by everyone
export const bodyUniforms = () => ({
  D1: { value: null }, D2: { value: null }, uN: { value: noiseTex() }, uS: { value: .36 }, uHead: { value: new THREE.Vector3() }, uSkin: { value: new THREE.Color('#5f7fe8') }, uHairC: { value: new THREE.Color('#222') },
  uBl: BLOOD_ON, uPale: { value: 0 }, uDead: { value: 0 }, uOld: { value: 0 }, uSweat: { value: 0 }, uFlush: { value: 0 }, uFreck: { value: 0 },
  // what each of the 10 body areas has turned into: colour + how much, second colour + pattern, height/rough/metal/glow, scale/seed/shine/spare
  uMA: { value: [...Array(10)].map(() => new THREE.Vector4(1, 1, 1, 0)) }, uMB: { value: [...Array(10)].map(() => new THREE.Vector4(0, 0, 0, 0)) }, uMC: { value: [...Array(10)].map(() => new THREE.Vector4(0, .5, 0, 0)) }, uMD: { value: [...Array(10)].map(() => new THREE.Vector4(1, 0, 0, 0)) },
  uEye: { value: new THREE.Vector4(.335, .02, 1, 1) }, uM0: { value: new THREE.Vector4(.2, .014, .014, -.056) }, uM1: { value: new THREE.Vector4(-.067, 0, 0, 0) },
  uStub: { value: new THREE.Vector4(0, 0, 0, 0) },     // stubble: scalp, beard, mustache, sideburns
});

const NOISE = `uniform sampler2D uN;
vec4 tri(vec3 p,vec3 n){vec3 a=abs(n);a/=a.x+a.y+a.z+1e-4;return texture2D(uN,p.xy)*a.z+texture2D(uN,p.zy)*a.x+texture2D(uN,p.xz)*a.y;}`;
const BUMP = `{vec3 dx=dFdx(vViewPosition),dy=dFdy(vViewPosition);float hx=dFdx(kh),hy=dFdy(kh);float lim=.9*length(dx);hx=clamp(hx,-lim,lim);lim=.9*length(dy);hy=clamp(hy,-lim,lim);vec3 r1=cross(dy,normal),r2=cross(normal,dx);float dt=dot(dx,r1);normal=normalize(abs(dt)*normal-sign(dt)*(hx*r1+hy*r2));}`;
// skin, fat, muscle, bone: d is how deep the wound goes here, 0 to 1
export const FLESH = `vec3 flesh(float d,vec4 a,vec4 b,vec3 p,out float ro){
 vec3 derm=mix(vec3(.62,.20,.20),vec3(.74,.34,.32),b.g),fat=mix(vec3(.83,.60,.30),vec3(.90,.72,.44),smoothstep(.2,.7,b.a)),mus=mix(vec3(.30,.018,.022),vec3(.58,.075,.07),smoothstep(.25,.75,b.r*.5+b.g*.5)),bone=mix(vec3(.80,.74,.62),vec3(.90,.86,.76),b.g);
 mus=mix(mus,vec3(.75,.42,.38),smoothstep(.60,.72,a.g)*.35);
 vec3 c=mix(derm,fat,smoothstep(.22,.30,d));c=mix(c,mus,smoothstep(.40,.50,d));c=mix(c,bone,smoothstep(.86,.92,d));c=mix(c,vec3(.26,.010,.016),smoothstep(.52,.66,a.r)*.55*(1.-smoothstep(.86,.92,d)*.6));ro=mix(.30,.20,smoothstep(.3,.5,d));return c;}`;
const HEADMASK = `float hairline(float az){return az<62.?46.:az<100.?mix(46.,6.,smoothstep(62.,92.,az)):mix(6.,-32.,smoothstep(100.,150.,az));}
vec4 regions(vec3 h){float l=length(h),el=degrees(asin(clamp(h.y/l,-1.,1.))),az=degrees(atan(abs(h.x),h.z)),x=abs(h.x);vec4 r;
 r.x=smoothstep(-5.,5.,el-hairline(az));float top=az<24.?-45.:az<60.?mix(-42.,-27.,(az-24.)/36.):mix(-27.,-14.,clamp((az-60.)/40.,0.,1.));
 r.y=smoothstep(4.,-3.,el-top)*smoothstep(-74.,-66.,el)*smoothstep(112.,98.,az);r.z=smoothstep(.27,.22,x)*smoothstep(-.425,-.405,h.y)*smoothstep(-.275,-.30,h.y)*step(0.,h.z);
 r.w=smoothstep(64.,70.,az)*smoothstep(98.,92.,az)*smoothstep(-18.,-14.,el)*(1.-r.x);return r;}`;

function dress(m, U, key, { vert = '', head = '', color, rough = 'kr' }) {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vRest;varying vec3 vRN;varying vec2 vAt;uniform float uS;uniform vec3 uHead;uniform sampler2D D1;uniform vec4 uM0,uM1;`).replace('#include <begin_vertex>', `#include <begin_vertex>\nvRest=position;vRN=normal;vAt=uv;${vert}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vRest;varying vec3 vRN;varying vec2 vAt;uniform vec3 uBl;uniform float uS,uPale,uDead,uOld,uSweat,uFlush,uFreck;uniform vec3 uHead,uSkin,uHairC;uniform vec4 uEye,uM0,uM1,uStub;uniform vec4 uMA[10],uMB[10],uMC[10],uMD[10];uniform sampler2D D1,D2;${NOISE}${FLESH}${head}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\nfloat kh=0.,kr=.6,km=0.,evoC=0.;vec3 kc=diffuseColor.rgb,ke=vec3(0.);{${color}}diffuseColor.rgb=kc;`).replace('#include <roughnessmap_fragment>', `float roughnessFactor=clamp(${rough},.06,1.);`)
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=clamp(km,0.,1.);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${BUMP}`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance+=ke;`);
  }; m.customProgramCacheKey = () => key; return cuttable(m);
}

const SKIN = isHead => `
 vec3 rp=vRest/uS,rn=normalize(vRN);vec4 a=tri(rp*.42,rn),b=tri(rp*1.9,rn),d1=texture2D(D1,vAt),d2=texture2D(D2,vAt);
 ${isHead ? `vec3 h=(vRest-uHead)/uS;
 {vec2 e=vec2((abs(h.x)-uEye.x)/(.212*uEye.z),(h.y-uEye.y)/(.272*uEye.z));if(h.z>0.&&dot(e,e)<1.)discard;}
 float lip=0.;if(h.z>0.){float x=h.x,y=h.y+.47,w=uM0.x,t=x/w,at=abs(t),c=(x<0.?uM0.y:uM0.z)*t*t,p=1.-pow(min(at,1.),mix(2.2,2.7,uM1.y)),up=c+uM0.w*p,lo=c+uM1.x*p;if(at<1.&&y<up&&y>lo)discard;
  float e=smoothstep(1.12,.72,at),ul=smoothstep(.040,.012,y-up)*step(up-.004,y),ll=smoothstep(.052,.016,lo-y)*step(y,lo+.004);lip=max(ul,ll)*e;kh+=uS*.010*(smoothstep(.0,.012,y-up)*smoothstep(.040,.018,y-up)*step(up,y)+smoothstep(.0,.014,lo-y)*smoothstep(.052,.022,lo-y)*step(y,lo))*e;kh-=uS*.012*exp(-pow((at-1.04)/.07,2.))*exp(-pow((y-c)/.03,2.));}
 vec4 rg=regions(h);float stub=dot(max(vec4(0.),uStub)*rg,vec4(1.));` : 'float lip=0.,stub=0.;'}
 vec3 sk=uSkin*(.92+.20*(a.g-.5)+.10*(b.g-.5));
 ${isHead ? `float ch=exp(-(pow((abs(h.x)-.56)/.20,2.)+pow((h.y+.24)/.16,2.)))+.9*exp(-(pow(h.x/.13,2.)+pow((h.y+.17)/.11,2.)))*step(0.,h.z)+.7*smoothstep(.84,.95,abs(h.x));sk=mix(sk,sk*vec3(1.30,.74,.98),clamp(ch,0.,1.)*(.34+.5*uFlush));sk*=1.-.13*exp(-(pow((abs(h.x)-uEye.x)/.27,2.)+pow((h.y-uEye.y)/.34,2.)));
 float fr=smoothstep(.60,.70,b.r)*smoothstep(.45,.25,b.a)*exp(-(pow((abs(h.x)-.45)/.30,2.)+pow((h.y+.18)/.14,2.)));sk=mix(sk,sk*vec3(.70,.60,.72),fr*uFreck);
 sk=mix(sk,sk*vec3(1.05,.66,.76),lip*.55);` : `sk=mix(sk,sk*vec3(1.22,.80,.98),smoothstep(.55,.75,a.r)*.18+uFlush*.18);`}
 kr=mix(.54,.30,uSweat);kh+=uS*(.0018*(b.b-.5)+.0030*(a.b-.5));
 // age: loose creased skin and spots
 kh-=uS*uOld*(.014*smoothstep(.16,.0,b.a)+.022*smoothstep(.10,.0,a.a)*smoothstep(.35,.6,a.g));sk=mix(sk,sk*vec3(.78,.70,.72),uOld*smoothstep(.62,.70,a.g)*.6);
 // what evolution has turned the skin into here
 float cel2=b.a;{int ri=vAt.y<.5?(vAt.x<.5?0:1):(vAt.y<.86?2:6)+int(clamp(vAt.x*4.,0.,3.));vec4 A=uMA[ri],B=uMB[ri],C=uMC[ri],D=uMD[ri];if(A.a>.001){
  vec3 q=rp*D.x+D.y;vec4 e1=tri(q*.62,rn),e2=tri(q*2.1,rn);float edge=smoothstep(.02,.16,e1.a),fine=e2.g,pt=B.a,hi,k;
  float cov=smoothstep(1.02-A.a,1.18-A.a,e1.r*.55+tri(q*.21,rn).g*.45+.10*(e2.g-.5)+.12);
  if(pt<.5){hi=edge;k=edge;}                                                             // plates
  else if(pt<1.5){vec2 u=vec2(atan(rp.x,rp.z)*9.+rp.x*6.,rp.y*17.)*D.x*.7;u.x+=.5*mod(floor(u.y),2.);vec2 f=fract(u)-vec2(.5,.35);float r=length(f*vec2(1.,1.25));hi=smoothstep(.62,.20,r)*(.6+.6*fract(u.y));k=smoothstep(.60,.44,r);} // scales
  else if(pt<2.5){float g=texture2D(uN,vec2((rp.x+rp.z*.8)*D.x*2.4+e1.g*.25,rp.y*D.x*.36)).g;hi=smoothstep(.25,.75,g);k=hi;}                                          // bark, fibres
  else if(pt<3.5){vec4 e3=tri(q*.33,rn);float fz=floor(e3.r*9.)/9.;hi=.3+.7*smoothstep(.0,.3,e3.a)+.5*fract(fz*7.3);k=.35+.65*fract(fz*5.7+floor(e3.g*7.)*.31);}                 // facets
  else if(pt<4.5){hi=.5+.10*e2.r;k=.75+.25*fine;}                                                 // smooth
  else if(pt<5.5){hi=.4+.6*smoothstep(.3,.7,e1.g);k=e1.g;}                                        // wet lumps
  else{hi=smoothstep(.75,.15,1.-e2.a)*.4+.8*smoothstep(.35,.8,e1.b);k=e2.a;}                        // coral bumps
  vec3 mc=mix(B.rgb,A.rgb,k)*(.82+.36*fine);sk=mix(sk,mc,cov);kh+=uS*C.x*.05*hi*cov;kr=mix(kr,clamp(C.y+.16*(fine-.5),.05,1.),cov);km=C.z*cov;ke+=A.rgb*C.w*cov*(pt<.5||pt>2.5&&pt<3.5?smoothstep(.12,.0,e1.a)*2.2+.10:.35*k);evoC=cov;}}
 // blood loss, death
 float lum=dot(sk,vec3(.33));sk=mix(sk,mix(vec3(lum),sk,.45)*1.12+.05,uPale*.75);sk=mix(sk,mix(vec3(lum),sk,.35)*vec3(.78,.84,.90),uDead*.8);
 ${isHead ? `sk=mix(sk,uHairC*.55+sk*.12,clamp(stub*(.55+.5*smoothstep(.35,.65,b.b)),0.,.86));kh+=uS*.004*stub*b.b;` : ''}
 kc=sk;float nz=(b.g-.5)*.20+(a.b-.5)*.10,dp=d1.r+nz*smoothstep(.03,.25,d1.r);
 // frost
 if(d2.b>.01){float f=d2.b+nz*.8;kc=mix(kc,mix(vec3(.80,.88,.98),vec3(.93,.97,1.),b.b),smoothstep(.10,.55,f)*.85);kc=mix(kc,vec3(.10,.07,.11),smoothstep(.86,.98,f));kr=mix(kr,.24,smoothstep(.2,.6,f));kh+=uS*.010*smoothstep(.3,.7,f)*smoothstep(.05,.3,cel2);}
 // bruise: red, purple, blue-black, green, yellow
 if(d1.b>.01){float q=d2.a,v=clamp(d1.b*1.25+nz*.7*d1.b,0.,1.);vec3 bc=mix(vec3(.55,.08,.16),vec3(.17,.04,.22),smoothstep(.0,.14,q));bc=mix(bc,vec3(.10,.07,.20),smoothstep(.14,.34,q));bc=mix(bc,vec3(.22,.34,.12),smoothstep(.40,.62,q));bc=mix(bc,vec3(.66,.58,.20),smoothstep(.64,.86,q));kc=mix(kc,bc,smoothstep(.02,.75,v)*.86);}
 // burn: red, blistered, charred
 if(d1.a>.01){float f=d1.a+nz*1.1*smoothstep(.0,.2,d1.a);kc=mix(kc,mix(kc,vec3(.78,.16,.12),.72),smoothstep(.05,.25,f));float bl=smoothstep(.34,.46,f)*(1.-smoothstep(.60,.72,f));kh+=uS*.030*bl*smoothstep(.10,.45,cel2);kc=mix(kc,vec3(.86,.55,.42),bl*smoothstep(.1,.4,cel2)*.7);kr=mix(kr,.16,bl);float cf=smoothstep(.62,.80,f);kc=mix(kc,mix(vec3(.035,.026,.024),vec3(.12,.09,.08),b.g),cf);float crk=smoothstep(.11,.03,cel2)*cf;kc=mix(kc,vec3(.52,.05,.03),crk);kh-=uS*.020*crk;kr=mix(kr,.92,cf);}
 // scar: smooth and shiny, a little raised
 if(d2.g>.01){float f=smoothstep(.08,.5,d2.g+nz*.4);kc=mix(kc,mix(sk,vec3(.86,.62,.66),.52)*1.06,f*.85);kh+=uS*.012*d2.g;kr=mix(kr,.32,f);}
 // open wound
 float open=smoothstep(.12,.17,dp);if(open>0.){float ro;vec3 fl=flesh(clamp(dp,0.,1.),a,b,rp,ro);kc=mix(kc,vec3(.60,.10,.12),smoothstep(.05,.12,dp));kc=mix(kc,fl,open);kr=mix(kr,ro,open);kh-=uS*.060*clamp(dp,0.,1.);kh+=uS*.008*b.g*open;}
 // scab
 if(d2.r>.01){float f=smoothstep(.18,.42,d2.r+nz);kc=mix(kc,mix(vec3(.13,.030,.022),vec3(.30,.085,.05),b.g),f*.95);kh+=uS*.020*f*(.5+b.b);kr=mix(kr,.80,f);}
 // blood lying on top
 if(d1.g>.01){float f=smoothstep(.30,.44,d1.g+nz*1.3);kc=mix(kc,uBl*mix(.68,1.,b.g),f*.93);kr=mix(kr,.14,f);kh+=uS*.006*f;}
 ke+=kc*vec3(.10,.10,.12);`;
const VERT = `{vec4 q=texture2D(D1,uv);transformed+=objectNormal*uS*(.030*q.b*(1.-smoothstep(.1,.3,q.r))-.075*smoothstep(.15,1.,q.r));}`;
const VERTHEAD = `{vec3 h=(position-uHead)/uS;float f=smoothstep(-.47,-.66,h.y)*smoothstep(-.15,.45,h.z);transformed.y-=uS*uM1.z*f;transformed.z-=uS*uM1.z*.25*f;}`;
export const skinMat = (U, head) => dress(new THREE.MeshPhysicalMaterial({ roughness: .55, sheen: .35, sheenRoughness: .5, sheenColor: new THREE.Color('#ffd9d0') }), U, head ? 'skinH' : 'skin', { vert: VERT + (head ? VERTHEAD : ''), head: head ? HEADMASK : '', color: SKIN(head) });
export const under = (U, color) => dress(new THREE.MeshStandardMaterial({ color, side: THREE.DoubleSide }), U, 'under', { color: 'vec3 rp=vRest/uS;vec4 b=tri(rp*4.,normalize(vRN));kr=.9;kc*=.85+.3*b.b;vec4 d=texture2D(D1,vAt);kc=mix(kc,vec3(.22,.008,.012),smoothstep(.25,.5,d.g+(b.g-.5)*.3)*.9);kc=mix(kc,vec3(.03),smoothstep(.4,.7,d.a));' });

// cloth: tears where the wound under it is deep, soaks up blood, scorches
export const clothMat = (U, color, o = {}) => dress(new THREE.MeshStandardMaterial({ color, side: THREE.DoubleSide, roughness: .9 }), U, 'cloth' + (o.leather ? 'L' : o.denim ? 'D' : ''), { color: `
 vec3 rp=vRest/uS,rn=normalize(vRN);vec4 a=tri(rp*.45,rn),b=tri(rp*2.2,rn);vec4 d=texture2D(D1,vAt);float e=.010;vec4 s=(d+texture2D(D1,vAt+vec2(e,0.))+texture2D(D1,vAt-vec2(e,0.))+texture2D(D1,vAt+vec2(0.,e))+texture2D(D1,vAt-vec2(0.,e)))/5.;
 float nz=(b.g-.5)*.22+(a.b-.5)*.14;if(d.r+nz>.19||d.a+nz*1.4>.60)discard;float ed=max(smoothstep(.07,.17,d.r+nz),smoothstep(.36,.56,d.a+nz*1.4));
 ${o.leather ? `kc*=.80+.4*a.g;kh+=uS*.006*smoothstep(0.,.3,b.a);kr=.46+.2*b.g;` : o.denim ? `float w=sin((rp.x+rp.y*1.0+rp.z)*330.)*smoothstep(1.6,.5,fwidth((rp.x+rp.y+rp.z)*330.));kc*=.80+.22*a.g+.10*w+.18*(b.b-.5);kh+=uS*.0025*w;kr=.88;` : `float w=sin((rp.x+rp.z)*300.)*sin(rp.y*300.)*smoothstep(1.4,.5,fwidth(rp.y*300.)+fwidth((rp.x+rp.z)*300.)*.6);kc*=.86+.22*a.g+.08*w;kh+=uS*.0030*w;kr=.92;`}
 kc=mix(kc,kc*1.25+.05,ed*.4);kc=mix(kc,vec3(.028,.022,.02),smoothstep(.12,.42,s.a+nz));float bl=smoothstep(.16,.40,s.g+nz*.9);kc=mix(kc,uBl*mix(.40,.60,b.g),bl*.92);kr=mix(kr,.42,bl);ke+=kc*.07;` });

// the end of a cut limb: x of the uv runs from the middle out, y says where the bone stops
export const meatMat = U => dress(new THREE.MeshPhysicalMaterial({ roughness: .25, clearcoat: .7, clearcoatRoughness: .2, side: THREE.DoubleSide }), U, 'meat', { color: `
 vec3 rp=vRest/uS;vec4 a=tri(rp*.9,normalize(vRN)),b=tri(rp*3.4,normalize(vRN));float r=vAt.x,bn=vAt.y,ro;float d=r<bn?(r<bn*.55?.60:.97):r>.965?.02:r>.90?.33:.62;kc=flesh(d,a,b,rp,ro);if(r>.965)kc=uSkin*.8;if(r<bn*.55)kc=mix(vec3(.42,.06,.05),vec3(.62,.22,.12),b.g);kr=ro;kh+=uS*.02*b.g*step(bn,r);kc=mix(kc,vec3(.28,.008,.012),smoothstep(.5,.65,a.r)*.7);ke+=kc*.08;` });
// the face of a cut through the body: x of the uv says which kind of flesh, y how deep in the dark it is. above 1 is brain
export const openMat = U => dress(new THREE.MeshPhysicalMaterial({ roughness: .22, clearcoat: .8, clearcoatRoughness: .15, side: THREE.DoubleSide }), U, 'open', { color: `
 vec3 rp=vRest/uS;vec4 a=tri(rp*.9,normalize(vRN)),b=tri(rp*3.4,normalize(vRN));float d=vAt.x,ro;if(d>1.1){vec3 q=rp*1.0;vec4 f=tri(q*vec3(1.7,1.7,1.7)+a.r*.25,normalize(vRN));float g=smoothstep(.10,.34,f.a);kc=mix(vec3(.42,.06,.07),mix(vec3(.80,.47,.44),vec3(.90,.66,.60),f.g),g);kh+=uS*.05*g;kr=.22;}else{kc=flesh(d,a,b,rp,ro);if(d<.05)kc=uSkin*.8;kr=ro;kh+=uS*.02*b.g*step(.2,d);}kc=mix(kc,vec3(.28,.008,.012),smoothstep(.5,.65,a.r)*.7);kc*=1.-vAt.y*.9;ke+=kc*.08;` });
