// Gooien, zoals in de game (KernlusStoeien*.cs): jij mikt, het vliegt. In de doos telt. Joyce vangt zonder te kijken en gooit het derde ding terug.
import * as T from './three.min.js';
import { V, model, telefoon } from './wereld.js';
import { kijkQ } from './handen.js';
import { maakArm } from './armen.js';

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
  // jw = jij haalt uit, jt = tijd sinds je losliet. Ze vangt het naast zich, houdt het even vast en gooit het over haar schouder naar je terug.
  let jn = 0, jt = -1, jw = -1, armJ = null, arm = 0; const HAAL = .46, UIT = .62, HOUD = 1.6, LOS = HOUD + .34, VLIEG = .66, jVan = new T.Vector3(), jLos = new T.Vector3(), jQ = new T.Quaternion(), s1 = new T.Vector3(), q1 = new T.Quaternion(), EEN = new T.Quaternion();
  const MAAT = .72, KLEIN = .6, ROND = { 1: [.084, .184], 7: [.076, .23], 3: [.082, .19] };                     // straal en hoogte van mok, blikje en kaars; in haar hand iets kleiner
  // plek van haar pols vanaf de schouder [links, omhoog, naar voren], handpalm, en waar haar vingers heen wijzen
  const VANG = { p: [.4, .2, -.02], palm: [-.4, .9, -.42], vinger: [.95, .42, -.1] }, DRAAG = { p: [.3, .03, .29], palm: [-1, .3, -.25], vinger: [-.02, .34, 1] }, DIP = { p: [.33, -.03, .24], palm: [-.85, .5, -.35], vinger: [.2, .3, 1] }, GOOI = { p: [.35, .3, .02], palm: [-.45, .8, -.5], vinger: [.7, .8, -.15] };
  if (telefoon) { VANG.p = [.32, .31, .04]; VANG.vinger = [.62, .8, -.1]; GOOI.p = [.29, .35, .05]; GOOI.vinger = [.4, 1, -.15]; DRAAG.p = [.25, .04, .3]; }      // smal scherm: dichter bij haar lijf, anders valt haar hand buiten beeld
  const tussen = (a, b, f) => Object.fromEntries(Object.keys(a).map(k => [k, a[k].map((x, i) => meng(x, b[k][i], f))]));
  const huidig = () => vang[(jn + 2) % 3], recht = v => jQ.copy(hand.camQ).multiply(q1.setFromAxisAngle(hand.c(0, 1, 0), -PRODUCTEN[v.nr][1] * Math.PI / 180));
  // jouw kant van de worp: het ding zit in je hand, je haalt uit, laat los en je hand gaat open door
  function naarJoyce() { if (jt >= 0 || jw >= 0) return 0; jw = 0; return ++jn; }
  const thuis = () => hand.inKamer(.17, -.14, .62);                                          // hier vang jij het weer op
  function worp(dt) {
    const kc = (x, y, z) => hand.inKamer(x, y, z), v = huidig(), m = v.m, naam = PRODUCTEN[v.nr][0].slice(2);
    if (jw >= 0) {
      jw += dt; const f = jw / HAAL, op = zacht(f / .55), voor = klem((f - .6) / .4) ** 2;
      s1.copy(kc(meng(.34, .27, op), meng(-.66, -.2, op), meng(.46, .5, op))).lerp(b.copy(kc(.15, -.08, .74)), voor); recht(v);
      m.visible = true; m.scale.setScalar(MAAT); m.position.copy(s1); m.quaternion.copy(jQ);
      hand.pak(hand.rechts, 'uithalen', naam, s1, jQ, undefined, { duur: .08 }); if (f >= 1) { jVan.copy(s1); jt = 0; jw = -1; }
    } else if (jt >= 0 && jt < .3) { const f = zacht(jt / .3); hand.stuur(hand.rechts, 'nazwaai', kc(meng(.2, .15, f), meng(-.13, -.24, f), meng(.72, .8, f)), q.copy(hand.camQ).multiply(kijkQ(hand.c(-.12, .3, .9), hand.c(.25, .85, -.35))), 'flap_duwen', { duur: .1, los: true, vast: .7 }); }
    else if (jt > LOS + .12 && jn % 3) {                                                     // het komt terug: je hand gaat open omhoog, sluit eromheen en zakt weer
      const na = jt - LOS - VLIEG; recht(v); s1.copy(thuis()); if (na > 0) { s1.addScaledVector(hand.c(0, 0, -1).applyQuaternion(hand.camQ), Math.sin(klem(na / .22) * Math.PI) * .035); s1.lerp(b.copy(kc(.32, -.7, .46)), zacht((na - .2) / .45)); m.position.copy(s1); m.quaternion.copy(jQ); m.scale.setScalar(MAAT); m.visible = na < .7; if (na >= .7) jt = -1; }
      if (jt >= 0) hand.pak(hand.rechts, 'opvang', naam, s1, jQ, na > -.07 ? undefined : 'reiken', { duur: .32, over: .07 });
    }
  }
  function joyceWerk(joyce, dt, rustig, meld) {
    const v = huidig(), m = v.m, terug = jn % 3 === 0; vang.forEach(x => { x.m.visible = false; }); if (jw >= 0) m.visible = true;
    armJ ??= maakArm(joyce, 'L');
    const was = jt; if (jt >= 0) jt += dt; if (jw < 0 && jt < 0 && arm <= 0) return; const reikt = jt > UIT - .34 && jt < LOS + .16; arm = klem(arm + (reikt ? dt / .24 : -dt / .4)); const [straal0, hoog] = ROND[v.nr], greep = armJ.omheen(+(straal0 * KLEIN).toFixed(4));
    const y = joyce.rotation.y, lijf = ([l, o, z]) => new T.Vector3(l * Math.cos(y) + z * Math.sin(y), o, -l * Math.sin(y) + z * Math.cos(y));
    if (arm > 0) {
      let h = VANG; if (jt > UIT) h = tussen(VANG, DRAAG, zacht((jt - UIT - .12) / .42)); if (jt > HOUD) h = tussen(DRAAG, DIP, zacht((jt - HOUD) / .15)); if (jt > HOUD + .15) h = tussen(DIP, GOOI, klem((jt - HOUD - .15) / .19) ** 1.6); if (jt < 0) h = GOOI;
      joyce.updateMatrixWorld(true); const doel = armJ.schouder().add(lijf(h.p)); if (jt > UIT && jt < UIT + .3) doel.add(lijf([-.01, -.03, .06]).multiplyScalar(Math.sin((jt - UIT) / .3 * Math.PI)));      // haar arm geeft even mee
      armJ.zet({ doel, pool: lijf([.3, -1, .2]), palm: lijf(h.palm), vinger: lijf(h.vinger), ruim: 30 }, zacht(arm)); armJ.hand(greep, zacht(arm), zacht((jt - UIT + .05) / .1) * (1 - zacht((jt - LOS + .05) / .07)));
    }
    if (jt < 0 || jt > LOS + VLIEG && !terug) { if (jt >= 0) m.visible = true; return; } m.visible = true;
    if (jt < UIT) {                                                                          // naar haar hand, het laatste stuk draait het zo dat het erin past
      const k = jt / UIT, wacht = armJ.schouder().add(lijf(VANG.p)).add(lijf([0, .06, -.08])); armJ.ding(m, greep, hoog, KLEIN); const naarQ = q.copy(m.quaternion), naarP = c.copy(m.position); wacht.lerp(naarP, zacht((k - .5) / .4)); boog(m.position, jVan, wacht, k, UIT);
      m.rotation.set((1 - k) * 6, 1, (1 - k) * 3); m.quaternion.slerp(naarQ, zacht((k - .6) / .4)); m.scale.setScalar(meng(MAAT, KLEIN, k));
    } else if (jt < LOS) { armJ.ding(m, greep, hoog, KLEIN); m.scale.setScalar(KLEIN); jLos.copy(m.position); jQ.copy(m.quaternion); v.los = m.quaternion.clone(); if (was < UIT) meld?.(terug ? 'nogeens' : jn % 3); }
    else {
      const k = (jt - LOS) / VLIEG, naar = terug ? b.copy(hand.inKamer(.1, -.05, .3)) : b.copy(thuis());
      if (k < 1) { boog(m.position, jLos, naar, k, VLIEG); m.quaternion.copy(v.los ?? EEN).premultiply(q1.setFromAxisAngle(a.set(Math.cos(y + 1.57), 0, -Math.sin(y + 1.57)), k * 5)); if (!terug) m.quaternion.slerp(recht(v), zacht((k - .55) / .45)); m.scale.setScalar(meng(KLEIN, MAAT, k)); }
      else { if (was < LOS + VLIEG) meld?.('bonk'); const na = jt - LOS - VLIEG; m.position.copy(hand.inKamer(.1 + na * .25, -.05 - na * na * 2.6 + na * .35, .34 + na * .5)); m.rotation.set(na * 7, 1, na * 4); m.scale.setScalar(MAAT); if (na > .7) { jt = -1; m.visible = false; } }
    }
  }
  const herstel = () => armJ?.herstel();
  // Joyce is uit beeld: een halve worp vervalt, zodat ze bij terugkomst gewoon weer groet
  const stopJoyce = () => { if (jt < 0 && jw < 0 && arm <= 0) return; jt = jw = -1; arm = 0; jn = 0; vang.forEach(v => { v.m.visible = false; }); };
  return { herstel, stopJoyce, worp, gooi(mik) { const u = gooi(mik); if (u) zelf = true; return u; }, werk, naarJoyce, joyceWerk, zwaai, get zwaait() { return worpT < .42; }, get joyceBezig() { return jw >= 0 || jt >= 0 && jt < LOS + .16 || arm > 0; }, get armJ() { return armJ; }, lijst, get jt() { return jt; } };
}
