// Bouwstenen: modellen uit modellen.js, en de warme belichting van het spel (KernlusWarm.shader) voor de browser.
// Alle maten zijn die van het spel: x = links/rechts, y = hoogte, z = diepte (naar de stelling toe). V() zet ze om naar three.js.
import * as T from './three.min.js';
import { kop, data } from './modellen.js';

export const V = (x, y, z) => new T.Vector3(x, y, -z);
export const rad = Math.PI / 180;
export const telefoon = matchMedia('(max-width:760px), (pointer:coarse)').matches;

const buf = Uint8Array.from(atob(data), c => c.charCodeAt(0)).buffer;

// ---------- licht: een set waarden die alle materialen delen ----------
export const licht = {
  uZonR: { value: new T.Vector3() }, uZon: { value: new T.Vector3() }, uLucht: { value: new T.Vector3() }, uMidden: { value: new T.Vector3() }, uGrond: { value: new T.Vector3() },
  uRaam: { value: new T.Vector3() }, uLamp: { value: new T.Vector3() }, uWaas: { value: new T.Vector3() }, uRuit: { value: new T.Vector3() },
  uKamer: { value: new T.Vector2(3.9, 4) }, uScan: { value: new T.Vector4() }, uAvond: { value: 0 }, uBelicht: { value: 1.2 }, uMaat: { value: new T.Vector2(1, 1) },
};
const v3 = (...a) => new T.Vector3(...a);
const DAG = { zon: v3(4.2, 2.85, 1.55), lucht: v3(.37, .33, .30), midden: v3(.33, .28, .25), grond: v3(.27, .19, .135), raam: v3(.62, .50, .36), lamp: v3(.50, .28, .11), waas: v3(.055, .036, .018), ruit: v3(1.5, 1.2, .8), hoek: [20, 68] };
const NAMIDDAG = { zon: v3(4.4, 1.9, .62), lucht: v3(.27, .22, .23), midden: v3(.26, .19, .17), grond: v3(.2, .13, .1), raam: v3(.62, .34, .18), lamp: v3(.8, .45, .17), waas: v3(.06, .028, .01), ruit: v3(1.6, .8, .34), hoek: [14, 74] };
const NACHT = { zon: v3(.10, .16, .26), lucht: v3(.075, .10, .15), midden: v3(.07, .085, .12), grond: v3(.05, .055, .07), raam: v3(.05, .09, .15), lamp: v3(1.25, .74, .32), waas: v3(.002, .004, .007), ruit: v3(.05, .10, .19), hoek: [26, 62] };
// 0 = ochtend, 1 = einde van de middag, 2 = nacht
export function zetTijd(t) {
  const a = t < 1 ? DAG : NAMIDDAG, b = t < 1 ? NAMIDDAG : NACHT, f = t < 1 ? t : t - 1;
  for (const [u, k] of [['uZon', 'zon'], ['uLucht', 'lucht'], ['uMidden', 'midden'], ['uGrond', 'grond'], ['uRaam', 'raam'], ['uLamp', 'lamp'], ['uWaas', 'waas'], ['uRuit', 'ruit']]) licht[u].value.lerpVectors(a[k], b[k], f);
  const h = (a.hoek[0] + (b.hoek[0] - a.hoek[0]) * f) * rad, y = (a.hoek[1] + (b.hoek[1] - a.hoek[1]) * f) * rad;
  licht.uZonR.value.set(-Math.sin(y) * Math.cos(h), Math.sin(h), -Math.cos(y) * Math.cos(h));
}

