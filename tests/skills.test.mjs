import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createTracker } from '../js/pose.js';
import { POSE } from '../js/pose-config.js';
import { TOUTES, arbre, prochaines, nombre, debloquer, retirer, prouvee } from '../js/skills.js';
import { normalize, defaults, toBackup, fromBackup } from '../js/store.js';
import { EX } from '../js/program.js';
import { dessin } from '../js/drawings.js';
import { fresh, play } from './helpers.mjs';

const vrai = JSON.parse(readFileSync(new URL('./donnees/pompes-genoux.json', import.meta.url)));
export const images = vrai.images.map(f => { const lm = Array.from({ length: 33 }, () => ({ x: 0, y: 0, visibility: 0 })); vrai.points.forEach((p, i) => { lm[p] = { x: f[i][0], y: f[i][1], visibility: 0.9 }; }); return lm; });
const rejouer = (ex, im = images) => { const t = createTracker(ex); im.forEach((l, i) => t.update(l, i * 100)); return t; };
const c = id => TOUTES.find(x => x.id === id);

test('douze vraies pompes sur les genoux : comptées et validées', () => {
  const t = rejouer('pompe_genoux'); assert.equal(t.valeur(), 12); assert.ok(t.valide(c('genoux10')));
});
test('des pompes sur les genoux ne valident jamais une pompe complète', () => {
  const t = rejouer('pompes'); assert.ok(!t.valide(c('pompe1'))); assert.ok(!t.valide(c('pompes60')));
});
test('plier les bras debout ne valide pas de pompes', () => {
  const debout = images.map(l => l.map(p => ({ ...p, x: -p.y, y: p.x }))); // le même mouvement, corps redressé
  assert.ok(!rejouer('pompe_genoux', debout).valide(c('genoux10')));
  assert.match(rejouer('pompe_genoux', debout).raison(c('genoux10')), /position/);
});
test('mal vue : rien n’est validé', () => {
  const t = createTracker('pompe_genoux'); images.forEach((l, i) => t.update(i % 3 ? null : l, i * 100)); assert.ok(!t.valide(c('genoux10'))); assert.match(t.raison(c('genoux10')), /mal vue/);
});
// Corps suspendu vu de côté. `tire` de 0 (bras tendus) à 1 (menton au-dessus des mains).
const pendu = (tire, menton = true) => {
  const lm = Array.from({ length: 33 }, () => ({ x: 0, y: 0, visibility: 0 })), v = (i, x, y) => { lm[i] = { x, y, visibility: 0.9 }; };
  const e = 0.42 - 0.17 * tire, d = e - 0.2, L = 0.1105; // épaule, écart épaule-main, demi-bras (169° bras tendus)
  v(15, 0.5, 0.2); v(11, 0.5, e); v(13, 0.5 + Math.sqrt(Math.max(0, L * L - d * d / 4)), (e + 0.2) / 2); v(0, 0.48, menton ? e - 0.1 : 0.3); v(23, 0.5, e + 0.25); v(25, 0.5, e + 0.4); v(27, 0.5, e + 0.55);
  return lm;
};
const joue = (t, de, a, s, t0, m) => { for (let i = 0; i <= s * 10; i++) t.update(pendu(de + (a - de) * i / (s * 10), m), t0 + i * 100); return t0 + s * 1000 + 100; };
test('traction : validée seulement si le menton passe au-dessus des mains', () => {
  const t = createTracker('traction'); joue(t, 0, 1, 2, joue(t, 0, 0, 1, 0)); assert.ok(t.valide(c('traction1')));
  const r = createTracker('traction'); joue(r, 0, 1, 2, joue(r, 0, 0, 1, 0, false), false); assert.ok(!r.valide(c('traction1'))); assert.match(r.raison(c('traction1')), /menton/);
});
test('descente de traction : chronométrée du haut jusqu’en bas, trop rapide refusée', () => {
  const serie = s => { const t = createTracker('descente', { secs: 5 }); let k = 0; for (let i = 0; i < 3; i++) { k = joue(t, 1, 1, 1, k); k = joue(t, 1, 0, s, k); k = joue(t, 0, 1, 1, k); } return t; };
  const lent = serie(5); assert.equal(lent.valeur(), 3); assert.ok(lent.resultat.durees.every(d => d > 4 && d < 5.5), String(lent.resultat.durees)); assert.ok(lent.valide(c('descente5')));
  const vite = serie(2); assert.ok(!vite.valide(c('descente5'))); assert.match(vite.raison(c('descente5')), /Freine/); assert.ok(!lent.valide(c('descente8')));
});
test('suspension : le temps doit être tenu d’une traite', () => {
  const t = createTracker('suspension'); let k = joue(t, 0, 0, 20, 0); k = joue(t, 1, 1, 3, k); k = joue(t, 0, 0, 15, k); assert.ok(!t.valide(c('suspension30')));
  joue(t, 0, 0, 31, k); assert.ok(t.valide(c('suspension30')));
});
test('la compétence suivante s’ouvre, réussir plus dur valide les précédentes', () => {
  const s = fresh(); assert.equal(nombre(s), 0); assert.deepEqual(prochaines(s).map(x => x.id), ['genoux10', 'suspension30', 'mur20', 'hollow20']);
  debloquer(s, c('genoux10'), '2026-06-10', true); assert.equal(prochaines(s)[0].id, 'pompes60'); assert.equal(nombre(s), 1);
  debloquer(s, c('pompe1'), '2026-06-11', true); assert.equal(nombre(s), 5); assert.equal(prochaines(s)[0].id, 'pompe3'); assert.equal(s.milestones.pompe1, '2026-06-11');
  retirer(s, c('pompe1')); assert.equal(nombre(s), 1); assert.equal(s.milestones.pompe1, undefined);
  s.milestones.libre = '2026-05-01'; debloquer(s, c('libre'), '2026-06-12', true); retirer(s, c('libre')); assert.equal(s.milestones.libre, '2026-05-01'); // notée avant : gardée
});
test('un test réussi en séance débloque aussi la compétence', () => {
  const s = fresh(), x = play(s, '2026-01-07', 'mercredi'); x.test = { traction: 1, pompe: 3 };
  const f = Object.fromEntries(arbre(s).flatMap(b => b.liste).map(k => [k.id, k.faite])); assert.ok(f.pompe3 && f.traction1 && !f.pompe5 && !f.traction3);
});
test('en séance, une série filmée débloque la compétence ouverte, si le support est assez bas', () => {
  const s = fresh(); debloquer(s, c('genoux10'), '2026-06-10', true);
  assert.equal(prouvee(s, { ex: 'pompes', cm: 60 }, () => true).id, 'pompes60'); assert.equal(prouvee(s, { ex: 'pompes', cm: 70 }, () => true), null); assert.equal(prouvee(s, { ex: 'pompes', cm: 60 }, () => false), null);
  assert.equal(prouvee(s, { ex: 'pompes', cm: 60, facile: true }, () => true), null); // séance allégée : version facile
});
test('compétences dans la sauvegarde, valeurs abîmées écartées, tout est affichable', () => {
  const s = fresh(); debloquer(s, c('mur20'), '2026-06-10', true); assert.deepEqual(fromBackup(toBackup(s, '2026-06-10')).competences, s.competences);
  assert.deepEqual(normalize({ ...defaults(), competences: { a: 1, b: { date: 'x' } } }).competences, {});
  for (const k of TOUTES) { assert.ok(EX[k.ex].erreur && EX[k.ex].consigne && POSE[k.ex].place, k.id); assert.ok(!/undefined/.test(dessin(k.dessin || k.ex))); }
});

