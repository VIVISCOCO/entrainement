import { h, btn, ask, toast, link, interrupteur } from './ui.js';
import { generate, expliquer } from './ai.js';
import { getKey } from './store.js';
import { SYSTEME, SCHEMA, contexte, contexteCorps, valider, decouper, alerte, ALERTES } from './coach.js';
import { decide } from './program.js';
import { MODES } from './session-view.js';

const nomSeance = m => (m === 'repos' ? 'repos' : `séance ${MODES[m]}`);
export const aideCle = app => h('section', { class: 'carte' }, h('h2', null, 'Ajouter ta clé gratuite'),
  h('ol', { class: 'simple' }, h('li', null, 'Ouvre ', link('Google AI Studio', 'https://aistudio.google.com/apikey'), ' et connecte-toi.'), h('li', null, 'Crée une clé, sans activer la facturation.'), h('li', null, 'Copie-la, puis colle-la dans les réglages de l’appli.')),
  h('p', { class: 'petit' }, 'L’abonnement Gemini ne remplace pas cette clé. Google réserve ce service aux adultes. La clé reste sur ton téléphone.'),
  app.route !== 'reglages' && btn('Ouvrir les réglages', () => app.go('reglages')));

export function assistant(app) {
  const { state } = app, chat = state.chat;
  if (!getKey()) return h('main', null, h('h1', null, 'Assistant'), h('p', null, 'Il répond à tes questions sur les exercices, la récupération et tes progrès. Il lui faut une clé Gemini, gratuite.'), aideCle(app));

  const bas = () => requestAnimationFrame(() => scrollTo(0, document.body.scrollHeight));
  const bulle = m => h('div', { class: 'bulle' + (m.role === 'user' ? ' moi' : '') }, m.role === 'user' ? m.text : decouper(m.text).map(x => (x.u ? [link(x.t, x.u), x.reste] : x.t)));
  const repondre = (m, ok) => {
    const p = valider(state, m.prop); // revérifié au moment du toucher
    if (ok && p?.type === 'durcir') { decide(state, p.ex, true, app.today); toast('C’est noté pour la prochaine séance.'); }
    else if (ok && p?.type === 'seance') { state.modeSuivant = p.seance; toast(`Noté pour la prochaine fois : ${nomSeance(p.seance)}. Tu pourras changer.`); }
    else if (ok) toast('Ce changement ne suit plus les règles de progression.');
    m.prop = null; app.commit(); app.render();
  };
  const offre = m => m.prop && h('div', { class: 'carte', style: 'margin:0' }, h('p', null, m.prop.texte || `Pour la prochaine fois : ${nomSeance(m.prop.seance)}.`), h('div', { class: 'duo' }, btn('Non merci', () => repondre(m, false), 'doux'), btn('J’accepte', () => repondre(m, true))));

  const saisie = h('textarea', { rows: 1, maxlength: 1500, placeholder: 'Ta question', 'aria-label': 'Ta question', oninput: () => { app.brouillon = saisie.value; } });
  saisie.value = app.brouillon || '';
  const envoyer = async (texte = saisie.value) => {
    texte = texte.trim();
    if (!texte || app.reflechit) return;
    const al = alerte(texte);
    if (al === 'detresse') { // réponse immédiate, sur le téléphone : ce message n'est jamais envoyé
      chat.push({ role: 'user', text: texte, local: true }, { role: 'model', text: ALERTES.detresse, local: true });
      app.brouillon = ''; app.commit(); app.render(); return bas();
    }
    if (!state.vu.chat) {
      if (!await ask('Avant ton premier message', ['Ce que tu écris est envoyé à Google, qui fournit l’IA. Avec l’offre gratuite, Google peut s’en servir pour améliorer ses produits, et des personnes peuvent le lire.', 'N’écris rien de très personnel.'], [['J’ai compris', true, 'plein'], ['Annuler', null]])) return;
      state.vu.chat = true;
    }
    chat.push({ role: 'user', text: texte });
    if (al) chat.push({ role: 'model', text: ALERTES[al], local: true });
    app.brouillon = ''; app.reflechit = true; app.commit(); app.render(); bas();
    const dire = m => { if (state.chat === chat && app.state === state) chat.push({ role: 'model', ...m }); };
    try {
      const messages = chat.filter(m => !m.local).slice(-12).map(({ role, text }) => ({ role, text }));
      while (messages[0]?.role === 'model') messages.shift();
      const system = SYSTEME + (state.profile.partage ? `\n\nCONTEXTE, partagé avec son accord :\n${contexte(state)}` : '\n\nElle ne partage pas ses séances : ne prétends pas les connaître.')
        + (state.profile.partageCorps ? `\n\n${contexteCorps(state.profile)}` : '');
      const r = await generate({ system, messages, schema: SCHEMA, modele: state.profile.modele });
      if (!r?.reponse) throw { code: 'vide' };
      const p = valider(state, r.proposition);
      const prop = p?.type === 'durcir' ? { type: 'durcir', exercice: p.ex, texte: p.texte } : p?.type === 'seance' ? p : null;
      dire({ text: String(r.reponse).slice(0, 4000), prop });
      if (p?.type === 'refus') dire({ local: true, text: 'L’appli garde ton programme tel quel : ce changement ne suit pas encore les règles de progression.' });
      if (chat.length > 200) chat.splice(0, chat.length - 200);
    } catch (e) { dire({ local: true, text: expliquer(e) }); }
    app.reflechit = false; app.commit();
    if (app.route === 'assistant') { app.render(); bas(); }
  };
  const effacer = async () => { if (await ask('Effacer la discussion ?', 'Elle disparaîtra de ton téléphone.', [['Effacer', true, 'plein'], ['Garder', null]])) { state.chat = []; app.commit(); app.render(); } };

  return h('main', null, h('h1', null, 'Assistant'),
    !chat.length && h('section', null, h('p', null, 'Pose ta question, au clavier ou avec la dictée. Il peut se tromper, et ne remplace pas un médecin.'),
      h('div', { class: 'pile', style: 'margin-bottom:16px' }, ['Comment bien freiner une descente de traction ?', 'Je suis fatiguée, quelle séance choisir ?', 'Résume mes progrès'].map(x => btn(x, () => envoyer(x), 'doux')))),
    h('div', { class: 'fil', 'aria-live': 'polite' }, chat.map(m => [bulle(m), offre(m)]), app.reflechit && h('div', { class: 'bulle' }, 'Je réfléchis…')),
    h('form', { class: 'saisie', onsubmit: e => { e.preventDefault(); envoyer(); } }, saisie, h('button', { class: 'btn plein', disabled: !!app.reflechit }, 'Envoyer')),
    h('section', { class: 'carte', style: 'margin-top:14px' }, interrupteur('Partager mes séances et mes objectifs', state.profile.partage, v => { state.profile.partage = v; app.commit(); }, 'Jamais tes règles, tes douleurs, tes mots libres ni tes vidéos'),
      interrupteur('Partager ma taille, mon poids et mon âge', state.profile.partageCorps, v => { state.profile.partageCorps = v; app.commit(); }, 'Pour des réponses plus adaptées. Envoyés à Google avec tes messages'), chat.length > 0 && btn('Effacer la discussion', effacer, 'lien')));
}
