// De ploeg op de website: Dex brengt een doos, Ingrid meet hem twee keer en steekt haar duim op, Dex neemt hem mee. Plus het krijtbord van de avond voor de Grote Dag.
// De twee modellen komen pas als de pagina er al staat, dus het openen wordt er niet trager van. Lukt het laden niet, dan is alleen Joyce er.
import * as T from './three.min.js';
import { V, rad, model, blok, smelt, figuur, telefoon } from './wereld.js';
import { maakArm } from './armen.js';

const klem = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), zacht = f => (f = klem(f), f * f * (3 - 2 * f));
const veer = f => (f = klem(f), f === 1 ? 1 : 1 - Math.exp(-6 * f) * Math.cos(f * 11));
const meng = (a, b, f) => a + (b - a) * f, draaiNaar = (a, b, f) => a + (((b - a + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI) * f;
const DOOS = [.488, .32, .4], ONDER = .7;                                                    // zijn handen zitten 50 cm uit elkaar; hij tilt van 70 cm hoog, dus Ingrids stapel is 70 cm en de doos komt tot haar handen
const STAP = { lopen_doos: 1.08, lopen: 1.38 }, VAART = { lopen_doos: 1.3, lopen: 1.5 };     // meter per tel waarbij de voeten niet glijden, en hoe hard hij echt loopt
const MEET = 2.9, KLAAR = 7.1;                                                              // een keer meten, en wanneer Dex de doos mag pakken

// een vloeiende bocht over de vloer: vier punten [x, z]; geeft plek en looprichting na d meter
function pad(...p) {
  const s = [], N = 60; let L = 0; for (let i = 0; i <= N; i++) { const t = i / N, u = 1 - t, k = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t], x = p.reduce((a, q, j) => a + q[0] * k[j], 0), z = p.reduce((a, q, j) => a + q[1] * k[j], 0); if (i) L += Math.hypot(x - s[i - 1].x, z - s[i - 1].z); s.push({ x, z, L }); }
  return { L, op(d) { let i = 1; while (i < N && s[i].L < d) i++; const a = s[i - 1], b = s[i], f = klem((d - a.L) / Math.max(1e-6, b.L - a.L)); return { x: meng(a.x, b.x, f), z: meng(a.z, b.z, f), h: Math.atan2(b.x - a.x, -(b.z - a.z)) }; } };
}
// per plek: midden = de stapel, kijkt = waar Ingrid heen kijkt (Dex staat tegenover haar). Dex loopt over vaste bochten en weet altijd waarom
const BAAN = 1.42 / .42;
const PLEK = { hulp: { midden: telefoon ? [-2.8, 1.06] : [-2.56, 1.2], kijkt: telefoon ? 68 : 62 }, loods: { midden: [4.41, .05], kijkt: 14.5 } };
for (const [naam, P] of Object.entries(PLEK)) {
  const h = P.kijkt * rad, f = [Math.sin(h), -Math.cos(h)], S = P.S = [P.midden[0] + f[0] * .617, P.midden[1] + f[1] * .617], bij = (a, b) => [S[0] + f[0] * a + b * f[1], S[1] + f[1] * a - b * f[0]]; P.ingrid = [P.midden[0] - f[0] * .5, P.midden[1] - f[1] * .5]; P.h = h + Math.PI;
  P.stappen = naam === 'hulp' ? [
    { doe: 'loop', pad: pad([1.1, 1.35], [.1, 1.2], bij(.8, .1), S), doos: 1, rem: .7 }, { doe: 'zet' }, { doe: 'wacht', duur: KLAAR }, { doe: 'til' },
    { doe: 'loop', pad: pad(S, [S[0] + .3, S[1] + .35], [-1.0, 1.6], [1.3, 1.5]), doos: 1, aan: 1.1, om: 1.35 }, { doe: 'weg', duur: 1 },
  ] : [
    { doe: 'wacht', duur: KLAAR }, { doe: 'til' }, { doe: 'loop', pad: pad(S, [S[0] + .2, S[1] + .1], [5.1, -.8], [5.3, -1.32]), doos: 1, aan: 1.3, rem: .9, om: 1.5 }, { doe: 'baan' },
    { doe: 'loop', pad: pad([5.3, -1.32], [5.6, -.7], [5.7, .75], [6.83, .75]), aan: .9, rem: .5, om: 1.2 }, { doe: 'til' }, { doe: 'loop', pad: pad([6.83, .75], [6.4, -.6], bij(1.2, -.9), S), doos: 1, aan: 1.1, rem: 1, om: 1.5 }, { doe: 'zet' },
  ];
  let t = 0; for (const s of P.stappen) { s.van = t; if (s.doe === 'loop') { s.clip = s.doos ? 'lopen_doos' : 'lopen'; s.aan ??= .6; s.rem ??= .35; s.om ??= .95; s.duur = s.pad.L / VAART[s.clip] + (s.aan + s.rem) / 2; } else s.duur ??= s.doe === 'baan' ? 51 / 30 : 34 / 30; t += s.duur; }
  // op de baan komt om de 3,38 tel een doos langs: zijn rondje past daar precies in, dan legt hij hem altijd in het gat
  if (naam === 'loods') { const rond = Math.ceil(t / BAAN) * BAAN, meer = rond - t; P.stappen.forEach((s, i) => { if (i) s.van += meer; }); P.stappen[0].duur += meer; t = rond; } P.rond = t;
}

export function maakPloeg(wereld, { vlek, collegas, groteDag, plaats }) {
  const groep = new T.Group(); wereld.add(groep); let dex = null, ingrid = null, doosD, doosB, lint, streep, stapel, sch1, sch2, punt, hoofd, hoofdQ = null, armL, armR, t = 0, pop = 0, nu = null, yaw = 0, vorige = null, vanYaw = 0, koers = null; const LINT = .5;
  const p1 = new T.Vector3(), p2 = new T.Vector3(), q = new T.Quaternion(), OP = new T.Vector3(0, 1, 0), XAS = new T.Vector3(1, 0, 0);

  async function haal(naam) {
    const [glb, plaat] = await Promise.all([fetch(new URL(`./ploeg/${naam}.glb`, import.meta.url)).then(r => { if (!r.ok) throw Error(naam + ' ' + r.status); return r.arrayBuffer(); }), new T.TextureLoader().loadAsync(new URL(`./ploeg/${naam}.jpg`, import.meta.url).href)]);
    plaat.flipY = false; plaat.colorSpace = T.SRGBColorSpace; return figuur(naam, plaat, null, glb);
  }
  async function laad() {
    const d = await haal('dex'), i = await haal('ingrid');
    doosD = model('karton_doos', 0, 0, 0, 0, DOOS); doosB = model('karton_doos', 0, 0, 0, 0, DOOS); stapel = new T.Group(); stapel.add(model('karton_doos', 0, 0, 0, 4, [.54, .38, .48]), model('karton_doos', 0, .38, 0, -3, [.5, .32, .44]));
    { const g = new T.Group(); g.add(blok(-LINT / 2, .0015, 0, LINT, .003, .02, 0xF2C53A)); lint = smelt(g); const st = new T.Group(); for (let n = 1; n * .02 < LINT; n++) st.add(blok(-n * .02, .0032, n % 5 ? .0055 : .002, .0022, .001, n % 5 ? .008 : .015, 0x2B2622)); streep = smelt(st); streep.children[0].geometry.setDrawRange(0, 0); lint.add(streep); }
    lint.traverse(m => { m.castShadow = false; }); sch1 = vlek([[0, 0, .4, .3, .16]], 1.2, 1.2); sch2 = vlek([[0, 0, .5, .44, .12]], 1.4, 1.4);
    punt = d.getObjectByName('punt_doos'); hoofd = i.getObjectByName('head');
    d.speel('rust'); i.speel('rust'); armL = maakArm(i, 'L'); armR = maakArm(i, 'R'); groep.add(d, i, doosD, doosB, stapel, lint, sch1, sch2); dex = d; ingrid = i; groep.visible = false;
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

  // Ingrid meet een keer: links houdt het begin vast, rechts trekt het lint naar de andere kant, drukt het plat en komt terug. Geeft hoe ver rechts is (0..1) en hoe hoog
  const meetStand = m => ({ ver: zacht((m - .25) / .95) * (1 - zacht((m - 2.15) / .45)), op: Math.sin(klem((m - .25) / .95) * Math.PI) * .02 + Math.sin(klem((m - 2.15) / .45) * Math.PI) * .06, kijk: zacht((m - 1.2) / .3) * (1 - zacht((m - 1.95) / .3)) });
  function werk(dt, s, rustig, tijd = 0) {
    if (bord) bord.visible = s > 6.35 && s < 8; if (bord && plaats) plaats.visible = !bord.visible;
    if (!dex) return; const wil = s > 5.5 && s < 6.5 ? 'hulp' : s >= 6.5 && s < 7.55 ? 'loods' : null; groep.visible = !!wil; if (!wil) { nu = null; return; }
    const P = PLEK[wil], nieuw = nu !== wil; if (nieuw) { nu = wil; pop = 0; vorige = null; t = .55; if (wil === 'loods') { const los = P.stappen[3].van + 27 / 30, gat = 5.3 - 3.3 - .71; t = ((los - (gat / .42 - tijd)) % BAAN + 2 * BAAN) % BAAN; } }
    pop += dt; t += rustig ? 0 : dt; if (rustig) t = wil === 'hulp' ? P.stappen[2].van + 1.6 : 1.6; const groot = rustig ? 1 : veer(pop / .7), T1 = t % P.rond, nr = P.stappen.findLastIndex(x => x.van <= T1), st = P.stappen[nr], u = T1 - st.van, wacht = P.stappen.find(x => x.doe === 'wacht'), uI = T1 - wacht.van;

    // ---------- Dex ----------
    if (vorige !== st) { vanYaw = vorige && vorige.doe !== 'weg' ? yaw : null; koers = vanYaw; vorige = st; } let x = P.S[0], z = P.S[1], doosVast = 0; const clip = dex.clip;
    if (st.doe === 'loop') {
      const v = VAART[st.clip], rem = st.rem, D = st.duur, na = D - rem, d = u < st.aan ? v * u * u / (2 * st.aan) : u < na ? v * (u - st.aan / 2) : st.pad.L - v * (D - u) ** 2 / (2 * rem), snel = u < st.aan ? v * u / st.aan : u < na ? v : v * (D - u) / rem, p = st.pad.op(d); x = p.x; z = p.z;
      koers = koers === null ? p.h : draaiNaar(koers, P.stappen[(nr + 1) % P.stappen.length].doe === 'zet' ? draaiNaar(p.h, P.h, zacht((u - D + 1.1) / 1)) : p.h, 1);      // koers telt door, zodat hij nooit halverwege de andere kant op draait
      const om = vanYaw === null ? 1 : zacht(u / st.om), over = vanYaw === null ? 0 : Math.abs(koers - vanYaw); yaw = vanYaw === null ? koers : meng(vanYaw, koers, om); dex.speel(st.clip, false, .22); clip[st.clip].paused = false; clip[st.clip].timeScale = Math.max(snel / STAP[st.clip], over > .5 && om < 1 ? .85 : 0, .25); doosVast = st.doos ? 1 : 0;
    } else {
      const vor = P.stappen[(nr + P.stappen.length - 1) % P.stappen.length], eind = vor.doe === 'loop' ? vor.pad.op(vor.pad.L) : null; if (eind) { st.x = eind.x; st.z = eind.z; st.h = st.doe === 'zet' ? P.h : eind.h; } else if (st.x === undefined || st.doe !== 'baan') { st.x = P.S[0]; st.z = P.S[1]; st.h = P.h; } x = st.x; z = st.z; yaw = draaiNaar(yaw, st.h, 1 - Math.exp(-dt * 12)); if (nieuw) yaw = st.h;
      const speel = (naam, tijdstip) => { dex.speel(naam, true, .2); const a = clip[naam]; a.enabled = true; a.paused = false; a.timeScale = 0; a.time = klem(tijdstip, 0, a.getClip().duration - .001); };
      if (st.doe === 'til') { speel('doos_tillen', u); doosVast = u > 15 / 30 ? 1 : 0; } else if (st.doe === 'zet') { speel('doos_tillen', 34 / 30 - u); doosVast = 34 / 30 - u > 15 / 30 ? 1 : 0; } else if (st.doe === 'baan') { speel('doos_wegzetten', u); doosVast = u < 27 / 30 ? 1 : 0; } else if (st.doe !== 'weg') dex.speel('rust', false, .25);
    }
    dex.position.copy(V(x, 0, z)); dex.rotation.y = yaw; dex.scale.setScalar(Math.max(.01, groot)); dex.visible = st.doe !== 'weg'; dex.mixer.update(dt); dex.updateMatrixWorld(true);
    // de doos: in zijn handen, op Ingrids stapel, of op de baan
    const opStapel = !doosVast && (st.doe === 'wacht' || st.doe === 'til' && P.stappen[(nr + P.stappen.length - 1) % P.stappen.length].doe === 'wacht' || st.doe === 'zet'); doosD.visible = !!doosVast && dex.visible || opStapel;
    const vanStapel = P.stappen[(nr + P.stappen.length - 1) % P.stappen.length].doe === 'wacht', opPlek = st.doe === 'zet' ? zacht(u / .6) : st.doe === 'til' && vanStapel ? 1 - zacht((u - .5) / .45) : 0;      // vlak bij de stapel volgt de doos de stapel, dan schuift hij niet bij loslaten
    if (doosVast) { punt.getWorldPosition(p1); if (st.doe === 'baan') p1.y += .04 * zacht(u / .7); if (opPlek) p1.lerp(p2.copy(V(P.midden[0], ONDER, P.midden[1])), opPlek); doosD.position.copy(p1); doosD.rotation.y = yaw; } else if (opStapel) { doosD.position.copy(V(P.midden[0], ONDER, P.midden[1])); doosD.rotation.y = P.h; }
    doosD.scale.set(...DOOS).multiplyScalar(Math.max(.01, groot)); sch1.visible = dex.visible; sch1.position.copy(dex.position).setY(.008); sch1.rotation.z = yaw; sch1.scale.setScalar(groot);
    const baan = P.stappen.find(q => q.doe === 'baan'), rolt = baan ? T1 - baan.van - 27 / 30 : -1, bx = 5.3 + rolt * .42; doosB.visible = rolt >= 0 && bx < 7.9; if (doosB.visible) { doosB.position.copy(V(bx, 1.04, -2.4)); doosB.rotation.y = Math.PI; }

    // ---------- Ingrid ----------
    armL.herstel(); armR.herstel(); if (hoofdQ) hoofd.quaternion.copy(hoofdQ);
    const meet = uI >= -.2 && uI < 2 * MEET + .45, w = rustig ? 1 : zacht((uI + .2) / .26) * (1 - zacht((uI - 2 * MEET - .2) / .28)), erop = rustig ? 1 : zacht((uI + .08) / .38) * (1 - zacht((uI - 2 * MEET) / .3)), duim = uI >= 2 * MEET + .45 && uI < 2 * MEET + 1.85;
    ingrid.position.copy(V(P.ingrid[0], 0, P.ingrid[1])); ingrid.rotation.y = P.kijkt * rad; ingrid.scale.setScalar(Math.max(.01, groot)); ingrid.speel(meet ? 'meten' : duim ? 'duim' : 'rust', duim, .35); ingrid.mixer.update(dt); hoofdQ = hoofd.quaternion.clone(); ingrid.updateMatrixWorld(true);
    stapel.position.copy(V(P.midden[0], 0, P.midden[1])); stapel.rotation.y = ingrid.rotation.y; stapel.scale.setScalar(Math.max(.01, groot)); sch2.position.copy(stapel.position).setY(.008); sch2.rotation.z = ingrid.rotation.y; sch2.scale.setScalar(groot);
    lint.visible = erop > .93; if (w > 0) {
      const m = klem(uI, 0, 2 * MEET - .001) % MEET, { ver, op, kijk } = meetStand(m), a = ingrid.rotation.y, lijf = (l, o, v) => new T.Vector3(l * Math.cos(a) + v * Math.sin(a), o, -l * Math.sin(a) + v * Math.cos(a)), bij = (l, o, v) => lijf(l, o, v).add(ingrid.position), rand = DOOS[0] / 2, top = ONDER + DOOS[1], lx = rand - .012, rx = meng(lx - .1, -rand + .014, ver), diep = .45;
      const vL = lijf(-.22, -.3, 1), vR = lijf(.22, -.3, 1), pL = lijf(-.22, -1, -.3), pR = lijf(.22, -1, -.3), druk = Math.sin(klem((m - 1.25) / .8) * Math.PI) * .002, vlak = top + .0045;
      for (const [A, l, h, v, p, k] of [[armL, lx, 0, vL, pL, 1], [armR, rx, op - druk, vR, pR, -1]]) { const g = A.knijp(); A.zet({ doel: bij(l * meng(.8, 1, erop), vlak + h + (1 - erop) * .05 + Math.sin(erop * Math.PI) * .03, diep - (1 - erop) * .25), punt: g.midden, pool: lijf(.75 * k, -.75, -.2), vinger: v, palm: p, ruim: 40 }, w); A.hand(g, w); }
      const lang = lx + .012 - rx + .016, hoek = Math.atan2(op, Math.max(.05, lang)); lint.position.copy(bij(rand, top + .002, diep)); lint.rotation.set(0, a, -hoek, 'YXZ'); lint.scale.set(1, 1, 1); lint.children[0].scale.x = lang / LINT; streep.children[0].geometry.setDrawRange(0, 36 * Math.floor(lang / .02));
      hoofd.quaternion.multiply(q.setFromAxisAngle(OP, meng(.12, -.16, ver) * w)).multiply(q.setFromAxisAngle(XAS, (.05 + kijk * .07) * w));      // haar blik gaat met haar hand mee
    }
  }
  return { werk, get er() { return !!dex; }, get punten() { return { p1, p2, ingrid, dex, doosD, stapel, armL, armR, lint }; }, get t() { return t % PLEK[nu || 'hulp'].rond; }, naar(x) { t = x; vorige = null; }, PLEK };
}
