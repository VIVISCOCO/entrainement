// Le programme et ses règles. Aucune dépendance à l'écran : tout ce fichier est testé dans tests/.
import { addDays, diffDays, monday, weekday } from './dates.js';

export const TIRAGE = ['corps presque debout', 'corps penché à 45°', 'corps bien incliné', "presque à l'horizontale", "à l'horizontale"];
export const HANDSTAND = ['les deux pieds au mur', 'un pied décollé', 'les deux pieds décollés, par instants'];
export const CM_MAX = 100;
// Hauteur des mains aux pompes, repérée sur son corps : personne ne mesure ses anneaux. Les cm, arrondis, servent aux calculs et aux anciennes séances.
export const REPERES = [[100, 'au niveau du nombril'], [80, 'au niveau des hanches'], [60, 'à mi-cuisse'], [40, 'au niveau des genoux'], [20, 'à mi-mollet'], [0, 'au sol']];
export const cran = cm => REPERES.reduce((a, b) => (Math.abs(b[0] - cm) < Math.abs(a[0] - cm) ? b : a));
export const repere = cm => cran(cm)[1];
export const DEFAULT_LEVELS = { descente: { secs: 5, reps: 3 }, pompes: { cm: 60 }, tirage: { n: 0 }, handstand: { n: 0 } };

export const EX = {
  poignets: { nom: 'Poignets', consigne: "À quatre pattes, avance et recule doucement au-dessus de tes mains." },
  epaules: { nom: 'Épaules', consigne: "Debout, fais de grands cercles lents avec les bras, dans les deux sens." },
  tirage_facile: { nom: 'Tirages faciles', consigne: "Presque debout, tire les anneaux vers toi sans forcer." },
  handstand: { nom: 'Handstand face au mur', consigne: "Ventre vers le mur. Pousse dans le sol, serre le ventre, respire.", erreur: "laisser le dos se creuser. Rentre les côtes et serre les fessiers." },
  descente: { nom: 'Descente de traction', consigne: "Monte avec le support, menton au-dessus, puis freine la descente.", erreur: "se laisser tomber à la fin. C’est le bas du mouvement qui compte le plus." },
  pompes: { nom: 'Pompes inclinées', consigne: "Corps bien droit, descends la poitrine vers le support, puis pousse.", erreur: "laisser tomber le bassin ou ouvrir les coudes à l’équerre. Garde-les à mi-chemin du corps." },
  tirage: { nom: 'Tirage incliné', consigne: "Corps droit comme une planche, tire les anneaux vers tes côtes.", erreur: "tirer avec les épaules aux oreilles. Descends-les d’abord, puis tire les coudes en arrière." },
  descente_pompe: { nom: 'Descente de pompe', consigne: "Jambes tendues, descends lentement au sol, puis remonte sur les genoux.", erreur: "poser le ventre avant la poitrine. Tout le corps doit arriver ensemble." },
  gainage: { nom: 'Gainage hollow body', consigne: "Sur le dos, bas du dos collé au sol, bras et jambes décollés.", erreur: "laisser le bas du dos se décoller. Remonte un peu les jambes si ça arrive." },
  test_traction: { nom: 'Test : une traction', consigne: "Bras tendus, puis tire jusqu'à passer le menton. Un seul bel essai suffit." },
  test_pompe: { nom: 'Test : une pompe complète', consigne: "Au sol, jambes tendues, corps droit. Arrête-toi quand la forme se perd." },
  respiration: { nom: 'Respiration', consigne: "Sur le dos, une main sur le ventre. Inspire 4 secondes, souffle 6 secondes." },
  chat: { nom: 'Dos rond, dos creux', consigne: "À quatre pattes, arrondis puis creuse le dos, au rythme du souffle." },
  hanches: { nom: 'Étirement des hanches', consigne: "Un genou au sol, avance doucement le bassin. Change de côté à la moitié." },
  pectoraux: { nom: 'Étirement de la poitrine', consigne: "Avant-bras contre le mur, tourne doucement le buste. Change de côté à la moitié." },
  pompe_genoux: { nom: 'Pompes sur les genoux', consigne: "Genoux au sol, corps droit des genoux aux épaules. Descends la poitrine, puis pousse.", erreur: "plier le bassin vers l’arrière. Garde les hanches dans l’alignement." },
  suspension: { nom: 'Suspension', consigne: "Suspends-toi bras tendus, pieds décollés, et respire calmement.", erreur: "s’affaisser complètement. Garde les épaules légèrement actives." },
  traction: { nom: 'Traction', consigne: "Pars bras tendus, puis tire jusqu'à passer le menton au-dessus des mains.", erreur: "prendre de l’élan avec les jambes. Serre le ventre avant de tirer." },
  enfant: { nom: "Posture de l'enfant", consigne: "Fesses vers les talons, bras loin devant, relâche le dos." },
};
// Avec les anneaux, certains exercices changent de nom ou de consigne.
const ANNEAUX = {
  pompes: { nom: 'Pompes aux anneaux', consigne: "Corps droit, descends la poitrine entre les anneaux, puis pousse.", erreur: "laisser les anneaux s’écarter ou le bassin tomber. Si ça tremble trop, monte-les d’un cran." },
  descente: { consigne: "Monte avec le support, menton au-dessus des anneaux, puis freine la descente." },
};
const BARRE = { descente: { consigne: "Monte avec le support, menton au-dessus de la barre, puis freine la descente." } };
const AU_SOL = { nom: 'Pompes au sol', consigne: "Mains au sol, jambes tendues, corps droit. Descends la poitrine, puis pousse.", dessin: 'test_pompe' };
export const fiche = (ex, accroche, cm) => ({ dessin: ex, ...EX[ex], ...(ex === 'pompes' && cm === 0 ? AU_SOL : (accroche === 'barre' ? BARRE : ANNEAUX)[ex]) });
export const SUIVIS = ['descente', 'pompes', 'tirage', 'descente_pompe', 'handstand', 'gainage'];
const DURCIR = ['descente', 'pompes', 'tirage', 'handstand']; // ordre des objectifs

