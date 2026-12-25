import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fabriquer } from '../tools/sw.mjs';
const lire = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
test('sw.js est à jour (sinon : npm run sw)', () => assert.equal(lire('sw.js'), fabriquer()));
test('ni clé, ni chemin absolu dans le code', () => {
  for (const f of ['index.html', 'manifest.webmanifest', 'sw.js', ...readdirSync(new URL('../js/', import.meta.url)).map(x => 'js/' + x)]) {
    assert.ok(!/AIza[\w-]{20}|AQ\.[\w-]{20}/.test(lire(f)), f);
    assert.ok(!/(href|src)="\//.test(lire(f)), f);
  }
});
