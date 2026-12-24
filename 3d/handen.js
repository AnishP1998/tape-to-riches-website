// Jouw handen, zoals in het spel (KernlusHanden.cs en HandArm.cs): een pols op zijn plek, de onderarm wijst naar je elleboog, de vingers spelen een beweging.
// Een hand krijgt elk beeld één doel met een naam. Verandert de naam, dan vloeit hij er vanaf zijn huidige plek naartoe. Geen doel = hij zakt uit beeld.
import * as T from './three.min.js';
import { V, figuur } from './wereld.js';

const klem = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), zacht = f => (f = klem(f), f * f * (3 - 2 * f));
export const kijkQ = (vooruit, rug) => {                                                    // vingers wijzen naar 'vooruit', handrug naar 'rug'
  const z = vooruit.clone().normalize().negate(), x = rug.clone().cross(z).normalize(), y = z.clone().cross(x);
  return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z));
};
// waar je pols zit om een product: [plek, vingers, handrug], uit grepen.json van het spel (gemaakt op schaal 0,72)
const GREEP = {
  thee: [[.08754, .02539, -.06229], [-.12681, .49708, .85839], [.99169, .08235, .09881]],
  mok: [[.12142, .02816, -.0895], [-.07088, .38591, .91981], [.99393, .10508, .03251]],
  kaars: [[.08241, .01218, -.06819], [-.05488, .42148, .90517], [.9695, .23936, -.05267]],
  theepot: [[.14579, .02922, -.08213], [-.18108, .2658, .94687], [.96454, -.13999, .22376]],
  sneakers: [[.07073, -.03262, -.06429], [-.0988, .17113, .98028], [.46882, -.86092, .19755]],
  camera: [[.09458, .028, -.06741], [-.05063, .43745, .89782], [.99843, .00058, .05602]],
  koptelefoon: [[.06538, -.03226, -.05905], [-.12891, .18701, .97386], [.49003, -.84176, .2265]],
  blikje: [[.07671, -.00553, -.07166], [-.07725, .34321, .93607], [.99487, -.03497, .09492]],
  doos: [[.10444, -.02407, -.0843], [-.20369, .05092, .97771], [.15037, -.98517, .08264]],
  tape: [[.03385, .07071, -.08401], [-.22556, -.02051, .97401], [.1239, .99106, .04956]],
  label: [[-.09551, .06074, -.0567], [.47899, -.85884, -.18156], [-.35714, -.00173, -.93405]],
  theepot_links: [[-.08568, -.01676, -.06452], [.25509, .12244, .95913], [-.58136, -.77321, .25332]],
};
const greep = (naam, kant) => {
  const eigen = kant < 0 && GREEP[naam + '_links'], [p, f, r] = eigen || GREEP[naam], m = kant < 0 && !eigen ? -1 : 1, w = ([x, y, z]) => V(x * m, y, z);
  return { p: w(p), q: kijkQ(w(f), w(r)) };
};
export const vangOnder = naam => ['sneakers', 'koptelefoon', 'doos'].includes(naam);

