// Essais de bout en bout dans de vrais navigateurs, à la taille d'un iPhone : npm run e2e
// ADRESSE=https://… npm run e2e : mêmes essais sur le site publié (sauf coupure du serveur et mise à jour).
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { webkit, chromium, devices } from 'playwright';
import { servir } from './serveur.mjs';
import { rempli, AUJ } from './captures.mjs';
import { fabriquer } from '../tools/sw.mjs';
import { addDays } from '../js/dates.js';

const EN_LIGNE = process.env.ADRESSE, filtre = process.argv[2];
const srv = EN_LIGNE ? { url: EN_LIGNE, stop() {} } : await servir();
const wk = await webkit.launch(), cr = await chromium.launch();
let rates = 0;
const erreurs = [];
async function essai(nom, f) {
  if (filtre && !nom.includes(filtre)) return;
  try { await f(); console.log('✔', nom); } catch (e) { rates++; console.log('✖', nom, '\n  ', e.message.split('\n').slice(0, 12).join('\n   ')); }
}
async function page(b, { etat, cle, date = AUJ + 'T10:00:00', route = '', sw = 'block', ctx = {} } = {}) {
  const c = await b.newContext({ ...devices['iPhone 13'], serviceWorkers: sw, acceptDownloads: true, ...ctx }), p = await c.newPage();
  if (date) await p.clock.install({ time: new Date(date) });
  p.on('pageerror', e => erreurs.push(e.message));
  p.on('console', m => m.type() === 'error' && !/Failed to load resource|WebGL|gl_context|INFO|W0000|net::ERR/.test(m.text()) && erreurs.push(m.text()));
  await p.addInitScript(([s, k]) => { if (localStorage.getItem('essai')) return; localStorage.setItem('essai', '1'); if (s) localStorage.setItem('entrainement', s); if (k) localStorage.setItem('entrainement.cle', k); }, [etat && JSON.stringify(etat), cle]);
  await p.goto(srv.url + '#/' + route);
  return p;
}
const etat = p => p.evaluate(() => JSON.parse(localStorage.getItem('entrainement')));
const b = (p, n, exact = true) => p.getByRole('button', { name: n, exact });
const vu = (p, t) => p.getByText(t).first().waitFor({ timeout: 5000 });
// Attend qu'une question posée à la page réponde oui (la page peut se recharger entre-temps).
async function jusqua(p, f) { for (let i = 0; i < 240; i++) { if (await p.evaluate(f).catch(() => false)) return; await new Promise(ok => setTimeout(ok, 500)); } throw new Error('attente trop longue'); }
// Joue la séance jusqu'au bilan en touchant l'écran comme elle le ferait.
async function jouer(p, { avantChaque, test = 'Pas encore' } = {}) {
  let series = 0;
  for (let i = 0; i < 150; i++) {
    if (await p.evaluate(() => document.body.dataset.vue) === 'bilan') return series;
    if (await b(p, 'Commencer').isVisible()) {
      if (avantChaque) await avantChaque(p, i);
      if (await b(p, 'Commencer').isVisible()) await b(p, 'Commencer').click();
      const s = (await etat(p)).current, k = s.steps[s.i].kind;
      if (k === 'reps') await b(p, 'J’ai fini').click(); else await p.clock.fastForward((s.steps[s.i].kind === 'temps' ? s.steps[s.i].secs : 70) * 1000 + 500);
    } else if (await b(p, test).isVisible()) await b(p, test).click();
    if (await b(p, 'Bien').isVisible()) { await b(p, 'Bien').click(); series++; }
    if (await b(p, 'Terminer').isVisible() && await p.evaluate(() => document.body.dataset.vue) === 'seance') { await b(p, 'Terminer').click(); continue; }
    if ((await etat(p)).current?.phase === 'repos') await p.clock.fastForward(125e3);
  }
  throw new Error('la séance ne finit pas');
}
async function partir(p, ressenti = 'En forme', mode) {
  await b(p, 'Commencer').click(); await b(p, ressenti).click();
  if (mode) await b(p, mode, false).click();
  await b(p, /on y va|en douceur/, false).click();
}

