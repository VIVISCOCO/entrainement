import test from 'node:test';
import assert from 'node:assert/strict';
import { lireCorps, partPompe, kiloPompe, proteines } from '../js/corps.js';
import { normalize, defaults } from '../js/store.js';
import { contexte, contexteCorps } from '../js/coach.js';
import { fresh } from './helpers.mjs';
test('saisie : virgule acceptée, valeurs impossibles refusées', () => {
  assert.equal(lireCorps('poids', '61,5'), 61.5); assert.equal(lireCorps('taille', '168'), 168);
  for (const [k, v] of [['poids', '6'], ['poids', 'abc'], ['poids', ''], ['poids', null], ['taille', '1,68'], ['age', '200']]) assert.equal(lireCorps(k, v), null, `${k} ${v}`);
});
test('kilos poussés aux pompes, selon l’étude', () => {
  assert.equal(kiloPompe(100, 0), 64); assert.equal(kiloPompe(100, 30.48), 55); assert.equal(kiloPompe(100, 60.96), 41);
  assert.ok(partPompe(50) > 0.41 && partPompe(50) < 0.55); assert.equal(kiloPompe(100, 70), null); assert.equal(kiloPompe(null, 0), null);
});
test('repère de protéines', () => { assert.deepEqual(proteines(60), [85, 120]); assert.equal(proteines(null), null); });
test('ancienne sauvegarde sans profil, et valeurs abîmées', () => {
  assert.equal(normalize({ v: 1 }).profile.poids, null);
  assert.equal(normalize({ ...defaults(), profile: { poids: 'x', taille: 168 } }).profile.poids, null);
  assert.equal(normalize({ ...defaults(), profile: { taille: 168 } }).profile.taille, 168);
});
test('le corps ne part jamais avec les séances, seulement avec son propre accord', () => {
  const s = fresh(); Object.assign(s.profile, { taille: 171, poids: 63.5, age: 34 });
  assert.ok(!/171|63[.,]5|34/.test(contexte(s))); assert.match(contexteCorps(s.profile), /171.*63\.5.*34/); assert.equal(contexteCorps(fresh().profile), '');
});