// het licht op de huid loopt zacht over de knokkels: elke richting wordt het gemiddelde van zijn buren. De vorm zelf verandert niet
function gladLicht(g, keer = 3) {
  const P = g.attributes.position, N = g.attributes.normal, I = g.index.array, bij = new Map(), nr = new Uint16Array(P.count); let n = 0;
  for (let i = 0; i < P.count; i++) { const k = [P.getX(i), P.getY(i), P.getZ(i)].map(x => Math.round(x * 1e5)).join(); if (!bij.has(k)) bij.set(k, n++); nr[i] = bij.get(k); }
  let a = new Float32Array(n * 3); for (let i = 0; i < P.count; i++) { a[nr[i] * 3] += N.getX(i); a[nr[i] * 3 + 1] += N.getY(i); a[nr[i] * 3 + 2] += N.getZ(i); }
  const norm = v => { for (let i = 0; i < v.length; i += 3) { const l = Math.hypot(v[i], v[i + 1], v[i + 2]) || 1; v[i] /= l; v[i + 1] /= l; v[i + 2] /= l; } }; norm(a);
  for (let r = 0; r < keer; r++) { const b = a.map(x => x * 2); for (let i = 0; i < I.length; i += 3) for (let k = 0; k < 3; k++) { const v = nr[I[i + k]] * 3, u = nr[I[i + (k + 1) % 3]] * 3; for (let d = 0; d < 3; d++) { b[v + d] += a[u + d]; b[u + d] += a[v + d]; } } norm(b); a = b; }
  for (let i = 0; i < P.count; i++) N.setXYZ(i, a[nr[i] * 3], a[nr[i] * 3 + 1], a[nr[i] * 3 + 2]); N.needsUpdate = true; g.userData.glad = true;
}