for (const [nav, moteur] of [['Safari', wk], ['Chrome', cr]]) await essai(`première ouverture puis séance du mercredi complète, ${nav}`, async () => {
  const p = await page(moteur);
  await vu(p, 'Installe d’abord'); await b(p, 'Continuer sans installer').click();
  await p.getByLabel('Ton prénom').fill('Alix');
  await p.getByLabel('Taille (cm)').fill('168'); await p.getByLabel('Poids (kg)').fill('6'); await p.getByLabel('Âge').focus(); await vu(p, 'Vérifie ce champ'); await p.getByLabel('Poids (kg)').fill('60,5');
  assert.equal(await b(p, 'Les anneaux').getAttribute('aria-pressed'), 'true'); await vu(p, 'tes anneaux arrivent'); // choisis d'office
  await b(p, 'La barre').click(); await p.getByLabel(/ton support arrive/).selectOption('Au niveau des genoux'); await b(p, 'C’est parti').click();
  await vu(p, 'Bonjour Alix'); await vu(p, 'Aujourd’hui');
  await partir(p);
  assert.deepEqual((({ taille, poids, age }) => [taille, poids, age])((await etat(p)).profile), [168, 60.5, null]);
  const s0 = (await etat(p)).current; assert.equal(s0.steps.filter(x => x.ex === 'descente')[0].reps, 2);
  // Chrono réel : 90 s d'échauffement
  await b(p, 'Commencer').click(); await p.clock.runFor(30e3); assert.equal(await p.locator('.chrono').textContent(), '1:00');
  await p.clock.runFor(61e3); await vu(p, 'Épaules');
  await b(p, 'Commencer').click(); await p.clock.fastForward(91e3); await vu(p, 'Tirages faciles');
  await b(p, 'Commencer').click(); await b(p, 'J’ai fini').click(); await vu(p, 'Handstand face au mur');
  await vu(p, 'Filmer mon point de départ');
  await b(p, 'Commencer').click(); await vu(p, 'Mets-toi en place'); await p.clock.runFor(10e3); await vu(p, 'Tiens');
  const bips = await p.evaluate(() => window.__bips); if (await p.evaluate(() => 'AudioContext' in window)) assert.ok(bips > 2, `${bips} bips`); // le WebKit de test sous Windows n'a pas de son
  await p.clock.runFor(19e3); await vu(p, 'Repos'); await b(p, 'Moins : secondes').click(); await b(p, 'Dur').click();
  assert.deepEqual((({ ex, val, note }) => ({ ex, val, note }))((await etat(p)).current.sets[0]), { ex: 'handstand', val: 19, note: 'dur' });
  await p.clock.runFor(58e3); await p.locator('.signal').waitFor(); assert.match(await p.locator('.signal').textContent(), /reparti/);
  // Fermée en plein repos, rouverte plus tard : même endroit, chrono juste
  await b(p, 'Commencer').click(); await p.clock.runFor(29e3); await p.reload(); await vu(p, 'tu as fait');
  assert.ok(Number(await p.locator('.chrono').textContent()) <= 60);
  await p.clock.fastForward(80e3); await vu(p, 'Repos terminé, note ta série'); await b(p, 'Facile').click();
  assert.equal(await jouer(p), 18 - 2); // programme : 5 + 3×(1+1) + 2×(1+1) + 3 = 18 séries, 2 déjà notées
  await vu(p, 'Séance faite'); await p.getByLabel('Un petit mot').fill('ça va'); await b(p, 'Terminer').click();
  const s = (await etat(p)).sessions[0]; assert.equal(s.note, 'ça va'); assert.equal(s.sets.length, 18); assert.equal(s.levels.pompes.cm, 40);
  await vu(p, 'Séance du jour faite'); await p.getByRole('link', { name: 'Progrès' }).click(); await vu(p, 'tu pousses environ 31 kg'); await p.context().close();
});

