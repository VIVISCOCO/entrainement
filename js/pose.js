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
const besoin = ex => (ex === 'descente' ? ['epaule', 'coude', 'main'] : ex === 'gainage' ? ['epaule', 'hanche', 'genou', 'cheville'] : ['epaule', 'coude', 'main', 'hanche', 'cheville']);

export function createTracker(ex, cible = {}, cfg = POSE) {
  const c = cfg[ex], need = besoin(ex);
  let coude = null, etat = null, tDepart = 0, dernier = null, minCoude = 180;
  const r = { reps: 0, tenue: 0, durees: [], partielles: 0, vus: 0, perdus: 0, corpsPlie: 0, visible: false, enPlace: false };

  function update(lm, t, ratio = 1) {
    const dt = dernier === null ? 0 : Math.min(0.5, (t - dernier) / 1000);
    dernier = t;
    const cote = lm && COTES.map(k => ({ k, v: Math.min(...need.map(n => lm[k[n]]?.visibility ?? 0)) })).sort((a, b) => b.v - a.v)[0];
    r.visible = !!cote && cote.v >= cfg.visibilite;
    if (!r.visible) { r.perdus++; r.enPlace = false; etat = null; return r; } // mal vue : on ne juge pas, et un mouvement coupé ne compte pas
    r.vus++;
    // Les points sont en fraction de l'image : on remet x à l'échelle avant de mesurer un angle.
    const p = {}; for (const n in cote.k) { const q = lm[cote.k[n]]; p[n] = { x: q.x * ratio, y: q.y }; }
    if (c.corps && angle(p.epaule, p.hanche, p.cheville) < c.corps) r.corpsPlie++;

    if (c.type === 'tenue') {
      r.enPlace = ex === 'handstand'
        ? p.cheville.y < p.hanche.y && p.hanche.y < p.epaule.y && p.epaule.y < p.main.y
        : Math.abs(p.epaule.x - p.cheville.x) > 0.25 && p.cheville.y < p.hanche.y - c.decolle && p.epaule.y < p.hanche.y + 0.01;
      if (ex === 'gainage' && r.enPlace && angle(p.hanche, p.genou, p.cheville) < c.genou) r.corpsPlie++;
      if (r.enPlace) r.tenue += dt;
      return r;
    }
    const brut = angle(p.epaule, p.coude, p.main);
    coude = coude === null ? brut : coude + cfg.lissage * (brut - coude);
    r.enPlace = true;
    if (c.type === 'reps') {
      if (coude > c.tendu) {
        if (etat === 'plie') r.reps++;
        else if (etat === 'tendu' && minCoude < c.plie + 25) r.partielles++;
        etat = 'tendu'; minCoude = 180;
      } else if (etat) { minCoude = Math.min(minCoude, coude); if (coude < c.plie) etat = 'plie'; }
    } else {
      const audessus = c.depuis > c.jusqua; // pompe : du bras tendu au bras plié ; traction : l'inverse
      const depart = audessus ? coude > c.depuis : coude < c.depuis, arrivee = audessus ? coude < c.jusqua : coude > c.jusqua;
      if (depart) { etat = 'depart'; tDepart = t; }
      else if (arrivee && etat === 'depart') { r.reps++; r.durees.push((t - tDepart) / 1000); etat = 'bas'; }
    }
    return r;
  }
  // Un seul conseil, le plus utile, et jamais si on a surtout mal vu.
  function conseil() {
    if (r.vus < r.perdus || r.vus < 10) return "Je t'ai mal vue, donc je ne juge pas ce mouvement. Recule un peu le téléphone.";
    const plie = r.corpsPlie / r.vus > 0.3;
    if (c.type === 'descente') {
      if (!r.durees.length) return 'Je n’ai pas reconnu de descente complète.';
      const m = r.durees.reduce((a, b) => a + b, 0) / r.durees.length;
      if (cible.secs && m < cible.secs * 0.8) return `Freine un peu plus : environ ${m.toFixed(1).replace('.', ',')} s par descente, le but est ${cible.secs} s.`;
    }
    if (c.type === 'reps' && r.partielles > r.reps) return ex === 'tirage' ? 'Tire un peu plus loin, anneaux vers les côtes.' : 'Descends un peu plus bas à chaque pompe.';
    if (plie) return { gainage: 'Allonge un peu plus les jambes, bas du dos collé au sol.', handstand: 'Pousse dans les épaules et serre le ventre pour allonger le corps.' }[ex] || 'Serre le ventre et les fessiers pour garder le corps droit.';
    if (c.type === 'tenue' && r.tenue < 1) return 'Je n’ai pas reconnu la position tenue.';
    if (c.type === 'reps' && !r.reps) return 'Je n’ai pas reconnu de répétition complète.';
    return 'Joli mouvement, garde ce rythme.';
  }
  return { update, conseil, resultat: r, valeur: () => (c.type === 'tenue' ? Math.floor(r.tenue + 0.05) : r.reps) };
}
