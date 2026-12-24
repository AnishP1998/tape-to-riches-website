// Gooien, zoals in de game (KernlusStoeien*.cs): jij mikt, het vliegt. In de doos telt. Joyce vangt zonder te kijken en gooit het derde ding terug.
import * as T from './three.min.js';
import { V, model } from './wereld.js';
import { kijkQ } from './handen.js';

const klem = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), meng = (a, b, f) => a + (b - a) * f, zacht = f => (f = klem(f), f * f * (3 - 2 * f)), Z = 7;
const boog = (uit, van, naar, k, T1) => { uit.lerpVectors(van, naar, k); const t = k * T1, vy = (naar.y - van.y + .5 * Z * T1 * T1) / T1; uit.y = van.y + vy * t - .5 * Z * t * t; return uit; };
// wat er op de bank staat: [x, z, halve breedte, halve diepte, hoogte]
const VOL = [[-1.15, 0, .34, .34, 1.0], [.75, 0, .2, .18, 1.12], [1.25, 0, .24, .22, 1.05]];
const PLEK = [[.1, .13], [-.12, -.12], [.02, .14], [-.14, .12], [.14, -.03], [0, -.13]];

export function maakGooien(wereld, { PRODUCTEN, hand, doos, straal }) {
  const lijst = [1, 7, 3, 10, 0, 8, 11, 6].map(nr => { const m = model(PRODUCTEN[nr][0]); m.scale.setScalar(.72); m.visible = false; wereld.add(m); return { m, nr, t: -1 }; });
  const vang = [1, 7, 3].map(nr => { const m = model(PRODUCTEN[nr][0]); m.scale.setScalar(.72); m.visible = false; wereld.add(m); return { m, nr }; });
  const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), q = new T.Quaternion(), vak = new T.Box3(new T.Vector3(-.25, .8, -.25), new T.Vector3(.25, 1.18, .25));
  let beurt = 0, raakN = 0, reeks = 0, worpT = 9, proefjes = 0, proefT = 0, zelf = false;
  const vlakOp = y => { const { origin: o, direction: d } = straal.ray, t = (y - o.y) / d.y; return t > 0 ? a.copy(o).addScaledVector(d, t) : null; };
  const ruimOp = () => { for (const w of lijst) { w.t = -1; w.m.visible = false; } raakN = reeks = proefjes = 0; proefT = 0; zelf = false; };

  // mik: null = in de doos, anders kijkt hij waar de straal van de muis uitkomt
  function gooi(mik) {
    if (worpT < .3) return null; const w = lijst[beurt++ % lijst.length]; let soort = 'raak'; w.naar2 = null;
    if (mik) {
      const p = vlakOp(1.19); if (!(p && Math.abs(p.x) < .25 && Math.abs(p.z) < .25)) {
        if (straal.ray.intersectBox(vak, b)) { soort = 'bots'; c.copy(b); const zij = Math.abs(b.x) > .245 ? Math.sign(b.x) : 0; w.naar2 = new T.Vector3(b.x + zij * .2, .8, zij ? b.z : .33); }
        else {
          const l = vlakOp(.8), op = l && Math.abs(l.x) < 1.6 && Math.abs(l.z) < .4;
          if (op) { soort = 'bank'; c.copy(l); c.z = klem(c.z, -.33, .33); const h = VOL.find(v => Math.abs(c.x - v[0]) < v[2] && Math.abs(c.z + v[1]) < v[3]); if (h) { c.y = h[4]; w.naar2 = new T.Vector3(klem(c.x, -1.5, 1.5), .02, .7); } }
          else { const v = vlakOp(.02); if (v && v.z > -2.2) { soort = 'vloer'; c.copy(v); c.x = klem(c.x, -3.4, 3.4); c.z = klem(c.z, -2, 1); } else { soort = 'muur'; const t = (-2.35 - straal.ray.origin.z) / Math.min(-.05, straal.ray.direction.z); c.copy(straal.ray.origin).addScaledVector(straal.ray.direction, t); c.x = klem(c.x, -3.4, 3.4); c.y = klem(c.y, .3, 2.5); w.naar2 = new T.Vector3(c.x, .02, -1.7); } }
        }
      }
    }
    if (soort === 'raak') { const [x, z] = PLEK[raakN % 6]; c.set(x, .83 + .06 * Math.min(2, Math.floor(raakN / 3) + 1), -z); raakN++; }
    w.soort = soort; w.van = hand.inKamer(.26, -.2, .62).clone(); w.naar = c.clone(); w.T1 = soort === 'raak' ? .78 : klem(.42 + w.van.distanceTo(c) * .13, .5, .95); w.t = 0; w.sp = [5 + beurt % 3, beurt % 2 ? 3 : -3]; w.yaw = beurt * 1.7;
    worpT = 0; reeks = soort === 'raak' ? reeks + 1 : 0; return { soort, reeks, duur: w.T1 };
  }
  const OPZIJ = new T.Euler();
  function werk(dt, s, t2, dicht, rustig) {
    worpT += dt; const er = s > 1.5 && s < 2.6; if (!er) { if (raakN || proefjes || zelf || beurt && lijst.some(w => w.t >= 0)) ruimOp(); return; }
    // zolang jij nog niet gooit, doet hij het af en toe voor
    if (!zelf && !rustig && s > 1.86 && s < 2.2 && t2 > 4.3 && proefjes < 3) { proefT -= dt; if (proefT <= 0) { gooi(null); proefjes++; proefT = 5.5; } }
    const weg = s > 2.3 ? 1 - zacht((s - 2.3) / .25) : 1;
    for (const w of lijst) {
      if (w.t < 0) continue; w.t += dt; const m = w.m, k = klem(w.t / w.T1); m.visible = !dicht && weg > .01; let maat = 1;
      if (k < 1) {
        const kh = w.soort === 'raak' ? klem(k / .86) : k; boog(m.position, w.van, w.naar, k, w.T1); m.position.x = meng(w.van.x, w.naar.x, kh); m.position.z = meng(w.van.z, w.naar.z, kh);
        m.rotation.set(-(1 - k) * w.sp[0], w.yaw, (1 - k) * w.sp[1]);
      } else {
        const na = w.t - w.T1; m.position.copy(w.naar); let hup = 0, eind = w.naar;
        if (w.naar2) { const T2 = .3 + Math.sqrt(Math.max(.05, w.naar.y - w.naar2.y) * 2 / Z), j = klem(na / T2); boog(m.position, w.naar, w.naar2, j, T2); eind = w.naar2; hup = na - T2; m.rotation.set(j < 1 ? j * 6 : 0, w.yaw, j < 1 ? j * 3 : 0); } else { hup = na; m.rotation.set(0, w.yaw, 0); }
        if (hup > 0) { const h = w.soort === 'raak' ? .025 : .11, d = w.soort === 'raak' ? .16 : .3; m.position.copy(eind); if (hup < d) { m.position.y += Math.sin(hup / d * Math.PI) * h; m.rotation.x = Math.sin(hup / d * Math.PI) * .35; } else if (w.soort !== 'raak' && hup < d * 1.6) m.position.y += Math.sin((hup - d) / (d * .6) * Math.PI) * h * .3; else m.rotation.z = w.soort === 'raak' ? ((w.yaw * 7) % 1 - .5) * .5 : 0; }
        if (w.soort !== 'raak') maat = 1 - zacht((na - 4.5) / .35); if (maat < .01) { w.t = -1; m.visible = false; }
      }
      m.scale.setScalar(Math.max(.001, .72 * maat * weg));
    }
  }
  const zwaai = () => { const f = zacht(worpT / .24); hand.stuur(hand.rechts, 'gooi', hand.inKamer(meng(.36, .12, f), meng(-.3, -.09, f), meng(.46, .74, f)), q.copy(hand.camQ).multiply(kijkQ(hand.c(meng(.15, -.2, f), meng(.8, .35, f), meng(.5, .9, f)), hand.c(.3, .6, -.7))), 'flap_duwen', { duur: .1, los: true, vast: .3 }); };

  // ---------- Joyce vangt ----------
  let jn = 0, jt = -1, jw = -1, bot = null, arm = 0, stand = []; const HAAL = .46; const jVan = new T.Vector3(), jP = new T.Vector3(), jW = new T.Vector3(), o = new T.Vector3(), r = new T.Vector3(), e = new T.Vector3(), s1 = new T.Vector3(), q0 = new T.Quaternion(), q1 = new T.Quaternion(), q2 = new T.Quaternion(), M = new T.Matrix4(), XAS = new T.Vector3(1, 0, 0), UIT = .62, HOUD = 1.55;
  const richt = (b1, van, naar, deel) => { b1.getWorldQuaternion(q0); q1.setFromUnitVectors(van.normalize(), naar.normalize()).multiply(q0); q0.slerp(q1, deel); b1.parent.getWorldQuaternion(q2).invert(); b1.quaternion.copy(q2.multiply(q0)); b1.updateMatrixWorld(true); };
  function buig(doel, kant, deel) {                                                        // twee botten naar een punt: bovenarm en onderarm
    const { boven, onder, pols } = bot, A = boven.getWorldPosition(new T.Vector3()), B = onder.getWorldPosition(new T.Vector3()), C = pols.getWorldPosition(new T.Vector3()), la = B.distanceTo(A), lb = C.distanceTo(B);
    r.copy(doel).sub(A); const d = klem(r.length(), Math.abs(la - lb) + .04, la + lb - .004); r.normalize(); const cs = klem((la * la + d * d - lb * lb) / (2 * la * d), -1, 1);
    e.copy(kant).addScaledVector(r, -kant.dot(r)).normalize(); const E = A.clone().addScaledVector(r, cs * la).addScaledVector(e, Math.sqrt(1 - cs * cs) * la), D = A.clone().addScaledVector(r, d);
    richt(boven, B.clone().sub(A), E.clone().sub(A), deel); onder.getWorldPosition(B); pols.getWorldPosition(C); richt(onder, C.clone().sub(B), D.sub(B), deel);
  }
  // jouw kant van de worp: het ding zit in je hand, je haalt uit, laat los en je hand gaat open door
  function naarJoyce() { if (jt >= 0 || jw >= 0) return 0; jw = 0; return ++jn; }
  function worp(dt) {
    const kc = (x, y, z) => hand.inKamer(x, y, z);
    if (jw >= 0) {
      jw += dt; const f = jw / HAAL, op = zacht(f / .55), voor = klem((f - .6) / .4) ** 2, v = vang[(jn + 2) % 3], m = v.m;
      s1.copy(kc(meng(.34, .27, op), meng(-.66, -.2, op), meng(.46, .5, op))).lerp(b.copy(kc(.15, -.08, .74)), voor); q.copy(hand.camQ);
      m.visible = true; m.scale.setScalar(.72); m.position.copy(s1); m.quaternion.copy(q).multiply(q1.setFromAxisAngle(hand.c(0, 1, 0), -PRODUCTEN[v.nr][1] * Math.PI / 180));
      hand.pak(hand.rechts, 'uithalen', PRODUCTEN[v.nr][0].slice(2), s1, q, undefined, { duur: .08 }); if (f >= 1) { jVan.copy(s1); jt = 0; jw = -1; }
    } else if (jt >= 0 && jt < .3) { const f = zacht(jt / .3); hand.stuur(hand.rechts, 'nazwaai', kc(meng(.2, .15, f), meng(-.13, -.24, f), meng(.72, .8, f)), q.copy(hand.camQ).multiply(kijkQ(hand.c(-.12, .3, .9), hand.c(.25, .85, -.35))), 'flap_duwen', { duur: .1, los: true, vast: .7 }); }
  }
  function joyceWerk(joyce, dt, rustig, meld) {
    const ding = vang[(jn + 2) % 3], terug = jn % 3 === 0; vang.forEach(v => { v.m.visible = false; }); if (jw >= 0) ding.m.visible = true;
    bot ??= { boven: joyce.getObjectByName('upper_armL'), onder: joyce.getObjectByName('lower_armL'), pols: joyce.getObjectByName('handL'), vinger: joyce.getObjectByName('middel0L'), vingers: ['wijs', 'middel', 'ring', 'pink'].flatMap(n => [0, 1, 2].map(i => joyce.getObjectByName(n + i + 'L'))) };
    const was = jt; if (jt >= 0) jt += dt; if (jw < 0 && jt < 0 && arm <= 0) return; const reikt = jt > UIT - .3 && jt < HOUD + .12; arm = klem(arm + (reikt ? dt / .15 : -dt / .3)); if (arm <= 0 && jt < 0) return;
    for (const v of [bot.boven, bot.onder, bot.pols, ...bot.vingers]) stand.push([v, v.quaternion.clone()]); joyce.updateMatrixWorld(true); bot.boven.getWorldPosition(s1); const y = joyce.rotation.y, voor = o.set(Math.sin(y), 0, Math.cos(y)), links = new T.Vector3(Math.cos(y), 0, -Math.sin(y));
    jP.copy(s1).addScaledVector(links, .3).addScaledVector(voor, -.12); jP.y += .3; jW.copy(s1).addScaledVector(links, .16).addScaledVector(voor, .3); jW.y += .06;
    const wil = c.lerpVectors(jP, jW, zacht((jt - UIT - .08) / .32)); if (arm > 0) buig(wil, links.clone().multiplyScalar(.7).addScaledVector(voor, -.2).add(new T.Vector3(0, -1, 0)), zacht(arm));
    // handpalm omhoog, vingers er een beetje omheen: ze vangt het in haar hand in plaats van op haar vingertoppen
    if (arm > 0) {
      const laag = zacht((jt - UIT - .08) / .32); s1.copy(links).multiplyScalar(meng(.62, .3, laag)).addScaledVector(voor, meng(-.5, .9, laag)).normalize(); const z = new T.Vector3(0, -1, 0).addScaledVector(links, meng(.3, .1, laag)); z.addScaledVector(s1, -z.dot(s1)).normalize();
      q1.setFromRotationMatrix(M.makeBasis(s1.clone().cross(z), s1, z)); bot.pols.getWorldQuaternion(q0).slerp(q1, zacht(arm)); bot.pols.parent.getWorldQuaternion(q2).invert(); bot.pols.quaternion.copy(q2.multiply(q0));
      const dicht = zacht((jt - UIT + .05) / .12) * (1 - zacht((jt - HOUD + .05) / .1)); bot.vingers.forEach((v, i) => v.quaternion.multiply(q0.setFromAxisAngle(XAS, -zacht(arm) * dicht * [.3, .35, .3][i % 3]))); bot.pols.updateMatrixWorld(true);
    }
    if (jt < 0) return; const palm = bot.vinger.getWorldPosition(new T.Vector3()); bot.pols.getWorldPosition(b); bot.pols.getWorldQuaternion(q0); palm.lerp(b, .22).addScaledVector(s1.set(0, 0, -1).applyQuaternion(q0), .024); const m = ding.m; m.visible = true; m.scale.setScalar(.72);
    if (jt < UIT) { const k = jt / UIT; boog(m.position, jVan, jP, k, UIT); if (k > .8) m.position.lerp(palm, (k - .8) * 3); m.rotation.set((1 - k) * 6, 1, (1 - k) * 3); }
    else if (jt < HOUD) { m.position.copy(palm); m.rotation.set(0, y, 0); if (was < UIT) meld?.(terug ? 'nogeens' : jn % 3); joyce.los = palm.clone(); }
    else {
      const T1 = terug ? .6 : .7, k = (jt - HOUD) / T1, van = joyce.los || palm; if (terug) b.copy(hand.inKamer(.1, -.05, .3)); else b.set(-2.4, 1.2, -2.5);
      if (terug && k >= 1) { if (was < HOUD + T1) meld?.('bonk'); const na = jt - HOUD - T1; m.position.copy(hand.inKamer(.1 + na * .25, -.05 - na * na * 2.6 + na * .35, .34 + na * .5)); m.rotation.set(na * 7, 1, na * 4); if (na > .7) { jt = -1; m.visible = false; } }
      else if (k >= 1) { jt = -1; m.visible = false; } else { boog(m.position, van, b, k, T1); m.rotation.set(k * 6, y, k * 4); if (!terug) m.scale.setScalar(.72 * (1 - zacht((k - .85) / .15))); }
    }
  }
  const herstel = () => { for (const [v, d] of stand) v.quaternion.copy(d); stand.length = 0; };
  // Joyce is uit beeld: een halve worp vervalt, zodat ze bij terugkomst gewoon weer groet
  const stopJoyce = () => { if (jt < 0 && jw < 0 && arm <= 0) return; jt = jw = -1; arm = 0; jn = 0; vang.forEach(v => { v.m.visible = false; }); };
  return { herstel, stopJoyce, worp, gooi(mik) { const u = gooi(mik); if (u) zelf = true; return u; }, werk, naarJoyce, joyceWerk, zwaai, get zwaait() { return worpT < .42; }, get joyceBezig() { return jt >= 0 || jw >= 0 || arm > 0; }, lijst, get jt() { return jt; } };
}