await essai('dimanche complet avec test, puis changement accepté', async () => {
  const d = rempli(5, addDays(AUJ, 7)), p = await page(wk, { etat: d, date: addDays(AUJ, 11) + 'T10:00:00' });
  await b(p, 'Commencer').click(); await b(p, 'En forme').click(); await vu(p, 'une traction et une pompe');
  await b(p, /on y va/, false).click();
  const n = await jouer(p, { test: 'Réussi' }); assert.equal(n, 5 + 8 + 6 + 3);
  await vu(p, 'Test noté'); const s = await etat(p); assert.deepEqual(s.sessions.at(-1).test, { traction: 1, pompe: 1 });
  await b(p, 'J’accepte').click(); assert.equal((await etat(p)).decisions.at(-1).accepted, true);
  await p.goto(srv.url + '#/progres'); await vu(p, 'Tes tests (1)'); await p.context().close();
});

await essai('jour difficile : allégée, ventre, j’ai mal, douce, repos, report', async () => {
  const p = await page(wk, { etat: rempli(5) });
  await b(p, 'Commencer').click(); await b(p, 'Difficile').click(); await b(p, "J'ai mes règles").click(); await b(p, "J'ai mal au ventre").click();
  await b(p, /Séance allégée/, false).click(); await b(p, /on y va/, false).click();
  let c = (await etat(p)).current; assert.ok(!c.steps.some(s => /gainage|handstand/.test(s.ex))); assert.equal(c.plan.descente, 2); assert.equal(c.period, true);
  let mal = false;
  await jouer(p, { avantChaque: async q => { if (!mal && (await etat(q)).current.steps[(await etat(q)).current.i].ex === 'pompes') { mal = true; await b(q, 'J’ai mal').click(); await vu(q, 'consulte'); await b(q, 'Sauter cet exercice').click(); } } });
  await vu(p, 'ça compte'); let s = (await etat(p)).sessions.at(-1); assert.deepEqual(s.pain, ['pompes']); assert.equal(s.mode, 'allegee');
  await b(p, 'Terminer').click(); await partir(p, 'Moyen', /Séance douce/);
  await jouer(p); assert.equal((await etat(p)).sessions.at(-1).mode, 'douce'); await b(p, 'Terminer').click();
  await b(p, 'Commencer').click(); await vu(p, 'Un jour de repos te ferait du bien'); await b(p, 'Difficile').click(); await b(p, /^Demain/, false).click(); await b(p, 'Reporter à demain').click();
  assert.equal((await etat(p)).report.date, addDays(AUJ, 1));
  await b(p, 'Commencer').click(); await b(p, 'Difficile').click(); await b(p, /^Repos/, false).click(); await b(p, 'Noter ce repos').click();
  assert.equal((await etat(p)).sessions.at(-1).mode, 'repos'); await p.context().close();
});

await essai('arrêt, retrait du gainage et annulation en cours de séance', async () => {
  const p = await page(wk, { etat: rempli(2) });
  await partir(p); const id = (await etat(p)).current.startedAt; await p.goBack(); await vu(p, 'Poignets'); // geste retour : la séance reste là
  assert.equal((await etat(p)).current.startedAt, id);
  await b(p, 'Pause ou fin').click(); await b(p, 'Retirer le gainage et le handstand').click();
  assert.ok(!(await etat(p)).current.steps.some(s => s.ex === 'gainage'));
  await b(p, 'Pause ou fin').click(); await b(p, 'Annuler cette séance').click();
  await vu(p, 'Bonjour'); assert.equal((await etat(p)).sessions.length, 2);
  await partir(p); await b(p, 'J’ai mal').click(); await b(p, 'Arrêter la séance').click(); await vu(p, 'Tu as eu mal'); await p.context().close();
});