const punt = `
attribute vec4 kleur;
varying vec3 vW, vN, vK; varying vec4 vKl; varying vec2 vU; varying float vT;
#include <common>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
void main(){
  #include <skinbase_vertex>
  #include <beginnormal_vertex>
  #include <skinnormal_vertex>
  #include <defaultnormal_vertex>
  #include <begin_vertex>
  vK = transformed;
  #include <skinning_vertex>
  #include <project_vertex>
  #include <worldpos_vertex>
  #include <shadowmap_vertex>
  vec4 w = vec4(transformed, 1.);
  #ifdef USE_INSTANCING
    w = instanceMatrix * w; vK = w.xyz;
  #endif
  w = modelMatrix * w; vW = vec3(w.xy, -w.z); vT = 1.;
  #ifdef USE_INSTANCING
    vT = .74 + .42 * fract(sin(dot(instanceMatrix[3].xyz, vec3(12.99, 78.23, 37.72))) * 4375.5);
  #endif
  vN = inverseTransformDirection(transformedNormal, viewMatrix); vN.z = -vN.z;
  #ifdef PLAAT
    vU = uv; vKl = vec4(1., 1., 1., 0.);
  #else
    vKl = kleur;
  #endif
}`;
const vlak = `
uniform vec3 uZonR, uZon, uLucht, uMidden, uGrond, uRaam, uLamp, uWaas, uRuit; uniform vec2 uKamer; uniform vec4 uScan; uniform float uBelicht, uOp, uDoos, uAvond; uniform vec2 uMaat;
#ifdef PLAAT
uniform sampler2D uPlaat;
#endif
varying vec3 vW, vN, vK; varying vec4 vKl; varying vec2 vU; varying float vT;
#include <common>
#include <packing>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
float hash(vec3 p){ p = fract(p*.3183099+.1); p *= 17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float ruis(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f);
  return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z); }
float strook(float v,float a,float b,float s){ return smoothstep(a-s,a+s,v)*(1.-smoothstep(b-s,b+s,v)); }
// valt er vanaf dit punt zon door een raam in de linkerwand?
float raamZon(vec3 p,float zacht){
  float t=(p.x+3.97)/max(-uZonR.x,.05); if(t<=0.) return 1.;
  vec2 q=p.zy+uZonR.zy*t; float s=zacht+.012*t;
  float spijl=abs(fract((q.x+2.4)/.8+.5)-.5)*.8, sb=smoothstep(.03-s,.03+s,spijl), h=strook(q.y,1.22,2.36,s);
  return clamp(h*(strook(q.x,2.17,2.9,s)+strook(q.x,.2,1.75,s)+strook(q.x,-2.2,-.4,s)),0.,1.)*sb; }
float gloed(vec3 p,vec3 n,vec3 b,float r){ vec3 d=b-p; float a=dot(d,d); return clamp(dot(n,d*inversesqrt(max(a,1e-4)))*.6+.4,0.,1.)/(1.+a*r); }
vec3 kromme(vec3 x){ return ((x*(.2*x+.0696)+.00544)/(x*(.2*x+.29)+.0816))-.066667; }
void main(){
  vec3 p=vW, n=normalize(vN), kijk=p-vec3(cameraPosition.xy,-cameraPosition.z); float ver=length(kijk); vec3 ri=kijk/max(ver,1e-4);
  if(!gl_FrontFacing) n=-n;
  #ifdef PLAAT
    vec3 k=texture2D(uPlaat,vU).rgb;
  #else
    vec3 k=pow(vKl.rgb,vec3(2.2)); float korrel=ruis(vK*2.5)*.65+ruis(vK*13.)*.35; k*=1.+(korrel-.5)*.14;
  #endif
  k=mix(k,vec3(1.),uOp);
  float code=vKl.a, glans=code>.4&&code<.7?.55:code>.85&&code<.92?.9:0.;
  float schaduw=getShadowMask();
  vec3 uit;
  if(p.x<20.){
    vec3 zon=uZon*clamp(dot(n,uZonR)*.85+.15,0.,1.)*schaduw*raamZon(p,.015);
    zon*=mix(1.,smoothstep(.12,.36,vK.y),uDoos);
    vec3 r=mix(uMidden,n.y>0.?uLucht:uGrond,abs(n.y));
    r+=uRaam*(gloed(p,n,vec3(-3.9,2.1,-.4),.16)+.35*gloed(p,n,vec3(uKamer.x,1.55,-.6),.3));
    for(int i=0;i<LAMPEN;i++){ float a=clamp(uKamer.y-float(i),0.,1.); r+=a*uLamp*gloed(p,n,vec3(-2.2+float(i)*2.2,2.45,.3),.9); }
    if(uAvond>0.) r+=uAvond*(vec3(1.5,.8,.32)*gloed(p,n,vec3(-3.58,1.12,-2.42),5.)+vec3(.22,.42,.46)*gloed(p,n,vec3(-3.3,1.12,-2.3),4.));   // bureaulamp en scherm
    // zachte schaduw waar dingen de vloer en de wand raken
    r*=mix(vec3(.62,.5,.45),vec3(1.),smoothstep(0.,.42,p.y)*.6+.4);
    float rand=pow(clamp(1.+dot(n,ri),0.,1.),4.)*.35;
    uit=k*(zon+r*(1.+rand));
    vec3 hw=normalize(uZonR-ri);
    uit+=glans*(pow(clamp(dot(n,hw),0.,1.),48.)*.45*schaduw*uZon.r/4.2+pow(clamp(dot(n,normalize(vec3(.25,.8,-.55)-ri)),0.,1.),24.)*.16)*vec3(1.,.93,.82);
    float ig=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))), waas=0.;
    for(int j=0;j<STAPPEN;j++) waas+=raamZon(vec3(cameraPosition.xy,-cameraPosition.z)+kijk*((float(j)+ig)/float(STAPPEN)),.12);
    uit+=uWaas*(waas/float(STAPPEN)*min(ver,9.)*(.6+pow(clamp(dot(ri,uZonR),0.,1.),3.)));
  } else {
    // de grote hal met de pakketberg: maanlicht van boven, twee warme lampen, twee scanners
    vec3 q=p-vec3(40.,0.,0.);
    vec3 r=mix(vec3(.05,.075,.10),n.y>0.?vec3(.16,.24,.30):vec3(.03,.035,.045),abs(n.y));
    k*=vT; vec3 l=normalize(vec3(-.35,.85,-.45)); r+=vec3(.42,.62,.74)*clamp(dot(n,l)*.8+.2,0.,1.)*schaduw*smoothstep(13.,2.,length(q.xz-vec2(.4,-.5)));
    r+=vec3(1.7,.92,.36)*(gloed(q,n,vec3(-5.2,2.7,-3.6),.32)+gloed(q,n,vec3(5.4,2.7,-3.4),.32));
    uit=k*r;
    for(int i=0;i<2;i++){ float h=i==0?uScan.x:uScan.y; vec3 o=i==0?vec3(-3.6,1.15,-5.2):vec3(3.9,1.15,-5.1);
      vec3 d=q-o; float ho=atan(d.y,length(d.xz)), zij=abs(atan(d.x,d.z)-(i==0?.42:-.46));
      uit+=uScan.z*vec3(3.2,.12,.06)*smoothstep(.007,.0015,abs(ho-h))*smoothstep(.36,.3,zij)*step(.0,dot(n,-normalize(d))+.05); }
    uit=mix(uit,vec3(.006,.014,.018),smoothstep(9.,30.,ver));
  }
  if(code>.97) uit+=k*1.25; else if(code>.93) uit=uRuit;
  uit*=uBelicht;
  vec3 w=vec3(1.)/kromme(vec3(5.3)); uit=kromme(uit*w)*w;                 // zelfde kleurkromme als Unity "Neutral"
  float g=dot(uit,vec3(.2126,.7152,.0722)); uit=max(mix(vec3(g),uit,1.2),0.);
  uit=pow(uit,vec3(1./2.2)); uit=clamp((uit-.5)*1.17+.49,0.,1.);
  vec2 vg=(gl_FragCoord.xy/uMaat-.5)*vec2(1.,.8); uit*=mix(vec3(1.),vec3(.62,.5,.46),smoothstep(.12,.62,dot(vg,vg)*1.9)*.75);
  gl_FragColor=vec4(uit,1.);
}`;

