// Lecture du mouvement à partir des 33 points de MediaPipe. Aucun accès à l'écran : testé dans tests/pose.test.mjs.
import { POSE } from './pose-config.js';

const COTES = [
  { epaule: 11, coude: 13, main: 15, hanche: 23, genou: 25, cheville: 27 },
  { epaule: 12, coude: 14, main: 16, hanche: 24, genou: 26, cheville: 28 },
];
export function angle(a, b, c) {
  const x = Math.atan2(a.y - b.y, a.x - b.x) - Math.atan2(c.y - b.y, c.x - b.x);
  const d = Math.abs(x * 180 / Math.PI) % 360;
  return d > 180 ? 360 - d : d;
}
const HAUT = ['descente', 'traction', 'suspension'], SOL = ['pompes', 'pompe_genoux', 'descente_pompe'];
const besoin = ex => (HAUT.includes(ex) ? ['epaule', 'coude', 'main'] : ex === 'gainage' ? ['epaule', 'hanche', 'genou', 'cheville'] : ['epaule', 'coude', 'main', 'hanche', ex === 'pompe_genoux' ? 'genou' : 'cheville']);

export function createTracker(ex, cible = {}, cfg = POSE) {
  const c = cfg[ex], need = besoin(ex);
  let coude = null, etat = null, tDepart = 0, tFin = 0, dernier = null, minCoude = 180, extreme = 0, suite = 0, trou = 0;
  const r = { reps: 0, tenue: 0, durees: [], partielles: 0, vus: 0, perdus: 0, corpsPlie: 0, horsPose: 0, meilleure: 0, visible: false, enPlace: false };
  // Chaque répétition ou tenue est jugée sur ses propres images : s'installer ou revenir au téléphone ne compte pas.
  let seg;
  const jugees = [], neuf = p => { seg = { n: 0, perdus: 0, plie: 0, hors: 0, haut: 0, debut: p }; };
  neuf(null);
  const peu = (x, n = seg.n) => x <= 0.3 * n;
  const juger = (duree, p) => {
    // Traction : les mains restent en place et c'est le corps qui bouge. Plier les bras debout ne suffit pas.
    const bouge = k => (seg.debut ? Math.hypot(p[k].x - seg.debut[k].x, p[k].y - seg.debut[k].y) : 0);
    const fixe = !HAUT.includes(ex) || bouge('epaule') > 2 * bouge('main');
    jugees.push({ duree, droit: peu(seg.plie), place: peu(seg.hors) && fixe, vue: peu(seg.perdus, seg.n + seg.perdus), haut: seg.haut / Math.max(1, seg.n) });
  };

  function update(lm, t, ratio = 1) {
    const dt = dernier === null ? 0 : Math.min(0.5, (t - dernier) / 1000);
    dernier = t;
    const cote = lm && COTES.map(k => ({ k, v: Math.min(...need.map(n => lm[k[n]]?.visibility ?? 0)) })).sort((a, b) => b.v - a.v)[0];
    r.visible = !!cote && cote.v >= cfg.visibilite;
    if (!r.visible) { // une image ratée est tolérée ; au-delà d'une demi-seconde, on ne juge pas ce qu'on n'a pas vu
      r.perdus++; seg.perdus++; r.enPlace = false;
      if ((trou += dt) > 0.5) { etat = null; suite = 0; neuf(null); }
      return r;
    }
    r.vus++;
    // Les points sont en fraction de l'image : on remet x à l'échelle avant de mesurer un angle.
    const p = {}; for (const n in cote.k) { const q = lm[cote.k[n]]; p[n] = { x: q.x * ratio, y: q.y }; }
    const jambePliee = c.jambes && lm[cote.k.genou].visibility >= cfg.visibilite && angle(p.hanche, p.genou, p.cheville) < c.jambes;
    let plie = jambePliee || (c.corps && angle(p.epaule, p.hanche, p[c.appui || 'cheville']) < c.corps);
    // Corps penché vers le sol aux pompes, mains au-dessus des épaules aux tractions.
    const hors = SOL.includes(ex) ? Math.abs(p.epaule.y - p.hanche.y) > 1.4 * Math.abs(p.epaule.x - p.hanche.x) : HAUT.includes(ex) && p.main.y > p.epaule.y;
    if (hors) r.horsPose++;

    if (c.type === 'tenue') {
      r.enPlace = ex === 'suspension' ? p.main.y < p.coude.y && p.coude.y < p.epaule.y && angle(p.epaule, p.coude, p.main) > c.tendu : ex === 'handstand'
        ? p.cheville.y < p.hanche.y && p.hanche.y < p.epaule.y && p.epaule.y < p.main.y
        : Math.abs(p.epaule.x - p.cheville.x) > 0.25 && p.cheville.y < p.hanche.y - c.decolle && p.epaule.y < p.hanche.y + 0.01;
      if (ex === 'gainage' && r.enPlace && angle(p.hanche, p.genou, p.cheville) < c.genou) plie = true;
      if (plie) r.corpsPlie++;
      if (r.enPlace) {
        if (!suite) neuf(p);
        seg.n++; if (plie) seg.plie++;
        r.tenue += dt; suite += dt + (suite ? trou : 0); trou = 0;
        if (peu(seg.plie) && peu(seg.perdus, seg.n + seg.perdus)) r.meilleure = Math.max(r.meilleure, suite);
      } else { seg.perdus++; if ((trou += dt) > 0.5) suite = 0; }
      return r;
    }
    trou = 0;
    if (plie) { r.corpsPlie++; seg.plie++; }
    seg.n++; if (hors) seg.hors++;
    seg.haut += (p.cheville.y - p.main.y) / (Math.hypot(p.epaule.x - p.cheville.x, p.epaule.y - p.cheville.y) || 1);
    const brut = angle(p.epaule, p.coude, p.main);
    coude = coude === null ? brut : coude + cfg.lissage * (brut - coude);
    r.enPlace = true;
    if (c.type === 'reps') {
      if (coude > c.tendu) {
        if (etat === 'plie') { r.reps++; juger(0, p); }
        else if (etat === 'tendu' && minCoude < c.plie + 25) r.partielles++;
        etat = 'tendu'; minCoude = 180; neuf(p);
      } else if (etat) { minCoude = Math.min(minCoude, coude); if (coude < c.plie) etat = 'plie'; }
    } else {
      const audessus = c.depuis > c.jusqua; // pompe : du bras tendu au bras plié ; traction : l'inverse
      const depart = audessus ? coude > c.depuis : coude < c.depuis, arrivee = audessus ? coude < c.jusqua : coude > c.jusqua;
      const v = audessus ? -coude : coude; // augmente pendant le mouvement ; on chronomètre du vrai départ jusqu'au bout
      if (depart) {
        if (etat !== 'depart') { etat = 'depart'; extreme = v; }
        extreme = Math.min(extreme, v);
        if (v <= extreme + 8) { tDepart = t; neuf(p); }
      } else if (arrivee && etat === 'depart') {
        if (!c.menton || (lm[0]?.visibility >= cfg.visibilite && lm[0].y < p.main.y)) { r.reps++; r.durees.push((t - tDepart) / 1000); juger((t - tDepart) / 1000, p); etat = 'bas'; extreme = v; tFin = t; }
      } else if (etat === 'bas' && v > extreme + 1 && t - tFin <= 500) { extreme = v; tFin = t; // une pause en bas arrête le chrono
        r.durees[r.durees.length - 1] = jugees.at(-1).duree = (t - tDepart) / 1000; }
    }
    return r;
  }
  // Un seul conseil, le plus utile, et jamais si on a surtout mal vu.
  function conseil() {
    if (jugees.length ? !jugees.some(x => x.vue) : (r.vus < r.perdus || r.vus < 10) && r.meilleure < 1) return "Je t'ai mal vue, donc je ne juge pas ce mouvement. Recule un peu le téléphone.";
    const plie = jugees.length ? jugees.filter(x => !x.droit).length > jugees.length / 2 : r.corpsPlie / r.vus > 0.3;
    if (c.type === 'descente') {
      if (!r.durees.length) return ex === 'traction' ? 'Je n’ai pas vu ton menton passer au-dessus de tes mains.' : 'Je n’ai pas reconnu de descente complète.';
      const m = r.durees.reduce((a, b) => a + b, 0) / r.durees.length;
      if (cible.secs && m < cible.secs * 0.8) return `Freine un peu plus : environ ${m.toFixed(1).replace('.', ',')} s par descente, le but est ${cible.secs} s.`;
    }
    if (c.type === 'reps' && r.partielles > r.reps) return ex === 'tirage' ? 'Tire un peu plus loin, anneaux vers les côtes.' : 'Descends un peu plus bas à chaque pompe.';
    if (plie) return { gainage: 'Allonge un peu plus les jambes, bas du dos collé au sol.', handstand: 'Pousse dans les épaules et serre le ventre pour allonger le corps.' }[ex] || 'Serre le ventre et les fessiers pour garder le corps droit.';
    if (c.type === 'tenue' && r.tenue < 1) return 'Je n’ai pas reconnu la position tenue.';
    if (c.type === 'reps' && !r.reps) return 'Je n’ai pas reconnu de répétition complète.';
    return 'Joli mouvement, garde ce rythme.';
  }
  // Pour une compétence : seules les répétitions bien vues, bien placées et corps droit comptent. `d` : { but, secs, cm }.
  const surelevee = x => x.haut > 0.15; // mains nettement plus hautes que les pieds : ce n'est pas une pompe au sol
  const compte = d => (c.type === 'tenue' ? Math.floor(r.meilleure + 0.05)
    : jugees.filter(x => x.vue && x.place && x.droit && !(d.secs && x.duree < d.secs * 0.8) && !(d.cm === 0 && surelevee(x))).length);
  const valide = d => compte(d) >= d.but;
  const raison = d => {
    const n = compte(d);
    if (n) return `J’en ai compté ${n}${c.type === 'tenue' ? ' s' : ''} sur ${d.but}.${d.secs && jugees.length > n ? ' Freine un peu plus chaque descente.' : ''}`;
    if (jugees.length && jugees.every(x => !x.place)) return 'Je ne reconnais pas la bonne position. Vérifie où est posé le téléphone.';
    if (d.cm === 0 && jugees.some(x => x.droit && surelevee(x))) return 'Tes mains semblent plus hautes que tes pieds. Pour cette compétence, pose-les au sol.';
    return conseil();
  };
  return { update, conseil, compte, valide, raison, resultat: r, valeur: () => (c.type === 'tenue' ? Math.floor(r.tenue + 0.05) : r.reps) };
}
