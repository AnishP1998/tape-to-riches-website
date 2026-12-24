// Een arm van Joyce, Dex of Ingrid die ergens heen gaat zoals een echte arm: de elleboog buigt om zijn eigen scharnier,
// de onderarm draait mee met de pols, en de vingers sluiten tot ze het voorwerp raken. De maten komen uit het skelet van de game.
import * as T from './three.min.js';

const OP = new T.Vector3(0, 1, 0), klem = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), G = Math.PI / 180;
const stelsel = (y, x) => { const X = x.clone().addScaledVector(y, -x.dot(y)).normalize(); return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(X, y, X.clone().cross(y))); };

export function maakArm(fig, kant) {
  const k = kant === 'L' ? 1 : -1, bot = n => fig.getObjectByName(n + kant), boven = bot('upper_arm'), onder = bot('lower_arm'), draai = bot('twist'), pols = bot('hand');
  const vingers = ['wijs', 'middel', 'ring', 'pink'].map(n => [0, 1, 2].map(i => bot(n + i))), duim = [0, 1, 2, 3].map(i => bot('duim' + i));
  // vaste richtingen in het skelet: scharnier van de elleboog, handpalm, en van wijsvinger naar pink
  const SCHARNIER = new T.Vector3(-.882, 0, -.471 * k), PALM = new T.Vector3(-.861 * k, 0, -.508).normalize(), RIJ = new T.Vector3(-.508 * k, 0, .861).normalize(), KROM = new T.Vector3(-.508, 0, .861 * k).normalize();
  const vanArm = stelsel(OP, SCHARNIER).invert(), vanHand = stelsel(OP, PALM).invert(), midden = vingers[0][0].position.clone().add(vingers[3][0].position).multiplyScalar(.5).setY(0);
  const stand = new Map(), bewaar = b => { if (!stand.has(b)) stand.set(b, b.quaternion.clone()); };
  // hoe de duim in het model staat als niemand hem beweegt
  let vel; fig.traverse(o => { if (o.isSkinnedMesh) vel ??= o; }); const inv = b => vel.skeleton.boneInverses[vel.skeleton.bones.indexOf(b)], rot = m => { const q = new T.Quaternion(); m.decompose(new T.Vector3(), q, new T.Vector3()); return q; };
  const duimRust = duim.slice(0, 3).map(b => rot(new T.Matrix4().copy(inv(b.parent)).multiply(new T.Matrix4().copy(inv(b)).invert())));
  const plek = (y, p, r = 0) => midden.clone().addScaledVector(OP, y).addScaledVector(PALM, p).addScaledVector(RIJ, r);

  // top van een vinger bij deze hoeken
  function top(v, hoeken) { const p = vingers[v][0].position.clone(); let f = 0; [vingers[v][1].position.length(), vingers[v][2].position.length(), .024].forEach((l, i) => { f += hoeken[i] * G; p.addScaledVector(OP, Math.cos(f) * l).addScaledVector(PALM, Math.sin(f) * l); }); return p; }
  // de duim zo zetten dat zijn top op een punt komt
  function duimNaar(doel) {
    const q = duimRust.map(x => x.clone()), pos = [], rt = [], reken = () => { let p = new T.Vector3(), r = new T.Quaternion(); for (let i = 0; i < 4; i++) { p = p.clone().add(duim[i].position.clone().applyQuaternion(r)); if (i < 3) r = r.clone().multiply(q[i]); pos[i] = p; rt[i] = r; } };
    for (let n = 0; n < 14; n++) for (let j = 2; j >= 0; j--) {
      reken(); const van = pos[3].clone().sub(pos[j]).normalize(), naar = doel.clone().sub(pos[j]).normalize(), d = new T.Quaternion().slerp(new T.Quaternion().setFromUnitVectors(van, naar), .6);
      q[j] = (j ? rt[j - 1].clone().invert() : new T.Quaternion()).multiply(d).multiply(rt[j]); const a = q[j].angleTo(duimRust[j]), m = [50, 40, 45][j] * G; if (a > m) q[j] = duimRust[j].clone().slerp(q[j], m / a);
    }
    return q;
  }
  // de duim om iets ronds heen: zo dicht mogelijk erlangs, maar er nooit doorheen
  function duimOm(cy, cp, r) {
    const wil = plek(cy - r * .85, cp + r * .7, -.02), q = duimNaar(wil), as = [new T.Vector3(1, 0, 0), OP, new T.Vector3(0, 0, 1)], d = new T.Quaternion(), rel = new T.Vector3();
    const kost = () => { let p = duim[0].position.clone(), rt = q[0].clone(), som = 0; for (let i = 1; i < 4; i++) { const n = p.clone().add(duim[i].position.clone().applyQuaternion(rt)); for (let s = i < 2 ? .6 : .2; s <= 1.01; s += .2) { rel.lerpVectors(p, n, s).sub(midden); som += Math.max(0, r + .0105 - Math.hypot(rel.y - cy, rel.dot(PALM) - cp)) ** 2 * 60; } p = n; if (i < 3) rt = rt.clone().multiply(q[i]); } for (let i = 0; i < 3; i++) som += (q[i].angleTo(duimRust[i]) * .006) ** 2 + Math.max(0, q[i].angleTo(duimRust[i]) - 1) ** 2 * .01; return som + p.distanceToSquared(wil); };
    let beste = kost(); for (const h of [14, 7, 7, 3, 3, 1.5]) for (let j = 0; j < 3; j++) for (const x of as) for (const t of [1, -1]) for (let n = 0; n < 4; n++) { const oud = q[j].clone(); q[j].multiply(d.setFromAxisAngle(x, h * t * G)); const c = kost(); if (c < beste - 1e-9) beste = c; else { q[j].copy(oud); break; } }
    return q;
  }
  // om iets ronds heen met straal r: elke vinger sluit tot hij het raakt
  const bak = {};
  function omheen(r) {
    return bak[r] ??= (() => {
      const cy = .078, cp = .025 + r, hoeken = vingers.map((v, nr) => {
        let y = v[0].position.y, p = v[0].position.clone().sub(midden).dot(PALM), f = 0; return [v[1].position.length(), v[2].position.length(), .022].map((l, i) => {
          let d = 0; for (let h = 1; h <= [88, 95, 60][i]; h++) { const g = f + h * G; let dicht = 9; for (let s = .1; s <= 1; s += .15) dicht = Math.min(dicht, Math.hypot(y + Math.cos(g) * l * s - cy, p + Math.sin(g) * l * s - cp)); if (dicht < r + [.0135, .0105, .009][i]) break; d = h; }
          f += d * G; y += Math.cos(f) * l; p += Math.sin(f) * l; return d;
        });
      });
      return { hoeken, duim: duimOm(cy, cp, r), midden: plek(cy, cp) };
    })();
  }
  // het eind van een lint: vingertoppen erop, duim ertegenaan. punt = waar de toppen het raken
  const LINT = [[20, 22, 10], [19, 25, 12], [24, 30, 15], [30, 34, 18]];
  const knijp = () => bak.knijp ??= { hoeken: LINT, duim: duimNaar(top(0, LINT[0]).addScaledVector(PALM, .006).addScaledVector(OP, -.022).addScaledVector(RIJ, -.012)), midden: top(0, LINT[0]).add(top(1, LINT[1])).multiplyScalar(.5).addScaledVector(PALM, .0085) };
  const OPEN = [[8, 10, 6], [6, 9, 6], [8, 11, 7], [11, 13, 8]];

  // doel = plek van de pols, pool = kant waar de elleboog heen wijst, palm = kant waar de handpalm heen kijkt, vinger = kant waar de vingers heen wijzen
  // strek = pols naar achteren als er geen vingerrichting is, w = hoeveel van de gewone beweging dit vervangt
  // punt = dit punt van de hand moet op doel komen, in plaats van de pols
  function zet({ doel, punt, pool, palm, vinger, strek = 0, ruim = 38 }, w = 1) {
    if (w <= 0) return; boven.parent.updateWorldMatrix(true, false); for (const b of [boven, onder, draai, pols]) bewaar(b);
    const s = fig.getWorldScale(new T.Vector3()).x, A = boven.position.clone().applyMatrix4(boven.parent.matrixWorld), la = onder.position.length() * s, lb = pols.position.length() * s;
    const pn = palm.clone().normalize(); let naarPols = doel, yb, yo, as, yh;
    for (let n = 0; n < (punt ? 4 : 1); n++) {
      if (punt) naarPols = doel.clone().sub(punt.clone().multiplyScalar(s).applyQuaternion(stelsel(yh ?? vinger.clone().normalize(), pn).multiply(vanHand)));
      const r = naarPols.clone().sub(A), d = klem(r.length(), Math.abs(la - lb) + .04, (la + lb) * .985); r.normalize(); const cs = klem((la * la + d * d - lb * lb) / (2 * la * d), -1, 1), uit = pool.clone().addScaledVector(r, -pool.dot(r)).normalize();
      const E = r.clone().multiplyScalar(cs * la).addScaledVector(uit, Math.sqrt(1 - cs * cs) * la); yb = E.clone().normalize(); yo = r.clone().multiplyScalar(d).sub(E).normalize(); as = yb.clone().cross(yo).normalize();
      if (vinger) { yh = vinger.clone().normalize(); const a = yo.angleTo(yh); if (a > ruim * G) yh = yo.clone().applyQuaternion(new T.Quaternion().slerp(new T.Quaternion().setFromUnitVectors(yo, yh), ruim * G / a)); } else yh = yo.clone().addScaledVector(pn.clone().addScaledVector(yo, -pn.dot(yo)).normalize(), -strek).normalize();
    }
    const qB = stelsel(yb, as).multiply(vanArm), qO = stelsel(yo, as).multiply(vanArm);
    const qH = stelsel(yh, pn).multiply(vanHand), hl = qO.clone().invert().multiply(qH); if (hl.w < 0) hl.set(-hl.x, -hl.y, -hl.z, -hl.w); let slag = 2 * Math.atan2(hl.y, hl.w); arm.slag = slag / G; const eerst = new T.Quaternion().setFromAxisAngle(OP, slag * .22); qO.multiply(eerst); hl.premultiply(eerst.invert()); slag *= .78;      // een deel van de draai zit al bij de elleboog, dan knijpt de mouw niet
    arm.elleboog = yb.angleTo(yo) / G;
    const naar = (b, q) => b.quaternion.slerp(q, w); naar(boven, boven.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(qB)); naar(onder, qB.clone().invert().multiply(qO)); naar(draai, new T.Quaternion().setFromAxisAngle(OP, slag)); naar(pols, hl);
    boven.updateMatrixWorld(true);
  }
  // greep = omheen(r) of knijp(), dicht = 0 open hand .. 1 vast
  function hand(greep, w = 1, dicht = 1) {
    if (w <= 0) return; const q = new T.Quaternion();
    vingers.forEach((v, n) => v.forEach((b, i) => { bewaar(b); b.quaternion.slerp(q.setFromAxisAngle(KROM, (OPEN[n][i] + (greep.hoeken[n][i] - OPEN[n][i]) * dicht) * G), w); }));
    duim.slice(0, 3).forEach((b, i) => { bewaar(b); b.quaternion.slerp(q.copy(duimRust[i]).slerp(greep.duim[i], dicht), w); }); pols.updateMatrixWorld(true);
  }
  // een rond ding in de hand: rechtop is de kant van de wijsvinger, het oor van een mok wijst van de palm af
  function ding(m, greep, hoog, schaal) { const h = pols.getWorldQuaternion(new T.Quaternion()), op = RIJ.clone().negate().applyQuaternion(h); m.quaternion.copy(stelsel(op, PALM.clone().applyQuaternion(h))); m.position.copy(pols.localToWorld(greep.midden.clone())).addScaledVector(op, -hoog * schaal / 2); }
  const herstel = () => { for (const [b, q] of stand) b.quaternion.copy(q); stand.clear(); };
  const arm = { zet, hand, omheen, knijp, ding, herstel, pols, boven, slag: 0, elleboog: 0, schouder: () => boven.getWorldPosition(new T.Vector3()) };
  return arm;
}
