// "Elke bon anders" uit de game (KernlusElkeBonBeeld.cs en KernlusElkeBonHulp.cs): de reuzenstrik, de mummie, chips, geen idee, en de kleine doos.
// Eén extra doos op de bank die om de beurt een andere bestelling is.
import * as T from './three.min.js';
import { V, rad, telefoon, warm, model, blok, rol, verf } from './wereld.js';

const klem = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), meng = (a, b, f) => a + (b - a) * f, zacht = f => (f = klem(f), f * f * (3 - 2 * f));
const veer = f => (f = klem(f), f === 1 ? 1 : 1 - Math.exp(-6 * f) * Math.cos(f * 11)), rgb = h => [h >> 16, h >> 8 & 255, h & 255];
export const BONNEN = [
  ['strik', 'A gift. ', 'Hold for a bigger bow. Hold too long and it snaps.', 5.4],
  ['mummie', 'A mummy. ', 'Three layers of tape. It can see you now.', 7],
  ['glas', 'Fragile. ', 'Packing chips, up to the line. The rest is for the floor.', 6.2],
  ['idee', 'No idea. ', 'They don\u2019t know what they want. So you pick.', 6.6],
  ['klein', 'A small box. ', 'Fits just right? That\u2019s a tip.', 5.6],
];
const DEK = .4125, SMAL = [.64, .73, .44];

