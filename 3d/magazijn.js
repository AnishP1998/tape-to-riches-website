// Het magazijn van Tape to Riches op de website. De plek op de pagina (s = nummer van het blok, met tussenstappen) bepaalt alles:
// waar de camera staat, hoe laat het is en wat er gebeurt. Terug scrollen draait het dus netjes terug.
import * as T from './three.min.js';
import { V, rad, telefoon, licht, zetTijd, materiaal, warm, model, blok, rol, verf, smelt, vormVan, figuur } from './wereld.js';
import { maakHanden, kijkQ } from './handen.js';
import { maakBonnen } from './bonnen.js';
import { maakGooien } from './gooien.js';
import { maakPloeg } from './ploeg.js';
import { maakJoyceWerk } from './joycewerk.js';

const klem = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), meng = (a, b, f) => a + (b - a) * f;
const zacht = f => (f = klem(f), f * f * (3 - 2 * f)), deel = (s, a, b) => zacht((s - a) / (b - a));
const veer = f => (f = klem(f), f === 1 ? 1 : 1 - Math.exp(-6 * f) * Math.cos(f * 11));        // ploft op zijn plek
const rustig = matchMedia('(prefers-reduced-motion:reduce)').matches;

const HOUT = 0xE2C08C, BALK = 0xC98F55, WIT = 0xF2EBDD, VLOER = 0xB9AE9E, NAAD = 0x9F9588, PETROL = 0x1F6F78, KOZIJN = 0x2E8189, KARTON = 0xC89A6B, TAPE = 0xE2C08A, INKT = 0x3D3A3A;
export const PRODUCTEN = [
  ['p_thee', 15, 'Tea', 'The calm before the orders.'], ['p_mok', 25, 'A mug', "Blue. It's always the blue one."], ['p_theepot', -165, 'A teapot', 'Fragile. No pressure.'], ['p_kaars', 15, 'A candle', 'Smells like overtime.'],
  ['p_sneakers', 15, 'Blisterino', 'Limited edition. Bandages included.'], ['p_camera', 12, 'Squintly', 'Photos pop up like toast. Somebody always blinked.'], ['p_koptelefoon', 15, 'Whadjasay', 'Blocks out noise, neighbors and most conversations.'], ['p_blikje', 32, 'Panic Pigeon', 'Tastes like three deadlines at once.'],
  ['p_boek', 12, 'A notebook', ''], ['p_lepels', 15, 'Spoons', ''], ['p_steentjes', 12, 'Owblocks', 'Endless fun. Never walk barefoot again.'], ['p_beker', 25, 'Chugwell', 'Holds two liters, plus your entire personality.'],
];

// camera per blok: waar hij staat, waar hij naar kijkt, beeldhoek. Laatste rij: op een telefoon.
const BEELD = [
  { o: [.25, 1.72, -1.75], k: [-.25, 1.12, 2.2], h: 56 },                                               // 0 begin
  { o: [.1, 1.62, .55], k: [.1, 1.02, 2.6], h: 52, t: { o: [0, 1.62, .2], k: [0, 1.0, 2.6] } },         // 1 kies iets
  { o: [-.2, 1.9, -.74], k: [.0, .96, .1], h: 52 },                                                // 2 in de doos
  { o: [.95, 1.42, -1.25], k: [-.08, 1.02, .05], h: 42, t: { k: [-.08, 1.1, .05], h: 45 } },                                               // 3 de duif
  { o: [-.2, 1.7, -.88], k: [.02, 1.02, .08], h: 52 },                                                  // 4 tape en label
  { o: [-.42, 1.5, -1.24], k: [.02, 1.06, .02], h: 46, t: { o: [-.36, 1.5, -1.3], k: [0, 1.08, .02], h: 46 } },                         // 5 elke bestelling anders
  { o: [-.6, 1.75, -1.2], k: [.28, 1.05, .1], h: 50, t: { k: [.3, 1.14, .1], h: 52 } },                                                 // 6 robot
  { o: [-1.3, 1.6, -1.45], k: [-3.0, 1.02, .4], h: 50 },                                               // 7 Joyce, met Dex en Ingrid erachter
  { o: [-2.0, 2.25, -1.35], k: [4.2, .72, .1], h: 62, t: { o: [-2.35, 2.2, -2.5], k: [2.6, 1.25, 1.35] } },                                                // 8 de muur
  { o: [-3.1, 1.24, -1.56], k: [-3.23, 1.09, -2.72], h: 40, t: { o: [-3.3, 1.2, -1.3], k: [-3.3, 1.06, -2.72] } },                                              // 9 de computer
  { o: [40.1, 1.55, -9.2], k: [40.1, 2.55, 0], h: 54 },                                                 // 10 de pakketberg
  { o: [-.6, 2.05, -2.55], k: [1.2, 1.0, 1.6], h: 60 },                                                 // 11 de volgende ochtend
];

// p = het punt op de pagina, s = waar je in het magazijn bent. Bij punt 5 (elke bestelling anders) blijf je aan de bank staan, dus daar staat s stil op 4.
const naarS = p => p <= 4 ? p : p <= 5 ? 4 : p - 1;

