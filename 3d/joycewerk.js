// Joyce aan haar tafel, precies zoals in het spel (KernlusCollegaBeeld.cs): product erin, flappen dicht, tape eroverheen, label erop.
// Haar handen en de doos lopen op dezelfde klok, dus elke flap gaat dicht door de hand die hem duwt. Tijden: BOUWBRIEF.md van de collega.
// De tape- en labelbeweging laden na de pagina. Zolang die er niet zijn (of niet komen) staat ze gewoon naast een doos die klaar is.
import * as T from './three.min.js';
import { model } from './wereld.js';

const klem = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), meng = (a, b, f) => a + (b - a) * f, zacht = f => (f = klem(f), f * f * (3 - 2 * f)), glad = (a, b, t) => zacht((t - a) / (b - a));
const veer = f => (f = klem(f), f === 1 ? 1 : 1 - Math.exp(-6 * f) * Math.cos(f * 11));
export const RONDE = 13, GROET = 3;                                                        // tellen: een hele ronde, waarvan ze de eerste drie zwaait
const NIEUW = 3.35, ERIN = 4.45, TAPE = 5.9, LABEL = 9.1, KLAAR = 10.75;
const SPUL = ['p_mok', 'p_camera', 'p_kaars', 'p_thee'];

export function maakJoyceWerk(wereld, { joyce, doosJ, tafel }) {
  let c = 0, ronde = 0, af = false; const spul = SPUL.map(n => { const m = model(n); m.visible = false; wereld.add(m); return m; });
  const punt = n => joyce.getObjectByName(n), pP = punt('punt_product'), pT = punt('punt_tape'), pL = punt('punt_label'), rol = tafel.deel.tafel_taperol, rolP = rol.position.clone(), rolQ = rol.quaternion.clone();
  const p = new T.Vector3(), a = new T.Vector3(), q = new T.Quaternion(), q2 = new T.Quaternion(), OM = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), Math.PI), LQ = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), -Math.PI / 2), LP = new T.Vector3(-.11, .4155, .1);
  async function laad() {
    const r = await fetch(new URL('./ploeg/joyce_werk.glb', import.meta.url)); if (!r.ok) throw Error('joyce_werk ' + r.status);
    const g = await new T.GLTFLoader().parseAsync(await r.arrayBuffer(), ''); for (const k of g.animations) joyce.clip[k.name] = joyce.mixer.clipAction(k); af = !!(joyce.clip.tapen && joyce.clip.label_plakken);
  }
  const zet = (naam, t, over) => { joyce.speel(naam, false, over); const k = joyce.clip[naam]; k.paused = true; k.time = klem(t, 0, k.getClip().duration - .002); };

  // vóór haar mixer: welke beweging hoort bij dit moment. Vangt ze iets, dan wacht haar werk even (behalve halverwege een wissel of een vallend product)
  function beweeg(dt, mag, vangt, rustig) {
    if (rustig) c = af ? TAPE + 1.95 : 0; else if (af || c < GROET) { if (vangt && c < GROET) c = GROET; const wacht = vangt && !(c < ERIN - .5 || c > ERIN + .5 && c < ERIN + .85); if (!wacht) c += dt; if (c >= RONDE) { c -= RONDE; ronde++; } }
    else { c += dt; if (c >= RONDE) c = 0; }
    const zwaait = c < GROET && mag && !vangt && !rustig;
    if (zwaait) joyce.speel('zwaai', false, .4);
    else if (!af || c < ERIN - .5 || c > KLAAR) joyce.speel('rust', false, .4);
    else if (c < TAPE - .2) zet('inpakken', c - ERIN, .4); else if (c < LABEL - .12) zet('tapen', c - TAPE, .2); else zet('label_plakken', c - LABEL, .15);
    return zwaait;
  }
  // na haar mixer: doos, product, taperol en label op hun plek
  function volg() {
    const bezig = af && c > GROET + .1 && c < KLAAR, t = bezig ? c - TAPE : 9, l = bezig ? c - LABEL : 9; joyce.updateMatrixWorld(true);
    const maat = !bezig ? 1 : c < NIEUW ? 1 - zacht((c - GROET - .1) / .18) : veer((c - NIEUW) / .5); doosJ.scale.setScalar(Math.max(.001, maat));
    let tape = t > 2.15 ? 1 : 0; if (t > 1.64 && t <= 2.15) { doosJ.updateMatrixWorld(true); pT.getWorldPosition(p); doosJ.worldToLocal(p); tape = klem((p.z + .24) / .46); }
    const oud = bezig && c < NIEUW, nieuw = bezig && !oud; doosJ.stand(1, oud || !bezig ? 1 : tape ? (tape + .12) / 1.25 : 0, !bezig || oud || l > .4 ? 1 : 0);
    if (nieuw) { const o = zacht((c - NIEUW - .05) / .5), zij = glad(.14, .46, t), ach = glad(.44, .7, t), vr = glad(.74, 1, t); doosJ.zetFlappen(doosJ.hoek = [meng(174 * o, -90, vr), meng(98 * o, -90, ach), meng(168 * o, -90, zij), meng(168 * o, -90, zij)]); }
    // label: eerst in haar rechterhand, dan op de doos
    const L = doosJ.label; L.position.copy(LP); L.quaternion.copy(LQ);
    if (nieuw && l < .8) { doosJ.updateMatrixWorld(true); const k = glad(.68, .8, l); pL.getWorldPosition(p); doosJ.worldToLocal(p); pL.getWorldQuaternion(q).multiply(OM).premultiply(doosJ.getWorldQuaternion(q2).invert()); L.position.lerpVectors(p, LP, k); L.quaternion.slerpQuaternions(q, LQ, k); }
    // taperol: op 1,26 van tafel, op 2,58 weer terug
    const r = klem((t - 1.26) / .06) * klem((2.58 - t) / .06); rol.position.copy(rolP); rol.quaternion.copy(rolQ);
    if (r > 0) { rol.parent.updateWorldMatrix(true, false); rol.parent.getWorldQuaternion(q2); pT.getWorldPosition(p); rol.parent.worldToLocal(p); pT.getWorldQuaternion(q).multiply(joyce.getWorldQuaternion(new T.Quaternion()).invert()).multiply(q2).multiply(rolQ).premultiply(q2.clone().invert()); rol.position.lerp(p, r); rol.quaternion.slerp(q, r); }
    // product: tussen haar handen, en op 0,55 recht omlaag de doos in
    spul.forEach((m, i) => { m.visible = nieuw && i === ronde % spul.length && c > ERIN - .45 && t < 1.05 && joyce.visible; }); const m = spul[ronde % spul.length]; if (!m.visible) return;
    const u = c - ERIN, k = klem((u - .55) / .25); if (u <= .55) { pP.getWorldPosition(p); a.copy(p); m.quaternion.copy(joyce.quaternion); } p.copy(a); p.y = meng(a.y, doosJ.position.y + .02, k * k); p.x = meng(a.x, doosJ.position.x + .02, k); m.position.copy(p); m.scale.setScalar(Math.max(.001, zacht((u + .45) / .25)));
  }
  return { laad, beweeg, volg, groet() { c = 0; }, get c() { return c; }, zetC(x) { c = x; }, get af() { return af; } };
}