export function maakBonnen(wereld, { maakDoos, vel, PRODUCTEN, hand, vlek }) {
  const doos = maakDoos(), g = new T.Group(); g.add(doos); wereld.add(g); g.visible = false;
  const vorm = q => { const m = new T.Mesh(q.naar(new T.BufferGeometry()), warm); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; return m; };
  const bol = (r, sx, sy, sz, hex, code = 0) => {
    const q = vel(), p = (i, j) => { const a = i / 10 * Math.PI, b = j / 16 * Math.PI * 2; return new T.Vector3(Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b)); }, k = rgb(hex), s = v => new T.Vector3(v.x * sx, v.y * sy, v.z * sz).multiplyScalar(r);
    for (let i = 0; i < 10; i++) for (let j = 0; j < 16; j++) { const e = [p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1)]; q.vier(...e.map(s), ...e.map(v => new T.Vector3(v.x / sx, v.y / sy, v.z / sz).normalize()), k); }
    const m = vorm(q); if (code) { const c = m.geometry.attributes.kleur; for (let i = 3; i < c.array.length; i += 4) c.array[i] = code; } return m;
  };

  // ---------- strik ----------
  const lint = (q, p, w, langs, hex) => {                                                  // een lint langs punten, met een beetje dikte
    const k = rgb(hex), D = .0008, N = i => p[Math.min(i + 1, p.length - 1)].clone().sub(p[Math.max(i - 1, 0)]).cross(langs).normalize(), om = v => v.clone().negate();
    for (let i = 0; i + 1 < p.length; i++) {
      const a = N(i), b = N(i + 1), r = (j, n, kant, d) => p[j].clone().addScaledVector(langs, w[j] / 2 * kant).addScaledVector(n, d);
      q.vier(r(i, a, -1, D), r(i, a, 1, D), r(i + 1, b, 1, D), r(i + 1, b, -1, D), a, a, b, b, k); q.vier(r(i, a, -1, -D), r(i, a, 1, -D), r(i + 1, b, 1, -D), r(i + 1, b, -1, -D), om(a), om(a), om(b), om(b), k);
    }
  };
  const strik = new T.Group(), lussen = new T.Group(), M = 1.95; strik.position.y = DEK; doos.add(strik);
  { const v = (x, y, z) => new T.Vector3(x, y, z), q = vel(), L1 = 0xF0503C, L2 = 0xC93A2A, t = .0035, o = .2535, laag = -.41, b = [.042, .042, .042, .042, .042, .042], X = v(1, 0, 0), Z = v(0, 0, 1);
    lint(q, [v(0, laag, -o), v(0, -.006, -o), v(0, t, -o + .004), v(0, t, o - .004), v(0, -.006, o), v(0, laag, o)], b, X, L2);
    lint(q, [v(-o, laag, 0), v(-o, -.006, 0), v(-o + .004, t + .0016, 0), v(o - .004, t + .0016, 0), v(o, -.006, 0), v(o, laag, 0)], b, Z, L2); strik.add(vorm(q));
    const l = vel();
    for (const s of [-1, 1]) {
      const p = [], w = []; for (let i = 0; i <= 28; i++) { const u = i * Math.PI / 14, r = (1 - Math.cos(u)) / 2, H = .105 * M; p.push(v(s * .13 * M * r, Math.max(.004, .028 * Math.sqrt(M) + Math.sin(u) * H * .62 * Math.sqrt(r) + .55 * H * r), 0)); w.push((.028 + .05 * r) * M ** .8); } lint(l, p, w, Z, L1);
      const e = [], f = []; for (let i = 0; i <= 12; i++) { const u = i / 12; e.push(v(s * (.02 + (s > 0 ? .035 : .1) * u * 1.6), .02 * M * (1 - u) ** 2 + .004 + .008 * Math.max(0, Math.sin(u * 7)) * M * (1 - u * .6), .02 + .17 * u)); f.push(.05); } lint(l, e, f, v(.66, 0, -.75 * s).normalize(), L2);
    }
    const kn = bol(.026 * M ** .7, 1, .9, 1.25, L2); kn.position.y = .022 * M ** .7; lussen.add(vorm(l), kn); lussen.position.y = .0045; strik.add(lussen); }

  // ---------- mummie ----------
  const mummie = new T.Group(), repen = [], ogen = new T.Group(), pupil = []; mummie.position.y = .2; doos.add(mummie);
  { const hx = .2505, hy = .2, hz = .2505, B = .05; let nr = 0;
    const reep = (a, b, uit) => {                                                         // een reep tape van hier naar daar; schaal x = hoe ver hij getrokken is
      const lang = b.clone().sub(a), l = lang.length(), x = lang.divideScalar(l), z = uit, y = z.clone().cross(x), h = new T.Group(), d = blok(l / 2, 0, 0, l + .002, B, .0012, [0xB5793F, 0xBC8045, 0xAE7239][nr++ % 3]);
      h.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z)); h.position.copy(a); h.add(d); mummie.add(h); repen.push(h);
    };
    [[.45, .12, -.1], [-.3, -.14, .08], [-.72, .06, .1], [.72, -.07, .1], [.08, .15, .06], [-.52, -.09, -.12]].forEach(([m, dx, dz], i) => {
      const af = .0016 + i * .0007, x = hx + af, z = hz + af, P = (px, pz) => V(px, m * hy + dx * px + dz * pz, pz);
      reep(P(-x, -z), P(x, -z), V(0, 0, -1)); reep(P(x, -z), P(x, z), V(1, 0, 0)); reep(P(x, z), P(-x, z), V(0, 0, 1)); reep(P(-x, z), P(-x, -z), V(-1, 0, 0));
      if (i % 3) return; const d = hz * (i ? .82 : .45), top = .2125 + i * .0004 + .001, laag = -.2 * hy;
      reep(V(-x, laag, d), V(-x, top, d), V(-1, 0, 0)); reep(V(-x, top, d), V(x, top, d), V(0, 1, 0)); reep(V(x, top, d), V(x, laag, d), V(1, 0, 0));
    });
    for (const s of [-1, 1]) { const o = new T.Group(), p = bol(.026, .6, .6, .2, 0x2E2B2B, 140); o.position.set(s * .06, hy * .34, hz + .007); o.scale.setScalar(1.6); p.position.set(0, -.008, .0092); o.add(bol(.026, 1.25, 1.25, .4, 0xFFFFFF), p); ogen.add(o); pupil.push(p); } mummie.add(ogen); }

  // ---------- chips ----------
  const chip = hex => {                                                                    // een krom, rond stukje schuim
    const P = [], N = [], I = [], r = .0095, R = .0155, boog = 200 * rad;
    for (let i = -1; i <= 7; i++) { const a = boog * klem(i, 0, 6) / 6, uit = new T.Vector3(Math.cos(a), 0, Math.sin(a)), langs = new T.Vector3(-Math.sin(a), 0, Math.cos(a)), punt = i < 0 || i > 6, m = uit.clone().multiplyScalar(R); if (punt) m.addScaledVector(langs, (i < 0 ? -.7 : .7) * r);
      for (let j = 0; j <= 7; j++) { const b = j * Math.PI * 2 / 7, d = uit.clone().multiplyScalar(Math.cos(b)).add(new T.Vector3(0, Math.sin(b), 0)), p = m.clone().addScaledVector(d, punt ? r * .25 : r); P.push(p.x, p.y, p.z - R * .6); N.push(...(punt ? langs.clone().multiplyScalar(i < 0 ? -1 : 1) : d).toArray()); } }
    for (let i = 0; i < 8; i++) for (let j = 0; j < 7; j++) { const a = i * 8 + j, b = a + 8; I.push(a, b, a + 1, b, b + 1, a + 1); }
    const q = new T.BufferGeometry(); q.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); q.setAttribute('normal', new T.BufferAttribute(new Float32Array(N), 3)); q.setIndex(I); return verf(q, hex);
  };
  let zaad = 5; const kans = () => (zaad = zaad * 16807 % 2147483647) / 2147483647, dummy = new T.Group();
  const LAAG = 100, VAL = telefoon ? 26 : 44, MORS = 12, alle = [], chips = new T.Group(), bodem = blok(0, 0, 0, .478, .01, .478, 0xE9E2C2); g.add(chips); chips.add(bodem);
  for (let i = 0; i < LAAG; i++) alle.push({ soort: 'laag', x: ((i % 10) - 4.5) * .0475 + (kans() - .5) * .024, z: (Math.floor(i / 10) - 4.5) * .0475 + (kans() - .5) * .024, y: kans() * .02, r: [kans() * 6, kans() * 6, kans() * 6] });
  for (let i = 0; i < VAL; i++) alle.push({ soort: 'val', f: i / VAL, x: (kans() - .5) * .07, z: (kans() - .5) * .07, r: [kans() * 6, kans() * 6, kans() * 6] });
  for (let i = 0; i < MORS; i++) { const a = i * 2.4, u = .31 + kans() * .1; alle.push({ soort: 'mors', x: klem(Math.cos(a) * u * 1.25, -.5, .48), z: Math.sin(a) * u, t: i * .07, r: [0, kans() * 6, (kans() - .5) * .3] }); }
  const tint = [0xF6F3DF, 0xE3F0D2, 0xF6F3DF, 0xFFE9B0].slice(0, 4), hoop = [0, 1, 3].map(t => { const l = alle.filter((_, i) => (i % 4 === 2 ? 0 : i % 4) === t), m = new T.InstancedMesh(chip(tint[t]), warm, l.length); m.lijst = l; m.frustumCulled = false; m.receiveShadow = true; chips.add(m); return m; });
  // de trechter hangt aan het plafond en komt zakken
  const trechter = new T.Group(); for (const [y, a, b, h, k] of [[0, .064, .064, .02, 0xF0714F], [.018, .054, .06, .085, 0x2F8D93], [.1, .06, .2, .17, 0x2F8D93], [.268, .2, .2, .15, 0x2F8D93], [.41, .212, .212, .022, 0xF0714F], [.42, .007, .007, 1, 0x1F6F78]]) trechter.add(rol(0, y, 0, a, b, h, k)); wereld.add(trechter);

  // ---------- wat erin zit ----------
  const inhoud = {}, ding = nr => inhoud[nr] ??= (() => { const m = model(PRODUCTEN[nr][0]); m.scale.setScalar(.72); m.visible = false; wereld.add(m); return m; })();
  const IDEE = [[4, 5], [6, 3], [7, 1]]; for (const n of [0, 1, 2, ...IDEE.flat()]) ding(n);
  const tapeRol = new T.Group(), tr = model('tape_rol'); tr.rotation.z = Math.PI / 2; tapeRol.add(tr); tapeRol.scale.setScalar(.85); tapeRol.visible = false; wereld.add(tapeRol);
  const onder = vlek([[0, 0, .46, .46, .14]], 1, 1); onder.material.opacity = .62; wereld.add(onder);
  const hangt = [0, 0], P1 = new T.Vector3(), Q1 = new T.Quaternion(), A = new T.Vector3(), OP = new T.Vector3(0, 1, 0), draaiY = new T.Quaternion();

  let nr = 0, u = -1, wil = false, zelf = false, idee = 0, rondes = 0;
  const legNeer = (m, x, y, z, draai) => { m.visible = true; P1.set(x, y, -z); m.position.copy(doos.localToWorld(P1)); m.quaternion.copy(g.quaternion).multiply(draaiY.setFromAxisAngle(OP, -draai * rad)); m.scale.setScalar(.72); };
  return {
    doos, get nr() { return nr; }, get tijd() { return u; },
    volgende() { zelf = true; if (u > .5) wil = true; },
    // er: 0..1 hoe ver je bij dit punt bent (0 of 1 = weg), aan = de camera staat er
    werk(dt, er, aan, tijd, mx, my, rustig, meld) {
      for (const n in inhoud) inhoud[n].visible = false; tapeRol.visible = false; trechter.visible = false;
      g.visible = er > .01; onder.visible = er > .7; chips.visible = false; if (er <= .01) { if (u >= 0) { u = -1; nr = 0; rondes = 0; zelf = wil = false; } return; }
      if (u < 0) { u = 0; meld?.(BONNEN[nr]); } const [soort, , , duur] = BONNEN[nr]; u += aan ? dt : u < .5 ? dt : 0;
      const eind = duur - .8; if (rustig && wil) { wil = false; u = duur + 1; } if (wil && u < eind && (u > 1.2)) u = Math.max(u, eind); if (wil && u >= eind) wil = false;
      if (rustig) { if (u > .5 && u < eind) u = eind - .01; if (u <= duur) u = Math.min(u, eind - .005); }                                  // zonder beweging: het klare plaatje, en alleen verder als jij het vraagt
      if (u > duur) { u = 0; nr = (nr + 1) % BONNEN.length; if (!nr) rondes++; if (soort === 'idee') idee = (idee + 1) % IDEE.length; meld?.(BONNEN[nr]); }
      const nu = BONNEN[nr][0], klein = nu === 'klein', w = zacht((u - (BONNEN[nr][3] - .8)) / .78), op = Math.min(veer(u / .5), er) * (w > .96 ? .001 : 1);
      g.position.set(2.55 * w, meng(.8, 1.045, w) + Math.sin(w * Math.PI) * .75, 2.4 * w); g.rotation.y = -w * Math.PI / 2; g.scale.setScalar(Math.max(.001, op)); doos.scale.set(...(klein ? SMAL : [1, 1, 1])); g.updateMatrixWorld(true);
      onder.position.set(0, .8035, 0); onder.scale.set(klein ? .64 : 1, klein ? .44 : 1, 1); onder.visible = er > .7 && w < .04 && u > .15;
      // de doos zelf
      const f = nu === 'idee' ? klem((u - 2.9) / .8) : klein ? klem((u - 1.7) / .7) : nu === 'glas' ? 0 : 1, t = nu === 'idee' ? klem((u - 3.8) / .8) : klein ? klem((u - 2.45) / .7) : nu === 'glas' ? 0 : 1, l = nu === 'idee' ? klem((u - 4.6) / .25) : klein ? klem((u - 3.2) / .25) : nu === 'glas' ? 0 : 1;
      doos.stand(f, t, l); const dicht = f > .95;
      if (!dicht && klein) for (const [n, x, t0, d] of [[1, -.12, .55, 20], [0, .13, .85, 10]]) { const v = klem((u - t0) / .38); if (v > 0) legNeer(ding(n), x, meng(.95, .02, v * v) + Math.max(0, Math.sin((u - t0 - .38) / .16 * Math.PI)) * (u - t0 < .54 ? .04 : 0), .01, d); }
      if (nu === 'glas') legNeer(ding(2), 0, .02, 0, -165);
      // strik
      strik.visible = nu === 'strik' && u > .7; if (strik.visible) { const a = zacht((u - .8) / 1.7), tril = u > 2.1 && u < 2.9 && !rustig ? 1 : 0; lussen.scale.setScalar(meng(.3, 1, a) * (1 + .03 * Math.sin(tijd * 75) * tril)); lussen.rotation.set(0, .028 * Math.sin(tijd * 61) * tril, .02 * Math.sin(tijd * 83) * tril); }
      // mummie
      mummie.visible = nu === 'mummie'; if (mummie.visible) {
        const ver = klem((u - .7) / 2.5) * repen.length; repen.forEach((r, i) => { const k = klem(ver - i); r.visible = k > .01; r.scale.x = Math.max(.01, k); });
        const e = veer((u - 3.3) / .5); ogen.visible = u > 3.3; ogen.scale.setScalar(Math.max(.01, e)); const wl = Math.max(0, 1 - (u - 3.3) / 1.1) * .9;
        pupil.forEach((p, i) => { const a = tijd * 13 + i * 2.1, kx = telefoon ? Math.sin(tijd * .9) * .5 : klem((mx + .14) * 1.7, -1, 1), ky = telefoon ? -.4 + Math.sin(tijd * .6) * .4 : klem(-my * 1.6, -1, 1); p.position.x = meng(kx * .0125, Math.sin(a) * .012, wl); p.position.y = meng(ky * .0125, -.008 + .006 * Math.cos(a * 1.3), wl); });
        if (u > .55 && u < 3.3 && hand) { const c = Math.sin((u - .7) * 7.4), y = 1 + .15 * Math.sin((u - .7) * 2.6); P1.set(.2 + .15 * c, y + .02, .36); tapeRol.visible = true; tapeRol.position.copy(P1); tr.rotation.set(-u * 9, 0, Math.PI / 2, 'XYZ'); hand.pak(hand.rechts, 'wikkel', 'tape', P1, Q1.setFromAxisAngle(A.set(1, 0, 0), -25 * rad), 'houd_tape', { duur: .25 });
          hand.vlak(hand.links, 'wikkelvast', doos.localToWorld(A.set(-.15, .415, -.02)).clone(), OP, V(.25, 0, 1), 'flap_duwen', { duur: .3, los: true, vast: .7 }); }
      }
      // chips
      if (nu === 'glas') {
        chips.visible = true; const v = klem((u - 1) / 1.9), y = meng(.03, .355, v), st = u > .75 && u < 2.95; bodem.position.y = y - .01; bodem.visible = v > .02;
        for (const h of hoop) { h.lijst.forEach((c, i) => {
          let s = 1.15; dummy.rotation.set(...c.r);
          if (c.soort === 'laag') { dummy.position.set(c.x, y + c.y, c.z); s = v > .02 ? 1.2 : 0; }
          else if (c.soort === 'val') { const k = (tijd * 1.9 + c.f) % 1, d = meng(.86, y, k * k); dummy.position.set(c.x * (.8 + k), d, c.z * (.8 + k)); dummy.rotation.x += k * 9; dummy.rotation.z += k * 5; s = st ? 1.15 : 0; }
          else { const k = klem((u - 2.5 - c.t) / .42); dummy.position.set(meng(c.x * .72, c.x, k), .4 + .3 * k - .688 * k * k, meng(c.z * .72, c.z, k)); dummy.rotation.x += (1 - k) * 7; s = k > 0 && w < .02 ? 1.1 : 0; }
          dummy.scale.setScalar(Math.max(.0001, s)); dummy.updateMatrix(); h.setMatrixAt(i, dummy.matrix);
        }); h.instanceMatrix.needsUpdate = true; }
        const zak = zacht((u - .1) / .5) * (1 - zacht((u - 3.3) / .6)); trechter.visible = zak > .01; trechter.position.set(0, meng(2.5, 1.62, zak), 0);
      }
      // geen idee: jij kiest twee dingen
      if (nu === 'idee' && !dicht) IDEE[idee].forEach((n, i) => {
        const tt = u - (.7 + i * .95), m = ding(n), h = hand && (i ? hand.rechts : hand.links), x = i ? .12 : -.12; if (tt <= 0) return;
        if (tt < .75 && hand) { P1.copy(hand.inKamer(i ? .34 : -.1, -.62, .4)).lerp(A.set(x * .8, 1.235, 0), zacht(tt / .62)); P1.y += Math.sin(zacht(tt / .62) * Math.PI) * .1; m.visible = true; m.position.copy(P1); m.quaternion.setFromAxisAngle(OP, -PRODUCTEN[n][1] * h.kant * rad); m.scale.setScalar(.72); const naam = PRODUCTEN[n][0].slice(2); hand.pak(h, 'kies' + i, naam, P1, m.quaternion, 'houd_' + naam, { duur: .12 }); }
        else { const v = klem((tt - .75) / .2); legNeer(m, x, meng(.4, .016, v * v), 0, PRODUCTEN[n][1]); }
      });
      // jouw handen trekken de strik groot
      if (nu === 'strik' && u > .6 && u < 3 && hand) for (const h of hand.beide) { const s = lussen.scale.x * M, k = h.kant; P1.set(k * (.13 * s + .008), DEK + .004 + .028 * Math.sqrt(s) + .0577 * s, 0); doos.localToWorld(P1); hand.vlak(h, 'lus', P1, V(k, .1, 0), V(-.1 * k, .35, 1), 'reiken', { duur: .35, ruim: .01 }); }
      if (w > 0 && w < .45 && hand) for (const h of hand.beide) hand.vlak(h, 'weg', doos.localToWorld(P1.set(.25 * h.kant, .22, .04)).clone(), V(h.kant, 0, 0).applyQuaternion(g.quaternion), V(0, .3, 1).applyQuaternion(g.quaternion), 'reiken', { duur: .22, ruim: .055 });
      doos.klaarFlappen();
    },
  };
}