const half = n => Math.ceil(n / 2);

/* ---------- Semaines ---------- */
// Une semaine compte seulement si une séance y a été faite : une absence ne fait rien repartir ni avancer.
const active = s => s.mode !== 'repos';
export function weekIndex(sessions, date) {
  const m = monday(date);
  return new Set(sessions.filter(active).map(s => monday(s.date)).filter(x => x < m)).size + 1;
}
export function context(state, date, type) {
  const week = weekIndex(state.sessions, date);
  const last = state.sessions.filter(s => s.test).at(-1);
  const lastTest = last ? weekIndex(state.sessions, last.date) : 0;
  const deload = !!last && week === lastTest + 1;
  return { week, adapt: week <= 2, deload, testDue: type === 'dimanche' && week - lastTest >= 3 };
}

/* ---------- Agenda ---------- */
export function nextPlanned(state, today) {
  const done = state.sessions.some(s => s.date === today);
  if (state.report && state.report.date >= today && !done) return { ...state.report, reporte: true };
  for (let i = done ? 1 : 0; ; i++) {
    const date = addDays(today, i), d = weekday(date);
    if (d === 0) return { date, type: 'dimanche' };
    if (d === 3) return { date, type: 'mercredi' };
  }
}
export function needsRest(state, today) {
  const last = state.sessions.filter(s => s.mode !== 'repos' && s.mode !== 'douce').at(-1);
  return !!last && diffDays(last.date, today) <= 1;
}