export async function start(canvas, haak) {
  const gl = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  gl.setPixelRatio(Math.min(devicePixelRatio, telefoon ? 1.5 : 1.75));
  gl.toneMapping = T.NoToneMapping; gl.outputColorSpace = T.LinearSRGBColorSpace;      // de kleurkromme zit al in onze eigen shader
  gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFShadowMap;
  const wereld = new T.Scene(), cam = new T.PerspectiveCamera(56, 1, .05, 60), zon = new T.DirectionalLight(0xffffff, 1);
  zon.castShadow = true; zon.shadow.mapSize.setScalar(telefoon ? 1024 : 2048); zon.shadow.bias = -.0006; zon.shadow.normalBias = .012; zon.shadow.radius = 2;
  wereld.add(zon, zon.target);

  // ---------- het magazijn: indeling uit KernlusIndeling, met loodsdeel 1 en 2 er alvast achter de muur ----------
  const vast = new T.Group(), L = -4, R = 8, D = 6, mx = 2, br = 12;
  const zet = (...a) => { const m = model(...a); vast.add(m); return m; }, plank = (...a) => vast.add(blok(...a));
  plank(mx, -.05, 0, br, .1, D, VLOER);
  for (let x = L + 1; x < R; x++) plank(x, .002, 0, .015, .002, D, NAAD);
  for (let z = -2; z < 3; z++) plank(mx, .002, z, br, .002, .015, NAAD);
  for (const k of [-1, 1]) {
    plank(mx, 1.5, k * 3.1, br + .4, 3, .2, WIT); plank(mx, .08, k * 2.985, br, .16, .03, PETROL); plank(mx, 2.02, k * 2.97, br, .07, .07, HOUT);
  }
  plank(L - .1, 1.5, 0, .2, 3, D + .4, WIT); plank(L + .015, .08, 0, .03, .16, D, PETROL); plank(L + .03, 2.02, 0, .07, .07, D, HOUT);
  plank(mx, 3.05, 0, br + .4, .1, D + .4, 0xCDA679);
  for (let x = L + 1.4; x < R - .5; x += 2.6) plank(x, 2.93, 0, .18, .14, D, 0xBE8A52);
  for (const [a, b] of [[2.17, 2.9], [.2, 1.75], [-2.2, -.4]]) {                       // ramen links; de zon valt hier in de shader doorheen
    const m = (a + b) / 2, w = b - a, n = Math.round(w / .38);
    plank(-3.99, 1.79, m, .012, 1.14, w, 0xBFE3F2, 240);
    for (const y of [1.19, 2.02, 2.39]) plank(-3.955, y, m, .09, .07, w + .1, KOZIJN);
    for (let i = 0; i <= n; i++) plank(-3.96, 1.79, a + i * w / n, .07, 1.2, .05, KOZIJN);
  }
  plank(-3.97, 1.5, 1.96, .08, 3, .34, 0xF0714F);
  plank(mx, 2.46, 2.93, br, .13, .12, BALK); plank(L + .08, 2.46, 0, .12, .13, D, BALK); plank(L + .07, 1.5, 2.93, .13, 3, .13, BALK);
  for (let i = 0; i <= 5; i++) {
    const x = -3.9 + i * 2.36;
    for (const k of [-1, 1]) { if (x + k * .25 < L + .1 || x + k * .25 > R - .1) continue; const s = blok(x + k * .22, 2.24, 2.94, .09, .6, .09, BALK); s.rotation.z = -k * 45 * rad; vast.add(s); }
    if (i && i < 5) plank(x, 2.75, 2.95, .11, .5, .09, BALK);
  }
  // deur in de voorwand
  plank(0, .99, -2.98, 1.2, 1.98, .08, 0xD9704A); plank(.42, 1, -2.93, .14, .04, .06, 0xC9CDD2, 230);
  for (const x of [-.66, .66]) plank(x, 1.03, -2.95, .1, 2.06, .1, HOUT); plank(0, 2.08, -2.95, 1.42, .1, .1, HOUT);
  zet('klok', 0, 2.37, -2.988, 180); zet('prikbord', -1.45, 1.45, -2.988, 180); zet('steekwagen', 1.3, 0, -2.72, 180); zet('prullenbak', -2.05, 0, -2.5);
  const bank = zet('inpakbank'); zet('platte_dozen', -1.15, .798, 0); const printer = zet('labelprinter', 1.25, .8, 0);
  zet('bureau', -3.25, 0, -2.62, 180); zet('bureaustoel', -2.45, 0, -2.2, 150);
  const hang = model('hanglamp', .42, 1.93, 1.15, 0, .85); hang.traverse(m => m.castShadow = false); vast.add(hang);
  // stelling, bakken en producten
  zet('stelling', 0, 0, 2.6); const s2 = zet('stelling', 5.75, 0, 2.6); s2.scale.x = .5;
  const pakbaar = [];
  PRODUCTEN.forEach(([naam, draai], i) => {
    const x = -3.325 + i * .95; zet('bak', x, .975, 2.56); zet('bak', x, .455, 2.56);
    for (let j = 0; j < 7; j++) zet(naam, j > 3 ? x - .18 + (j - 4) * .18 : x - .27 + j * .18, .475, j > 3 ? 2.66 : 2.48, draai + j * 37 % 21 - 10, .66).traverse(m => m.castShadow = false);
    for (const j of [-1, 1]) zet(naam, x + j * .26, 1, 2.67, draai + j * 8, .95);
    const p = model(naam, x, 1, naam === 'p_theepot' ? 2.55 : 2.6, draai, 1.1); p.thuis = p.position.clone(); p.nr = i; p.draai = p.rotation.y; wereld.add(p); pakbaar.push(p);
  });
  [[-3.1, .55, .3, .45], [-2.55, .36, .22, .4], [-.85, .62, .26, .45], [1.05, .42, .34, .45], [1.55, .45, .22, .4], [4.6, .5, .3, .45], [6.6, .62, .34, .45]].forEach(([x, ...m], i) => zet('karton_doos', x, 1.675, 2.6, (i % 3 - 1) * 6, m));
  const plaats = model('karton_doos', 3.2, 1.675, 2.6, 6, [.6, .3, .45]); wereld.add(plaats);      // maakt plaats voor het krijtbord
  // rollenbaan
  zet('baan_begin', 2, 0, -2.4); for (let x = 3; x < 7.9; x++) zet('baan_midden', x, 0, -2.4); const scan = zet('baan_scanner', 3.3, 0, -2.4);
  // lampen boven het midden
  for (let i = 0; i < 5; i++) { const x = -2.2 + i * 2.2; vast.add(rol(x, 2.55, .3, .22, .07, .18, PETROL), rol(x, 2.53, .3, .13, .13, .02, 0xFFF3D6, 255)); plank(x, 2.86, .3, .015, .28, .015, INKT); }
  wereld.add(smelt(vast));
  // zachte schaduw op de vloer onder alles wat er staat
  const vlek = (lijst, b, d) => {
    const c = document.createElement('canvas'), px = 64; c.width = b * px; c.height = d * px; const g = c.getContext('2d'); g.shadowColor = 'rgba(38,16,8,.95)'; g.shadowOffsetX = 4000;
    for (const [x, z, w, h, wazig = .16] of lijst) { g.shadowBlur = wazig * px; g.fillRect((x - w / 2 + b / 2) * px - 4000, (d / 2 - z - h / 2) * px, w * px, h * px); }
    const m = new T.Mesh(new T.PlaneGeometry(b, d), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, opacity: .5, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.renderOrder = 1; return m;
  };
  const grond = vlek([[0 - mx, 2.6, 7.7, .6, .2], [5.75 - mx, 2.6, 3.8, .6, .2], [0 - mx, 0, 3.1, .8, .3], [-3.3 - mx, -2.65, 1.2, .6], [-2.45 - mx, -2.2, .4, .4], [-2.05 - mx, -2.5, .5, .5], [5 - mx, -2.4, 6, .55, .2], [1.3 - mx, -2.75, .45, .35], [2, 2.95, 12, .1, .3], [2, -2.95, 12, .1, .3], [L - mx, 0, .1, 6, .3]], br, D);
  grond.position.copy(V(mx, .006, 0)); wereld.add(grond);
  const plekJ = vlek([[0, 0, .66, 1.15, .2]], 1.6, 2); plekJ.position.copy(V(-3.65, .007, .2)); wereld.add(plekJ);
  const onderDoos = [0, 1].map(() => { const m = vlek([[0, 0, .46, .46, .14]], 1, 1); m.material.opacity = .62; wereld.add(m); return m; });
  const opBank = vlek([[-1.15, 0, .6, .6, .09], [.75, 0, .42, .24, .09], [1.25, 0, .4, .34, .09]], 3.4, 1.2); opBank.position.copy(V(0, .8035, 0)); wereld.add(opBank);

  // de rechtermuur: schuift van 4 m naar 8 m als je een muur weghaalt
  const muur = new T.Group(), mv = new T.Group();
  mv.add(blok(.1, 1.5, 0, .2, 3, D + .4, WIT), blok(-.015, .08, 0, .03, .16, D, PETROL), blok(-.03, 2.02, 0, .07, .07, D, HOUT), blok(-.01, 1.55, -.6, .02, .8, 1.5, 0xBFE3F2, 240), blok(-.07, 1.5, 2.93, .13, 3, .13, BALK));
  for (const y of [1.13, 1.97]) mv.add(blok(-.03, y, -.6, .06, .07, 1.64, HOUT)); for (const z of [-1.38, -.6, .18]) mv.add(blok(-.03, 1.55, z, .05, .82, .06, HOUT));
  mv.add(model('luik', 0, 0, -2.4, 90), model('rolkooi', -.5, 0, -.95, 90), model('pallet', -.55, 0, .75, 90));
  muur.add(smelt(mv)); wereld.add(muur);

  // ---------- de doos ----------
  // Zelfde bouw als in de game (KernlusDoos.cs): elke flap is een vel met de wand eronder en buigt bij de vouw om, dus er kan geen kier zitten.
  // Hoeken: 0 = rechtop, plus = naar buiten open, -90 = dicht. Volgorde: links, rechts, achter, voor.
  const OPEN = [58, 52, 22, 118], DIK = .005, HART = .245, WAND = .3866, VOUW = .014, OP = new T.Vector3(0, 1, 0);
  const tint = f => [16, 8, 0].map(b => Math.round((KARTON >> b & 255) * f));
  function vel() {                                                                       // verzamelt vlakken en maakt er een vorm van
    const P = [], N = [], K = [], I = [], x1 = new T.Vector3(), x2 = new T.Vector3();
    const punt = (p, n, k) => { P.push(p.x, p.y, p.z); N.push(n.x, n.y, n.z); K.push(...k, 0); };
    const q = {
      vier(a, b, c, d, na, nb, nc, nd, ka, kb = ka, kc = ka, kd = ka) {
        const i = P.length / 3; punt(a, na, ka); punt(b, nb, kb); punt(c, nc, kc); punt(d, nd, kd);
        const goed = x1.subVectors(c, a).cross(x2.subVectors(d, b)).dot(x2.copy(na).add(nb).add(nc).add(nd)) > 0; I.push(...(goed ? [i, i + 1, i + 2, i, i + 2, i + 3] : [i, i + 2, i + 1, i, i + 3, i + 2]));
      },
      strook(p, n, d, p2, n2, d2, langs, breed, k, k2 = k) {                             // een reepje met dikte: twee kanten en twee randen
        const w = langs.clone().multiplyScalar(breed), r = (o, m, e, f) => o.clone().addScaledVector(m, e).addScaledVector(w, f), l = langs, z = langs.clone().negate(), m = n.clone().negate(), m2 = n2.clone().negate();
        q.vier(r(p, n, d, -1), r(p, n, d, 1), r(p2, n2, d2, 1), r(p2, n2, d2, -1), n, n, n2, n2, k, k, k2, k2); q.vier(r(p, n, -d, -1), r(p, n, -d, 1), r(p2, n2, -d2, 1), r(p2, n2, -d2, -1), m, m, m2, m2, k, k, k2, k2);
        q.vier(r(p, n, d, 1), r(p2, n2, d2, 1), r(p2, n2, -d2, 1), r(p, n, -d, 1), l, l, l, l, k); q.vier(r(p, n, d, -1), r(p2, n2, d2, -1), r(p2, n2, -d2, -1), r(p, n, -d, -1), z, z, z, z, k);
      },
      naar(g) {
        const oud = g.attributes.position; if (oud && oud.count === P.length / 3 && g.index.count === I.length) {      // hergebruik het geheugen: elk beeld nieuw geheugen vragen laat een telefoon vastlopen
          oud.array.set(P); g.attributes.normal.array.set(N); g.attributes.kleur.array.set(K); g.index.array.set(I); for (const a of [oud, g.attributes.normal, g.attributes.kleur, g.index]) a.needsUpdate = true; return g;
        }
        g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(N), 3)); g.setAttribute('kleur', new T.BufferAttribute(new Uint8Array(K), 4, true));
        g.setIndex(new T.BufferAttribute(new Uint16Array(I), 1)); return g;
      },
    };
    return q;
  }
  const binnenin = materiaal({ doos: true }); binnenin.shadowSide = T.DoubleSide;                  // onder in de doos komt geen zon
  const los = (g, mat = warm) => { const m = new T.Mesh(g, mat); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; return m; };
  // bodem en wanden, met ronde hoeken; de binnenkant wordt naar onderen en in de hoeken donkerder
  const bak = [0, 1].map(binnen => {
    const q = vel(), rond = [], NEER = OP.clone().negate();
    for (let k = 0; k < 4; k++) for (let i = 0; i <= 4; i++) { const h = (k + i / 4) * Math.PI / 2; rond.push({ k, n: new T.Vector3(Math.cos(h), 0, Math.sin(h)), hoek: 1 }); if (i === 4) for (const f of [.12, .3, .5, .7, .88]) rond.push({ k, f, n: new T.Vector3(Math.round(Math.cos(h)), 0, Math.round(Math.sin(h))), hoek: Math.max(0, 1 - Math.min(f, 1 - f) / .3) }); }
    const op = (r, half, straal, y) => {
      const hoekP = k => { const m = half - straal; return new T.Vector3(k === 0 || k === 3 ? m : -m, y, k < 2 ? m : -m); };
      const a = hoekP(r.k); if (r.f !== undefined) a.lerp(hoekP((r.k + 1) % 4), r.f); return a.addScaledVector(r.n, straal);
    };
    const donker = (y, h) => tint((.56 + .36 * zacht(y / .36)) * (1 - .24 * h * (1 - y / .55)));
    rond.forEach((r, i) => {
      const t = rond[(i + 1) % rond.length], bu = (e, y) => op(e, HART + DIK, .006, y), bi = (e, y) => op(e, HART - DIK, .002, y), rn = r.n.clone().negate(), tn = t.n.clone().negate();
      if (binnen) {
      const hg = [.012, .06, .13, .22, .31, WAND]; for (let y = 0; y < 5; y++) q.vier(bi(r, hg[y]), bi(t, hg[y]), bi(t, hg[y + 1]), bi(r, hg[y + 1]), rn, tn, tn, rn, donker(hg[y], r.hoek), donker(hg[y], t.hoek), donker(hg[y + 1], t.hoek), donker(hg[y + 1], r.hoek));
      const m = new T.Vector3(0, .012, 0), half = e => bi(e, .012).lerp(m, .35); q.vier(bi(r, .012), bi(t, .012), half(t), half(r), OP, OP, OP, OP, donker(0, r.hoek), donker(0, t.hoek), tint(.68), tint(.68)); q.vier(half(r), half(t), m, m, OP, OP, OP, OP, tint(.68)); return;
      }
      q.vier(bu(r, .003), bu(t, .003), bu(t, WAND), bu(r, WAND), r.n, t.n, t.n, r.n, tint(1)); q.vier(bu(r, WAND), bu(t, WAND), bi(t, WAND), bi(r, WAND), OP, OP, OP, OP, tint(1));
      q.vier(op(r, HART + DIK - .003, .003, 0), op(t, HART + DIK - .003, .003, 0), bu(t, .003), bu(r, .003), NEER, NEER, t.n, r.n, tint(.9));
    });
    return q.naar(new T.BufferGeometry());
  });
  function vormFlappen(g, hoeken) {
    const q = vel(), k1 = tint(1), kv = tint(.8);
    hoeken.forEach((graden, i) => {
      const zij = i < 2, uit = zij ? new T.Vector3(i ? 1 : -1, 0, 0) : new T.Vector3(0, 0, i === 2 ? -1 : 1), langs = zij ? new T.Vector3(0, 0, 1) : new T.Vector3(1, 0, 0), breed = zij ? .244 : .239, hoek = graden * rad;
      const rich = h => OP.clone().multiplyScalar(Math.cos(h)).addScaledVector(uit, Math.sin(h)), haaks = h => uit.clone().multiplyScalar(Math.cos(h)).addScaledVector(OP, -Math.sin(h));
      let p = uit.clone().multiplyScalar(HART).setY(WAND), oud = p;
      if (zij) { p = p.clone().setY(WAND + .0105); q.strook(oud, uit, DIK, p, uit, DIK, langs, breed, k1); }                          // de zijflappen sluiten bovenop de andere twee
      for (let k = 0; k < 8; k++) { oud = p; p = p.clone().addScaledVector(rich(hoek * (k + .5) / 8), VOUW / 8); q.strook(oud, haaks(hoek * k / 8), DIK, p, haaks(hoek * (k + 1) / 8), DIK, langs, breed, k === 3 || k === 4 ? kv : k1); }
      const lang = HART - VOUW / (Math.PI / 2), r = rich(hoek), n = haaks(hoek), a = p.clone().addScaledVector(r, lang - .0025), e = p.clone().addScaledVector(r, lang), w = langs.clone().multiplyScalar(breed), h = n.clone().multiplyScalar(DIK - .0015);
      q.strook(p, n, DIK, a, n, DIK, langs, breed, k1); q.strook(a, n, DIK, e, n, DIK - .0015, langs, breed, tint(.62));        // donker randje: de naad
      const z = (x, y) => e.clone().addScaledVector(h, x).addScaledVector(w, y); q.vier(z(1, -1), z(1, 1), z(-1, 1), z(-1, -1), r, r, r, r, tint(.75));
    });
    return q.naar(g);
  }
  // tape die om de bovenrand heen valt en op de zijkant plakt
  const tapeRand = kant => {
    const q = vel(), uit = new T.Vector3(0, 0, kant), l = [[.4122, .24], [.4117, .2455], [.408, .249], [.4, .2506], [.385, .251], [.285, .251]].map(([y, z]) => new T.Vector3(0, y, z * kant)), lang = new T.Vector3(1, 0, 0), k = [TAPE >> 16, TAPE >> 8 & 255, TAPE & 255];
    const n = i => { const d = l[Math.min(i + 1, 5)].clone().sub(l[Math.max(i - 1, 0)]); return i ? OP.clone().multiplyScalar(d.dot(uit)).addScaledVector(uit, -d.y).normalize() : OP; };
    for (let i = 0; i < 5; i++) q.strook(l[i], n(i), .0008, l[i + 1], n(i + 1), .0008, lang, .045, k); const m = los(q.naar(new T.BufferGeometry())); m.castShadow = false; return m;
  };
  function maakDoos() {
    const d = new T.Group(), k = new T.Group(), h = .4;
    for (const x of [.12, .17]) k.add(blok(x, .08, -.251, .042, .052, .002, INKT), blok(x, .08, -.2525, .018, .018, .002, KARTON));
    const flap = los(new T.BufferGeometry()); let was = ''; d.add(smelt(k), los(bak[0]), los(bak[1], binnenin), flap);
    let wil = null; d.zetFlappen = hoeken => { wil = hoeken; }; d.klaarFlappen = () => { const w = wil.map(x => x.toFixed(2)).join(); if (w !== was) { was = w; vormFlappen(flap.geometry, wil); } };      // pas vlak voor het tekenen, en alleen als er echt iets bewoog
    const t = new T.Group(); t.position.copy(V(0, h + .012, .24)); d.tape = blok(0, .0003, -.24, .09, .0016, .48, TAPE); t.add(d.tape); d.tapeAs = t; d.add(t);
    d.tapeV = tapeRand(1); d.tapeA = tapeRand(-1); d.add(d.tapeV, d.tapeA);
    const l = new T.Group(); l.add(blok(0, 0, 0, .16, .004, .12, 0xFFFFFF)); for (let i = 0; i < 4; i++) l.add(blok(-.012, .003, .035 - i * .02, .11, .002, .007, INKT)); for (let i = 0; i < 9; i++) l.add(blok(-.06 + i * .012, .003, -.044, i % 3 ? .003 : .007, .002, .022, INKT));
    d.label = l; d.add(l);
    // f: 0 = open, 1 = dicht; t: 0..1 tape; e: 0..1 label
    d.stand = (f, t2, e) => {
      d.zetFlappen(d.hoek = OPEN.map((o, i) => meng(o, -90, zacht(i > 1 ? f * 1.7 : f * 1.7 - .7))));          // eerst achter en voor, dan de zijkanten eroverheen
      d.tapeAs.scale.z = Math.max(.001, klem(t2 * 1.25 - .12)); d.tapeAs.visible = t2 > .08; d.tapeA.visible = t2 > .06; d.tapeV.visible = t2 > .92;
      l.visible = e > 0; l.position.copy(V(.13, h + .0155 + (1 - zacht(e)) * .3, -.1)); l.rotation.y = 5 * rad; l.rotation.x = (1 - zacht(e)) * .7;
    };
    d.stand(0, 0, 0); d.klaarFlappen(); return d;
  }
  const doos = maakDoos(), doos2 = maakDoos(), doosJ = maakDoos(); wereld.add(doos, doos2, doosJ);

  // ---------- tapehouder, robot, Joyce, duif ----------
  const houder = model('tapedispenser', .75, .8, 0), robot = model('tapemachine_2', .75, .8, 0); wereld.add(houder, robot);
  const boven = robot.deel.arm_boven, onder = robot.deel.arm_onder, kopT = robot.deel.tapekop, lamp = rol(0, 0, 0, .032, .032, .035, 0x6BD66B, 255);
  const lampMat = [0x6BD66B, 0xFF4A2E].map(h => verf(new T.CylinderGeometry(.03, .034, .04, 18), h, 255));
  robot.updateMatrixWorld(true);
  const A = new T.Vector3(), B = new T.Vector3(), C = new T.Vector3(); boven.getWorldPosition(A); onder.getWorldPosition(B); kopT.getWorldPosition(C);
  const la = Math.hypot(B.x - A.x, B.z - A.z), lb = Math.hypot(C.x - B.x, C.z - B.z), ha0 = Math.atan2(B.z - A.z, B.x - A.x), hb0 = Math.atan2(C.z - B.z, C.x - B.x), rust = C.clone(), S = A.clone();
  // net als in de game draaien schouder en elleboog om de verticale as, vanuit hun ruststand
  const Y = new T.Vector3(0, 1, 0), ouder = boven.parent.getWorldQuaternion(new T.Quaternion()).invert(), qb0 = boven.getWorldQuaternion(new T.Quaternion()), qo0 = onder.getWorldQuaternion(new T.Quaternion()), qb = new T.Quaternion(), qo = new T.Quaternion();
  const bp0 = boven.position.clone(), opW = new T.Vector3(0, 1, 0).applyQuaternion(ouder), stang = rol(A.x - .75, A.y - .75, -A.z, .035, .035, .12, INKT); let lift = 0; robot.add(stang, lamp);
  const armTop = new T.Box3().setFromObject(boven).max.y - .8;
  const kant = Math.sign((C.x - A.x) * (B.z - A.z) - (C.z - A.z) * (B.x - A.x)) || 1;
  function arm(x, z) {                                                                 // schouder en elleboog draaien de kop naar (x, z)
    const dx = x - S.x, dz = z - S.z, d = klem(Math.hypot(dx, dz), Math.abs(la - lb) + .03, la + lb - .005), r = Math.atan2(dz, dx);
    const ha = r + kant * Math.acos(klem((la * la + d * d - lb * lb) / (2 * la * d), -1, 1)), ex = S.x + la * Math.cos(ha), ez = S.z + la * Math.sin(ha);
    const hb = Math.atan2(S.z + d * Math.sin(r) - ez, S.x + d * Math.cos(r) - ex);
    qb.setFromAxisAngle(Y, ha0 - ha).multiply(qb0); boven.quaternion.copy(ouder).multiply(qb);
    qo.setFromAxisAngle(Y, hb0 - hb).multiply(qo0); onder.quaternion.copy(qb).invert().multiply(qo);
  }
  const tafel = model('collega_tafel', -3.65, 0, .2, -90); wereld.add(tafel);
  const plaat = await new T.TextureLoader().loadAsync(new URL('./joyce.jpg', import.meta.url).href); plaat.flipY = false; plaat.colorSpace = T.SRGBColorSpace;
  const joyce = await figuur('collega', plaat), duif = await figuur('duif'); wereld.add(joyce, duif);
  doosJ.position.copy(V(-3.59, .702, -.08)); doosJ.rotation.y = Math.PI;                 // maat en plek uit het spel: daar zijn haar handen op gemaakt
  const werkJ = maakJoyceWerk(wereld, { joyce, doosJ, tafel }); setTimeout(() => werkJ.laad().catch(f => console.warn('Joyce pakt niet in:', f)), 1500);

  // ---------- jouw handen, de taperol, en wat er verder in de doos gaat ----------
  const hand = await maakHanden(wereld, cam), { links, rechts } = hand, tapeRol = new T.Group(), tr = model('tape_rol'); tr.rotation.z = Math.PI / 2; tapeRol.add(tr); tapeRol.scale.setScalar(.85); wereld.add(tapeRol);
  const bonnen = maakBonnen(wereld, { maakDoos, vel, PRODUCTEN, hand, vlek });
  const erbij = [3, 0, 7].map(nr => { const m = model(PRODUCTEN[nr][0]); m.nr = nr; m.scale.setScalar(.72); m.visible = false; wereld.add(m); return m; }), beker = model('p_mok'); beker.scale.setScalar(.72); wereld.add(beker);
  // dozen op de rollenbaan
  const opBaan = [0, 1, 2, 3].map(i => { const m = model('karton_doos', 0, 0, 0, 0, [[.5, .4, .42], [.38, .3, .36], [.56, .28, .4], [.42, .46, .38]][i]); wereld.add(m); return m; });
  // stofjes in het licht
  const stof = new T.InstancedMesh(new T.PlaneGeometry(.007, .007), new T.MeshBasicMaterial({ color: 0xFFE2B0, transparent: true, opacity: .38, depthWrite: false, side: T.DoubleSide }), telefoon ? 40 : 90); stof.frustumCulled = false; wereld.add(stof);

  // munten die opspringen als het label erop zit
  const munten = new T.InstancedMesh(verf(new T.CylinderGeometry(.034, .034, .012, 20), 0xFFC83D, 140), warm, 16); munten.frustumCulled = false; munten.castShadow = true; wereld.add(munten); let muntTijd = -9;
  const dummy = new T.Group();

  const ploeg = maakPloeg(wereld, { vlek, collegas: haak.collegas, groteDag: haak.groteDag, plaats });

  // ---------- het scherm van de computer ----------
  const schermMat = new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), scherm = new T.Mesh(new T.PlaneGeometry(.6345, .357), schermMat);
  // op een telefoon kun je over het scherm vegen: twee plaatjes naast elkaar, uSchuif = hoever je naar het volgende (+) of vorige (-) bent
  const veegMat = document.documentElement.classList.contains('raak') ? new T.ShaderMaterial({ uniforms: { uNu: { value: null }, uBuur: { value: null }, uSchuif: { value: 0 }, uHeeft: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'uniform sampler2D uNu,uBuur; uniform float uSchuif,uHeeft; varying vec2 vUv; void main(){ float x=vUv.x+uSchuif*1.03; float z=x+(uSchuif>0.?-1.03:1.03); vec3 a=texture2D(uNu,vec2(clamp(x,0.,1.),vUv.y),-.6).rgb,b=texture2D(uBuur,vec2(clamp(z,0.,1.),vUv.y),-.6).rgb,k=vec3(.05,.13,.15); if(x>=0.&&x<=1.) k=a; else if(uHeeft>.5&&z>=0.&&z<=1.) k=b; gl_FragColor=vec4(k,1.); }' }) : null;
  scherm.position.copy(V(-3.3, 1.1, -2.712)); scherm.rotation.y = Math.PI; wereld.add(scherm);
  const lader = new T.TextureLoader(), platen = {};
  const laad = async url => { const t = platen[url] ??= await lader.loadAsync(url); t.colorSpace = T.LinearSRGBColorSpace; t.anisotropy = 4; return t; };
  const schuif = (x, url) => { if (!veegMat) return; const u = veegMat.uniforms; u.uSchuif.value = x; if (!url) return; const t = platen[url]; u.uHeeft.value = t ? 1 : 0; if (t) u.uBuur.value = t; else laad(url); };
  const toon = async url => { toon.nu = url; const t = platen[url] ??= await lader.loadAsync(url); t.colorSpace = T.LinearSRGBColorSpace; t.anisotropy = 4; if (toon.nu === url) { schermMat.map = t; schermMat.needsUpdate = true; if (veegMat) { veegMat.uniforms.uNu.value = t; veegMat.uniforms.uSchuif.value = 0; scherm.material = veegMat; } } };

  // ---------- de hal met de pakketberg ----------
  const hal = new T.Group(), hv = new T.Group(); wereld.add(hal);
  hv.add(blok(40, -.05, 3, 60, .1, 60, 0x8E958F)); for (let x = -12; x <= 12; x += 2) hv.add(blok(40 + x, .002, 3, .02, .002, 40, 0x7B827D));
  for (const x of [-9, -4.6, 4.6, 9]) for (const z of [3, 9]) hv.add(blok(40 + x, 9, z, .35, 18, .35, 0x2E8189, 0, true));
  hv.add(model('rolkooi', 34.9, 0, -2.2, 25), model('pallet', 45.3, 0, -2.3, -14), model('steekwagen', 43.4, 0, -3.7, 200));
  for (const [x, z] of [[-5.2, -3.6], [5.4, -3.4]]) hv.add(rol(40 + x, 2.75, z, .3, .09, .24, PETROL), rol(40 + x, 2.73, z, .2, .2, .02, 0xFFF3D6, 255), blok(40 + x, 6.5, z, .02, 7.2, .02, INKT));
  hal.add(smelt(hv));
  let zaad = 7; const kans = () => (zaad = zaad * 16807 % 2147483647) / 2147483647;
  const plekken = [];
  for (let laag = 0, y = 0; laag < 17; laag++) {
    const h = .34 + kans() * .1, straal = 4.7 * Math.pow(1 - laag / 17, .82) + .25;
    for (let x = -straal; x <= straal; x += .56) for (let z = -straal; z <= straal * .5; z += .56) {
      const r = Math.hypot(x * .92, z), dik = straal - r; if (dik < kans() * .1 || dik > 1.3) continue;
      plekken.push([x + (kans() - .5) * .16, y + (kans() - .5) * .05, z + (kans() - .5) * .16, .42 + kans() * .26, h * (.8 + kans() * .45), .4 + kans() * .2, (kans() - .5) * 46, (kans() - .5) * (dik < .4 ? 16 : 5)]);
    }
    y += h * .93;
  }
  for (let i = 0; i < 46; i++) { const a = kans() * Math.PI * 2, r = 4.9 + kans() * 1.5; if (Math.sin(a) * r > 1.5) continue; plekken.push([Math.cos(a) * r, 0, Math.sin(a) * r, .4 + kans() * .25, .26 + kans() * .2, .4 + kans() * .2, kans() * 180, 0]); }
  const berg = new T.InstancedMesh(vormVan('karton_doos'), warm, plekken.length); berg.castShadow = berg.receiveShadow = true; berg.frustumCulled = false;
  plekken.forEach(([x, y, z, a, b, c, draai, kantel], i) => { dummy.position.copy(V(40 + x, y, z)); dummy.rotation.set(kantel * rad, draai * rad, kantel * rad * .7); dummy.scale.set(a, b, c); dummy.updateMatrix(); berg.setMatrixAt(i, dummy.matrix); });
  hal.add(berg);
  // elke doos valt op zijn eigen moment, onderop eerst; daarna blijft er af en toe nog een bij komen
  const VAL = 9, val = plekken.map(([, y]) => y / 6 * 2.7 + kans() * .9), valKlaar = Math.max(...val) + 1.6; let bergT = 0, bergVast = false, schud = 0;
  const nakomer = Array.from({ length: 5 }, (_, i) => { const m = model('karton_doos', 0, 0, 0, 0, [.5, .36, .44]); m.visible = false; hal.add(m); m.begin = i * 1.3; m.nr2 = -1; return m; });
  const hoogOp = (x, z) => { let top = 0; for (const [a, y, b, , h] of plekken) if (Math.abs(a - x) < .3 && Math.abs(b - z) < .3) top = Math.max(top, y + h); return top; };
  function zetBerg(dt) {
    bergT += dt; schud = Math.max(0, schud - dt * 1.6);
    if (rustig) bergT = 99;
    if (bergT < valKlaar || !bergVast) {
      plekken.forEach(([x, y, z, a, b, c, draai, kantel], i) => {
        const u = bergT - val[i], tv = .95; let hoog = 0, kr = 0;                          // vrije val, een klein stuitertje, stil
        if (u < tv) { hoog = VAL * (1 - Math.max(0, u / tv) ** 2) + (u < 0 ? 30 : 0); kr = 1 - Math.max(0, u / tv); } else if (u < tv + .3) hoog = Math.sin((u - tv) / .3 * Math.PI) * .13;
        if (u >= tv && u - dt < tv) schud = Math.min(1, schud + .05);
        dummy.position.copy(V(40 + x, y + hoog, z)); dummy.rotation.set(kantel * rad + kr * 1.6 * (i % 3 - 1), draai * rad + kr * 1.3, kantel * rad * .7 + kr * (i % 2 - .5)); dummy.scale.set(a, b, c); dummy.updateMatrix(); berg.setMatrixAt(i, dummy.matrix);
      });
      berg.instanceMatrix.needsUpdate = true; bergVast = bergT >= valKlaar;
    }
    nakomer.forEach(m => {                                                                  // komt neer op de berg, stuitert naar voren eraf en schuift uit over de vloer
      const t = bergT - valKlaar - .4 - m.begin, n = Math.floor(t / 6.5), u = t - n * 6.5; m.visible = t > 0 && u < 6 && !rustig; if (!m.visible) return;
      if (m.nr2 !== n) { m.nr2 = n; m.x = (Math.sin(n * 7.3 + m.begin * 3) * 1.9); m.kant = Math.sin(n * 3.1 + m.begin * 5) * 1.6; m.y0 = hoogOp(m.x, -.6); }
      const u1 = u - 1, z0 = -.6; if (u1 < 0) { m.position.copy(V(40 + m.x, m.y0 + 9 * (1 - u * u), z0)); m.rotation.set(u1 * 1.4, u1, u1 * .6); m.scale.set(.5, .36, .44); return; }
      const f = Math.min(1, u1 / 1.9), z = z0 - f * 5.2, grond = Math.max(0, m.y0 * (1 - f * 1.12)), b = Math.abs(Math.sin(f * Math.PI * 4)) * .55 * (1 - f) ** 1.2;
      m.position.copy(V(40 + m.x + m.kant * f, grond + b, z)); m.rotation.set(-(1 - (1 - f) ** 1.6) * Math.PI * 4, f * m.kant * .8, 0); m.position.y += Math.abs(Math.sin(m.rotation.x * 2)) * .16; m.scale.set(.5, .36, .44).multiplyScalar(1 - zacht((u - 5.3) / .6) * .999);
    });
  }

  // ---------- meekijken en aantikken ----------
  const straal = new T.Raycaster(), muis = new T.Vector2(9, 9); let gekozen = 1, zelf = false, zweeft = null, weggejaagd = false, wegTijd = 0, mx0 = 0, my0 = 0;
  const gooien = maakGooien(wereld, { PRODUCTEN, hand, doos, straal }), licht2 = materiaal(); licht2.uniforms.uOp.value = .16;
  const wijs = e => { const r = canvas.getBoundingClientRect(); muis.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); };
  const raak = lijst => { straal.setFromCamera(muis, cam); const t = straal.intersectObjects(lijst, true)[0]; return t && lijst.find(o => { let x = t.object; while (x) { if (x === o) return true; x = x.parent; } }); };
  addEventListener('pointermove', e => { wijs(e); if (e.pointerType === 'mouse') { mx0 = e.clientX / innerWidth - .5; my0 = e.clientY / innerHeight - .5; } }, { passive: true });
  addEventListener('click', e => {
    if (e.target.closest('a,button,input,form,header')) return; wijs(e);
    if (s < 1.45) { const p = raak(pakbaar.slice(0, 8)); if (p) kies(p.nr); }
    else if (s > 1.7 && s < 2.35) { straal.setFromCamera(muis, cam); werp(true); }
    else if (s > 2.4 && s < 3.5) { straal.setFromCamera(muis, cam); const m = straal.ray.distanceToPoint(A.copy(duif.position).setY(duif.position.y + .2)); if (m < .28) jaag(); }
  });
  function kies(nr) { if (nr !== gekozen && q > .1) straks = nr; else gekozen = nr; zelf = true; haak.gekozen?.(PRODUCTEN[nr]); }
  let kopDraai = 0, hadVast = 0, zit = 0, voorbij = false, landT = -9, haast = false; const trek = () => { if (vastNog <= 0) return false; vastNog = Math.min(vastNog, .7); return true; };
  function werp(mik) { if (s < 1.7 || s > 2.35 || t2 < .9) return; const u = gooien.gooi(mik); if (u) haak.worp?.(u); }
  function naarJoyce() { if (s < 5.7 || s > 6.35) return; t6 = Math.max(t6, 3.2); if (gooien.naarJoyce()) haak.joyce?.('gooi'); }
  function jaag() { if (weggejaagd || s < 2.5) return; weggejaagd = true; wegTijd = tijd; haak.weg?.(); }
  let weg = 0, rolt = 0, qT = 0, q = 0, straks = null, t2 = 0, t4 = 0, t6 = 0, t9 = 0, joyceF = 1, huppel = -9, hint = -9, hintNr = 0, volg = 0, klok = 0, vastNog = 0, hangt = 0, ronde = -1;

  // ---------- elke tel tekenen ----------
  const aanraak = document.documentElement.classList.contains('raak'); let s = 0, p0 = 0, doel = 0, tijd = 0, wasS = 0, vaart = 0, opRit = false; const o1 = new T.Vector3(), k1 = new T.Vector3(), o2 = new T.Vector3(), k2 = new T.Vector3(); let staand = false;
  const maat = () => { const b = canvas.clientWidth, h = canvas.clientHeight; if (!b || !h) return; gl.setSize(b, h, false); cam.aspect = b / h; staand = b / h < .85; gl.getDrawingBufferSize(licht.uMaat.value); };
  new ResizeObserver(maat).observe(canvas); maat();
  // Telefoon: zo dichtbij dat het hele computerscherm er net op past, en niet achter het logo (dat loopt tot 100 bij 60 punten)
  const schermPlek = b => {
    const B = canvas.clientWidth, v = Math.max(110, Math.min(klaar.vrij - 34, canvas.clientHeight)), a = B / v, half = Math.tan(20 * rad) * Math.max(1, Math.sqrt(1.05 / a));
    const d = Math.max(.632 / (.78 * 2 * half * a), .3555 / (.68 * 2 * half)), punt = 2 * d * half / v, hoog = .3555 / punt, breed = .632 / punt, rand = (v - hoog) / 2, zij = (B - breed) / 2;
    const neer = klem(62 - rand, 0, rand - 14), opzij = rand + neer < 60 ? klem(104 - zij, 0, zij - 12) : 0;
    b.o = [-3.3 + opzij * punt, 1.17 + neer * punt, -2.72 + d]; b.k = [-3.3 + opzij * punt, 1.075 + neer * punt, -2.72];
  };
  const beeld = (i, o, k) => { const b = staand && BEELD[i].t ? { ...BEELD[i], ...BEELD[i].t } : BEELD[i]; if (i === 9 && staand && klaar.vrij) schermPlek(b);   // dichter op het scherm, want daar veeg je over
    o.copy(V(...b.o)); k.copy(V(...b.k)); return b.h; };

  function zetAlles(dt) {
    // tijd van de dag
    const uur = s < 9.5 ? deel(s, 5.2, 6.9) + deel(s, 7.25, 8) : 0; zetTijd(uur);
    const loods = s > 9.5 ? 1 : deel(s, 6.35, 7.0), wand = 4 + 4 * loods; muur.position.x = wand;
    licht.uKamer.value.set(wand - .1, 3 + 2 * loods);
    // zon en schaduw volgen de zaal waar je bent
    const inHal = s > 8.56 && s < 9.5; hal.visible = inHal;
    const m = inHal ? A.set(40, 2, 0) : A.set(loods > .02 ? 2 : 0, .6, 0), z = inHal ? B.set(-.35, .85, .45) : B.set(licht.uZonR.value.x, licht.uZonR.value.y, -licht.uZonR.value.z);
    zon.target.position.copy(m); zon.position.copy(m).addScaledVector(z.normalize(), 16);
    const w = inHal ? 8.5 : loods > .02 ? 6.6 : 4.6, sc = zon.shadow.camera; if (sc.right !== w) { sc.left = -w; sc.right = w; sc.top = inHal ? 8 : 4; sc.bottom = inHal ? -8 : -4; sc.near = 1; sc.far = 34; sc.updateProjectionMatrix(); }

    // stap 1: jouw hand pakt het product (q: 0 = in de stelling, .5 = vingers dicht, 1 = in je hand). Zelf gekozen gaat het vanzelf, anders loopt het mee met scrollen
    const loopt = klem((s - 1.12) / .46);
    if (straks !== null) { qT = Math.min(qT, q) - dt * 1.5; if (qT <= .24 || loopt > .1) { gekozen = straks; straks = null; } } else if (zelf && s > .6 && s < 3) qT = Math.min(1, qT + dt / 1.5); else if (s < .6) { zelf = false; qT = Math.max(0, qT - dt * 2); }
    q = straks !== null ? qT : Math.max(qT, loopt); if (s < 1.86) t2 = 0; else t2 += dt; if (s > 2.3) t2 = Math.max(t2, 4.2);
    if (s < 1.1 && q === 0 && tijd - hint > 3.2) { hint = tijd; hintNr = [2, 4, 1, 3, 5, 0][Math.floor(tijd / 3.2) % 6]; }     // eentje wipt even op: tik mij aan
    pakbaar.forEach((p, i) => {
      const op = p === zweeft ? .045 : 0; p.hup = meng(p.hup || 0, op, 1 - Math.exp(-dt * 12)); p.visible = s < 8.6 || s > 9.5;
      p.position.copy(p.thuis); p.position.y += p.hup; p.rotation.set(0, p.draai + (p.hup * 9), 0); p.scale.setScalar(1.1);
      const h = tijd - hint; if (i === hintNr && h < .6 && s < 1.1 && !rustig) p.position.y += Math.sin(h / .6 * Math.PI) * .07;
    });

    // stap 3: de duif
    const p = pakbaar[gekozen], komt = Math.min(deel(s, 2.35, 2.72), klem((tijd - landT) / 1.1)), autoWeg = s > 3.42; if (s < 2.2) weggejaagd = false;
    if (s > 3.6) voorbij = weggejaagd; else if (voorbij && s < 3.3) { voorbij = weggejaagd = false; landT = tijd; haak.terug?.(); }       // kom je van beneden terug, dan is hij er gewoon weer
    const wandelt = s < 2.35 || weggejaagd && tijd - wegTijd > 3.4 || s > 9.5, terug = weggejaagd ? klem((tijd - wegTijd - 3.4) / 1.5) : 1; duif.visible = wandelt ? s < 8.4 || s > 9.5 : !(weggejaagd && tijd - wegTijd > 2.6);
    if (autoWeg && !weggejaagd && s < 4.4) { weggejaagd = true; wegTijd = tijd; haak.weg?.(); }
    if (duif.visible) {
      const land = V(-.02, 1.2, .232), t = tijd - wegTijd;
      if (wandelt && terug < 1) { duif.speel('vliegen'); duif.position.lerpVectors(V(3.4, 2.5, 1.2), V(-.32, 1.675, 2.5), zacht(terug)); duif.position.y += Math.sin(terug * Math.PI) * .25; duif.rotation.y = -1.9 * (1 - terug); }     // en na een tijdje komt hij gewoon terug
      else if (wandelt) {                                                                       // hij woont hier: heen en weer op de bovenste plank, af en toe kijkt hij rond
        const c = tijd % 15, loop = c < 3 ? c / 3 : c < 7.5 ? 1 : c < 10.5 ? 1 - (c - 7.5) / 3 : 0, stapt = c < 3 || c > 7.5 && c < 10.5, kijkt = stapt ? (c < 3 ? 90 : -90) : 0;
        duif.speel(stapt ? 'trippelen' : 'rondkijken', false, .3); duif.position.copy(V(meng(-.32, .6, loop), 1.675, 2.5)); let d = kijkt * rad - duif.rotation.y; duif.rotation.y += d * (1 - Math.exp(-dt * 7));
      } else if (weggejaagd) { duif.speel('wegvliegen', true, .1); duif.position.copy(land).add(A.set(-t * t * .55, 0, -t * .35)); duif.rotation.y = -.5 - t * .2; }
      else if (komt < 1) { duif.speel('vliegen'); duif.position.lerpVectors(V(.4, 1.72, 2.4), land, komt); duif.position.y += Math.sin(komt * Math.PI) * .5; duif.rotation.y = -.35 * (1 - komt); }
      else { duif.speel(gekozen === 2 && s > 2.86 ? 'pakken' : 'rondkijken'); duif.position.copy(land); duif.rotation.y = 0; }      // poten stil op de rand; 'trekken' uit de game loopt achteruit en dat zweeft hier
      duif.mixer.update(rustig ? dt * .5 : dt);
    } else duif.nu = null;
    // stap 4: dicht, tape, label, en daarna naar de rollenbaan
    // t4 loopt zolang je blijft staan: 0-1 flappen, 1.3-2.6 tape, 2.9-4 label, 6 doos weg, 7-8 een nieuwe. Loop je door, dan maakt hij hem snel af.
    const was4 = t4; if (p0 < 3.72) t4 = 0; else if (p0 < 4.18) t4 += p0 > 3.8 ? dt * (haast ? 2.6 : 1) : 0; else if (p0 > 4.5) t4 = 4.6; else t4 = t4 > 5.9 ? t4 + dt * 7 : Math.min(4.6, t4 + dt * 14); if (t4 > 8.2) t4 = 0;
    if (was4 < 4 && t4 >= 4 && t4 < 5 && p0 < 4.4) { muntTijd = tijd; haast = false; haak.verstuurd?.(); }      // Faster! geldt tot de volgende munten
    weg = deel(p0, 4.24, 4.62); rolt = deel(s, 8.2, 8.52); const nieuw4 = t4 > 6.95;
    doos.stand(nieuw4 ? 0 : klem((t4 - .15) / .95), nieuw4 ? 0 : klem((t4 - 1.45) / 1.1), nieuw4 ? 0 : klem((t4 - 3.3) / .25)); doos.visible = s < 9.5;
    zit = meng(zit, duif.visible && !weggejaagd && !wandelt && komt > .82 ? 1 : 0, 1 - Math.exp(-dt * 11)); if (zit > .002 && t4 === 0) doos.zetFlappen(OPEN.map((o, i) => i === 2 ? meng(o, 128, zit) : o));      // zijn gewicht duwt de achterflap opzij
    for (let i = 0; i < 16; i++) {
      const t = tijd - muntTijd - i * .018, a = i * 2.4, leeft = t > 0 && t < 1.15 && p0 < 4.9 && p0 > 3.7;
      dummy.position.copy(V(.05 + Math.cos(a) * t * (.35 + i % 4 * .12), 1.26 + t * (2.5 + i % 5 * .22) - t * t * 3.1, Math.sin(a) * t * .5)); dummy.rotation.set(t * 9 + i, i, t * 7); dummy.scale.setScalar(leeft ? klem((1.15 - t) * 5) : 0); dummy.updateMatrix(); munten.setMatrixAt(i, dummy.matrix);
    }
    munten.instanceMatrix.needsUpdate = true; munten.visible = tijd - muntTijd < 1.6;

    // stap 5: de robot ploft op de bank en tapet zelf
    const r = s > 9.5 ? 1 : klem((s - 4.5) / .32); houder.visible = r < .12; houder.scale.setScalar(1 - klem(r / .12) * .9);
    robot.visible = r >= .1; robot.scale.setScalar(Math.max(.01, veer((r - .1) / .9)));
    lift = meng(lift, vastNog > 0 ? .1 : 0, 1 - Math.exp(-dt * 5)); boven.position.copy(bp0).addScaledVector(opW, lift); stang.scale.y = Math.max(.01, lift / .1); lamp.position.set(S.x - .75, armTop + lift + .015, S.z);
    doos2.visible = r > .55; if (s < 4.65) { klok = 0; ronde = -1; }                         // elke ronde loopt hij halverwege het tapen vast; even later schiet hij los
    if (vastNog > 0) { vastNog -= dt; if (vastNog <= 0) haak.vast?.(false); } else klok += dt;
    if (s > 4.9 && s < 5.9) { if (vastNog <= 0 && klok % 7.5 > 2.2 && klok % 7.5 < 2.6 && ronde !== Math.floor(klok / 7.5)) { ronde = Math.floor(klok / 7.5); vastNog = 5; haak.vast?.(true); } } else vastNog = 0;
    const c = klok % 7.5, vast2 = vastNog > 0; hangt = meng(hangt, vast2 ? 1 : 0, 1 - Math.exp(-dt * 7)); if (hangt < .002) hangt = 0;
    if (doos2.visible) {
      const in2 = veer((r - .55) / .45), f = klem(c / .9), t = klem((c - 1.4) / 1.1), l = klem((c - 3.1) / .3), gaat = zacht((c - 4.4) / 1.2), nieuw = zacht((c - 6.2) / .6);
      const weer = c > 6; doos2.stand(weer ? 0 : f, weer ? 0 : t, weer ? 0 : l); doos2.rotation.set(0, 0, 0); doos2.visible = s < 7.4 || s > 9.5;
      doos2.position.copy(V(0, .8, 0)); doos2.scale.setScalar(Math.max(.001, in2 * (weer ? nieuw : 1 - gaat))); if (!weer) doos2.position.y += gaat * .5;
      const bij = zacht((c - .9) / .5) * (1 - zacht((c - 2.7) / .7)), z3 = -meng(.22, -.22, t), zw = Math.sin((5 - vastNog) * 3.1);
      arm(meng(meng(rust.x, 0, bij), .1 + .12 * zw, hangt), meng(meng(rust.z, z3, bij), .05 + .04 * Math.sin(tijd * 6.2), hangt));
      if (hangt) {                                                                     // vast: de doos hangt met zijn rand aan de kop en zwaait mee
        robot.updateMatrixWorld(true); kopT.getWorldPosition(C); doos2.rotation.set((-.1 - .03 * Math.cos(tijd * 3.1)) * hangt, -zw * .21 * hangt, -zw * .05 * hangt);
        doos2.position.lerp(C.sub(o2.set(0, .4, .17).applyEuler(doos2.rotation)), hangt);
      }
      lamp.geometry = lampMat[vast2 && Math.sin(tijd * 9) > -.3 ? 1 : 0];
    } else arm(rust.x, rust.z);
    onderDoos[1].position.copy(doos2.position).setY(.8035); onderDoos[1].visible = doos2.visible && doos2.scale.x > .7 && doos2.position.y < .9; plekJ.visible = s > 9.5 || s > 5.5;

    // stap 6: Joyce
    const j = s > 9.5 ? 1 : klem((s - 5.35) / .3); tafel.visible = j > 0; tafel.scale.setScalar(Math.max(.01, veer(j))); joyce.visible = s > 9.5 || s > 5.55; doosJ.visible = j > .8;
    if (joyce.visible) {
      const hier = s > 5.72 && s < 6.4 || s > 9.7, vangt = gooien.joyceBezig; if (hier && !t6) werkJ.groet(); t6 = hier ? t6 + dt : 0; gooien.herstel(); const zwaait = werkJ.beweeg(dt, hier, vangt, rustig); joyceF = meng(joyceF, zwaait ? 1 : 0, 1 - Math.exp(-dt * (vangt ? 11 : 6))); joyce.position.copy(V(meng(-2.975, -2.75, joyceF), 0, meng(-.08, .02, joyceF)));
      const naarJou = Math.atan2(cam.position.x - joyce.position.x, cam.position.z - joyce.position.z), kijkt = -90 * rad + ((naarJou + 90 * rad + Math.PI) % (2 * Math.PI) - Math.PI) * joyceF; joyce.rotation.y = kijkt; const op = s > 9.5 ? 1 : veer((s - 5.55) / .25); joyce.scale.setScalar(Math.max(.01, op)); joyce.mixer.update(dt); werkJ.volg(); gooien.joyceWerk(joyce, dt, rustig, w => haak.joyce?.(w));
    } else { t6 = 0; gooien.stopJoyce(); }

    ploeg.werk(dt, s, rustig, tijd);
    // dozen rollen achter elkaar over de baan, onder de scanner door naar het luik
    opBaan.forEach((m, i) => {
      const f = (tijd * .42 + i * 1.42) % 5.68, x = 3.3 + f; m.visible = (s > 6.5 && s < 8.05 || s > 9.5) && x < wand - .05 && f < 4.6; m.position.copy(V(x, 1.045, -2.4)); m.rotation.y = (i % 2 - .5) * .12;
    });
    // stofjes zweven door het zonlicht
    stof.visible = s < 7.2 || s > 9.5; if (stof.visible && !rustig) { for (let i = 0; i < stof.count; i++) { const a = i * 2.399, l = (v, n) => ((v % n) + n) % n; dummy.position.copy(V(-3.6 + l(i * .737 + tijd * .035, 5.6), .5 + l(i * .513 - tijd * (.02 + i % 5 * .006), 2), -1.4 + l(i * .331, 3.6) + Math.sin(tijd * .4 + a) * .12)); dummy.quaternion.copy(cam.quaternion); dummy.scale.setScalar(.5 + (.5 + .5 * Math.sin(tijd * (.5 + i % 4 * .2) + a)) * .9); dummy.updateMatrix(); stof.setMatrixAt(i, dummy.matrix); } stof.instanceMatrix.needsUpdate = true; }

    // de berg valt zodra je de hal binnenkomt; ben je weg, dan is de hal weer leeg
    if (s < 8.57 || s > 9.7) { bergT = 0; bergVast = false; t9 = 0; } else { t9 += dt; zetBerg(dt); }
    // de scanners in de hal
    licht.uScan.value.set(meng(-.22, .62, .5 + .5 * Math.sin(tijd * .55)), meng(-.2, .58, .5 + .5 * Math.sin(tijd * .47 + 2)), inHal ? klem((bergT - valKlaar + .6) / .8) : 0, 0);
    licht.uAvond.value = s < 8.6 ? deel(s, 7.3, 7.9) : 0; licht.uBelicht.value = 1.2 - .42 * licht.uAvond.value * (1 - deel(s, 8.1, 8.5)); scherm.visible = s > 6.5 && s < 9.3 || s > 9.6;
  }

  function camera(dt) {
    // bij elk blok staat de camera even stil, ertussen loopt hij
    let i = klem(Math.floor(p0), 0, BEELD.length - 1), f = p0 - i; const j = Math.min(i + 1, BEELD.length - 1); let sprong = false;
    if ((i === 9 || i === 10) && j !== i) { sprong = true; }
    f = zacht((f - .14) / .72);
    let h; if (sprong) { const n = p0 - i < (i === 9 ? .56 : .5) ? i : j; h = beeld(n, o1, k1); if (n === 9) { const u = klem((p0 - 9.1) / .4); beeld(9, o1, k1); o2.copy(V(5.9, 1.55, -2.0)); k2.copy(V(8.4, 1.15, -2.45)); if (u > 0) { const u1 = zacht(u / .55), u2 = klem((u - .5) / .5); o2.copy(V(3.3, 1.75, -2.25)); k2.copy(V(8.4, 1.0, -2.4)); o1.lerp(o2, u1); o1.y += Math.sin(u1 * Math.PI) * .2; k1.lerp(k2, zacht(u / .42)); o2.copy(V(7.5, 1.52, -2.4)); o1.lerp(o2, u2 * u2 * (1.6 - .6 * u2)); k1.lerp(k2.copy(V(10, 1.4, -2.4)), u2); h = meng(h, 62, u); } } else if (n === 10 && !rustig) { const u = Math.min(zacht((p0 - 9.6) / .34), zacht((t9 - .4) / 3.8)); o2.copy(V(40.1, .7, -7.6)); k2.copy(V(40.1, 6.6, 0)); o1.lerpVectors(o2, o1, u); k1.lerpVectors(k2, k1, u); h = meng(70, h, u); o1.x += Math.sin(tijd * 47) * .012 * schud; o1.y += Math.sin(tijd * 53) * .02 * schud; } }
    else { const h1 = beeld(i, o1, k1), h2 = beeld(j, o2, k2); h = meng(h1, h2, f); o1.lerp(o2, f); const top = Math.sin(f * Math.PI); o1.y += top * (i === 8 ? .3 : .12); k1.lerp(k2, f); if (i === 8) k1.y += top * .45; }
    if (!rustig) { o1.x += Math.sin(tijd * .5) * .012 + mx0 * .09; o1.y += Math.sin(tijd * .8) * .007 - my0 * .05; }
    // pak je iets, dan stap je naar de stelling en weer terug
    if (q > 0 && q < 1 && s < 2) { const n = zacht(q / .36) * (1 - zacht((q - .56) / .44)), t = pakbaar[gekozen].thuis; o1.lerp(o2.set(t.x - .1, 1.6, t.z + .8), n); k1.lerp(k2.set(t.x - .02, 1.06, t.z), n * .85); }
    if (hangt && s > 4.8 && s < 5.6) { o1.lerp(o2.copy(V(-.28, 1.66, -.78)), hangt * .8); k1.lerp(k2.copy(V(.08, 1.08, .05)), hangt * .6); }     // vast? dan buk je je erover
    // kies je iets, dan loopt de camera ernaartoe
    volg = meng(volg, zelf ? klem(pakbaar[gekozen].thuis.x - .15, -2.6, 2.6) : 0, 1 - Math.exp(-dt * 4)); const mee = volg * klem(1.35 - Math.abs(s - 1) * 2.4) * (1 - zacht(q / .36) * (1 - zacht((q - .56) / .44))); o1.x += mee; k1.x += mee;
    cam.position.copy(o1); cam.lookAt(k1);
    const b = canvas.clientWidth, hh = canvas.clientHeight;
    cam.fov = staand ? klem(2 * Math.atan(Math.tan(h * rad / 2) * .74 / Math.min(cam.aspect, .74)) / rad, h, 84) : h;
    // de tekst staat links (computer) of onderin (telefoon); het beeld schuift daarvoor een stukje op
    // telefoon rechtop: het onderwerp komt midden in het vrije stuk boven de tekst (klaar.vrij), de rest loopt onder de ondergrond door
    if (staand && klaar.vrij) { const v = Math.max(110, Math.min(klaar.vrij - 34, hh)); cam.aspect = b / v; cam.fov = klem(2 * Math.atan(Math.tan(h * rad / 2) * Math.max(1, Math.sqrt(1.05 / cam.aspect))) / rad, h, 84); cam.setViewOffset(b, v, 0, 0, b, hh); }
    else if (staand) cam.setViewOffset(b, hh, 0, hh * .15, b, hh); else cam.setViewOffset(b, hh, -b * .13, 0, b, hh);
    cam.updateProjectionMatrix();
  }

  // ---------- wat jouw handen doen ----------
  const yaw = new T.Quaternion(), P1 = new T.Vector3(), P2 = new T.Vector3(), Q1 = new T.Quaternion(), Q2 = new T.Quaternion(), NEE = new T.Quaternion(), draaiY = new T.Quaternion(), c = hand.c, opDoos = (d, x, y, z) => d.localToWorld(V(x, y, z));
  const korte = nr => PRODUCTEN[nr][0].slice(2), hou = () => staand ? P2.copy(hand.inKamer(.05, -.11, .6)) : P2.copy(hand.inKamer(.1, -.17, .6));
  const legNeer = (m, p, qp, draai, schaal = .72) => { m.position.copy(p); m.quaternion.copy(qp).multiply(draaiY.setFromAxisAngle(OP, -draai * rad)); m.scale.setScalar(schaal); };
  function omProduct(h, nr, p, qp, modus, o) { const n = korte(nr); hand.pak(h, modus, n, p, qp, 'houd_' + n, o); if (nr === 2) hand.pak(links, modus, n, p, qp, 'houd_theepot', o); }
  // brengt iets boven de doos en laat het los: u loopt van 0 (nog bij je) tot 1 (los)
  const LIG = [[0, .02], [-.13, .1], [.13, -.1]];
  duif.clip.pakken.timeScale = .6; duif.clip.trippelen.timeScale = .79;      // stapjes even snel als hij over de plank gaat
  const snavel = duif.getObjectByName('punt_snavel'), bek = new T.Vector3(), randen = new Map();
  const rand = (p, draai) => { if (!randen.has(p)) { const m = p.clone(); m.position.set(0, 0, 0); m.quaternion.setFromAxisAngle(OP, -draai * rad); m.scale.setScalar(.72); m.updateMatrixWorld(true); const k = new T.Box3().setFromObject(m), v = new T.Vector3(); let best = -9, y = 0, z = 0;
      m.traverse(o => { const g = o.isMesh && o.geometry.attributes.position; for (let i = 0; g && i < g.count; i++) { v.fromBufferAttribute(g, i).applyMatrix4(o.matrixWorld); if (v.y - v.z > best) { best = v.y - v.z; y = v.y; z = v.z; } } });      // de rand aan zijn kant
      randen.set(p, p === pakbaar[2] ? new T.Vector3(0, k.max.y - .012, 0) : new T.Vector3((k.min.x + k.max.x) / 2, y - .01, z + .014)); } return randen.get(p); };
  function inDoos(m, draai, plek, t, valt) { const [x, z] = LIG[plek], v = klem(t / .2), y = meng(.4, .016, v * v) + (v === 1 ? Math.sin(klem((t - .2) / .16) * Math.PI) * .02 : 0); legNeer(m, opDoos(doos, x, valt ? y : .016, z), doos.quaternion, draai, .72 * doos.scale.x); }

  function metHanden(dt) {
    hand.begin(); const e = new T.Euler().setFromQuaternion(hand.camQ, 'YXZ'); yaw.setFromAxisAngle(OP, e.y); const vooruit = V(0, 0, 1).applyQuaternion(yaw), opzij = V(1, 0, 0).applyQuaternion(yaw);
    const p = pakbaar[gekozen], doosDicht = t4 > 1.05 && t4 < 6.95;

    // de doos: je draagt hem naar binnen, zet hem op de bank, en later rolt hij weg
    const neer = deel(s, .3, .5), til = t4 > 6 && t4 < 8.2 ? zacht((t4 - 6.15) / .65) * (1 - zacht((t4 - 7.05) / .75)) : 0; NEE.identity();
    P1.copy(V(0, .8, 0));
    if (neer < 1) { const op = zacht((neer - .7) / .3); doos.zetFlappen(OPEN.map((o, i) => meng(-90, o, op))); P2.copy(hand.inKamer(staand ? .0 : .13, staand ? (klaar.vrij ? -.2 : -.15) : -.33, staand ? (klaar.vrij ? .74 : .98) : .82)); P2.y += Math.sin(tijd * 1.6) * .005; P1.lerpVectors(P2, P1, neer); P1.y += Math.sin(neer * Math.PI) * .12; doos.quaternion.copy(yaw).slerp(NEE, neer); doos.scale.setScalar(meng(.66, 1, neer)); }
    else { doos.quaternion.identity(); doos.scale.setScalar(1); }
    if (til) P1.lerp(P2.copy(hand.inKamer(.02, -1.15, .5)), til);
    if (weg > 0 || rolt > 0) { P1.copy(V(meng(0, 2.55, weg) + rolt * 5.6, meng(.8, 1.045, weg) + Math.sin(weg * Math.PI) * .75, meng(0, -2.4, weg))); doos.rotation.y = -weg * Math.PI / 2; }
    doos.position.copy(P1); doos.updateMatrixWorld(true);
    if (neer < .8) for (const h of hand.beide) hand.vlak(h, 'draag', opDoos(doos, .25 * h.kant, .23, -.07), V(h.kant, 0, 0).applyQuaternion(doos.quaternion), V(0, .38, 1).applyQuaternion(doos.quaternion), 'reiken', { duur: .4, ruim: .055 });
    gooien.werk(dt, s, t2, doosDicht, rustig);
    if (til > 0 || t4 > 5.85 && t4 < 6.2 || t4 > 7 && t4 < 7.95) for (const h of hand.beide) hand.vlak(h, 'doosweg', opDoos(doos, .25 * h.kant, .22, -.04), V(h.kant, 0, 0), V(0, .3, 1), 'reiken', { duur: .3, ruim: .055 });
    onderDoos[0].position.copy(doos.position).add(A.set(0, .003, 0)); onderDoos[0].visible = neer === 1 && weg < .04 && til < .05 && s < 9.5;

    // het product: uit de stelling, in je hand, in de doos
    const heeft = q > .5, los2 = .62; let modus = 'reik' + gekozen;
    if (q > 0 && t2 < los2 && s < 2.4) {
      const uit = zacht((q - .5) / .14), bijJou = zacht((q - .6) / .4), boven = zacht(t2 / .5); P1.copy(p.thuis); if (gekozen !== 2) P1.z += .02; P1.y += uit * .17; P1.z += uit * .06;
      if (!heeft) { P1.y += .015; }
      P1.lerp(hou(), bijJou); Q1.identity().slerp(yaw, Math.max(bijJou, 0)); if (bijJou === 1 && !boven) Q1.multiply(draaiY.setFromAxisAngle(OP, Math.sin(tijd * 1.1) * .22)); P1.y += Math.sin(tijd * 1.7) * .004 * bijJou;
      if (boven > 0) { P1.lerp(P2.copy(V(0, 1.235, .02)), boven); P1.y += Math.sin(boven * Math.PI) * .06; }
      legNeer(p, P1, Q1, PRODUCTEN[gekozen][1], meng(1.1, .72, zacht((q - .05) / .4)));
      if (q > .03) {                                                                       // eerst boven de bakrand, dan erin
        const erin = zacht((q - .3) / .18), reik = zacht(q / .34); P2.copy(P1); P2.y += (1 - erin) * .13; P2.z += (1 - erin) * .1; const bakT = 1 - zacht((q - .58) / .15);
        const o = { duur: .32, over: .16, elleboog: bakT > 0 && q > .02 ? c(.3, -.3, -.02) : null };
        if (reik > .02 && neer >= .8) omProduct(rechts, gekozen, P2, Q1, modus, { ...o, ...(q < .4 ? { } : {}) }); if (q < .4 && neer >= .8) for (const h of gekozen === 2 ? hand.beide : [rechts]) h.w.speel('reiken', true, .12);
      }
    } else if (s >= 1.3 && s < 9.5) {
      inDoos(p, PRODUCTEN[gekozen][1], 0, t2 - los2, s < 2.4); p.visible = !doosDicht && s < 4.3;
      if (s > 2.86 && s < 3.72 && (weggejaagd || tijd - landT > 1.1)) {                                                          // de duif trekt je product omhoog; jaag hem weg en het valt terug
        let f = zacht(Math.min(deel(s, 2.86, 2.97), (tijd - landT - 1.1) / .5));
        if (gekozen === 2) { const k = duif.clip.pakken, u = duif.nu === 'pakken' ? k.time / k.getClip().duration : 0; f *= u < .4 ? 0 : u < .5 ? zacht((u - .4) / .1) : u < .7 ? 1 : 1 - klem((u - .7) / .13) ** 2; }      // de theepot is te zwaar: hij pikt hem op en verliest hem weer
        if (weggejaagd) f = hadVast * (1 - klem((tijd - wegTijd) / .35) ** 2); else hadVast = f;
        if (!weggejaagd) { duif.updateMatrixWorld(true); snavel.getWorldPosition(bek); if (gekozen === 2) bek.y = Math.min(bek.y, 1.3); snavel.parent.getWorldPosition(P1); kopDraai = Math.atan2(bek.x - P1.x, bek.z - P1.z); }
        const g = rand(p, PRODUCTEN[gekozen][1]); Q1.setFromAxisAngle(OP, kopDraai * f).multiply(Q2.setFromAxisAngle(A.set(1, 0, 0), .03 * f)); P1.copy(g).applyQuaternion(Q1); P1.subVectors(bek, P1);            // de rand van het product zit in zijn snavel
        p.position.lerp(P1, f); p.quaternion.premultiply(Q1);
      }
    }
    // en de rest van de bon: links iets, rechts iets
    let n = 0; erbij.forEach(m => {
      m.visible = false; if (m.nr === gekozen || n > 1) return; const k = n++, van = [1.25, 2.55][k], h = [links, rechts][k], t = t2 - van; if (t <= 0 || s < 1.86 || s > 4.3) return;
      m.visible = !doosDicht; const [x, z] = LIG[k + 1], draai = PRODUCTEN[m.nr][1] * h.kant;
      if (t < .75) { P1.copy(hand.inKamer(.34 * h.kant, -.62, .4)).lerp(P2.copy(V(x * .8, 1.235, z)), zacht(t / .62)); P1.y += Math.sin(zacht(t / .62) * Math.PI) * .1; legNeer(m, P1, yaw, draai); if (!gooien.zwaait) hand.pak(h, 'bij' + k, korte(m.nr), P1, yaw, undefined, { duur: .12 }); }
      else inDoos(m, draai, k + 1, t - .75, true);
    });

    // kssst! je slaat naar de duif
    const kst = tijd - wegTijd; if (weggejaagd && kst < .62 && s > 2.4 && s < 3.6) { const f = zacht(kst / .42); hand.stuur(rechts, 'kst', hand.inKamer(meng(.42, -.06, f), meng(-.3, -.06, f), meng(.45, .66, f)), Q1.copy(hand.camQ).multiply(kijkQ(c(meng(.3, -.55, f), .8, .6), c(.35, .45, -.8))), 'gooien', { duur: .16, los: true, vast: .3 }); }

    // vouwen, tapen, label
    tapeRol.visible = false;
    if (p0 > 3.72 && p0 < 4.2 && t4 < 6) {
      if (t4 < 1.28) for (const h of hand.beide) {                                          // tegen de buitenkant van de zijflappen: omhoog en dan plat
        const w = doos.hoek[h.kant > 0 ? 1 : 0] * rad, u = h.kant, r = P1.set(Math.sin(w) * u, Math.cos(w), 0), nn = P2.set(Math.cos(w) * u, -Math.sin(w), 0);
        const pt = opDoos(doos, .245 * u, .405, -.05).addScaledVector(r, .13); hand.vlak(h, 'flap', pt, nn.clone(), V(0, 0, 1).addScaledVector(r, .35), 'flap_duwen', { duur: .3, los: true, ruim: .012 });
      }
      if (t4 > 1.12 && t4 < 2.78) {
        const f = klem(klem((t4 - 1.45) / 1.1) * 1.25 - .12), kom = zacht((t4 - 1.12) / .3), gaat = zacht((t4 - 2.56) / .22);
        P1.copy(hand.inKamer(.36, -.6, .4)).lerp(opDoos(doos, 0, .4135 + .0527 - .03 * f * f * 0, .24 - .48 * f - .02), kom * (1 - gaat)); tapeRol.visible = true; tapeRol.position.copy(P1); tr.rotation.set(-f * 9, 0, Math.PI / 2, 'XYZ');
        hand.pak(rechts, 'tape', 'tape', P1, Q1.setFromAxisAngle(A.set(1, 0, 0), -40 * rad), 'houd_tape', { duur: .16, elleboog: c(.62, -.42, .12) });
        if (t4 > 1.3) hand.vlak(links, 'bovenop', opDoos(doos, -.15, .415, -.06), OP, V(.25, 0, 1), 'flap_duwen', { duur: .25, los: true });
      }
      const l = doos.label;
      if (t4 > 2.8 && t4 < 3.5) {
        const kom = zacht((t4 - 2.85) / .4), druk = zacht((t4 - 3.3) / .18); P1.copy(hand.inKamer(.4, -.55, .4)).lerp(opDoos(doos, .13, meng(.53, .4155, druk), -.1), kom); l.visible = true; l.position.copy(P1).sub(doos.position); l.rotation.set((1 - druk) * .25, 5 * rad, 0);
        hand.pak(rechts, 'label', 'label', P1, Q1.setFromAxisAngle(OP, 130 * rad), 'houd_label', { duur: .14 });
      } else if (t4 >= 3.5 && t4 < 4.25) hand.vlak(rechts, 'druk', opDoos(doos, .13, .417, -.1 + Math.sin((t4 - 3.5) * 5) * .02), OP, V(-.35, 0, 1), 'label_aandrukken', { duur: .16, los: true, vast: .6 });
    }

    // de robot zit vast: trekken!
    if (vastNog > .15 && vastNog < 4.3 && s > 4.8 && s < 5.6) { doos2.updateMatrixWorld(true); for (const h of hand.beide) hand.vlak(h, 'trek', opDoos(doos2, .25 * h.kant, .2, -.06), V(h.kant, 0, 0).applyQuaternion(doos2.quaternion), V(0, .2, 1).applyQuaternion(doos2.quaternion), 'reiken', { duur: .35, ruim: .055 }); }

    // Joyce zwaait, jij zwaait terug
    if (t6 > .7 && t6 < 2.9 && werkJ.c < 2.9 && !rustig && !gooien.joyceBezig && s > 5.72 && s < 6.4) { const w = Math.sin(t6 * 9.5) * .34; hand.stuur(rechts, 'zwaai', hand.inKamer((staand && klaar.vrij ? .17 : .23) + w * .06, staand ? (klaar.vrij ? -.17 : -.13) : -.21, .62), Q1.copy(hand.camQ).multiply(kijkQ(c(w, 1, .12), c(0, -.12, -1).negate().multiplyScalar(-1))), 'label_aandrukken', { duur: .4, los: true, vast: 1 }); }

    // de volgende ochtend: proost
    beker.visible = s > 9.55; if (beker.visible) { const hef = .5 - .5 * Math.cos(klem((tijd % 7) / 2.6) * Math.PI * 2); P1.copy(hand.inKamer(staand ? .1 : .2, (staand ? -.13 : -.22) + hef * .07, .58)); Q1.copy(yaw).multiply(Q2.setFromAxisAngle(A.set(1, 0, 0), hef * .22)); legNeer(beker, P1, Q1, 25); hand.pak(rechts, 'proost', 'mok', P1, Q1, 'houd_mok', { duur: .4 }); }
    // punt 5: elke bestelling anders
    bonnen.werk(dt, p0 < 4.5 || p0 > 5.6 ? 0 : deel(p0, 4.56, 4.8) * (1 - deel(p0, 5.22, 5.48)), p0 > 4.7 && p0 < 5.2, tijd, mx0, my0, rustig, b => haak.bon?.(b));

    if (gooien.zwaait) gooien.zwaai(); gooien.worp(dt);
    hand.werk(dt);
  }

  const klaar = { vrij: 0, ploeg, joyce, werkJ, hand, doos, doos2, zet(x) { if (Math.abs(x - doel) > 1.5) s = naarS(p0 = x); doel = x; }, spring(x) { doel = p0 = x; s = naarS(x); }, kies, jaag, toon, schuif, laad, trek, werp, naarJoyce, bonnen, gooien, volgendeBon: () => bonnen.volgende(), vlug() { haast = true; }, get s() { return p0; }, wereld, cam, gl,
    teken(dt = .016) {
      tijd += dt; const stap = doel - p0, weg = Math.abs(stap), heen = stap > 0, glad = 1 - Math.exp(-dt * 7);
      // over de band en door de nacht: altijd in hetzelfde rustige tempo, hoe hard je ook scrolt
      const tempo = rustig || !weg ? 0 : heen ? (p0 >= 9 && p0 < (doel > 10.02 ? 10 : 9.97) ? .19 : p0 >= 10 && p0 < 10.97 ? .4 : 0) : p0 > 9.03 && p0 <= 11 ? .62 : 0;
      vaart = tempo ? vaart + (tempo - vaart) * (1 - Math.exp(-dt * 3.5)) : 0;
      if (tempo && weg > .25) { if (!opRit) haak.rit?.(opRit = true); } else if (opRit && (!tempo || weg < .04)) haak.rit?.(opRit = false);
      let zet = Math.min(weg * glad, tempo ? vaart * dt : (aanraak ? 2.4 * (weg > 1.05 ? 4 : 1) : 99) * dt);
      if (!tempo && !rustig) { const grens = heen ? [9, 10].find(g => p0 < g && p0 + zet > g) : p0 > 11 ? 11 : 0; if (grens) zet = Math.abs(grens - p0); }      // niet over het begin van de rit heen schieten
      p0 = rustig ? doel : p0 + Math.sign(stap) * zet; if (Math.abs(doel - p0) < .0005) p0 = doel; s = naarS(p0); zetAlles(dt); camera(dt); metHanden(dt); wasS = s; haak.stap?.(p0); for (const d of [doos, doos2, doosJ]) d.klaarFlappen(); gl.render(wereld, cam); } };
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); loopt = false; haak.kapot?.(); });
  let wees = null, vorig = 0, loopt = true, traag = .016, beelden = 0, scherp = gl.getPixelRatio(), som = 0, tel = 0, zwaar = 0;
  if (telefoon) gl.shadowMap.autoUpdate = false;
  const stop = () => { loopt = false; gl.setAnimationLoop(null); haak.kapot?.(); gl.forceContextLoss(); };
  document.addEventListener('visibilitychange', () => { vorig = 0; });
  // telefoon: trekt hij het niet, dan binnen een halve seconde lichter; en trekt hij het dan nog niet, dan de stilstaande beelden in plaats van een pagina die vastloopt
  const rem = ms => {
    beelden++; if (beelden < 4 || !ms) return; som += ms; tel++; if (som < 500 || tel < 3) return;
    const gem = som / tel; som = tel = 0; if (gem < 30) { zwaar = 0; return; }
    if (gem > 250) { if (++zwaar > 1) stop(); else { scherp = .6; gl.setPixelRatio(scherp); maat(); } return; }      // hopeloos traag: niet blijven proberen
    if (scherp > .6) { scherp = Math.max(.6, scherp * (gem > 60 ? .6 : .8)); gl.setPixelRatio(scherp); maat(); return; }
    if (gem > 90 && ++zwaar > 3) stop();
  };
  gl.setAnimationLoop(t => {
    if (!loopt || telefoon && vorig && t - vorig < 11) return; const echt = vorig ? t - vorig : 0, dt = vorig ? Math.min(.05, (t - vorig) / 1000) : .016; vorig = t;
    const wijst = !telefoon && s < 1.45 ? raak(pakbaar.slice(0, 8)) || null : null, nu = wijst || (s > .5 && s < 1.1 && q === 0 && tijd - hint < .7 ? pakbaar[hintNr] : null);      // het product dat opwipt licht op
    if (nu !== zweeft) { zweeft?.traverse(m => m.isMesh && (m.material = warm)); nu?.traverse(m => m.isMesh && (m.material = licht2)); zweeft = nu; } if (wijst !== wees) { wees = wijst; document.body.style.cursor = wijst ? 'pointer' : ''; }
    if (telefoon) gl.shadowMap.needsUpdate = beelden % 2 === 0 || beelden < 3;      // schaduw om het andere beeld: dat zie je niet en het scheelt veel
    klaar.teken(dt);
    if (telefoon) return rem(echt);
    // hapert het, dan een stapje minder scherp
    traag += (dt - traag) * .04; if (++beelden > 70 && traag > .029 && scherp > .7) { scherp *= .8; gl.setPixelRatio(scherp); maat(); beelden = 0; traag = .016; }
  });
  klaar.pauze = x => { loopt = !x; vorig = 0; };
  return klaar;
}
