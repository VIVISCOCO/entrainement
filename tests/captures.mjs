// Captures de chaque écran, clair et sombre, à la taille d'un iPhone : npm run captures
import { webkit, devices } from 'playwright';
import { mkdirSync } from 'node:fs';
import { servir } from './serveur.mjs';
import { play, fresh } from './helpers.mjs';
import { decide, proposal } from '../js/program.js';
import { createSession, start, finishWork } from '../js/engine.js';
import { addDays } from '../js/dates.js';

const DIR = 'tests/captures/'; mkdirSync(DIR, { recursive: true });
export const AUJ = '2026-06-10'; // un mercredi
export function rempli(n, auj = AUJ) {
  const s = fresh();
  Object.assign(s.profile, { prenom: 'Alix', accroche: 'anneaux', pret: true, repas: true, taille: 168, poids: 60, age: 25 }); s.creation = addDays(auj, -3);
  let d = addDays(auj, -7 * Math.ceil(n / 2));
  for (let i = 0; i < n; i++) {
    const type = i % 2 ? 'dimanche' : 'mercredi', date = addDays(d, 7 * Math.floor(i / 2) + (i % 2 ? 4 : 0));
    const x = play(s, date, type, i === 7 ? { mode: 'allegee', feel: 'difficile' } : { test: i > 12 ? 2 : i > 6 ? 1 : 0 });
    x.sets.forEach(y => { if (y.ex === 'handstand') y.val = Math.min(20 + i, 40); });
    const p = proposal(s); if (p && i % 3) decide(s, p.ex, true, date);
  }
  s.cycle.debuts = [addDays(auj, -30), addDays(auj, -2)];
  return s;
}
if (process.argv[1]?.endsWith('captures.mjs')) {
  const srv = await servir(), b = await webkit.launch();
  const cur = (ex, phase) => { const s = rempli(4); const t = new Date(AUJ + 'T10:00:00').getTime(); s.current = createSession(s, { date: AUJ, type: 'mercredi', mode: 'normale', feel: 'forme' }, t); const c = s.current; c.i = c.steps.findIndex(x => x.ex === ex); if (phase !== 'pret') start(c, t - 9000); if (phase === 'repos') finishWork(c, t - 20000); return s; };
  const chat = rempli(4); chat.vu = { chat: 1 }; chat.chat = [{ role: 'user', text: 'Je suis fatiguée, quelle séance choisir ?' }, { role: 'model', text: 'Écoute ce que tu ressens. Une séance allégée garde le rythme avec moitié moins de tours, et elle compte comme faite.', prop: { type: 'seance', seance: 'allegee' } }];
  const jeu = rempli(4); jeu.competences = { genoux10: { date: '2026-06-01', camera: true }, pompes60: { date: '2026-06-05', camera: false }, mur20: { date: '2026-06-05', camera: true } };
  const vues = [['defis', jeu, 'defis'], ['defi', jeu, 'defis', p => p.getByRole('button', { name: /30 s en suspension/ }).click()], ['depart', fresh(), ''], ['accueil', rempli(4), ''], ['avant', rempli(4), 'avant', p => p.getByRole('button', { name: 'Moyen' }).click()], ['progres0', rempli(0), 'progres'], ['progres1', rempli(1), 'progres'], ['progres20', rempli(20), 'progres'], ['bien', rempli(4), 'bien', p => p.getByRole('button', { name: 'fatigue' }).click()], ['repas', rempli(2), 'repas', async p => { await p.getByLabel('Chercher un aliment').fill('riz'); await p.getByRole('button', { name: /Riz blanc/ }).click(); }], ['assistant', chat, 'assistant'], ['assistant-sans', rempli(2), 'assistant'], ['reglages', rempli(2), 'reglages'], ['bilan', rempli(3), 'bilan'],
    ['pret', cur('descente', 'pret'), 'seance'], ['pret-pompes', cur('pompes', 'pret'), 'seance'], ['pret-tirage', cur('tirage', 'pret'), 'seance'], ['travail', cur('handstand', 'travail'), 'seance'], ['repos', cur('pompes', 'repos'), 'seance']];
  const filtre = process.argv[2];
  for (const theme of ['light', 'dark']) {
    const c = await b.newContext({ ...devices['iPhone 13'], colorScheme: theme, serviceWorkers: 'block' });
    for (const [nom, etat, route, agir] of vues) {
      if (filtre && !nom.match(filtre)) continue;
      const p = await c.newPage(); await p.clock.setFixedTime(new Date(AUJ + 'T10:00:00'));
      p.on('pageerror', e => console.log(nom, 'ERREUR', e.message)); p.on('console', m => m.type() === 'error' && console.log(nom, m.text()));
      await p.addInitScript(([s, k]) => { localStorage.setItem('entrainement', s); k ? localStorage.setItem('entrainement.cle', 'test') : localStorage.removeItem('entrainement.cle'); }, [JSON.stringify(etat), nom === 'assistant']);
      await p.goto(srv.url + '#/' + route);
      if (nom === 'depart') await p.getByRole('button', { name: 'Continuer sans' }).click();
      if (agir) await agir(p);
      await p.waitForTimeout(150);
      const large = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (large > 0) console.log(nom, 'déborde de', large);
      await p.screenshot({ path: `${DIR}${nom}-${theme}.png`, fullPage: !/^(pret|travail|repos)/.test(nom) });
      await p.close();
    }
    await c.close();
  }
  await b.close(); srv.stop();
}