await essai('sauvegarder, tout effacer, restaurer', async () => {
  const d = rempli(8); d.sauvegarde = null; d.creation = addDays(AUJ, -40); d.repas = [{ id: 1, date: AUJ, photo: false, items: [{ nom: 'Riz', g: 100, kcal: 145, prot: 3 }] }]; d.chat = [{ role: 'user', text: 'salut' }];
  // Hors iPhone, le partage devient un téléchargement : c'est lui qu'on lit ici.
  const p = await page(wk, { etat: d, cle: 'secret-test', ctx: { userAgent: devices['Desktop Safari'].userAgent } });
  await vu(p, 'Pense à ta sauvegarde du mois');
  await b(p, 'Réglages').click();
  const [dl] = await Promise.all([p.waitForEvent('download'), b(p, 'Sauvegarder').click()]);
  const f = await dl.path(), texte = readFileSync(f, 'utf8'); assert.ok(!texte.includes('secret-test'));
  const avant = await etat(p);
  await b(p, 'Tout effacer').click(); await p.getByRole('dialog').getByRole('button', { name: 'Tout effacer' }).click(); await vu(p, 'Bienvenue');
  assert.equal(await p.evaluate(() => localStorage.getItem('entrainement.cle')), null);
  await b(p, 'La barre').click(); await b(p, 'C’est parti').click(); await b(p, 'Réglages').click();
  await p.locator('input[type=file]').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"a":1}') }); await vu(p, "n'est pas une sauvegarde");
  await p.locator('input[type=file]').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from(texte) }); await vu(p, 'Elle contient 8 séances'); await b(p, 'Restaurer').last().click();
  await vu(p, 'Bonjour Alix');
  const apres = await etat(p); apres.sauvegarde = avant.sauvegarde; assert.deepEqual(apres, avant); await p.context().close();
});

await essai('bien-être : phases, cycle irrégulier, préférences, page coupée', async () => {
  const p = await page(wk, { etat: { ...rempli(4), cycle: { debuts: [], symptomes: [] } }, route: 'bien' });
  await vu(p, 'Note le premier jour');
  for (const [j, t] of [[2, 'pendant les règles'], [8, 'après les règles'], [15, 'milieu du cycle'], [24, 'avant les règles']]) {
    await p.getByLabel('Premier jour des règles').fill(addDays(AUJ, -j)); await b(p, 'Noter ce jour').click(); await vu(p, new RegExp(`Environ jour ${j + 1}, ${t}`));
    assert.ok(await p.locator('.conseil').count() >= 2); await p.getByText('Dates notées').click(); await b(p, 'Retirer').first().click();
  }
  for (const j of [2, 22, 60]) { await p.getByLabel('Premier jour des règles').fill(addDays(AUJ, -j)); await b(p, 'Noter ce jour').click(); }
  await vu(p, 'Tes cycles varient beaucoup'); await b(p, 'fatigue').click(); await vu(p, 'viande rouge'); await b(p, 'viande').click();
  assert.equal(await p.getByText('viande rouge').count(), 0); await b(p, 'Ce conseil m’aide').first().click(); assert.equal((await etat(p)).aides.length, 1);
  await p.getByRole('switch').click(); await vu(p, 'comme tu l’as choisi');
  await p.goto(srv.url + '#/reglages'); await p.getByRole('switch').first().click(); assert.equal(await p.getByRole('link', { name: 'Bien-être' }).count(), 0); await p.context().close();
});

await essai('progrès : zéro, une et vingt séances, étape notée à la main', async () => {
  for (const [n, points] of [[0, 0], [1, 4], [20, 70]]) {
    const p = await page(wk, { etat: rempli(n), route: 'progres' }); await vu(p, 'Tes progrès');
    const c = await p.locator('.courbe circle').count(); assert.ok(n ? c >= points : c === 0, `${n} séances : ${c} points`);
    if (!n) { await b(p, 'Je l’ai fait').last().click(); await b(p, 'Oui, je l’ai fait').click(); assert.equal((await etat(p)).milestones.libre, AUJ); }
    await p.context().close();
  }
});

