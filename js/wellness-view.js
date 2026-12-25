import { h, btn, link, puces, toast, ask, interrupteur } from './ui.js';
import { moment, tendances, MOMENTS } from './cycle.js';
import { choisir, texteConseil, QUOI, SYMPTOMES, EVITE, CONSEILS } from './conseils.js';
import { SRC } from './sources.js';
import { court } from './dates.js';

const bascule = (a, x) => { const i = a.indexOf(x); i < 0 ? a.push(x) : a.splice(i, 1); };
const SANS = {
  vide: 'Note le premier jour de tes règles pour voir où tu en es, environ.',
  coupe: 'Pas de phase affichée, comme tu l’as choisi. Les conseils suivent ce que tu ressens.',
  irregulier: 'Tes cycles varient beaucoup ou sortent des durées habituelles : pas de phase affichée, seulement des conseils selon ce que tu ressens. Si c’est nouveau, parles-en à un médecin.',
  ancien: 'Tes dernières règles notées datent un peu : pas de phase affichée.',
};

export function bienetre(app) {
  const { state, today } = app, c = state.cycle, P = state.profile;
  const maj = () => { app.commit(); app.render(); };
  if (c.jour !== today) { c.jour = today; c.symptomes = []; } // les symptômes sont ceux du jour
  const m = moment(c.debuts, today, P.sansPhase), liste = choisir({ phase: m.phase, symptomes: c.symptomes, aides: state.aides });
  const favoris = CONSEILS.filter(x => state.aides.includes(x.id) && !liste.includes(x)), t = tendances(state);
  const date = h('input', { type: 'date', max: today, value: today, 'aria-label': 'Premier jour des règles' });
  const noter = () => {
    if (!date.value || date.value > today) return toast('Choisis une date déjà passée.');
    if (!c.debuts.includes(date.value)) c.debuts.push(date.value);
    c.debuts.sort(); maj();
  };
  const effacer = async () => {
    if (await ask('Effacer ces notes ?', 'Les dates, les symptômes et les conseils marqués seront effacés.', [['Effacer', true, 'plein'], ['Garder', null]])) { state.cycle = { debuts: [], symptomes: [] }; state.aides = []; maj(); }
  };
  const conseil = x => {
    const on = state.aides.includes(x.id);
    return h('article', { class: 'conseil' }, h('small', null, x.cat), h('p', null, texteConseil(x, P.evite)),
      h('div', { class: 'bas' }, h('span', null, `Preuve : ${x.preuve}, ${x.dit}`), link('Source', SRC[x.src][1])),
      h('div', { class: 'bas' }, h('button', { type: 'button', 'aria-pressed': String(on), onclick: () => { bascule(state.aides, x.id); maj(); } }, on ? 'Ce conseil m’aide : noté' : 'Ce conseil m’aide')));
  };
  return h('main', null, h('h1', null, 'Bien-être'),
    h('section', { class: 'carte' }, h('h2', null, 'Aujourd’hui, tu ressens'), puces(SYMPTOMES, s => c.symptomes.includes(s), s => { bascule(c.symptomes, s); maj(); }), h('p', { class: 'petit' }, 'Ton ressenti passe toujours avant le calendrier.')),
    h('section', { class: 'carte sauge' }, m.phase
      ? [h('h2', null, `Environ jour ${m.jour}, ${MOMENTS[m.phase]}`), h('p', null, QUOI[m.phase]), h('p', { class: 'petit' }, 'C’est une estimation. Elle ne change jamais ta séance, et ne sert ni à prévoir l’ovulation ou la fertilité, ni de contraception.')]
      : h('p', null, SANS[m.raison])),
    h('section', { class: 'carte' }, liste.length ? [h('h2', null, 'Pour toi, maintenant'), liste.map(conseil)] : h('div', { class: 'vide' }, 'Touche ce que tu ressens pour voir des conseils.')),
    favoris.length > 0 && h('section', { class: 'carte' }, h('h2', null, 'Ce qui t’aide d’habitude'), favoris.map(conseil)),
    !P.sansPhase && h('section', { class: 'carte' }, h('h2', null, 'Premier jour de tes règles'), date, h('div', { class: 'pile' }, btn('Noter ce jour', noter, 'doux')),
      c.debuts.length > 0 && h('details', null, h('summary', null, `Dates notées (${c.debuts.length})`), [...c.debuts].reverse().map(d => h('div', { class: 'entete' }, h('span', { style: 'padding-top:10px' }, court(d)), h('button', { type: 'button', class: 'mini', onclick: () => { c.debuts = c.debuts.filter(x => x !== d); maj(); } }, 'Retirer'))))),
    t && h('section', { class: 'carte' }, h('h2', null, 'Tes propres tendances'), h('ul', { class: 'simple' }, Object.entries(t).map(([k, v]) => h('li', null, `Environ ${MOMENTS[k]} : en forme ${v.forme} fois sur ${v.n}`))), h('p', { class: 'petit' }, 'Il y a peu de séances, donc prends-le comme un simple repère.')),
    h('section', { class: 'carte' }, h('h2', null, 'Mes préférences'), h('h3', null, 'Je ne mange pas'), puces(EVITE, e => P.evite.includes(e), e => { bascule(P.evite, e); maj(); }),
      interrupteur('Ne pas afficher de phase', P.sansPhase, v => { P.sansPhase = v; maj(); }, 'Avec une contraception hormonale ou un cycle irrégulier')),
    h('section', { class: 'carte' }, h('h2', null, 'Quand consulter'),
      h('ul', { class: 'simple' }, ['Des règles qui deviennent plus douloureuses, plus abondantes ou irrégulières.', 'Une douleur qui empêche les activités habituelles, ou des saignements entre les règles.', 'Une humeur ou des symptômes avant les règles qui gênent la vie de tous les jours.', 'Une fatigue qui dure.'].map(x => h('li', null, x))),
      h('p', { style: 'margin-top:10px' }, h('strong', null, 'Consulte rapidement'), ' si la douleur est très forte ou pire que d’habitude, et que les antidouleurs ne suffisent pas.'),
      h('p', { class: 'petit' }, 'L’appli ne pose pas de diagnostic et ne conseille aucun complément. Pour le fer surtout, demande à un médecin ou un pharmacien. ', link('NHS, règles', SRC.nhsRegles[1]), ' · ', link('NHS, syndrome prémenstruel', SRC.nhsSpm[1]))),
    h('section', { class: 'carte' }, h('details', null, h('summary', null, 'Cycle et entraînement : ce qu’on sait'), h('p', null, 'En moyenne, la force baisse à peine au début des règles, et cela varie beaucoup d’une femme à l’autre. C’est pour ça que l’appli te demande comment tu te sens.'), h('p', null, link(...SRC.cyclePerf), ' · ', link(...SRC.cycleMuscu), ' · ', link(...SRC.exoRegles)))),
    (c.debuts.length > 0 || state.aides.length > 0) && btn('Effacer mes notes de cycle', effacer, 'lien'),
    h('p', { class: 'petit', style: 'text-align:center' }, 'Ces notes restent sur ton téléphone.'));
}
