// Déroulé d'une séance. Chaque fonction modifie `cur` avec l'heure donnée : tout peut être rejoué, testé et repris.
import { buildSteps, planOf, context, records } from './program.js';
import { phaseAt, heldSeconds } from './timer.js';

export function createSession(state, { date, type, mode, feel, period, noCore }, now) {
  const c = context(state, date, type);
  const normal = mode === 'normale';
  // Un test ne se fait que les jours où tout va bien ; sinon il attend le dimanche suivant.
  const test = c.testDue && normal && feel === 'forme';
  const steps = buildSteps({ type, mode, levels: state.levels, adapt: c.adapt, deload: c.deload, test, noCore });
  return {
    id: String(now), date, type, mode, feel, period: !!period, adapt: c.adapt, deload: c.deload, week: c.week,
    levels: structuredClone(state.levels), plan: planOf(steps), steps, i: 0, phase: 'pret', t0: 0, restEnd: 0, val: null, rated: false,
    sets: [], test: null, pain: [], startedAt: now,
  };
}
export const step = cur => cur.steps[cur.i];
export const timed = s => s.kind !== 'reps' && s.kind !== 'test';
export const spec = s => s.kind === 'lent'
  ? { prep: s.prep, work: s.secs, gap: s.gap, reps: s.reps }
  : { prep: s.prep || 0, work: s.secs, reps: 1 };
export const target = s => (s.kind === 'tenue' ? s.secs : s.reps);

export function start(cur, now) { cur.phase = 'travail'; cur.t0 = now; }

export function finishWork(cur, at, val) {
  const s = step(cur);
  cur.val = val ?? target(s);
  if (s.kind === 'test') cur.test = { ...cur.test, [s.ex.replace('test_', '')]: cur.val };
  cur.rated = !s.note;
  if (!s.note && !s.rest) return next(cur);
  cur.phase = 'repos';
  cur.restEnd = at + (cur.i === cur.steps.length - 1 ? 0 : s.rest * 1000);
}
// Bouton « J'ai fini » : une tenue ou une série lente arrêtée tôt garde ce qui a vraiment été fait.
export function stopWork(cur, now) {
  const s = step(cur);
  if (s.kind === 'tenue') return finishWork(cur, now, heldSeconds(spec(s), cur.t0, now));
  if (s.kind === 'lent') {
    const p = phaseAt(spec(s), cur.t0, now);
    return finishWork(cur, now, p.phase === 'remontee' ? p.rep : Math.max(0, p.rep - 1));
  }
  finishWork(cur, now);
}
export function rate(cur, note) {
  const s = step(cur);
  cur.rated = true;
  const set = { ex: s.ex, i: cur.i, target: target(s), val: cur.val, note };
  if (s.ex === 'descente') set.secs = s.secs;
  if (s.ex === 'pompes') set.cm = s.cm;
  if (s.ex === 'tirage') set.n = s.facile ? 0 : cur.levels.tirage.n;
  if (s.facile) set.facile = true;
  cur.sets = [...cur.sets.filter(x => x.i !== cur.i), set];
}
export function next(cur) {
  cur.i++; cur.val = null; cur.rated = false; cur.t0 = 0; cur.restEnd = 0;
  cur.phase = cur.i >= cur.steps.length ? 'fin' : 'pret';
}
// Avance tout ce que l'heure a déjà fait avancer. Renvoie le signal à donner, ou null.
export function tick(cur, now) {
  const s = step(cur);
  if (cur.phase === 'travail' && timed(s)) {
    const p = phaseAt(spec(s), cur.t0, now);
    if (p.phase === 'fini') { finishWork(cur, p.endsAt); return 'serie'; }
  } else if (cur.phase === 'repos' && now >= cur.restEnd && cur.rated) {
    next(cur);
    return cur.phase === 'fin' ? 'fin' : 'repos';
  }
  return null;
}
// Retire un ou plusieurs exercices de la suite (douleur, ventre). `pain` : l'exercice reste prévu, donc jamais compté comme réussi.
export function dropExercises(cur, exs, { pain = false } = {}) {
  const here = cur.phase !== 'repos' && exs.includes(step(cur)?.ex);
  const keep = (s, k) => (k < cur.i || (k === cur.i && !here) || !exs.includes(s.ex));
  if (pain) cur.pain.push(...exs.filter(e => !cur.pain.includes(e)));
  else for (const e of exs) delete cur.plan[e];
  cur.steps = cur.steps.filter(keep);
  if (here) { cur.i--; next(cur); }
}
export function finish(state, cur, note, now) {
  const { steps, i, phase, t0, restEnd, val, rated, ...s } = cur;
  s.sets = s.sets.map(({ i: _, ...x }) => x);
  s.note = note; s.endedAt = now;
  s.records = records(state.sessions, s);
  state.sessions.push(s);
  state.current = null; state.report = null;
  return s;
}