await essai('repas : à la main, sans clé, réponse simulée, sans réseau', async () => {
  const p = await page(wk, { etat: rempli(2), route: 'repas' });
  await b(p, 'Prendre en photo').click(); await vu(p, 'pas encore de clé');
  await p.getByLabel('Chercher un aliment').fill('riz'); await b(p, /Riz blanc cuit/, false).click(); await b(p, 'Plus : Riz blanc cuit').click(); await vu(p, /220 à 330/);
  await b(p, 'Saisir à la main').click(); await p.getByLabel('Nom').fill('<b>gâteau</b>'); await p.getByLabel('Calories pour 100 g').fill('300'); await b(p, 'Ajouter').click(); await vu(p, '<b>gâteau</b>');
  await b(p, 'Enregistrer ce repas').click(); assert.equal((await etat(p)).repas.length, 1);
  await p.evaluate(() => localStorage.setItem('entrainement.cle', 'x'));
  let envoi; await p.route('https://generativelanguage.googleapis.com/**', r => { envoi = r.request().postDataJSON(); r.fulfill({ json: { candidates: [{ content: { parts: [{ text: JSON.stringify({ aliments: [{ nom: 'Riz', grammes: 200, equivalent: 'Riz blanc cuit' }, { nom: 'Truc', grammes: 50, equivalent: '' }] }) }] } }] } }); });
  await b(p, 'Prendre en photo').click(); await vu(p, 'des personnes peuvent la voir');
  const [fc] = await Promise.all([p.waitForEvent('filechooser'), b(p, 'J’ai compris').click()]);
  await fc.setFiles('icons/icone-512.png'); await vu(p, /190 à 390/); await vu(p, 'ne compte pas');
  assert.ok(envoi.contents[0].parts[1].inlineData.data.startsWith('/9j/'));
  await p.unroute('https://generativelanguage.googleapis.com/**'); await p.context().setOffline(true);
  const [fc2] = await Promise.all([p.waitForEvent('filechooser'), b(p, 'Prendre en photo').click()]); await fc2.setFiles('icons/icone-512.png'); await vu(p, /pas de réseau/); await p.context().close();
});

await essai('assistant : sans clé, consentement, proposition, refus, alerte, liens, sans réseau', async () => {
  let p = await page(wk, { etat: rempli(2), route: 'assistant' }); await vu(p, 'Ajouter ta clé gratuite'); await p.context().close();
  const da = rempli(2); da.profile.poids = 61; p = await page(wk, { etat: da, cle: 'x', route: 'assistant' });
  let rep, envoi; await p.route('https://generativelanguage.googleapis.com/**', r => { envoi = r.request().postData(); r.fulfill({ json: { candidates: [{ content: { parts: [{ text: JSON.stringify(rep) }] } }] } }); });
  const dire = async t => { await p.getByLabel('Ta question').fill(t); await b(p, 'Envoyer').click(); };
  rep = { reponse: 'Voir https://faux.example/x et https://pubmed.ncbi.nlm.nih.gov/18981046/.', proposition: { type: 'durcir', exercice: 'handstand' } };
  await dire('Durcis mon handstand'); await vu(p, 'des personnes peuvent le lire'); await b(p, 'J’ai compris').click();
  await vu(p, 'ne suit pas encore les règles'); await vu(p, '[lien retiré]'); assert.equal(await p.locator('.bulle a').count(), 1); assert.ok(!envoi.includes('Niveaux actuels'));
  rep = { reponse: 'Va doucement.', proposition: { type: 'seance', seance: 'douce' } };
  await p.getByRole('switch').first().click(); await dire('Je suis crevée'); await vu(p, 'Pour la prochaine fois'); assert.ok(envoi.includes('Niveaux actuels') && !envoi.includes('Alix') && !envoi.includes('61 kg')); await p.getByRole('switch').nth(1).click(); await b(p, 'J’accepte').click(); assert.equal((await etat(p)).modeSuivant, 'douce');
  await dire('douleur vive au poignet'); await vu(p, 'Arrête la séance.'); await p.waitForTimeout(300); assert.ok(envoi.includes('61 kg'));
  envoi = null; await dire('j’ai envie d’en finir'); await vu(p, '000 en Australie, 112'); assert.equal(envoi, null);
  await p.context().setOffline(true); await dire('coucou'); await vu(p, /pas de réseau/);
  await b(p, 'Effacer la discussion').click(); await b(p, 'Effacer').click(); assert.equal((await etat(p)).chat.length, 0); await p.context().close();
});

