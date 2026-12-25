import { h, btn, icon, link, toast, ask, interrupteur, shareFile, unlockSound } from './ui.js';
import { load, save, wipe, defaults, toBackup, fromBackup, getKey, setKey, clearVideos } from './store.js';
import { nextPlanned, nextGoal, REPERES, cran } from './program.js';
import { iso, joli, diffDays } from './dates.js';
import { SRC, SEANCE } from './sources.js';
import { MODELE, expliquer, nettoyerCle, verifierCle } from './ai.js';
import { CORPS, lireCorps } from './corps.js';
import { avant, seance, bilan, carteProposition, MODES } from './session-view.js';
import { progres } from './progress-view.js';
import { defis } from './skills-view.js';
import { prochaines } from './skills.js';
import { bienetre } from './wellness-view.js';
import { repas } from './meals-view.js';
import { assistant, aideCle } from './assistant-view.js';

const installee = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
const iphone = () => /iPhone|iPad|iPod/.test(navigator.userAgent);
const majuscule = s => s.replace(/^./, c => c.toUpperCase());
let horloge = null, alerteMemoire = false;

const app = {
  state: load(), route: '',
  get today() { return iso(new Date()); },
  planned: () => nextPlanned(app.state, app.today),
  commit() {
    try { save(app.state); }
    catch { if (!alerteMemoire) { alerteMemoire = true; toast('Le téléphone n’a plus de place : tes dernières notes ne sont pas gardées. Fais une sauvegarde.', 8000); } }
  },
  go(r) { if (app.route === r) app.render(); else location.hash = '#/' + r; },
  every(f) { clearInterval(horloge); horloge = setInterval(f, 200); f(); },
  retour: r => h('button', { type: 'button', class: 'icone gauche', 'aria-label': 'Retour', onclick: () => app.go(r) }, icon('retour')),
  render() {
    clearInterval(horloge); horloge = null;
    const P = app.state.profile;
    let r = app.route;
    if (!P.pret) r = 'depart';
    else if (r === 'depart' || (r === 'bien' && !P.bienetre) || (r === 'repas' && !P.repas) || !(r in VUES)) r = '';
    if (r === 'avant' && app.state.current) r = 'seance'; // le geste retour ne doit pas écraser la séance en cours
    const meme = document.body.dataset.vue === r, y = scrollY;
    document.body.dataset.vue = r;
    const vue = VUES[r](app);
    document.querySelector('#appli').replaceChildren(vue, ...(['depart', 'seance', 'avant', 'bilan'].includes(r) ? [] : [onglets(r)]));
    scrollTo(0, meme ? y : 0);
  },
};

function onglets(r) {
  const P = app.state.profile;
  const pages = [['', 'seance', 'Séance'], ['defis', 'defis', 'Défis'], ['progres', 'progres', 'Progrès'], P.bienetre && ['bien', 'bien', 'Bien-être'], P.repas && ['repas', 'repas', 'Repas'], ['assistant', 'ia', 'Assistant']].filter(Boolean);
  return h('nav', { class: 'onglets', 'aria-label': 'Pages' }, pages.map(([k, i, l]) => h('a', { href: '#/' + k, 'aria-current': r === k ? 'page' : null }, icon(i), l)));
}

// Taille, poids, âge : un champ vide est accepté, une valeur impossible est refusée.
const champsCorps = () => h('div', { class: 'trio' }, Object.entries(CORPS).map(([k, [nom, unite]]) => {
  const P = app.state.profile, i = h('input', { type: 'text', inputmode: 'decimal', maxlength: 5, value: P[k] == null ? '' : String(P[k]).replace('.', ','), oninput: () => {
    const v = lireCorps(k, i.value); // gardé pendant la frappe, au cas où elle quitte la page aussitôt
    if (v != null || !i.value.trim()) { P[k] = v; if (P.pret) app.commit(); }
  }, onchange: () => {
    const v = lireCorps(k, i.value);
    if (i.value.trim() && v == null) { toast(`Vérifie ce champ : ${nom.toLowerCase()}.`); i.value = P[k] == null ? '' : String(P[k]).replace('.', ','); return; }
    P[k] = v;
    if (P.pret) app.commit();
  } });
  return h('label', { class: 'champ' }, `${nom} (${unite})`, i);
}));
const AIDE_CORPS = 'Facultatif. Sert à calculer les kilos que tu pousses aux pompes et un repère de protéines. Pas de suivi du poids, et ça reste sur ton téléphone.';