const EEN = new T.Vector3(1, 1, 1), q1 = new T.Quaternion(), q2 = new T.Quaternion(), v1 = new T.Vector3(), v2 = new T.Vector3(), v3 = new T.Vector3();
export async function maakHanden(wereld, cam) {
  const maak = async kant => {
    const w = await figuur(kant > 0 ? 'arm_rechts' : 'arm_links', null, clips => {
      for (const c of clips) {                                                              // alleen de vingers; de pols komt op een hulpje, dat lezen we zelf uit
        c.tracks = c.tracks.filter(t => t.name.endsWith('.quaternion') && !/^(onderarm|pols_h)\./.test(t.name));
        for (const t of c.tracks) if (t.name.startsWith('pols.')) t.name = 'polsclip.quaternion';
      }
    });
    w.traverse(m => { m.castShadow = false; if (m.isMesh && !m.geometry.userData.glad && m.geometry.attributes.position.count > 3000) gladLicht(m.geometry); });
    const bot = n => w.getObjectByName(n), arm = bot('onderarm'), pols = bot('pols'), half = bot('pols_h'), hulp = new T.Object3D(); hulp.name = 'polsclip'; w.children[0].add(hulp);
    const h = { kant, w, arm, pols, half, hulp, basis: arm.quaternion.clone(), naarPols: pols.position.clone(), plek: new T.Vector3(), draai: new T.Quaternion(), vanP: new T.Vector3(), vanQ: new T.Quaternion(), modus: 'weg', wissel: 9, duur: .3, gezet: false, vast: 0, elleboog: new T.Vector3() };
    laag(h, h.plek, h.draai); w.visible = false; wereld.add(w); return h;
  };
  const c = (x, y, z) => V(x, y, z);                                                        // plek ten opzichte van de camera
  function laag(h, p, q) { p.copy(c(.33 * h.kant, -.72, .30)); q.copy(kijkQ(c(-.2 * h.kant, .1, .95), c(.3 * h.kant, .95, 0))); }
  const rechts = await maak(1), links = await maak(-1), beide = [links, rechts];
  const wq = new T.Quaternion(), doelP = new T.Vector3(), doelQ = new T.Quaternion();

  // h naar een plek in de kamer; vast = 1: de pols volgt de greep precies, 0: de pols speelt mee met de beweging
  function stuur(h, modus, p, q, clip, { duur = .3, vast = 1, elleboog, los = false, over = .14, boog = 0 } = {}) {
    h.gezet = true; h.doelVast = vast; h.bak = elleboog;
    v1.copy(p).applyMatrix4(cam.matrixWorldInverse); q1.copy(wq).invert().multiply(q);      // onthouden ten opzichte van de camera
    if (h.modus !== modus) { h.vanP.copy(h.plek); h.vanQ.copy(h.draai); h.wissel = 0; h.duur = duur; h.modus = modus; }
    const k = zacht(h.wissel / h.duur); h.plek.lerpVectors(h.vanP, v1, k); h.draai.slerpQuaternions(h.vanQ, q1, k); if (boog) h.plek.y += Math.sin(k * Math.PI) * boog;
    if (clip) h.w.speel(clip, los, over);
  }
  // om een voorwerp heen: p en q van het voorwerp zelf (zonder zijn eigen draaiing)
  function pak(h, modus, naam, p, q, clip = 'houd_' + naam, o) { const g = greep(naam, h.kant); stuur(h, modus, v2.copy(g.p).applyQuaternion(q).add(p), q2.copy(q).multiply(g.q), clip, o); }
  // met een vlakke hand ergens tegenaan: punt, richting van het vlak, en waar de vingers heen wijzen
  function vlak(h, modus, punt, n, f, clip = 'reiken', o = {}) { v3.copy(f).normalize(); stuur(h, modus, v2.copy(punt).addScaledVector(n, .022 + (o.ruim || 0)).addScaledVector(v3, -.095), kijkQ(v3, n), clip, { vast: 1, ...o }); }

  function begin() { cam.updateMatrixWorld(true); cam.getWorldQuaternion(wq); for (const h of beide) h.gezet = false; }
  function werk(dt) {
    for (const h of beide) {
      h.wissel += dt;
      if (!h.gezet) {                                                                       // niets te doen: eerst loslaten, dan zakken
        if (h.modus !== 'weg') { h.vanP.copy(h.plek); h.vanQ.copy(h.draai); h.modus = 'weg'; h.wissel = 0; h.duur = .5; h.bak = null; h.w.speel('loslaten', true, .1); }
        laag(h, doelP, doelQ); const k = zacht((h.wissel - .1) / h.duur); h.plek.lerpVectors(h.vanP, doelP, k); h.draai.slerpQuaternions(h.vanQ, doelQ, k); h.doelVast = 0;
        if (k >= 1) { h.w.visible = false; h.w.nu = null; continue; }
      }
      h.w.visible = true; h.w.mixer.update(dt); h.vast += (h.doelVast - h.vast) * (1 - Math.exp(-dt * 14));
      // elleboog: laag en iets naar buiten, zodat de mouw van onderaf komt
      const ver = zacht((h.plek.length() - .65) / .35), e = v1.copy(c(.4, -.5, -.06)).lerp(v2.copy(c(klem(h.plek.x * h.kant + .14, .12, .55), -.78, .1)), ver); e.x *= h.kant;
      if (h.bak) e.lerp(v2.copy(h.bak), 1); h.elleboog.lerp(e, h.w.nieuw === false ? 1 - Math.exp(-dt * 12) : 1); h.w.nieuw = false;
      const P = v2.copy(h.plek).applyMatrix4(cam.matrixWorld), E = v3.copy(h.elleboog).applyMatrix4(cam.matrixWorld), H = q1.copy(wq).multiply(h.draai);
      const as = P.clone().sub(E), lang = as.length(), s = klem(lang + .02, 1, 1.35);
      h.arm.quaternion.copy(kijkQ(as, new T.Vector3(0, 1, 0).applyQuaternion(H))).multiply(h.basis); h.arm.scale.copy(EEN).multiplyScalar(s);
      h.arm.position.copy(P).sub(v1.copy(h.naarPols).multiplyScalar(s).applyQuaternion(h.arm.quaternion));
      const uit = q2.copy(h.hulp.quaternion).slerp(new T.Quaternion(), h.vast);
      h.pols.quaternion.copy(h.arm.quaternion).invert().multiply(H).multiply(h.basis).multiply(uit); h.pols.scale.copy(EEN).divideScalar(s); h.half.scale.copy(h.pols.scale);
      h.half.quaternion.identity().slerp(h.pols.quaternion, .5);
    }
  }
  return { links, rechts, beide, begin, stuur, pak, vlak, werk, c, camQ: wq, inKamer: (x, y, z) => c(x, y, z).applyMatrix4(cam.matrixWorld) };
}