await essai('clé : refusée, nettoyée et vérifiée, gardée si le service ne répond pas', async () => {
  const p = await page(wk, { etat: rempli(2), route: 'reglages' }), lue = () => p.evaluate(() => localStorage.getItem('entrainement.cle')), vues = []; let statut = 401;
  await p.route('**/generativelanguage.googleapis.com/**', r => { vues.push(r.request().headers()['x-goog-api-key']); return r.fulfill({ status: statut, json: statut === 200 ? { name: 'x' } : { error: { message: 'API key not valid.' } } }); });
  const mettre = async v => { await p.getByLabel('Clé Gemini').fill(v); await b(p, 'Enregistrer la clé').click(); };
  await mettre('AQ.fausse'); await vu(p, 'Google refuse cette clé'); assert.equal(await lue(), null); assert.equal(await p.getByLabel('Clé Gemini').inputValue(), 'AQ.fausse');
  statut = 200; await mettre(' AQ.bon\u200b ne\u00a0'); await vu(p, 'Clé vérifiée et enregistrée'); assert.equal(await lue(), 'AQ.bonne'); assert.equal(vues.at(-1), 'AQ.bonne');
  statut = 401; await mettre('AQ.autre'); await vu(p, 'Google refuse cette clé'); assert.equal(await lue(), 'AQ.bonne'); // l'ancienne reste
  statut = 503; await mettre('AQ.neuve'); await vu(p, 'pas vérifiée'); assert.equal(await lue(), 'AQ.neuve'); await p.context().close();
});
await essai('vraie réponse de Google avec une mauvaise clé, et vraie recherche Open Food Facts', async () => {
  const p = await page(wk, { etat: { ...rempli(2), vu: { chat: 1 } }, cle: 'mauvaise-cle', route: 'assistant', date: null });
  await p.getByLabel('Ta question').fill('Bonjour'); await b(p, 'Envoyer').click(); await p.getByText('La clé Gemini ne marche pas').waitFor({ timeout: 20e3 });
  await p.goto(srv.url + '#/reglages'); await p.getByLabel('Clé Gemini').fill('mauvaise-cle'); await b(p, 'Enregistrer la clé').click(); await p.getByText('Google refuse cette clé').waitFor({ timeout: 20e3 });
  await p.goto(srv.url + '#/repas'); await p.getByLabel('Chercher un aliment').fill('skyr'); await b(p, 'Chercher un produit emballé').click(); await b(p, /kcal pour 100/, false).first().waitFor({ timeout: 20e3 }); await p.context().close();
});

await essai('sans réseau : réouverture et séance douce entière', async () => {
  const moi = EN_LIGNE ? srv : await servir(), base = srv.url; srv.url = moi.url;
  const p = await page(cr, { etat: rempli(3), sw: 'allow', date: null });
  await p.goto(moi.url + '#/reglages'); await jusqua(p, async () => { const r = await navigator.serviceWorker.getRegistration(); if (!r?.active) return false; return new Promise(ok => { const c = new MessageChannel(); c.port1.onmessage = e => ok(e.data.camera); r.active.postMessage('statut', [c.port2]); }); });
  if (EN_LIGNE) await p.context().setOffline(true); else moi.stop();
  await p.clock.install({ time: new Date(AUJ + 'T10:00:00') }); await p.goto(moi.url); await vu(p, 'Bonjour Alix');
  await partir(p, 'Difficile', /Séance douce/); await jouer(p); assert.equal((await etat(p)).sessions.at(-1).mode, 'douce');
  assert.ok(await p.evaluate(() => fetch('vendor/vision_wasm_internal.wasm').then(r => r.ok)));
  assert.ok(await p.evaluate(() => document.fonts.check('16px Figtree'))); srv.url = base; await p.context().close();
});