/* ---------- Construction d'une séance ---------- */
export function buildSteps({ type, mode, levels, adapt, deload, test, noCore }) {
  if (mode === 'douce') return softSteps();
  const long = type === 'dimanche', easy = mode === 'allegee';
  const t = n => (easy || deload ? half(n) : n);
  const steps = [
    { ex: 'poignets', kind: 'temps', secs: 90 },
    { ex: 'epaules', kind: 'temps', secs: 90 },
    { ex: 'tirage_facile', kind: 'reps', reps: 10 },
  ];
  if (test) steps.push(
    { ex: 'test_traction', kind: 'test', rest: 120 },
    { ex: 'test_pompe', kind: 'test', rest: 120 },
  );
  const rounds = (n, make) => { for (let r = 1; r <= n; r++) for (const s of make()) steps.push({ ...s, round: r, rounds: n, note: true }); };
  if (!noCore) rounds(t(5), () => [{ ex: 'handstand', kind: 'tenue', secs: 20, prep: 8, rest: 60, detail: HANDSTAND[easy ? 0 : levels.handstand.n] }]);
  const cm = easy ? Math.min(CM_MAX, levels.pompes.cm + 20) : levels.pompes.cm;
  rounds(t(long ? 4 : 3), () => [
    { ex: 'descente', kind: 'lent', secs: levels.descente.secs, reps: adapt ? 2 : levels.descente.reps, gap: 6, prep: 8, rest: 90, facile: easy,
      detail: easy ? "garde un pied au sol pour t'aider" : 'si tu tombes d’un coup, garde un pied au sol' },
    { ex: 'pompes', kind: 'reps', reps: 5, repsMax: 6, rest: 90, cm, facile: easy, detail: `mains ${repere(cm)}` },
  ]);
  const n = easy ? 0 : levels.tirage.n;
  rounds(t(long ? 3 : 2), () => [
    { ex: 'tirage', kind: 'reps', reps: 8, rest: 90, facile: easy, detail: TIRAGE[n] },
    { ex: 'descente_pompe', kind: 'lent', secs: 4, reps: 4, gap: 5, prep: 5, rest: 90, facile: easy, detail: easy ? 'sur les genoux si besoin' : 'jambes tendues à la descente' },
  ]);
  if (!noCore) rounds(t(3), () => [{ ex: 'gainage', kind: 'tenue', secs: 20, prep: 5, rest: 40, detail: 'plie les genoux si le dos se creuse' }]);
  return steps;
}
function softSteps() {
  const pull = r => ({ ex: 'tirage_facile', kind: 'reps', reps: 8, rest: 60, round: r, rounds: 2, facile: true, detail: 'très facile, presque debout' });
  return [
    { ex: 'respiration', kind: 'temps', secs: 120 }, { ex: 'chat', kind: 'temps', secs: 90 },
    { ex: 'poignets', kind: 'temps', secs: 60 }, { ex: 'epaules', kind: 'temps', secs: 90 },
    pull(1), pull(2),
    { ex: 'pectoraux', kind: 'temps', secs: 120 }, { ex: 'hanches', kind: 'temps', secs: 120 },
    { ex: 'enfant', kind: 'temps', secs: 120 }, { ex: 'respiration', kind: 'temps', secs: 120 },
  ];
}
export function estimateMinutes(steps) {
  const s = steps.reduce((sum, x) => sum + (x.prep || 0) + (x.rest || 0) + 10 +
    (x.kind === 'lent' ? x.reps * (x.secs + x.gap) : x.kind === 'reps' ? x.reps * 3 : x.secs || 30), 0);
  return Math.round(s / 60);
}
export function planOf(steps) {
  const plan = {};
  for (const s of steps) if (s.note) plan[s.ex] = (plan[s.ex] || 0) + 1;
  return plan;
}