export function materiaal(o = {}) {
  const m = new T.ShaderMaterial({
    uniforms: T.UniformsUtils.merge([T.UniformsLib.lights, { uOp: { value: 0 }, uDoos: { value: o.doos ? 1 : 0 }, uPlaat: { value: null } }]),
    vertexShader: punt, fragmentShader: vlak, lights: true, side: o.dubbel ? T.DoubleSide : T.FrontSide,
    defines: { STAPPEN: telefoon ? 4 : 9, LAMPEN: 6, ...(o.plaat ? { PLAAT: 1 } : {}) },
  });
  Object.assign(m.uniforms, licht);
  if (o.plaat) m.uniforms.uPlaat.value = o.plaat;
  return m;
}
export const warm = materiaal();

// ---------- modellen ----------
const vormen = {};
function vorm(d) {
  return vormen[d.p] ??= (() => {
    const g = new T.BufferGeometry(), q = new Uint16Array(buf, d.p, d.a * 3), pos = new Float32Array(d.a * 3);
    for (let i = 0; i < pos.length; i++) pos[i] = d.lo[i % 3] + q[i] / 65535 * (d.hi[i % 3] - d.lo[i % 3]);
    g.setAttribute('position', new T.BufferAttribute(pos, 3));
    g.setAttribute('normal', new T.BufferAttribute(new Int8Array(buf, d.k, d.a * 3), 3, true));
    g.setAttribute('kleur', new T.BufferAttribute(new Uint8Array(buf, d.c, d.a * 4), 4, true));
    g.setIndex(new T.BufferAttribute(new Uint16Array(buf, d.i, d.ia), 1));
    return g;
  })();
}
// een model met zijn losse delen; g.deel.naam geeft een deel terug
export function model(naam, x = 0, y = 0, z = 0, draai = 0, schaal = 1) {
  const g = new T.Group(); g.deel = {};
  for (const d of kop[naam]) { const m = new T.Mesh(vorm(d), warm); m.name = d.n; m.position.fromArray(d.t); m.quaternion.fromArray(d.r); m.scale.fromArray(d.s); m.castShadow = m.receiveShadow = true; g.deel[d.n] = m; }
  for (const d of kop[naam]) (g.deel[d.o] || g).add(g.deel[d.n]);
  g.position.copy(V(x, y, z)); g.rotation.y = -draai * rad;
  Array.isArray(schaal) ? g.scale.set(...schaal) : g.scale.setScalar(schaal);
  return g;
}
const kleurVan = (hex, code) => [hex >> 16, hex >> 8 & 255, hex & 255, code];
export function verf(geo, hex, code = 0) {
  const n = geo.attributes.position.count, k = new Uint8Array(n * 4), c = kleurVan(hex, code);
  for (let i = 0; i < n; i++) k.set(c, i * 4);
  geo.setAttribute('kleur', new T.BufferAttribute(k, 4, true)); return geo;
}
export function blok(x, y, z, bx, by, bz, hex, code = 0, schaduw = false) {
  const m = new T.Mesh(verf(new T.BoxGeometry(bx, by, bz), hex, code), warm); m.position.copy(V(x, y, z)); m.castShadow = schaduw; m.receiveShadow = true; return m;
}
export function rol(x, y, z, onder, boven, h, hex, code = 0) {
  const m = new T.Mesh(verf(new T.CylinderGeometry(boven, onder, h, 24), hex, code), warm); m.position.copy(V(x, y + h / 2, z)); m.receiveShadow = true; return m;
}
// telefoon: hoekpunten die in hetzelfde blokje van een paar millimeter vallen worden er één. Scheelt het grootste deel van de driehoekjes, op die afstand zie je het niet
const groven = new Map();
function grof(geo, cel) {
  const sleutel = geo.uuid + cel.toFixed(4); if (groven.has(sleutel)) return groven.get(sleutel);
  const p = geo.attributes.position, n = geo.attributes.normal, k = geo.attributes.kleur, idx = geo.index.array, plek = new Map(), punt = new Map(), P = [], N = [], K = [], naar = new Uint32Array(p.count), cellen = [], van = [];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), c = Math.round(x / cel) + ',' + Math.round(y / cel) + ',' + Math.round(z / cel); let h = plek.get(c); if (h === undefined) { plek.set(c, h = cellen.length); cellen.push([0, 0, 0, 0]); }
    const b = cellen[h]; b[0] += x; b[1] += y; b[2] += z; b[3]++;
    const nx = n.getX(i), ny = n.getY(i), nz = n.getZ(i), s = h + '|' + Math.round(nx) + Math.round(ny) + Math.round(nz) + '|' + k.array.slice(i * 4, i * 4 + 4).join(); let j = punt.get(s);
    if (j === undefined) { punt.set(s, j = van.length); van.push(h); N.push(0, 0, 0); K.push(...k.array.slice(i * 4, i * 4 + 4)); }
    N[j * 3] += nx; N[j * 3 + 1] += ny; N[j * 3 + 2] += nz; naar[i] = j;
  }
  van.forEach((h, j) => { const b = cellen[h]; P.push(b[0] / b[3], b[1] / b[3], b[2] / b[3]); const l = Math.hypot(N[j * 3], N[j * 3 + 1], N[j * 3 + 2]) || 1; for (let i = 0; i < 3; i++) N[j * 3 + i] = N[j * 3 + i] / l * 127; });
  const I = []; for (let i = 0; i < idx.length; i += 3) { const a = naar[idx[i]], b = naar[idx[i + 1]], c = naar[idx[i + 2]]; if (van[a] !== van[b] && van[b] !== van[c] && van[a] !== van[c]) I.push(a, b, c); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new T.BufferAttribute(new Int8Array(N), 3, true)); g.setAttribute('kleur', new T.BufferAttribute(new Uint8Array(K), 4, true)); g.setIndex(I);
  groven.set(sleutel, g); return g;
}
// voegt alles wat stilstaat samen tot een of twee voorwerpen: veel sneller tekenen
export function smelt(groep) {
  groep.updateMatrixWorld(true);
  if (telefoon) { const maat = new T.Vector3(); groep.traverse(m => { if (m.isMesh && m.geometry.index.count > 1500) m.geometry = grof(m.geometry, (m.castShadow ? .007 : .009) / Math.max(.2, m.getWorldScale(maat).y)); }); }
  const sets = { true: [], false: [] }; groep.traverse(m => { if (m.isMesh) sets[m.castShadow].push(m); });
  const uit = new T.Group(), v = new T.Vector3(), nm = new T.Matrix4();
  for (const s of [true, false]) {
    if (!sets[s].length) continue;
    let a = 0, b = 0; for (const m of sets[s]) { a += m.geometry.attributes.position.count; b += m.geometry.index.count; }
    const P = new Float32Array(a * 3), N = new Int8Array(a * 3), K = new Uint8Array(a * 4), I = new Uint32Array(b); let vo = 0, io = 0;
    for (const m of sets[s]) {
      const g = m.geometry, p = g.attributes.position, n = g.attributes.normal, idx = g.index.array; nm.copy(m.matrixWorld).invert().transpose();
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld).toArray(P, (vo + i) * 3);
        v.fromBufferAttribute(n, i).transformDirection(nm); N[(vo + i) * 3] = v.x * 127; N[(vo + i) * 3 + 1] = v.y * 127; N[(vo + i) * 3 + 2] = v.z * 127;
      }
      K.set(g.attributes.kleur.array, vo * 4);
      for (let i = 0; i < idx.length; i++) I[io + i] = idx[i] + vo;
      vo += p.count; io += idx.length;
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3, true)); g.setAttribute('kleur', new T.BufferAttribute(K, 4, true)); g.setIndex(new T.BufferAttribute(I, 1));
    const m = new T.Mesh(g, warm); m.castShadow = s; m.receiveShadow = true; uit.add(m);
  }
  return uit;
}
export function vormVan(naam) { return vorm(kop[naam][0]); }

