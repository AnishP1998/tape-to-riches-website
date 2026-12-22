// Het magazijn van Tape to Riches op de website. De plek op de pagina (s = nummer van het blok, met tussenstappen) bepaalt alles:
// waar de camera staat, hoe laat het is en wat er gebeurt. Terug scrollen draait het dus netjes terug.
import * as T from './three.min.js';
import { V, rad, telefoon, licht, zetTijd, materiaal, warm, model, blok, rol, verf, smelt, vormVan, figuur } from './wereld.js';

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
  { o: [-.55, 1.9, -1.15], k: [-.02, .92, .12], h: 44 },                                                // 2 in de doos
  { o: [.95, 1.42, -1.25], k: [-.08, 1.02, .05], h: 42 },                                               // 3 de duif
  { o: [-.75, 1.62, -1.0], k: [.0, 1.0, .02], h: 42 },                                                  // 4 tape en label
  { o: [-.9, 1.75, -1.35], k: [.32, 1.05, .1], h: 46 },                                                 // 5 robot
  { o: [-1.35, 1.6, -1.35], k: [-3.25, 1.02, .25], h: 48 },                                             // 6 Joyce
  { o: [-2.35, 2.3, -2.6], k: [3.6, .8, 1.3], h: 62, t: { o: [-2.35, 2.2, -2.5], k: [2.6, 1.25, 1.35] } },                                                // 7 de muur
  { o: [-3.1, 1.24, -1.56], k: [-3.23, 1.09, -2.72], h: 40, t: { o: [-3.3, 1.2, -1.3], k: [-3.3, 1.06, -2.72] } },                                              // 8 de computer
  { o: [40.1, 1.55, -9.2], k: [40.1, 2.55, 0], h: 54 },                                                 // 9 de pakketberg
  { o: [-.6, 2.05, -2.55], k: [1.2, 1.0, 1.6], h: 60 },                                                 // 10 de volgende ochtend
];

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
  [[-3.1, .55, .3, .45], [-2.55, .36, .22, .4], [-.85, .62, .26, .45], [1.05, .42, .34, .45], [1.55, .45, .22, .4], [3.2, .6, .3, .45], [4.6, .5, .3, .45], [6.6, .62, .34, .45]].forEach(([x, ...m], i) => zet('karton_doos', x, 1.675, 2.6, (i % 3 - 1) * 6, m));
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
    d.zetFlappen = hoeken => { const w = hoeken.join(); if (w !== was) { was = w; vormFlappen(flap.geometry, hoeken); } };
    const t = new T.Group(); t.position.copy(V(0, h + .012, .24)); d.tape = blok(0, .0003, -.24, .09, .0016, .48, TAPE); t.add(d.tape); d.tapeAs = t; d.add(t);
    d.tapeV = tapeRand(1); d.tapeA = tapeRand(-1); d.add(d.tapeV, d.tapeA);
    const l = new T.Group(); l.add(blok(0, 0, 0, .16, .004, .12, 0xFFFFFF)); for (let i = 0; i < 4; i++) l.add(blok(-.012, .003, .035 - i * .02, .11, .002, .007, INKT)); for (let i = 0; i < 9; i++) l.add(blok(-.06 + i * .012, .003, -.044, i % 3 ? .003 : .007, .002, .022, INKT));
    d.label = l; d.add(l);
    // f: 0 = open, 1 = dicht; t: 0..1 tape; e: 0..1 label
    d.stand = (f, t2, e) => {
      d.zetFlappen(OPEN.map((o, i) => meng(o, -90, zacht(i > 1 ? f * 1.7 : f * 1.7 - .7))));          // eerst achter en voor, dan de zijkanten eroverheen
      d.tapeAs.scale.z = Math.max(.001, klem(t2 * 1.25 - .12)); d.tapeAs.visible = t2 > .08; d.tapeA.visible = t2 > .06; d.tapeV.visible = t2 > .92;
      l.visible = e > 0; l.position.copy(V(.13, h + .0155 + (1 - zacht(e)) * .3, -.1)); l.rotation.y = 5 * rad; l.rotation.x = (1 - zacht(e)) * .7;
    };
    d.stand(0, 0, 0); return d;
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
  doosJ.position.copy(V(-3.59, .705, -.08)); doosJ.rotation.y = 90 * rad; doosJ.scale.setScalar(.92);

  // munten die opspringen als het label erop zit
  const munten = new T.InstancedMesh(verf(new T.CylinderGeometry(.034, .034, .012, 20), 0xFFC83D, 140), warm, 16); munten.frustumCulled = false; munten.castShadow = true; wereld.add(munten); let muntTijd = -9;
  const dummy = new T.Group();

  // ---------- het scherm van de computer ----------
  const schermMat = new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), scherm = new T.Mesh(new T.PlaneGeometry(.632, .3555), schermMat);
  scherm.position.copy(V(-3.3, 1.1, -2.712)); scherm.rotation.y = Math.PI; wereld.add(scherm);
  const lader = new T.TextureLoader(), platen = {};
  const toon = async url => { toon.nu = url; const t = platen[url] ??= await lader.loadAsync(url); t.colorSpace = T.LinearSRGBColorSpace; t.anisotropy = 4; if (toon.nu === url) { schermMat.map = t; schermMat.needsUpdate = true; } };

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

  // ---------- meekijken en aantikken ----------
  const straal = new T.Raycaster(), muis = new T.Vector2(9, 9); let gekozen = 1, zelf = false, zweeft = null, weggejaagd = false, wegTijd = 0, mx0 = 0, my0 = 0;
  const licht2 = materiaal(); licht2.uniforms.uOp.value = .16;
  const wijs = e => { const r = canvas.getBoundingClientRect(); muis.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); };
  const raak = lijst => { straal.setFromCamera(muis, cam); const t = straal.intersectObjects(lijst, true)[0]; return t && lijst.find(o => { let x = t.object; while (x) { if (x === o) return true; x = x.parent; } }); };
  addEventListener('pointermove', e => { wijs(e); if (e.pointerType === 'mouse') { mx0 = e.clientX / innerWidth - .5; my0 = e.clientY / innerHeight - .5; } }, { passive: true });
  addEventListener('click', e => {
    if (e.target.closest('a,button,input,form,header')) return; wijs(e);
    if (s < 1.45) { const p = raak(pakbaar.slice(0, 8)); if (p) kies(p.nr); }
    else if (s > 2.4 && s < 3.5) { straal.setFromCamera(muis, cam); const m = straal.ray.distanceToPoint(A.copy(duif.position).setY(duif.position.y + .2)); if (m < .28) jaag(); }
  });
  function kies(nr) { gekozen = nr; zelf = true; huppel = tijd; haak.gekozen?.(PRODUCTEN[nr]); }
  function jaag() { if (weggejaagd || s < 2.5) return; weggejaagd = true; wegTijd = tijd; haak.weg?.(); }
  let huppel = -9, volg = 0, klok = 0, vastNog = 0, hangt = 0, ronde = -1;

  // ---------- elke tel tekenen ----------
  let s = 0, doel = 0, tijd = 0, wasS = 0; const o1 = new T.Vector3(), k1 = new T.Vector3(), o2 = new T.Vector3(), k2 = new T.Vector3(); let staand = false;
  const maat = () => { const b = canvas.clientWidth, h = canvas.clientHeight; if (!b || !h) return; gl.setSize(b, h, false); cam.aspect = b / h; staand = b / h < .85; gl.getDrawingBufferSize(licht.uMaat.value); };
  new ResizeObserver(maat).observe(canvas); maat();
  const beeld = (i, o, k) => { const b = staand && BEELD[i].t ? { ...BEELD[i], ...BEELD[i].t } : BEELD[i]; o.copy(V(...b.o)); k.copy(V(...b.k)); return b.h; };

  function zetAlles(dt) {
    // tijd van de dag
    const uur = s < 9.5 ? deel(s, 5.2, 6.9) + deel(s, 7.25, 8) : 0; zetTijd(uur);
    const loods = s > 9.5 ? 1 : deel(s, 6.35, 7.0), wand = 4 + 4 * loods; muur.position.x = wand;
    licht.uKamer.value.set(wand - .1, 3 + 2 * loods);
    // zon en schaduw volgen de zaal waar je bent
    const inHal = s > 8.6 && s < 9.55; hal.visible = inHal;
    const m = inHal ? A.set(40, 2, 0) : A.set(loods > .02 ? 2 : 0, .6, 0), z = inHal ? B.set(-.35, .85, .45) : B.set(licht.uZonR.value.x, licht.uZonR.value.y, -licht.uZonR.value.z);
    zon.target.position.copy(m); zon.position.copy(m).addScaledVector(z.normalize(), 16);
    const w = inHal ? 8.5 : loods > .02 ? 6.6 : 4.6, sc = zon.shadow.camera; if (sc.right !== w) { sc.left = -w; sc.right = w; sc.top = inHal ? 8 : 4; sc.bottom = inHal ? -8 : -4; sc.near = 1; sc.far = 34; sc.updateProjectionMatrix(); }

    // stap 1 en 2: het gekozen product vliegt van de stelling in de doos
    const vlucht = deel(s, 1.3, 1.92), zak = zacht(klem((s - 1.9) / .3)), inDoos = s >= 1.3 && s < 9.5;
    pakbaar.forEach((p, i) => {
      const op = p === zweeft ? .045 : 0; p.hup = meng(p.hup || 0, op, 1 - Math.exp(-dt * 12)); p.visible = true;
      p.position.copy(p.thuis); p.position.y += p.hup; p.rotation.set(0, p.draai + (p.hup * 9), 0); p.scale.setScalar(1.1);
      if (i !== gekozen) return;
      const h = tijd - huppel; if (h < .7 && s < 1.4) { p.position.y += Math.sin(h / .7 * Math.PI) * .16; p.rotation.y += h / .7 * Math.PI * 2; }
      if (!inDoos) return;
      const f = vlucht, x = meng(p.thuis.x, 0, f), zz = meng(-p.thuis.z, .02, f), y = f < .7 ? meng(1, 1.6, zacht(f / .7)) : meng(meng(1.6, 1.24, zacht((f - .7) / .3)), .815, zak);
      p.position.copy(V(x, y, zz)); p.rotation.y = p.draai + f * Math.PI * 2;
      if (s > 3.75) { p.visible = false; }
    });

    // stap 3: de duif
    const p = pakbaar[gekozen], komt = deel(s, 2.35, 2.72), autoWeg = s > 3.42; if (s < 2.2) { weggejaagd = false; }
    duif.visible = s > 2.3 && s < 4.2 && !(weggejaagd && tijd - wegTijd > 2.6);
    if (autoWeg && !weggejaagd && s < 4) { weggejaagd = true; wegTijd = tijd; haak.weg?.(); }
    if (duif.visible) {
      const land = V(-.02, 1.2, .275), t = tijd - wegTijd;
      if (weggejaagd) { duif.speel('wegvliegen', true, .1); duif.position.copy(land).add(A.set(-t * t * .55, 0, -t * .35)); duif.rotation.y = -.5 - t * .2; }
      else if (komt < 1) { duif.speel('vliegen'); duif.position.lerpVectors(V(1.9, 2.35, 1.9), land, komt); duif.position.y += Math.sin(komt * Math.PI) * .12; duif.rotation.y = -.75 * (1 - komt); }
      else { duif.speel(s > 2.86 ? 'trekken' : 'rondkijken'); duif.position.copy(land); duif.rotation.y = 0; }
      duif.mixer.update(rustig ? dt * .5 : dt);
    } else duif.nu = null;
    if (s > 2.86 && s < 3.75) {                                                           // hij trekt je product omhoog; jaag hem weg en het valt terug
      const f = weggejaagd ? 1 - klem((tijd - wegTijd) / .35) ** 2 : deel(s, 2.86, 2.97); p.position.y = meng(.815, 1.2, Math.max(0, f)) + (weggejaagd ? 0 : Math.sin(tijd * 9) * .012 * f); p.rotation.z = f * .3; p.position.z -= f * .06;
    }

    // stap 4: dicht, tape, label, en daarna naar de rollenbaan
    const dicht = klem((s - 3.52) / .22), tape = klem((s - 3.72) / .16), lab = klem((s - 3.9) / .1), weg = deel(s, 4.28, 4.8), rolt = deel(s, 8.12, 8.62);
    doos.stand(dicht, tape, lab); doos.visible = s < 9.5; if (wasS < 3.97 && s >= 3.97) muntTijd = tijd;
    doos.position.copy(V(meng(0, 2.55, weg) + rolt * 5.6, meng(.8, 1.045, weg) + Math.sin(weg * Math.PI) * .75, meng(0, -2.4, weg))); doos.rotation.y = -weg * Math.PI / 2; doos.scale.setScalar(1);
    onderDoos[0].position.copy(doos.position).add(A.set(0, .003, 0)); onderDoos[0].visible = weg < .04 && s < 9.5;
    for (let i = 0; i < 16; i++) {
      const t = tijd - muntTijd - i * .018, a = i * 2.4, leeft = t > 0 && t < 1.15 && s < 4.7 && s > 3.8;
      dummy.position.copy(V(.05 + Math.cos(a) * t * (.35 + i % 4 * .12), 1.26 + t * (2.5 + i % 5 * .22) - t * t * 3.1, Math.sin(a) * t * .5)); dummy.rotation.set(t * 9 + i, i, t * 7); dummy.scale.setScalar(leeft ? klem((1.15 - t) * 5) : 0); dummy.updateMatrix(); munten.setMatrixAt(i, dummy.matrix);
    }
    munten.instanceMatrix.needsUpdate = true; munten.visible = tijd - muntTijd < 1.6;

    // stap 5: de robot ploft op de bank en tapet zelf
    const r = s > 9.5 ? 1 : klem((s - 4.5) / .32); houder.visible = r < .12; houder.scale.setScalar(1 - klem(r / .12) * .9);
    robot.visible = r >= .1; robot.scale.setScalar(Math.max(.01, veer((r - .1) / .9)));
    lift = meng(lift, vastNog > 0 ? .1 : 0, 1 - Math.exp(-dt * 5)); boven.position.copy(bp0).addScaledVector(opW, lift); stang.scale.y = Math.max(.01, lift / .1); lamp.position.set(S.x - .75, armTop + lift + .015, S.z);
    doos2.visible = r > .55; if (s < 4.65) { klok = 0; ronde = -1; }                         // elke ronde loopt hij halverwege het tapen vast; even later schiet hij los
    if (vastNog > 0) vastNog -= dt; else klok += dt;
    if (s > 4.9 && s < 5.9) { if (vastNog <= 0 && klok % 7.5 > 2.2 && klok % 7.5 < 2.6 && ronde !== Math.floor(klok / 7.5)) { ronde = Math.floor(klok / 7.5); vastNog = 5; } } else vastNog = 0;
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
      const zwaait = s > 5.7 && s < 6.3 || s > 9.7; joyce.speel(zwaait ? 'zwaai' : 'inpakken'); joyce.position.copy(V(zwaait ? -2.75 : -2.975, 0, zwaait ? .02 : -.08));
      const kijkt = zwaait ? Math.atan2(cam.position.x - joyce.position.x, cam.position.z - joyce.position.z) : -90 * rad; joyce.rotation.y = kijkt; const op = s > 9.5 ? 1 : veer((s - 5.55) / .25); joyce.scale.setScalar(Math.max(.01, op)); joyce.mixer.update(dt);
      const c2 = tijd % 6; doosJ.stand(zwaait ? 0 : klem((c2 - 1.5) / 1), zwaait ? 0 : klem((c2 - 3) / 1), 0);
    }

    // de scanners in de hal
    licht.uScan.value.set(meng(-.22, .62, .5 + .5 * Math.sin(tijd * .55)), meng(-.2, .58, .5 + .5 * Math.sin(tijd * .47 + 2)), inHal ? 1 : 0, 0);
    licht.uAvond.value = s < 8.6 ? deel(s, 7.3, 7.9) : 0; licht.uBelicht.value = 1.2 - .42 * licht.uAvond.value * (1 - deel(s, 8.1, 8.5)); scherm.visible = s > 6.5 && s < 9.3 || s > 9.6;
  }

  function camera(dt) {
    // bij elk blok staat de camera even stil, ertussen loopt hij
    let i = klem(Math.floor(s), 0, BEELD.length - 1), f = s - i; const j = Math.min(i + 1, BEELD.length - 1); let sprong = false;
    if ((i === 8 || i === 9) && j !== i) { sprong = true; }
    f = zacht((f - .14) / .72);
    let h; if (sprong) { const n = s - Math.floor(s) < .5 ? i : j; h = beeld(n, o1, k1); if (n === 8) { const u = deel(s, 8.1, 8.5); beeld(8, o1, k1); o2.copy(V(5.9, 1.55, -2.0)); k2.copy(V(8.4, 1.15, -2.45)); if (u > 0) { o1.lerp(o2, u); o1.z -= Math.sin(u * Math.PI) * .7; o1.y += Math.sin(u * Math.PI) * .15; k1.lerp(k2, zacht(u * 1.5)); h = meng(h, 58, u); } } }
    else { const h1 = beeld(i, o1, k1), h2 = beeld(j, o2, k2); h = meng(h1, h2, f); o1.lerp(o2, f); const top = Math.sin(f * Math.PI); o1.y += top * (i === 7 ? .3 : .12); k1.lerp(k2, f); if (i === 7) k1.y += top * .45; }
    if (!rustig) { o1.x += Math.sin(tijd * .5) * .012 + mx0 * .09; o1.y += Math.sin(tijd * .8) * .007 - my0 * .05; }
    // kies je iets, dan loopt de camera ernaartoe
    volg = meng(volg, zelf ? klem(pakbaar[gekozen].thuis.x - .15, -2.6, 2.6) : 0, 1 - Math.exp(-dt * 4)); const mee = volg * klem(1.35 - Math.abs(s - 1) * 2.4) ; o1.x += mee; k1.x += mee;
    cam.position.copy(o1); cam.lookAt(k1);
    const b = canvas.clientWidth, hh = canvas.clientHeight;
    cam.fov = staand ? klem(2 * Math.atan(Math.tan(h * rad / 2) * .74 / Math.min(cam.aspect, .74)) / rad, h, 84) : h;
    // de tekst staat links (computer) of onderin (telefoon); het beeld schuift daarvoor een stukje op
    if (staand) cam.setViewOffset(b, hh, 0, hh * .15, b, hh); else cam.setViewOffset(b, hh, -b * .13, 0, b, hh);
    cam.updateProjectionMatrix();
  }

  const klaar = { zet(x) { doel = x; }, spring(x) { doel = s = x; }, kies, jaag, toon, get s() { return s; }, wereld, cam, gl,
    teken(dt = .016) { tijd += dt; const stap = doel - s; s = Math.abs(stap) > 2.2 || rustig ? doel : s + stap * (1 - Math.exp(-dt * 7)); if (Math.abs(doel - s) < .0005) s = doel; zetAlles(dt); camera(dt); wasS = s; haak.stap?.(s); gl.render(wereld, cam); } };
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); loopt = false; haak.kapot?.(); });
  let vorig = 0, loopt = true, traag = .016, beelden = 0, scherp = gl.getPixelRatio();
  document.addEventListener('visibilitychange', () => { vorig = 0; });
  gl.setAnimationLoop(t => {
    if (!loopt) return; const dt = vorig ? Math.min(.05, (t - vorig) / 1000) : .016; vorig = t;
    const nu = !telefoon && s < 1.45 ? raak(pakbaar.slice(0, 8)) || null : null;
    if (nu !== zweeft) { zweeft?.traverse(m => m.isMesh && (m.material = warm)); nu?.traverse(m => m.isMesh && (m.material = licht2)); zweeft = nu; document.body.style.cursor = nu ? 'pointer' : ''; }
    klaar.teken(dt);
    // hapert het, dan een stapje minder scherp
    traag += (dt - traag) * .04; if (++beelden > 70 && traag > .029 && scherp > .7) { scherp *= .8; gl.setPixelRatio(scherp); maat(); beelden = 0; traag = .016; }
  });
  klaar.pauze = x => { loopt = !x; vorig = 0; };
  return klaar;
}
