// Chronos calculés avec l'heure réelle : on ne compte jamais des « tics », donc l'écran peut se verrouiller.
// spec : { prep, work, gap, reps } en secondes.
export function phaseAt(spec, t0, now) {
  const { prep = 0, work, gap = 0, reps = 1 } = spec;
  const endsAt = t0 + (prep + reps * work + (reps - 1) * gap) * 1000;
  const s = Math.max(0, (now - t0) / 1000);
  if (s < prep) return { phase: 'prep', rep: 0, left: prep - s, total: prep, endsAt };
  if (now >= endsAt) return { phase: 'fini', rep: reps, left: 0, total: work, endsAt };
  const inCycles = s - prep;
  const i = Math.floor(inCycles / (work + gap));
  const r = inCycles - i * (work + gap);
  return r < work
    ? { phase: 'travail', rep: i + 1, left: work - r, total: work, endsAt }
    : { phase: 'remontee', rep: i + 1, left: work + gap - r, total: gap, endsAt };
}

// Secondes réellement tenues si elle arrête avant la fin.
export function heldSeconds(spec, t0, now) {
  return Math.max(0, Math.min(spec.work, Math.floor((now - t0) / 1000 - (spec.prep || 0))));
}

export const secondsLeft = (end, now) => Math.max(0, Math.ceil((end - now) / 1000));

export function mmss(s) {
  s = Math.max(0, Math.round(s));
  return s < 60 ? String(s) : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
