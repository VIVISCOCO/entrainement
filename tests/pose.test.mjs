import test from 'node:test';
import assert from 'node:assert/strict';
import { createTracker, angle } from '../js/pose.js';
// Corps artificiel vu de côté : on place seulement les points utiles.
const corps = (o, visibility = 0.9) => {
  const lm = Array.from({ length: 33 }, () => ({ x: 0, y: 0, visibility: 0 }));
  const idx = { epaule: 11, coude: 13, main: 15, hanche: 23, genou: 25, cheville: 27 };
  for (const k in o) lm[idx[k]] = { x: o[k][0], y: o[k][1], visibility };
  return lm;
};
const bras = (deg, hanche = [0.45, 0.6]) => { // épaule fixe, coude à l'angle voulu
  const a = (90 - deg) * Math.PI / 180;
  return corps({ epaule: [0.7, 0.5], coude: [0.7, 0.6], main: [0.7 + 0.1 * Math.cos(a), 0.6 + 0.1 * Math.sin(a) * -1 ], hanche, genou: [0.3, 0.66], cheville: [0.2, 0.7] });
};
const va = (tr, from, to, secs, t0) => { let t = t0; for (let i = 0; i <= secs * 20; i++) { tr.update(bras(from + (to - from) * i / (secs * 20)), t); t += 50; } return t; };

test('angle', () => { assert.equal(Math.round(angle({ x: 0, y: 1 }, { x: 0, y: 0 }, { x: 1, y: 0 })), 90); assert.equal(Math.round(angle({ x: 0.7, y: 0.5 }, { x: 0.7, y: 0.6 }, bras(120)[15])), 120); });
test('pompes comptées, demi-pompes non', () => {
  const tr = createTracker('pompes'); let t = 0;
  for (let i = 0; i < 3; i++) { t = va(tr, 170, 80, 1, t); t = va(tr, 80, 170, 1, t); }
  assert.equal(tr.valeur(), 3); assert.match(tr.conseil(), /Joli/);
  const d = createTracker('pompes'); t = 0;
  for (let i = 0; i < 3; i++) { t = va(d, 170, 115, 1, t); t = va(d, 115, 170, 1, t); }
  assert.equal(d.valeur(), 0); assert.match(d.conseil(), /plus bas/);
});
test('descente de traction chronométrée', () => {
  const tr = createTracker('descente', { secs: 5 }); let t = va(tr, 70, 70, 1, 0);
  t = va(tr, 70, 170, 2, t); t = va(tr, 170, 70, 1, t); va(tr, 70, 170, 2, t);
  assert.equal(tr.valeur(), 2); assert.match(tr.conseil(), /Freine/);
  const lent = createTracker('descente', { secs: 5 }); va(lent, 70, 170, 9, va(lent, 70, 70, 1, 0));
  assert.match(lent.conseil(), /Joli/);
});
test('descente de pompe : de bras tendus à bras pliés', () => {
  const tr = createTracker('descente_pompe', { secs: 4 }); let t = 0;
  for (let i = 0; i < 2; i++) { t = va(tr, 170, 80, 8, t); t = va(tr, 80, 170, 1, t); }
  assert.equal(tr.valeur(), 2);
});
test('handstand et gainage : seul le temps en position compte', () => {
  const hs = corps({ epaule: [0.5, 0.65], coude: [0.5, 0.75], main: [0.5, 0.85], hanche: [0.5, 0.4], genou: [0.5, 0.25], cheville: [0.5, 0.1] });
  const debout = corps({ epaule: [0.5, 0.3], coude: [0.5, 0.4], main: [0.5, 0.5], hanche: [0.5, 0.55], genou: [0.5, 0.7], cheville: [0.5, 0.9] });
  const tr = createTracker('handstand'); let t = 0;
  for (let i = 0; i < 40; i++) tr.update(debout, t += 100);
  for (let i = 0; i < 101; i++) tr.update(hs, t += 100);
  assert.equal(tr.valeur(), 10);
  const hb = corps({ epaule: [0.3, 0.55], hanche: [0.5, 0.6], genou: [0.62, 0.55], cheville: [0.75, 0.5] });
  const g = createTracker('gainage'); t = 0; for (let i = 0; i < 51; i++) g.update(hb, t += 100);
  assert.equal(g.valeur(), 5);
});
test('corps mal cadré : pas de jugement', () => {
  const tr = createTracker('pompes');
  for (let i = 0; i < 60; i++) tr.update(i % 5 ? null : corps({ epaule: [0.5, 0.5] }, 0.2), i * 50);
  assert.equal(tr.valeur(), 0); assert.equal(tr.resultat.visible, false); assert.match(tr.conseil(), /mal vue/);
});
