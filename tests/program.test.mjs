import test from 'node:test';
import assert from 'node:assert/strict';
import { play, fresh } from './helpers.mjs';
import * as P from '../js/program.js';
import { addDays } from '../js/dates.js';
import { createSession, dropExercises, step } from '../js/engine.js';
import { REPERES, repere, fiche, EX, nextLevel, DEFAULT_LEVELS } from '../js/program.js';
import { dessin } from '../js/drawings.js';

const MER = '2026-01-07', DIM = '2026-01-11'; // mercredi et dimanche d'une même semaine
const wk = (d, n) => addDays(d, 7 * n);
const nb = (s, ex) => s.plan[ex] || 0;

test('séances conformes au tableau', () => {
  const L = P.DEFAULT_LEVELS;
  const d = P.planOf(P.buildSteps({ type: 'dimanche', mode: 'normale', levels: L }));
  assert.deepEqual(d, { handstand: 5, descente: 4, pompes: 4, tirage: 3, descente_pompe: 3, gainage: 3 });
  const m = P.planOf(P.buildSteps({ type: 'mercredi', mode: 'normale', levels: L }));
  assert.deepEqual(m, { handstand: 5, descente: 3, pompes: 3, tirage: 2, descente_pompe: 2, gainage: 3 });
  const steps = P.buildSteps({ type: 'dimanche', mode: 'normale', levels: L });
  assert.ok(steps.filter(s => ['descente', 'pompes', 'tirage', 'descente_pompe'].includes(s.ex)).every(s => s.rest === 90));
  const min = t => P.estimateMinutes(P.buildSteps({ type: t, mode: 'normale', levels: L }));
  assert.ok(Math.abs(min('dimanche') - 45) <= 6, `dimanche ${min('dimanche')} min`);
  assert.ok(Math.abs(min('mercredi') - 35) <= 5, `mercredi ${min('mercredi')} min`);
  const soft = P.estimateMinutes(P.buildSteps({ mode: 'douce', levels: L }));
  assert.ok(soft >= 15 && soft <= 20, `douce ${soft} min`);
});
test('allégée : moitié des tours arrondie au-dessus, versions faciles', () => {
  const st = P.buildSteps({ type: 'mercredi', mode: 'allegee', levels: P.DEFAULT_LEVELS });
  assert.deepEqual(P.planOf(st), { handstand: 3, descente: 2, pompes: 2, tirage: 1, descente_pompe: 1, gainage: 2 });
  assert.equal(st.find(s => s.ex === 'pompes').cm, 80);
  assert.match(st.find(s => s.ex === 'descente').detail, /pied au sol/);
});
test('ventre douloureux : gainage et handstand retirés, y compris en cours de séance', () => {
  const st = P.planOf(P.buildSteps({ type: 'dimanche', mode: 'normale', levels: P.DEFAULT_LEVELS, noCore: true }));
  assert.ok(!('gainage' in st) && !('handstand' in st));
  const c = createSession(fresh(), { date: MER, type: 'mercredi', mode: 'normale', feel: 'forme' }, 1);
  c.i = 3; assert.equal(step(c).ex, 'handstand');
  dropExercises(c, ['handstand', 'gainage']);
  assert.equal(step(c).ex, 'descente'); assert.equal(c.phase, 'pret');
  assert.ok(!c.steps.some(s => s.ex === 'gainage') && !('handstand' in c.plan));
});
test('semaines 1 et 2 : 2 descentes, puis 3', () => {
  const s = fresh();
  const reps = x => x.sets.find(y => y.ex === 'descente').target;
  assert.equal(reps(play(s, MER, 'mercredi')), 2);
  assert.equal(reps(play(s, DIM, 'dimanche')), 2);
  assert.equal(reps(play(s, wk(MER, 1), 'mercredi')), 2);
  assert.equal(reps(play(s, wk(MER, 2), 'mercredi')), 3);
});
test('durcir : après deux réussites de suite, un seul changement, accepté ou refusé', () => {
  const s = fresh();
  play(s, MER, 'mercredi');
  assert.equal(P.proposal(s), null);
  play(s, DIM, 'dimanche');
  assert.equal(P.proposal(s).ex, 'pompes'); // la descente attend la fin des semaines 1 et 2
  assert.throws(() => P.decide(s, 'handstand', true, DIM));
  P.decide(s, 'pompes', true, DIM);
  assert.equal(s.levels.pompes.cm, 40);
  assert.equal(P.proposal(s), null);
  play(s, wk(MER, 1), 'mercredi');
  assert.equal(P.proposal(s).ex, 'tirage');
  P.decide(s, 'tirage', false, wk(MER, 1));
  assert.equal(s.levels.tirage.n, 0);
  play(s, wk(DIM, 1), 'dimanche');
  assert.equal(P.proposal(s).ex, 'pompes');
  P.decide(s, 'pompes', false, wk(DIM, 1));
  play(s, wk(MER, 2), 'mercredi');
  assert.equal(P.proposal(s).ex, 'tirage'); // deux nouvelles réussites depuis le refus
});
test('une série dure ou incomplète casse la suite', () => {
  const s = fresh();
  play(s, MER, 'mercredi'); play(s, DIM, 'dimanche', { note: 'dur' });
  assert.equal(P.proposal(s), null);
  play(s, wk(MER, 1), 'mercredi', { stopAfter: 6 }); // arrêtée en route
  assert.equal(P.streak(s, 'pompes'), 0);
});
test('descente : 5 → 8 s, puis une répétition de plus', () => {
  const s = fresh();
  s.levels.pompes.cm = 0; s.levels.tirage.n = 4; s.levels.handstand.n = 2;
  for (let w = 0; w < 3; w++) { play(s, wk(MER, w), 'mercredi'); if (w < 2) play(s, wk(DIM, w), 'dimanche'); }
  assert.equal(P.proposal(s), null);
  play(s, wk(DIM, 2), 'dimanche', { feel: 'forme' });
  assert.deepEqual(P.proposal(s).to, { secs: 8, reps: 3 });
  P.decide(s, 'descente', true, wk(DIM, 2));
  assert.deepEqual(P.nextLevel('descente', s.levels).to, { secs: 8, reps: 4 });
});
test('test toutes les 3 semaines le dimanche, puis semaine allégée qui ne compte pas', () => {
  const s = fresh();
  for (let w = 0; w < 7; w++) {
    const m = play(s, wk(MER, w), 'mercredi'), d = play(s, wk(DIM, w), 'dimanche', { test: 0 });
    assert.equal(m.test, null);
    assert.equal(!!d.test, w === 2 || w === 5, `semaine ${w + 1}`);
    assert.equal(m.deload, w === 3 || w === 6, `semaine ${w + 1}`);
    assert.equal(nb(m, 'descente'), w === 3 || w === 6 ? 2 : 3);
    assert.equal(nb(d, 'descente'), w === 3 || w === 6 ? 2 : 4);
    if (d.deload) assert.equal(P.proposal(s), null);
  }
});
test('jour difficile : le test est reporté et rien ne casse', () => {
  const s = fresh();
  for (let w = 0; w < 2; w++) { play(s, wk(MER, w), 'mercredi'); play(s, wk(DIM, w), 'dimanche'); }
  play(s, wk(MER, 2), 'mercredi');
  const n = P.streak(s, 'tirage');
  assert.equal(play(s, wk(DIM, 2), 'dimanche', { mode: 'allegee', feel: 'difficile' }).test, null);
  assert.equal(P.streak(s, 'tirage'), n);
  assert.equal(P.proposal(s), null);
  assert.equal(play(s, wk(MER, 3), 'mercredi').deload, false);
  assert.ok(play(s, wk(DIM, 3), 'dimanche').test);
});
test('absence : rien ne repart à zéro', () => {
  const s = fresh();
  play(s, MER, 'mercredi'); play(s, DIM, 'dimanche');
  P.decide(s, 'pompes', true, DIM);
  assert.equal(P.context(s, wk(MER, 5), 'mercredi').week, 2);
  assert.equal(s.levels.pompes.cm, 40);
  play(s, wk(MER, 5), 'mercredi');
  assert.equal(P.streak(s, 'tirage'), 3);
});
test('agenda, report et jour de repos', () => {
  const s = fresh();
  assert.deepEqual(P.nextPlanned(s, '2026-01-05'), { date: MER, type: 'mercredi' });
  assert.equal(P.nextPlanned(s, '2026-01-08').type, 'dimanche');
  s.report = { date: '2026-01-08', type: 'mercredi' };
  assert.equal(P.nextPlanned(s, MER).date, '2026-01-08');
  play(s, MER, 'mercredi');
  assert.equal(P.nextPlanned(s, MER).date, DIM);
  assert.ok(P.needsRest(s, addDays(MER, 1)));
  assert.ok(!P.needsRest(s, addDays(MER, 2)));
});
test('records et étapes', () => {
  const s = fresh();
  assert.deepEqual(play(s, MER, 'mercredi').records, []);
  assert.deepEqual(play(s, DIM, 'dimanche').records, []);
  s.levels.pompes.cm = 40;
  assert.deepEqual(play(s, wk(MER, 1), 'mercredi').records, ['Pompes : 5, mains au niveau des genoux']);
  play(s, wk(DIM, 1), 'dimanche'); play(s, wk(MER, 2), 'mercredi');
  assert.ok(play(s, wk(DIM, 2), 'dimanche', { test: 3 }).records.includes('3 pompes complètes'));
  const e = Object.fromEntries(P.milestones(s).map(x => [x.id, x.date]));
  assert.equal(e.pompe3, wk(DIM, 2)); assert.equal(e.pompe5, null); assert.equal(e.libre, null);
});
test('un exercice qui a fait mal ne compte jamais comme réussi', () => {
  const s = fresh(); play(s, '2026-01-07', 'mercredi');
  const x = play(s, '2026-01-11', 'dimanche'); assert.equal(P.proposal(s).ex, 'pompes');
  x.pain = ['pompes']; assert.notEqual(P.proposal(s)?.ex, 'pompes');
});

