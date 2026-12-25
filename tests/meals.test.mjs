import test from 'node:test';
import assert from 'node:assert/strict';
import { chercher, fourchette, lireIA, lireOFF, table } from '../js/meals.js';
test('table et recherche', () => {
  assert.ok(table.length > 90 && table.every(f => f.kcal >= 0 && f.kcal <= 900 && f.prot >= 0 && f.prot < 60 && f.g > 0));
  assert.match(chercher('oeuf')[0].nom, /Œuf/); assert.equal(chercher('pommes')[0].nom, 'Pomme'); assert.deepEqual(chercher(''), []);
});
test('toujours une fourchette, plus large pour une photo', () => {
  const i = [{ kcal: 100, prot: 10, g: 200 }];
  assert.deepEqual(fourchette(i, false).kcal, [160, 240]); assert.deepEqual(fourchette(i, true).kcal, [130, 270]);
});
test('réponse de l’IA : calories ignorées, valeurs de la table, bornes', () => {
  const r = lireIA({ aliments: [{ nom: 'riz', grammes: 1e9, equivalent: 'riz blanc cuit', kcal: 9999 }, { nom: 'truc', grammes: -3, equivalent: '' }, null] });
  assert.equal(r.length, 2); assert.equal(r[0].kcal, 145); assert.equal(r[0].g, 1500); assert.equal(r[1].kcal, null); assert.equal(r[1].g, 5);
  assert.deepEqual(lireIA(null), []);
});
test('Open Food Facts : produits sans valeurs écartés', () => assert.equal(lireOFF({ hits: [{ product_name: 'A', brands: ['xx:B'], nutriments: { 'energy-kcal_100g': 60, proteins_100g: 10 } }, { product_name: 'C', nutriments: {} }] }).length, 1));
