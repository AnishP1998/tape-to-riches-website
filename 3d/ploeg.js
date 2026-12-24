// De ploeg op de website: Dex loopt met een doos en vergeet waarheen, Ingrid meet alles twee keer. Plus het krijtbord van de avond voor de Grote Dag.
// De twee modellen komen pas als de pagina er al staat, dus het openen wordt er niet trager van. Lukt het laden niet, dan is alleen Joyce er.
import * as T from './three.min.js';
import { V, rad, model, blok, figuur } from './wereld.js';

const klem = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), zacht = f => (f = klem(f), f * f * (3 - 2 * f));
const veer = f => (f = klem(f), f === 1 ? 1 : 1 - Math.exp(-6 * f) * Math.cos(f * 11));
const LOOP = 1.1;                                                                          // meter per tel waarbij de voeten van lopen_doos niet glijden
// per plek: Dex loopt heen en weer tussen a en b, Ingrid staat bij haar doos te meten
const PLEK = {
  hulp: { a: [1.2, 1.95], b: [-3.1, 1.95], ingrid: [-2.45, 1.3], kijkt: 55 },
  loods: { a: [2.7, -.75], b: [6.7, -.2], ingrid: [4.7, .4], kijkt: -40 },
};

export function maakPloeg(wereld, { vlek, collegas, groteDag, plaats }) {
  const groep = new T.Group(); wereld.add(groep); let dex = null, ingrid = null, doosD, lint, stapel, sch1, sch2, punt, handL, handR, t = 0, tI = 0, pop = 0, nu = null;
  const p1 = new T.Vector3(), p2 = new T.Vector3();

  async function haal(naam) {
    const [glb, plaat] = await Promise.all([fetch(new URL(`./ploeg/${naam}.glb`, import.meta.url)).then(r => { if (!r.ok) throw Error(naam + ' ' + r.status); return r.arrayBuffer(); }), new T.TextureLoader().loadAsync(new URL(`./ploeg/${naam}.jpg`, import.meta.url).href)]);
    plaat.flipY = false; plaat.colorSpace = T.SRGBColorSpace; return figuur(naam, plaat, null, glb);
  }
  async function laad() {
    const d = await haal('dex'), i = await haal('ingrid');
    doosD = model('karton_doos', 0, 0, 0, 0, [.44, .34, .36]); stapel = new T.Group(); stapel.add(model('karton_doos', 0, 0, 0, 4, [.5, .44, .44]), model('karton_doos', 0, .443, 0, -5, [.42, .32, .36]));
    lint = blok(0, 0, 0, 1, .004, .022, 0xF2C53A); lint.castShadow = false; sch1 = vlek([[0, 0, .4, .3, .16]], 1.2, 1.2); sch2 = vlek([[0, 0, .5, .44, .12]], 1.4, 1.4);
    punt = d.getObjectByName('punt_doos'); handL = i.getObjectByName('handL'); handR = i.getObjectByName('handR');
    d.speel('lopen_doos'); i.speel('meten'); groep.add(d, i, doosD, stapel, lint, sch1, sch2); dex = d; ingrid = i; groep.visible = false;
  }
  if (collegas) setTimeout(() => laad().catch(f => console.warn('Zonder Dex en Ingrid:', f)), 1800);

  // ---------- het krijtbord, maten uit KernlusAvondBeeld.cs ----------
  let bord = null;
  if (groteDag) (async () => {
    await document.fonts?.load('900 60px Nunito').catch(() => {});
    const c = document.createElement('canvas'), px = 480; c.width = 1.3 * px; c.height = .46 * px; const g = c.getContext('2d'); g.fillStyle = '#22362c'; g.fillRect(0, 0, c.width, c.height);
    g.textBaseline = 'middle'; g.fillStyle = '#ffd94a'; g.font = `900 ${.1 * px}px Nunito,sans-serif`; g.fillText('TOMORROW', .09 * px, .11 * px); g.fillStyle = '#fff'; g.font = `900 ${.2 * px}px Nunito,sans-serif`; g.fillText('50 orders', .09 * px, .275 * px);
    const map = new T.CanvasTexture(c); map.anisotropy = 4; bord = new T.Group(); const vel = new T.Mesh(new T.PlaneGeometry(1.26, .42), new T.MeshBasicMaterial({ map, color: 0xd8d0c0, toneMapped: false })); vel.rotation.y = 0; vel.position.z = .012; bord.add(vel);
    for (const k of [-1, 1]) bord.add(blok(0, k * .2075, -.004, 1.3, .045, .045, 0xA9683C), blok(k * .6275, 0, -.004, .045, .37, .044, 0xA9683C)); bord.add(blok(0, 0, .02, 1.28, .44, .02, 0xA9683C));
    bord.position.copy(V(3.6, 1.93, 2.4)); bord.rotation.set(-6 * rad, -28 * rad, 0, 'YXZ'); bord.scale.setScalar(1.15); wereld.add(bord); bord.visible = false;
  })();

  function werk(dt, s, rustig) {
    if (bord) bord.visible = s > 6.35 && s < 8; if (bord && plaats) plaats.visible = !bord.visible;
    if (!dex) return; const wil = s > 5.5 && s < 6.5 ? 'hulp' : s >= 6.5 && s < 7.55 ? 'loods' : null; groep.visible = !!wil; if (!wil) { nu = null; return; }
    if (nu !== wil) { nu = wil; t = wil === 'hulp' ? -.2 : 1; tI = 0; pop = 0; } pop += dt; tI += dt; const P = PLEK[wil], groot = rustig ? 1 : veer(pop / .7);
    // Dex: stevig door, even stilstaan, "waar ging ik heen?", en weer terug
    const lang = Math.hypot(P.b[0] - P.a[0], P.b[1] - P.a[1]), vaart = 1.65, T1 = lang / vaart, DRAAI = .55, PAUZE = 1, rond = 2 * (T1 + PAUZE + DRAAI); t += rustig ? 0 : dt; const w = ((t % rond) + rond) % rond, terug = rustig ? wil === 'loods' : w > rond / 2, u = w % (rond / 2);
    const f = rustig ? .93 : klem(u / T1), van = terug ? P.b : P.a, naar = terug ? P.a : P.b; const h0 = Math.atan2(naar[0] - van[0], -(naar[1] - van[1])), draai = zacht((u - T1 - PAUZE) / DRAAI);
    dex.position.copy(V(van[0] + (naar[0] - van[0]) * f, 0, van[1] + (naar[1] - van[1]) * f)); dex.rotation.y = h0 + draai * Math.PI + (f < 1 || draai > 0 ? 0 : Math.sin(klem((u - T1) / PAUZE) * Math.PI * 2) * .3); dex.scale.setScalar(Math.max(.01, groot));
    const staat = rustig || f === 1 && draai === 0; dex.speel(staat ? 'doos_tillen' : 'lopen_doos', staat, .22); const st = dex.clip.doos_tillen;         // stilstaan = de laatste houding van het optillen: rechtop, doos vast
    if (staat) { st.paused = false; st.time = st.getClip().duration - .01; st.timeScale = 0; } dex.clip.lopen_doos.timeScale = f < 1 ? vaart / LOOP : .9; dex.mixer.update(dt);
    dex.updateMatrixWorld(true); punt.getWorldPosition(p1); doosD.position.copy(p1); doosD.rotation.y = dex.rotation.y; doosD.scale.set(.44, .34, .36).multiplyScalar(Math.max(.01, groot)); sch1.position.copy(dex.position).setY(.008); sch1.rotation.z = dex.rotation.y; sch1.scale.setScalar(groot);
    // Ingrid: meten, even rechtop, nog een keer meten
    ingrid.position.copy(V(P.ingrid[0], 0, P.ingrid[1])); ingrid.rotation.y = P.kijkt * rad; ingrid.scale.setScalar(Math.max(.01, groot)); const c = tI % 7, meet = rustig || c < 2.4 || c > 3.4 && c < 5.8; ingrid.speel(meet ? 'meten' : 'rust', false, .35); ingrid.mixer.update(dt); ingrid.updateMatrixWorld(true);
    p1.set(0, 0, .46).applyAxisAngle(new T.Vector3(0, 1, 0), ingrid.rotation.y); stapel.position.copy(ingrid.position).add(p1); stapel.rotation.y = ingrid.rotation.y; stapel.scale.setScalar(Math.max(.01, groot)); sch2.position.copy(stapel.position).setY(.008); sch2.rotation.z = ingrid.rotation.y; sch2.scale.setScalar(groot);
    handL.getWorldPosition(p1); handR.getWorldPosition(p2); lint.visible = meet && groot > .98; lint.position.addVectors(p1, p2).multiplyScalar(.5); lint.scale.x = p1.distanceTo(p2); lint.quaternion.setFromUnitVectors(new T.Vector3(1, 0, 0), p2.clone().sub(p1).normalize());
  }
  return { werk, get er() { return !!dex; }, get punten() { return { p1, p2, handL, handR, ingrid, dex, doosD, stapel }; }, PLEK };
}