if (!EN_LIGNE) await essai('mise à jour : attend la fin de la séance, garde les données', async () => {
  const moi = await servir(), base = srv.url; srv.url = moi.url;
  const p = await page(cr, { etat: rempli(3), sw: 'allow', date: null });
  await p.waitForFunction(() => navigator.serviceWorker.controller); await partir(p);
  moi.remplace['css/style.css'] = readFileSync('css/style.css', 'utf8') + '\n.nouveau{}'; moi.remplace['sw.js'] = fabriquer().replace(/'entrainement-v-\w+'/, "'entrainement-v-nouvelle'");
  await p.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); await r.update(); await new Promise(ok => { const t = setInterval(async () => { if (await caches.has('entrainement-v-nouvelle') && !r.installing) { clearInterval(t); ok(); } }, 100); }); });
  await p.reload(); await vu(p, 'Poignets'); assert.ok(!(await p.evaluate(() => fetch('css/style.css').then(r => r.text()))).includes('nouveau'));
  await b(p, 'Pause ou fin').click(); await b(p, 'Annuler cette séance').click(); await b(p, 'Mettre à jour').click({ timeout: 65e3 });
  await jusqua(p, () => fetch('css/style.css').then(r => r.text()).then(t => t.includes('nouveau'))); await vu(p, 'Bonjour Alix');
  assert.equal((await etat(p)).sessions.length, 3); srv.url = base; moi.stop(); await p.context().close();
});

