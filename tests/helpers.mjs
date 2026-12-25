import { defaults } from '../js/store.js';
import { createSession, tick, start, finishWork, rate, finish, step, timed } from '../js/engine.js';
import { nextPlanned } from '../js/program.js';
let clock = 1e12;
// Joue une séance entière sans attendre : on fait avancer l'heure à la main.
export function play(state, date, type, { mode = 'normale', feel = 'forme', noCore, note = 'bien', val, test = 0, noteFor = {}, stopAfter } = {}) {
  const cur = createSession(state, { date, type, mode, feel, noCore }, (clock += 1e7));
  state.current = cur;
  let guard = 0;
  while (cur.phase !== 'fin' && guard++ < 500) {
    const s = step(cur);
    start(cur, clock);
    if (timed(s)) { clock += 600e3; tick(cur, clock); }
    else finishWork(cur, clock, s.kind === 'test' ? test : undefined);
    if (cur.phase === 'repos') {
      if (s.note) { if (val !== undefined) cur.val = val; rate(cur, noteFor[s.ex] || note); }
      if (stopAfter && cur.sets.length >= stopAfter) break;
      clock += 600e3; tick(cur, clock);
    }
  }
  return finish(state, cur, '', clock);
}
export const fresh = () => defaults();
export { nextPlanned };