/* ---------- Durcir ---------- */
export function nextLevel(ex, L) {
  if (ex === 'descente') {
    if (L.descente.secs < 8) return { to: { secs: 8, reps: L.descente.reps }, texte: `Passer tes descentes de traction de ${L.descente.secs} à 8 secondes.`, court: 'descentes de 8 secondes' };
    if (L.descente.reps < 5) return { to: { secs: 8, reps: L.descente.reps + 1 }, texte: `Faire ${L.descente.reps + 1} descentes de traction par tour au lieu de ${L.descente.reps}.`, court: `${L.descente.reps + 1} descentes par tour` };
  }
  if (ex === 'pompes' && cran(L.pompes.cm)[0] > 0) {
    const [cm, ou] = REPERES.find(([x]) => x < cran(L.pompes.cm)[0]);
    return { to: { cm }, texte: `Faire tes pompes un cran plus bas : mains ${ou}.`, court: `pompes mains ${ou}` };
  }
  if (ex === 'tirage' && L.tirage.n < TIRAGE.length - 1) return { to: { n: L.tirage.n + 1 }, texte: `Avancer un peu les pieds au tirage : ${TIRAGE[L.tirage.n + 1]}.`, court: `tirage ${TIRAGE[L.tirage.n + 1]}` };
  if (ex === 'handstand' && L.handstand.n < HANDSTAND.length - 1) return { to: { n: L.handstand.n + 1 }, texte: `Au handstand : ${HANDSTAND[L.handstand.n + 1]}.`, court: `handstand, ${HANDSTAND[L.handstand.n + 1]}` };
  return null;
}
const counts = (s, ex) => s.mode === 'normale' && !s.deload && ex in s.plan && !(ex === 'descente' && s.adapt);
export function success(s, ex) {
  const sets = s.sets.filter(x => x.ex === ex);
  return !s.pain?.includes(ex) && sets.length >= s.plan[ex] && sets.every(x => x.val >= x.target && x.note !== 'dur');
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
export function streak(state, ex) {
  const decided = state.decisions.filter(d => d.ex === ex).at(-1);
  let n = 0;
  for (let i = state.sessions.length - 1; i >= 0; i--) {
    const s = state.sessions[i];
    if (decided && s.id === decided.sessionId) break;
    if (!counts(s, ex)) continue;
    if (!success(s, ex) || !same(s.levels[ex], state.levels[ex])) break;
    n++;
  }
  return n;
}
// Un seul changement proposé à la fois, et jamais juste après une séance adaptée.
export function proposal(state) {
  const last = state.sessions.at(-1);
  if (!last || last.mode !== 'normale' || last.deload || state.decisions.some(d => d.sessionId === last.id)) return null;
  for (const ex of DURCIR) {
    const next = nextLevel(ex, state.levels);
    if (next && streak(state, ex) >= 2) return { ex, ...next };
  }
  return null;
}
export function decide(state, ex, accepted, date) {
  const p = proposal(state);
  if (!p || p.ex !== ex) throw new Error('Ce changement ne suit pas les règles de progression.');
  state.decisions.push({ ex, accepted, date, sessionId: state.sessions.at(-1).id, from: state.levels[ex], to: p.to });
  if (accepted) state.levels = { ...state.levels, [ex]: p.to };
}
export function nextGoal(state) {
  const p = proposal(state);
  if (p) return { ex: p.ex, texte: p.texte, fait: 2 };
  let best = null;
  for (const ex of DURCIR) {
    const next = nextLevel(ex, state.levels), n = streak(state, ex);
    if (next && (!best || n > best.fait)) best = { ex, texte: next.court, fait: Math.min(n, 2) };
  }
  return best;
}

/* ---------- Records et étapes ---------- */
function score(set) {
  if (!(set.val > 0)) return null;
  if (set.ex === 'descente') return set.facile ? null : set.secs * 100 + set.val;
  if (set.ex === 'pompes') return (CM_MAX - set.cm) * 100 + set.val;
  if (set.ex === 'tirage') return set.facile ? null : (set.n || 0) * 100 + set.val;
  if (set.ex === 'handstand' || set.ex === 'gainage') return set.val;
  return null;
}
const recText = {
  descente: s => `Descente de traction : ${s.val} × ${s.secs} s`,
  pompes: s => `Pompes : ${s.val}, mains ${repere(s.cm)}`,
  tirage: s => `Tirage : ${s.val} répétitions, ${TIRAGE[s.n || 0]}`,
  handstand: s => `Handstand : ${s.val} s`,
  gainage: s => `Gainage : ${s.val} s`,
};
const bestSet = (sets, ex) => sets.filter(s => s.ex === ex && score(s) !== null).sort((a, b) => score(b) - score(a))[0];
// La première marque d'un exercice est un point de départ, pas un record.
export function records(before, session) {
  const old = before.flatMap(s => s.sets), out = [];
  for (const ex of Object.keys(recText)) {
    const a = bestSet(old, ex), b = bestSet(session.sets, ex);
    if (a && b && score(b) > score(a)) out.push(recText[ex](b));
  }
  const names = { traction: ['traction', 'tractions'], pompe: ['pompe complète', 'pompes complètes'] };
  for (const k of ['traction', 'pompe']) {
    const v = session.test?.[k] || 0;
    if (v > Math.max(0, ...before.map(s => s.test?.[k] || 0))) out.push(`${v} ${names[k][v > 1 ? 1 : 0]}`);
  }
  return out;
}
export function bests(sessions) {
  const all = sessions.flatMap(s => s.sets);
  return Object.keys(recText).map(ex => bestSet(all, ex)).filter(Boolean).map(s => recText[s.ex](s));
}
export const ETAPES = [
  { id: 'pompe1', nom: 'Première pompe complète', test: ['pompe', 1] },
  { id: 'traction1', nom: 'Première traction', test: ['traction', 1] },
  { id: 'pompe3', nom: '3 pompes complètes', test: ['pompe', 3] },
  { id: 'pompe5', nom: '5 pompes complètes', test: ['pompe', 5] },
  { id: 'libre', nom: 'Premier handstand sans mur' },
];
export function milestones(state) {
  return ETAPES.map(e => {
    const s = e.test && state.sessions.find(x => (x.test?.[e.test[0]] || 0) >= e.test[1]);
    const dates = [s?.date, state.milestones[e.id]].filter(Boolean).sort();
    return { ...e, date: dates[0] || null, auto: !!s };
  });
}

/* ---------- Muscles ---------- */
export const MUSCLES = {
  handstand: { epaules: 3, trapezes: 2, triceps: 2, abdos: 2, avantbras: 1 },
  descente: { dorsaux: 3, biceps: 3, avantbras: 2, trapezes: 1 },
  pompes: { pectoraux: 3, triceps: 2, epaules: 2, abdos: 1 },
  tirage: { dorsaux: 3, trapezes: 2, biceps: 2, avantbras: 1 },
  descente_pompe: { pectoraux: 3, triceps: 3, epaules: 2, abdos: 1 },
  gainage: { abdos: 3, cuisses: 1 },
};
export function muscleLoad(sessions, today, days = 7) {
  const load = {};
  for (const s of sessions) if (diffDays(s.date, today) < days)
    for (const x of s.sets) for (const [m, w] of Object.entries(MUSCLES[x.ex] || {})) load[m] = (load[m] || 0) + w;
  return load;
}