await essai('caméra refusée : la séance continue', async () => {
  const p = await page(cr, { etat: rempli(2), date: null, ctx: { permissions: [] } });
  await partir(p); for (let i = 0; i < 2; i++) { await b(p, 'Commencer').click(); await b(p, 'J’ai fini').click(); } await b(p, 'Commencer').click(); await b(p, 'J’ai fini').click();
  await b(p, 'Avec la caméra (en test)').click(); await vu(p, /caméra est refusée|Aucune caméra|ne s'ouvre pas/); assert.ok(await b(p, 'Commencer').isVisible()); await p.context().close();
});
await cr.close();

// VIDEO=chemin.mjpeg : une vraie vidéo sert de caméra.
const video = process.env.VIDEO, cam = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', ...(video && existsSync(video) ? [`--use-file-for-fake-video-capture=${video}`] : [])] });
await essai('caméra : suivi, image sans personne, vidéos avant et après', async () => {
  const d = rempli(2); d.current = null;
  const p = await page(cam, { etat: d, date: null, ctx: { permissions: ['camera'] } });
  await partir(p); for (let i = 0; i < 3; i++) { await b(p, 'Commencer').click(); await b(p, 'J’ai fini').click(); }
  await b(p, 'J’ai mal').click(); await b(p, 'Sauter cet exercice').click(); await b(p, 'J’ai mal').click(); await b(p, 'Sauter cet exercice').click(); await vu(p, 'Pompes aux anneaux');
  await b(p, 'Avec la caméra (en test)').click(); await p.locator('.cam .compte').waitFor({ timeout: 60e3 });
  await p.waitForTimeout(video ? 14e3 : 4000); await p.screenshot({ path: 'tests/captures/camera.png' });
  const dit = await p.locator('.cam .dit').textContent(), n = await p.locator('.cam .compte').textContent(); console.log('   caméra :', n, '|', dit);
  if (!video) assert.match(dit, /Je te vois mal/);
  await b(p, "J'ai fini").click(); await vu(p, 'Avis de la caméra'); console.log('   avis :', (await p.locator('.carte.sauge').textContent())); await b(p, 'Bien').click();
  await p.goto(srv.url + '#/progres'); await b(p, 'Filmer').click(); await b(p, 'Filmer 10 secondes').click(); await p.getByText('Tu gardes cette vidéo ?').waitFor({ timeout: 25e3 }); await b(p, 'Garder').click(); await vu(p, 'La première');
  await p.evaluate(() => new Promise(ok => { const r = indexedDB.open('entrainement'); r.onsuccess = () => { const s = r.result.transaction('videos', 'readwrite').objectStore('videos'); s.getAll().onsuccess = e => { const v = e.target.result[0]; s.put({ ...v, id: v.ex + '|2020-01', date: '2020-01-05' }).onsuccess = ok; }; }; }));
  await p.reload(); await p.goto(srv.url + '#/progres'); await vu(p, 'La dernière'); assert.equal(await p.locator('.videos video').count(), 2); await b(p, 'Lancer les deux').click(); await p.waitForTimeout(500); assert.ok(await p.evaluate(() => [...document.querySelectorAll('.videos video')].every(v => !v.paused))); await p.context().close();
});
// L'appli reçoit les vraies positions de douze pompes sur les genoux, à la place de ce que verrait la caméra.
await essai('compétences : validée par la caméra, refusée, notée à la main, retirée', async () => {
  const d = rempli(2); d.sessions.forEach(x => { x.test = null; }); const p = await page(cam, { etat: d, ctx: { permissions: ['camera'] }, date: null });
  const v = readFileSync('tests/donnees/pompes-genoux.json', 'utf8');
  await p.route('**/vendor/vision_bundle.mjs', r => r.fulfill({ contentType: 'text/javascript', body: `const v = ${v}; export const PoseLandmarker = { createFromOptions: async () => { let i = 0; return { detectForVideo() { const f = v.images[Math.min(i++, v.images.length - 1)], lm = Array.from({ length: 33 }, () => ({ x: 0, y: 0, visibility: 0 })); v.points.forEach((k, j) => { lm[k] = { x: f[j][0], y: f[j][1], visibility: 0.9 }; }); return { landmarks: [lm] }; } }; } };` }));
  await p.getByRole('link', { name: 'Défis' }).click(); await vu(p, '0 débloquée sur 20');
  assert.ok(await b(p, /5 pompes, mains à mi-cuisse/, false).isDisabled());
  // Mauvais exercice d'abord : des pompes ne valident pas une tenue de gainage
  await b(p, /Hollow body, 20 s/, false).click(); await vu(p, 'Erreur fréquente'); await b(p, 'Valider avec la caméra').click(); await p.locator('.cam .compte').waitFor({ timeout: 20e3 }); await p.waitForTimeout(1500); await b(p, "J'ai fini").click(); await vu(p, 'Pas encore validée'); await b(p, 'Plus tard').click(); assert.equal(Object.keys((await etat(p)).competences).length, 0);
  await p.reload(); await b(p, /10 pompes sur les genoux/, false).click(); await b(p, 'Valider avec la caméra').click();
  await p.getByText('Compétence débloquée !').waitFor({ timeout: 60e3 }); await vu(p, 'La suite s’ouvre : 5 pompes, mains à mi-cuisse'); assert.equal((await etat(p)).competences.genoux10.camera, true); assert.equal(await p.locator('.cam').count(), 0);
  await p.screenshot({ path: 'tests/captures/bravo.png' }); await b(p, 'Continuer').click(); await vu(p, '1 débloquée sur 20'); await vu(p, 'Validée par la caméra');
  await b(p, /5 pompes, mains à mi-cuisse/, false).click(); await b(p, 'Je l’ai déjà réussie').click(); await b(p, 'Continuer').click(); assert.equal((await etat(p)).competences.pompes60.camera, false);
  await b(p, /5 pompes, mains à mi-cuisse/, false).click(); await b(p, 'Retirer').click(); await vu(p, '1 débloquée sur 20'); await p.context().close();
});
await cam.close(); await wk.close(); srv.stop();
if (erreurs.length) { rates++; console.log('✖ erreurs dans la page :', [...new Set(erreurs)].join('\n   ')); }
console.log(rates ? `${rates} essai(s) raté(s)` : 'Tout passe.');
process.exit(rates ? 1 : 0);
