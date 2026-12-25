import test from 'node:test';
import assert from 'node:assert/strict';
import { phaseAt, heldSeconds, secondsLeft, mmss } from '../js/timer.js';
import { fresh } from './helpers.mjs';
import { createSession, start, tick, stopWork, rate, step, next, dropExercises } from '../js/engine.js';

const T = 1e12, spec = { prep: 5, work: 5, gap: 6, reps: 3 };
test('phases d’une série lente', () => {
  assert.equal(phaseAt(spec, T, T + 2000).phase, 'prep');
  assert.deepEqual([phaseAt(spec, T, T + 6000).phase, phaseAt(spec, T, T + 6000).rep], ['travail', 1]);
  assert.equal(phaseAt(spec, T, T + 12000).phase, 'remontee');
  assert.equal(phaseAt(spec, T, T + 17000).rep, 2);
  assert.equal(phaseAt(spec, T, T + 32000).phase, 'fini');
  assert.equal(phaseAt(spec, T, T).endsAt, T + 32000);
});
test('affichage et secondes tenues', () => {
  assert.equal(heldSeconds({ prep: 5, work: 20 }, T, T + 17400), 12);
  assert.equal(heldSeconds({ prep: 5, work: 20 }, T, T + 1000), 0);
  assert.equal(secondsLeft(T + 1001, T), 2); assert.equal(mmss(90), '1:30'); assert.equal(mmss(9), '9');
});
test('écran verrouillé : la série finit à l’heure et le repos part de cette heure', () => {
  const c = createSession(fresh(), { date: '2026-01-07', type: 'mercredi', mode: 'normale', feel: 'forme' }, T);
  c.i = 3; start(c, T);
  assert.equal(tick(c, T + 10e3), null);
  assert.equal(tick(c, T + 60e3), 'serie'); // finie en réalité à 28 s
  assert.equal(c.val, 20); assert.equal(c.restEnd, T + 88e3);
  assert.equal(tick(c, T + 100e3), null); // attend la note
  assert.equal(c.phase, 'repos');
  rate(c, 'bien');
  assert.equal(tick(c, T + 100e3), 'repos'); assert.equal(c.i, 4); assert.equal(c.phase, 'pret');
});
test('séance reprise après fermeture : l’état copié continue pareil', () => {
  const c = createSession(fresh(), { date: '2026-01-07', type: 'mercredi', mode: 'normale', feel: 'forme' }, T);
  c.i = 3; start(c, T);
  const d = JSON.parse(JSON.stringify(c));
  tick(d, T + 30e3);
  assert.equal(d.phase, 'repos'); assert.equal(d.restEnd, T + 88e3);
});
test('arrêt avant la fin', () => {
  const c = createSession(fresh(), { date: '2026-01-07', type: 'mercredi', mode: 'normale', feel: 'forme' }, T);
  c.i = 3; start(c, T); stopWork(c, T + 20e3); assert.equal(c.val, 12);
  rate(c, 'dur'); next(c);
  c.i = c.steps.findIndex(s => s.ex === 'descente'); start(c, T); // 8 s, puis 5 s + 6 s
  stopWork(c, T + 14e3); assert.equal(c.val, 1);
});
test('« J’ai mal » saute l’exercice et l’empêche de compter comme réussi', () => {
  const c = createSession(fresh(), { date: '2026-01-07', type: 'mercredi', mode: 'normale', feel: 'forme' }, T);
  c.i = 3; start(c, T); dropExercises(c, ['handstand'], { pain: true });
  assert.equal(step(c).ex, 'descente'); assert.deepEqual(c.pain, ['handstand']); assert.equal(c.plan.handstand, 5);
  c.i = c.steps.length - 1; c.phase = 'pret'; dropExercises(c, ['gainage'], { pain: true });
  assert.equal(c.phase, 'fin');
});