const hauteurPompes = (cm, accroche, f) => {
  const s = h('select', { onchange: () => f(+s.value) }, REPERES.map(([v, l]) => h('option', { value: v }, l[0].toUpperCase() + l.slice(1)))); s.value = cran(cm)[0];
  return h('label', { class: 'champ' }, accroche === 'barre' ? 'Pour les pompes, ton support arrive' : 'Pour les pompes, tes anneaux arrivent', s,
    h('small', null, `Debout à côté, à peu près. Plus c’est haut, plus c’est facile : tu dois réussir 5 ou 6 pompes propres.${accroche === 'barre' ? '' : ' Les anneaux bougent : commence un cran plus haut que sur un support.'}`));
};

/* ---------- Première ouverture ---------- */
const etapesInstall = () => h('ol', { class: 'simple' }, ['Ouvre cette page dans Safari.', 'Touche Partager, le carré avec une flèche vers le haut.', 'Choisis « Sur l’écran d’accueil », puis « Ajouter ».', 'Ouvre l’appli avec sa nouvelle icône.'].map(x => h('li', null, x)));
function depart() {
  const P = app.state.profile, d = app.depart ||= { sans: false, cm: app.state.levels.pompes.cm };
  if (iphone() && !installee() && !d.sans) return h('main', null, h('h1', null, 'Installe d’abord l’appli'), h('p', null, 'Fais-le avant ta première séance : les données de Safari et celles de l’icône peuvent être séparées.'), h('section', { class: 'carte' }, etapesInstall()), btn('Continuer sans installer', () => { d.sans = true; app.render(); }, 'lien'));
  const nom = h('input', { type: 'text', autocomplete: 'given-name', maxlength: 30, oninput: () => { P.prenom = nom.value; } });
  nom.value = P.prenom;
  const choix = (k, l) => h('button', { type: 'button', class: 'btn doux choix', 'aria-pressed': String(P.accroche === k), onclick: () => { P.accroche = k; app.render(); } }, l);
  const commencer = () => {
    P.prenom = P.prenom.trim(); P.pret = true;
    app.state.levels.pompes = { cm: d.cm }; app.state.creation = app.today;
    app.commit(); navigator.storage?.persist?.().catch(() => {}); app.go('');
  };
  return h('main', null, h('h1', null, 'Bienvenue'), h('p', null, 'Deux séances par semaine, à ton rythme. Tu te mesures seulement à toi-même.'),
    h('label', { class: 'champ' }, 'Ton prénom', nom),
    champsCorps(), h('p', { class: 'petit' }, AIDE_CORPS),
    h('div', { class: 'champ' }, 'Tu t’entraînes surtout avec', h('div', { class: 'duo', role: 'group', 'aria-label': 'Tu t’entraînes surtout avec' }, choix('anneaux', 'Les anneaux'), choix('barre', 'La barre'))),
    hauteurPompes(d.cm, P.accroche, v => { d.cm = v; }),
    h('section', { class: 'carte' }, interrupteur('Rubrique bien-être', P.bienetre, v => { P.bienetre = v; }, 'Cycle et conseils. Tu peux la couper quand tu veux.')),
    h('p', { class: 'petit' }, 'Tout reste sur ton téléphone, sans compte. En cas de problème de santé ou de blessure, demande l’avis d’un médecin avant de commencer.'),
    btn('C’est parti', commencer, 'plein gros'));
}

