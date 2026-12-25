// Moment du cycle : une estimation, jamais utilisée pour choisir une séance, ni pour prévoir l'ovulation ou la fertilité.
import { diffDays } from './dates.js';
export const MOMENTS = { regles: 'pendant les règles', apres: 'après les règles', milieu: 'milieu du cycle', avant: 'avant les règles' };

export function moment(debuts, today, sansPhase = false) {
  if (sansPhase) return { raison: 'coupe' };
  const d = [...debuts].filter(x => x <= today).sort();
  if (!d.length) return { raison: 'vide' };
  const longueurs = d.slice(1).map((x, i) => diffDays(d[i], x)).slice(-6);
  if (Math.max(...longueurs) - Math.min(...longueurs) > 8 || longueurs.some(l => l < 21 || l > 38)) return { raison: 'irregulier' };
  const L = longueurs.length ? Math.round(longueurs.reduce((a, b) => a + b, 0) / longueurs.length) : 28;
  const jour = diffDays(d.at(-1), today) + 1;
  if (jour > L + 7) return { raison: 'ancien' };
  const phase = jour <= 5 ? 'regles' : jour > L - 7 ? 'avant' : jour <= 11 ? 'apres' : 'milieu';
  return { phase, jour };
}
// Ses propres tendances, après trois cycles notés : ressenti avant les séances selon le moment.
export function tendances(state) {
  const d = [...state.cycle.debuts].sort();
  if (d.length < 4 || state.profile.sansPhase) return null;
  const t = {};
  for (const s of state.sessions) {
    const m = moment(d.filter(x => x <= s.date), s.date);
    if (!m.phase || !s.feel) continue;
    t[m.phase] ??= { n: 0, forme: 0, moyen: 0, difficile: 0 };
    t[m.phase].n++; t[m.phase][s.feel]++;
  }
  return t;
}