// Joyce, de duif en jouw handen: met skelet en bewegingen
export async function figuur(naam, plaat, clips, los) {                                   // los = een model dat apart is opgehaald (Dex en Ingrid)
  const [p, n] = los ? [] : kop['_' + naam], g = await new T.GLTFLoader().parseAsync(los || buf.slice(p, p + n), '');
  const w = new T.Group(); w.add(g.scene);
  g.scene.traverse(m => {
    if (!m.isMesh) return;
    m.castShadow = m.receiveShadow = true; m.frustumCulled = false;
    const naamM = m.material.name;
    if (!plaat) verf(m.geometry, parseInt(naamM.slice(2, 8), 16));
    m.material = plaat ? materiaal({ plaat }) : (figuur.mat ??= materiaal());
  });
  w.mixer = new T.AnimationMixer(g.scene); w.clip = {};
  clips?.(g.animations);
  for (const c of g.animations) w.clip[c.name] = w.mixer.clipAction(c);
  w.speel = (naam, los = false, over = .25) => { if (w.nu === naam) return; const a = w.clip[naam], oud = w.clip[w.nu]; if (!oud) w.mixer.stopAllAction(); a.reset(); a.setLoop(los ? T.LoopOnce : T.LoopRepeat); a.clampWhenFinished = los; a.play(); if (oud) a.crossFadeFrom(oud, over, false); w.nu = naam; };
  return w;
}