/* ---------- Accueil ---------- */
function accueil() {
  const { state, today } = app, p = app.planned(), but = nextGoal(state), cur = state.current;
  const jours = diffDays(today, p.date), quand = jours === 0 ? 'Aujourd’hui' : jours === 1 ? 'Demain' : majuscule(joli(p.date));
  const faite = state.sessions.some(s => s.date === today), dep = state.sauvegarde || state.creation;
  const proposition = carteProposition(app), defi = prochaines(state)[0] || { nom: 'Tout est débloqué, bravo !' };
  const prochaine = () => h('section', { class: 'carte' }, h('small', null, faite ? 'Séance du jour faite. La prochaine :' : 'Ta prochaine séance'), h('h2', { style: 'font-size:26px' }, quand),
    h('p', null, p.type === 'dimanche' ? 'Séance complète, environ 45 min' : 'Séance courte, environ 35 min'),
    p.reporte && h('p', { class: 'petit' }, 'Reportée, sans rien perdre.'), state.modeSuivant && h('p', { class: 'petit' }, `Version choisie : ${MODES[state.modeSuivant]}.`),
    h('div', { class: 'pile' }, btn('Commencer', () => { app.avant = null; app.go('avant'); }, 'plein gros')), jours > 0 && h('p', { class: 'petit', style: 'text-align:center;margin-top:10px' }, 'Tu peux aussi t’entraîner aujourd’hui.'));
  const reprendre = () => h('section', { class: 'carte' }, h('h2', null, 'Ta séance t’attend'), h('p', null, 'Elle reprend exactement où tu en étais.'), h('div', { class: 'pile' }, btn('Reprendre', () => { unlockSound(); app.go('seance'); }, 'plein gros')));
  return h('main', null,
    h('div', { class: 'entete' }, h('h1', null, state.profile.prenom ? `Bonjour ${state.profile.prenom}` : 'Bonjour'), h('button', { type: 'button', class: 'icone', 'aria-label': 'Réglages', onclick: () => app.go('reglages') }, icon('reglages'))),
    cur ? reprendre() : prochaine(),
    !cur && proposition,
    !cur && !proposition && but && h('section', { class: 'carte' }, h('small', null, 'Ton prochain petit palier'), h('h2', { style: 'margin:2px 0 0' }, majuscule(but.texte)), h('div', { class: 'paliers', role: 'img', 'aria-label': `${but.fait} sur 2` }, [0, 1].map(i => h('i', { class: i < but.fait ? 'fait' : '' }))), h('p', { class: 'petit', style: 'margin-top:8px' }, `${but.fait} séance${but.fait > 1 ? 's' : ''} réussie${but.fait > 1 ? 's' : ''} sur 2, avec toutes les répétitions et jamais « dur ».`)),
    !cur && h('section', { class: 'carte' }, h('small', null, 'Défi du moment'), h('h2', { style: 'margin:2px 0 10px' }, defi.nom), btn('Voir mes compétences', () => app.go('defis'), 'doux')),
    state.sessions.length > 0 && dep && diffDays(dep, today) >= 30 && h('section', { class: 'carte sauge' }, h('strong', null, 'Pense à ta sauvegarde du mois.'), h('p', null, 'L’iPhone peut effacer les données d’une appli web, et supprimer l’icône les efface aussi.'), btn('Sauvegarder maintenant', sauvegarder, 'doux')),
    app.maj && !cur && h('section', { class: 'carte sauge' }, h('strong', null, 'Une mise à jour est prête.'), h('p', null, 'Elle garde toutes tes données.'), btn('Mettre à jour', installerMaj, 'doux')),
    iphone() && !installee() && h('section', { class: 'carte sauge' }, h('strong', null, 'L’appli n’est pas installée.'), h('p', null, 'Les données de Safari et de l’icône peuvent être séparées.'), h('details', null, h('summary', null, 'Comment l’installer'), etapesInstall())));
}

