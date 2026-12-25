import test from 'node:test';
import assert from 'node:assert/strict';
import { play, fresh } from './helpers.mjs';
import { valider, decouper, alerte, contexte, SYSTEME } from '../js/coach.js';
import { moment, tendances } from '../js/cycle.js';
import { choisir, texteConseil, CONSEILS } from '../js/conseils.js';
import { SRC } from '../js/sources.js';
import { generate } from '../js/ai.js';
import { addDays } from '../js/dates.js';

test('une proposition hors des règles est refusée', () => {
  const s = fresh();
  assert.equal(valider(s, { type: 'durcir', exercice: 'pompes' }).type, 'refus');
  play(s, '2026-01-07', 'mercredi'); play(s, '2026-01-11', 'dimanche');
  assert.equal(valider(s, { type: 'durcir', exercice: 'pompes' }).type, 'durcir');
  assert.equal(valider(s, { type: 'durcir', exercice: 'handstand' }).type, 'refus');
  assert.equal(valider(s, { type: 'seance', seance: 'triple' }), null);
  assert.equal(valider(s, { type: 'aucune' }), null);
});
test('liens inventés retirés, sources gardées', () => {
  assert.deepEqual(decouper('Voir https://faux.example/etude.').map(x => x.t).join(''), 'Voir [lien retiré].');
  assert.equal(decouper(`Voir ${SRC.fer[1]}.`)[1].u, SRC.fer[1]);
});
test('alertes locales', () => {
  assert.equal(alerte("J'ai une douleur vive à l'épaule"), 'douleur');
  assert.equal(alerte('ma douleur au poignet revient'), 'douleur');
  assert.equal(alerte('J’ai envie d’en finir'), 'detresse');
  for (const t of ['C’est pas trop mal', 'Comment en finir avec les courbatures ?', 'j’ai peur de me faire du mal au poignet']) assert.equal(alerte(t), null, t);
  for (const t of ['je veux en finir avec la vie', 'envie d’en finir avec tout', 'je veux me faire du mal', 'j’ai envie de me faire du mal au poignet', 'je veux me faire du mal en ce moment', 'en finir avec cette vie', 'en finir avec mes souffrances', 'je veux me laisser mourir de faim']) assert.equal(alerte(t), 'detresse', t);
  assert.equal(alerte('j’ai trop mal'), 'douleur');
  assert.equal(alerte('Comment bien serrer le ventre ?'), null);
});
test('le contexte envoyé ne contient ni règles, ni douleurs, ni mots libres, ni prénom', () => {
  const s = fresh(); s.profile.prenom = 'Zoé'; s.cycle.debuts.push('2026-01-05');
  const x = play(s, '2026-01-07', 'mercredi'); x.note = 'secret'; x.period = true; x.pain = ['handstand']; x.feel = 'difficile';
  const c = contexte(s);
  for (const mot of ['Zoé', 'secret', '2026-01-05', 'règles', 'difficile', 'pain', ' mal ']) assert.ok(!c.includes(mot), mot);
  assert.ok(SYSTEME.includes(SRC.fer[1]));
  assert.ok(!/SES OBJECTIFS|première traction,|son travail/i.test(SYSTEME)); assert.match(c, /Ses objectifs/); // seulement avec son accord
});
test('moments du cycle, cycle irrégulier et contraception', () => {
  const d = '2026-01-01';
  const p = n => moment([d], addDays(d, n)).phase;
  assert.deepEqual([p(0), p(4), p(7), p(14), p(22), p(27)], ['regles', 'regles', 'apres', 'milieu', 'avant', 'avant']);
  assert.equal(moment([d], addDays(d, 60)).raison, 'ancien');
  assert.equal(moment([], d).raison, 'vide');
  assert.equal(moment([d], d, true).raison, 'coupe');
  assert.equal(moment([d, addDays(d, 24), addDays(d, 60)], addDays(d, 62)).raison, 'irregulier');
  assert.equal(moment([d, addDays(d, 58)], addDays(d, 60)).raison, 'irregulier');
});
test('tendances seulement après trois cycles complets', () => {
  const s = fresh(); play(s, '2026-01-07', 'mercredi');
  s.cycle.debuts = ['2026-01-05', '2026-02-02', '2026-03-02']; assert.equal(tendances(s), null);
  s.cycle.debuts.push('2026-03-30'); assert.equal(tendances(s).regles.forme, 1);
});
test('conseils : trois au plus, aliments évités retirés, favoris remontés', () => {
  for (const phase of ['regles', 'apres', 'milieu', 'avant']) { const n = choisir({ phase, symptomes: [], aides: [] }).length; assert.ok(n >= 2 && n <= 3, phase); }
  const fer = CONSEILS.find(c => c.id === 'fer');
  assert.ok(!/viande|tofu/.test(texteConseil(fer, ['viande', 'soja'])));
  assert.equal(choisir({ phase: 'regles', symptomes: [], aides: ['marche'] })[0].id, 'marche');
  assert.ok(CONSEILS.every(c => SRC[c.src] && ['solide', 'moyen', 'faible'].includes(c.preuve)));
});
test('erreurs de l’IA traduites', async () => {
  const real = globalThis.fetch;
  const rep = (status, body) => { globalThis.fetch = async () => new Response(JSON.stringify(body), { status }); };
  const go = (cle = 'x') => generate({ system: '', messages: [], schema: {}, cle }).catch(e => e.code);
  assert.equal(await go(''), 'cle');
  rep(429, {}); assert.equal(await go(), 'limite');
  rep(400, { error: { message: 'API key not valid' } }); assert.equal(await go(), 'mauvaise');
  rep(400, { error: { message: 'User location is not supported' } }); assert.equal(await go(), 'refus');
  rep(503, {}); assert.equal(await go(), 'occupe');
  rep(200, { candidates: [] }); assert.equal(await go(), 'vide');
  globalThis.fetch = async () => { throw new TypeError(); }; assert.equal(await go(), 'reseau');
  globalThis.fetch = real;
});
