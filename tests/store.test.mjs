import test from 'node:test';
import assert from 'node:assert/strict';
import { play, fresh } from './helpers.mjs';
import { toBackup, fromBackup, normalize } from '../js/store.js';

test('sauvegarder puis restaurer rend exactement les mêmes données', () => {
  const s = fresh();
  s.profile.prenom = 'Test'; s.cycle.debuts.push('2026-01-02'); s.chat.push({ role: 'user', text: 'é « à »' });
  play(s, '2026-01-07', 'mercredi'); play(s, '2026-01-11', 'dimanche');
  assert.deepEqual(fromBackup(toBackup(s, '2026-01-11')), JSON.parse(JSON.stringify(s)));
});
test('fichiers refusés', () => {
  for (const t of ['', '{', '[]', '{}', '{"appli":"entrainement"}', '{"appli":"entrainement","donnees":{"sessions":{}}}',
    '{"appli":"entrainement","donnees":{"sessions":[{"date":"hier"}]}}', '{"appli":"entrainement","donnees":{"levels":{"pompes":{"cm":"60"}}}}'])
    assert.throws(() => fromBackup(t), t);
});
test('ancienne sauvegarde complétée', () => assert.equal(normalize({ v: 1 }).levels.descente.secs, 5));