/* ---------- Réglages ---------- */
async function sauvegarder() {
  if (!await shareFile(new File([toBackup(app.state, app.today)], `entrainement-${app.today}.json`, { type: 'application/json' }))) return;
  app.state.sauvegarde = app.today; app.commit(); app.render();
  toast('Range ce fichier dans Fichiers, par exemple sur iCloud.');
}
async function restaurer(f) {
  let s;
  try { s = fromBackup(await f.text()); } catch (e) { return toast(e.message, 5000); }
  const n = s.sessions.length;
  if (!await ask('Restaurer cette sauvegarde ?', [`Elle contient ${n} séance${n > 1 ? 's' : ''}. Elle remplacera ce qui est dans l’appli maintenant.`, 'Les vidéos déjà sur ce téléphone et ta clé ne changent pas.'], [['Restaurer', true, 'plein'], ['Annuler', null]])) return;
  app.state = s; app.commit(); theme(); app.go(''); toast('Tout est restauré.');
}
async function toutEffacer() {
  if (!await ask('Tout effacer ?', ['Tes séances, tes notes, tes vidéos et ta clé seront supprimées de ce téléphone. C’est définitif.', 'Fais une sauvegarde avant si tu hésites.'], [['Tout effacer', true, 'plein'], ['Annuler', null]])) return;
  wipe(); await clearVideos().catch(() => {});
  app.state = defaults(); app.depart = app.assiette = app.avant = null; theme(); app.go('');
}
function reglages() {
  const { state } = app, P = state.profile, maj = () => { app.commit(); app.render(); };
  const fichier = h('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: () => { const f = fichier.files[0]; fichier.value = ''; if (f) restaurer(f); } });
  const cle = h('input', { type: 'password', autocomplete: 'off', placeholder: getKey() ? 'Clé enregistrée' : 'Colle ta clé ici', 'aria-label': 'Clé Gemini' });
  const etatCle = h('p', { class: 'petit', role: 'status' });
  const garder = async e => {
    const v = nettoyerCle(cle.value), bouton = e.currentTarget;
    if (!v) return toast('Colle d’abord ta clé.');
    bouton.disabled = true; etatCle.textContent = 'Vérification de la clé…';
    const err = await verifierCle(v, P.modele).then(() => null, x => x);
    bouton.disabled = false;
    if (err?.code === 'mauvaise') { etatCle.textContent = 'Google refuse cette clé, elle n’est pas enregistrée. Copie-la avec le bouton de Google au lieu de la taper : un « l » et un « I » se ressemblent.'; return; }
    setKey(v); // sans réseau ou service surchargé : on la garde, elle a peut-être raison
    if (cle.isConnected) app.render();
    toast(err ? `Clé enregistrée, mais pas vérifiée. ${expliquer(err)}` : 'Clé vérifiée et enregistrée sur ce téléphone.', 6000);
  };
  const choix = (label, val, opts, f) => { const s = h('select', { onchange: () => f(s.value) }, opts.map(([v, l]) => h('option', { value: v }, l))); s.value = val; return h('label', { class: 'champ' }, label, s); };
  const statut = h('p', { class: 'petit' }, 'Vérification…');
  horsReseau().then(t => { statut.textContent = t; });
  const plier = (titre, ...k) => h('details', null, h('summary', null, titre), ...k);
  return h('main', null, h('h1', null, 'Réglages'),
    h('section', { class: 'carte' }, h('label', { class: 'champ', style: 'margin-top:0' }, 'Prénom', h('input', { type: 'text', maxlength: 30, value: P.prenom, onchange: e => { P.prenom = e.target.value.trim(); app.commit(); } })),
      champsCorps(), h('p', { class: 'petit' }, AIDE_CORPS),
      choix('Tu t’entraînes surtout avec', P.accroche, [['anneaux', 'Les anneaux'], ['barre', 'La barre']], v => { P.accroche = v; maj(); }),
      hauteurPompes(state.levels.pompes.cm, P.accroche, v => { state.levels.pompes = { cm: v }; app.commit(); }),
      choix('Apparence', P.theme, [['auto', 'Comme l’iPhone'], ['clair', 'Clair'], ['sombre', 'Sombre']], v => { P.theme = v; app.commit(); theme(); })),
    h('section', { class: 'carte' }, h('h2', null, 'Mes données'), h('p', { class: 'petit' }, `Dernière sauvegarde : ${state.sauvegarde ? joli(state.sauvegarde, { day: 'numeric', month: 'long' }) : 'jamais'}. Fais-en une par mois : l’iPhone peut effacer les données, et supprimer l’icône les efface aussi. Les vidéos et la clé ne sont pas dedans.`),
      h('div', { class: 'pile' }, btn('Sauvegarder', sauvegarder), btn('Restaurer', () => fichier.click(), 'doux'), fichier)),
    h('section', { class: 'carte' }, h('h2', null, 'Pages'), interrupteur('Bien-être', P.bienetre, v => { P.bienetre = v; maj(); }, 'La couper n’efface pas tes notes'), interrupteur('Repas en photo', P.repas, v => { P.repas = v; maj(); }, 'Une estimation de ce que tu manges')),
    h('section', { class: 'carte' }, h('h2', null, 'Clé Gemini'), h('p', { class: 'petit' }, 'Pour l’assistant et les photos de repas. Elle reste sur ce téléphone, hors de la sauvegarde.'), cle, etatCle,
      h('div', { class: 'pile' }, btn('Enregistrer la clé', garder, 'doux'), getKey() && btn('Effacer la clé', () => { setKey(''); maj(); toast('Clé effacée.'); }, 'lien')),
      plier('Modèle d’IA', h('label', { class: 'champ' }, 'Nom du modèle', h('input', { type: 'text', autocapitalize: 'off', value: P.modele, placeholder: MODELE, onchange: e => { P.modele = e.target.value.trim(); app.commit(); } })), h('p', { class: 'petit' }, 'Laisse vide pour garder celui prévu. Google limite l’offre gratuite en Europe : à revoir avant d’y utiliser l’appli.'))),
    !getKey() && aideCle(app),
    h('section', { class: 'carte' }, h('h2', null, 'Sans réseau'), statut, app.maj && !state.current && btn('Mettre à jour l’appli', installerMaj, 'doux'), plier('Installer sur l’écran d’accueil', etapesInstall()),
      plier('Pendant la séance', h('p', null, 'L’écran reste allumé. Si tu le verrouilles, les chronos restent justes, mais l’iPhone peut couper le son jusqu’à ton retour. En mode silencieux, regarde le grand signal rose.'))),
    h('section', { class: 'carte' }, plier('D’où vient le programme', h('p', null, 'Ces études appuient les principes. Le programme précis n’a pas été testé tel quel, et personne ne peut promettre une date.'), h('ul', { class: 'simple' }, SEANCE.map(k => h('li', null, link(...SRC[k]))))),
      plier('Vie privée', h('p', null, 'Tout reste sur ton téléphone, sauf trois choses, seulement si tu t’en sers : les photos de repas et les messages à l’assistant, envoyés à Google, et les noms de produits cherchés, envoyés à Open Food Facts.')),
      plier('Logiciels utilisés', h('p', null, 'MediaPipe (licence Apache 2.0), police Figtree (licence OFL), table Ciqual 2020 de l’Anses (Licence Ouverte).'))),
    btn('Tout effacer', toutEffacer, 'lien'));
}

const VUES = { '': accueil, depart, avant, seance, bilan, defis, progres, bien: bienetre, repas, assistant, reglages };

/* ---------- Thème, hors réseau, démarrage ---------- */
const sombre = matchMedia('(prefers-color-scheme: dark)');
function theme() {
  const t = app.state.profile.theme, s = t === 'sombre' || (t === 'auto' && sombre.matches);
  document.documentElement.dataset.theme = s ? 'sombre' : 'clair';
  document.querySelector('meta[name=theme-color]').content = s ? '#171315' : '#faf6f1';
}
sombre.addEventListener('change', theme);

async function demander(msg) {
  const reg = await navigator.serviceWorker?.getRegistration();
  if (!reg?.active) return null;
  return new Promise(ok => { const c = new MessageChannel(); c.port1.onmessage = e => ok(e.data); reg.active.postMessage(msg, [c.port2]); });
}
async function horsReseau() {
  const s = await demander('statut');
  if (!s?.base) return 'Pas encore prête sans réseau. Laisse l’appli ouverte un instant avec du réseau.';
  return s.camera ? 'Prête sans réseau, caméra comprise. L’assistant et les photos de repas ont besoin de réseau.' : 'Les séances sont prêtes sans réseau. La caméra finit de se télécharger : garde l’appli ouverte.';
}
// Une nouvelle version attend ici : elle ne remplace l'ancienne que sur demande, et jamais pendant une séance.
async function installerMaj() {
  if (app.state.current) return;
  app.commit();
  if (await demander('installer')) location.reload();
}
async function verifierMaj() {
  const s = await demander('statut');
  if (!s || s.nouvelle === !!app.maj) return;
  app.maj = s.nouvelle;
  if (document.body.dataset.vue === '') app.render();
}
const lireRoute = () => location.hash.replace(/^#\/?/, '');
addEventListener('hashchange', () => { app.route = lireRoute(); app.render(); });
// Au retour dans l'appli, on rafraîchit la date et les chronos, sans déranger une saisie, une fenêtre ou la caméra.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && !document.querySelector('.cam, dialog[open]') && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName)) app.render();
});

theme();
app.route = lireRoute();
if (app.state.current && Date.now() - app.state.current.startedAt < 6 * 3600e3) { history.replaceState(null, '', '#/seance'); app.route = 'seance'; }
app.render();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(() => navigator.serviceWorker.ready)
  .then(async () => { setInterval(verifierMaj, 60e3); await demander('camera'); verifierMaj(); }).catch(() => {});