// Debout près du téléphone, bras le long du corps ou pliés, avant de se mettre en place.
const debout = pli => { const lm = Array.from({ length: 33 }, () => ({ x: 0, y: 0, visibility: 0 })), v = (i, x, y) => { lm[i] = { x, y, visibility: 0.9 }; }; v(0, 0.3, 0.2); v(11, 0.3, 0.3); v(13, 0.3, 0.42); v(15, pli ? 0.38 : 0.3, pli ? 0.34 : 0.54); v(23, 0.3, 0.55); v(25, 0.3, 0.73); v(27, 0.3, 0.9); return lm; };
const passe = (t, lm, s, t0) => { for (let i = 0; i < s * 10; i++) t.update(lm, t0 + i * 100); return t0 + s * 1000; };
const cligne = (t, s, t0) => { for (let i = 0; i < s * 10; i++) t.update(i % 12 === 5 ? null : pendu(0), t0 + i * 100); return t0 + s * 1000; };
test('s’installer longtemps n’empêche pas de valider une vraie traction', () => {
  const t = createTracker('traction'); let k = passe(t, debout(false), 8, 0); k = joue(t, 0, 0, 1, k); k = joue(t, 0, 1, 2, k); assert.ok(t.valide(c('traction1')));
  passe(t, debout(false), 10, k); assert.ok(t.valide(c('traction1'))); // ni revenir au téléphone
});
test('plier les bras debout puis se suspendre ne valide pas une traction', () => {
  const t = createTracker('traction'); let k = passe(t, debout(false), 2, 0); k = passe(t, debout(true), 2, k); joue(t, 0, 0, 20, k); assert.ok(!t.valide(c('traction1')));
  // mains levées devant le visage, corps immobile : ce sont les mains qui bougent
  const g = createTracker('traction'), leve = y => { const l = pendu(0); l[15] = { x: 0.5, y, visibility: 0.9 }; l[13] = { x: y > 0.25 ? 0.6 : 0.5, y: y > 0.25 ? 0.4 : 0.31, visibility: 0.9 }; return l; };
  k = passe(g, leve(0.2), 2, 0); passe(g, leve(0.35), 2, k); assert.ok(!g.valide(c('traction1')));
});
test('une image ratée de temps en temps ne casse pas une longue tenue', () => { const t = createTracker('suspension'); cligne(t, 32, 0); assert.ok(t.valide(c('suspension30'))); });
// Pompe jambes tendues, vue de côté ; `h` : hauteur des mains au-dessus des pieds.
const planche = (bas, h) => { const lm = Array.from({ length: 33 }, () => ({ x: 0, y: 0, visibility: 0 })), v = (i, x, y) => { lm[i] = { x, y, visibility: 0.9 }; }; const m = 0.8 - h, e = m - (bas ? 0.09 : 0.23); v(11, 0.75, e); v(13, bas ? 0.65 : 0.75, bas ? m - 0.1 : m - 0.115); v(15, 0.75, m); v(27, 0.15, 0.8); v(23, 0.45, (e + 0.8) / 2); v(25, 0.3, (e + 0.8) / 2 + (0.8 - e) / 4); return lm; };
test('première pompe complète : mains au sol validée, mains surélevées refusée', () => {
  const pompe = h => { const t = createTracker('pompes'); let k = passe(t, debout(false), 6, 0); for (const bas of [false, true, false]) k = passe(t, planche(bas, h), 1, k); return t; };
  assert.ok(pompe(0).valide(c('pompe1')), pompe(0).raison(c('pompe1'))); assert.ok(!pompe(0.2).valide(c('pompe1'))); assert.match(pompe(0.2).raison(c('pompe1')), /plus hautes/);
  assert.equal(pompe(0.2).compte(c('pompes60')), 1); // elle compte bien pour les pompes mains surélevées
});
test('descente lâchée puis attente en bas : la durée reste courte, défi refusé', () => {
  const t = createTracker('descente', { secs: 5 }); let k = 0;
  for (let i = 0; i < 3; i++) { k = joue(t, 1, 1, 1, k); k = joue(t, 1, 0.025, 1, k); k = joue(t, 0.025, 0.025, 4, k); k = joue(t, 0, 0, 1, k); k = joue(t, 0, 1, 1, k); }
  assert.equal(t.valeur(), 3); assert.ok(t.resultat.durees.every(d => d < 2), String(t.resultat.durees)); assert.ok(!t.valide(c('descente5'))); assert.match(t.conseil(), /Freine/);
});