test('hauteur des pompes : des repères du corps, y compris pour les anciennes valeurs en cm', () => {
  assert.equal(repere(60), 'à mi-cuisse'); assert.equal(repere(0), 'au sol'); assert.ok(REPERES.every(([cm, ou]) => repere(cm) === ou));
  const vus = []; for (let L = { ...DEFAULT_LEVELS, pompes: { cm: 90 } }, n; (n = nextLevel('pompes', L)); L = { ...L, pompes: n.to }) { vus.push(n.to.cm); assert.doesNotMatch(n.texte, /cm/); }
  assert.deepEqual(vus, [80, 60, 40, 20, 0]); // 90 est lu comme le cran du haut
  assert.equal(nextLevel('pompes', { ...DEFAULT_LEVELS, pompes: { cm: 5 } }), null); // déjà au sol, à peu près
});
test('anneaux ou barre : nom, consigne et illustration suivent', () => {
  assert.equal(fiche('pompes', 'anneaux', 60).nom, 'Pompes aux anneaux'); assert.equal(fiche('pompes', 'barre', 60).nom, 'Pompes inclinées'); assert.equal(fiche('pompes', 'anneaux', 0).nom, 'Pompes au sol');
  assert.match(fiche('descente', 'barre').consigne, /barre/); assert.match(fiche('descente', 'anneaux').consigne, /anneaux/);
  assert.match(dessin('pompes', 'anneaux'), /class="anneau"/); assert.doesNotMatch(dessin('pompes', 'barre'), /class="anneau"/);
  for (const ex of Object.keys(EX)) for (const a of ['anneaux', 'barre']) assert.doesNotMatch(dessin(fiche(ex, a).dessin, a), /NaN|undefined/, ex);
});
