import { h, btn, ask, toast, icon, keepAwake, unlockSound, beep } from './ui.js';
import { arbre, prochaines, nombre, debloquer, retirer, TOUTES } from './skills.js';
import { fiche } from './program.js';
import { dessin } from './drawings.js';
import { suivre } from './camera.js';
import { POSE } from './pose-config.js';
import { joli } from './dates.js';

const jour = d => joli(d, { day: 'numeric', month: 'long', year: 'numeric' });
export async function bravo(app, c) {
  beep([523, 659, 784, 1047], 0.16);
  const suite = prochaines(app.state).find(x => arbre(app.state).some(b => b.liste.some(y => y.id === c.id) && b.liste.some(y => y.id === x.id)));
  await ask('Compétence débloquée !', [h('div', { class: 'medaille grande' }, icon('coche', 44)), h('p', { style: 'text-align:center' }, h('strong', null, c.nom)), suite && h('p', { class: 'petit', style: 'text-align:center' }, `La suite s’ouvre : ${suite.nom}.`)].filter(Boolean), [['Continuer', true, 'plein']]);
}
async function relever(app, c) {
  unlockSound(); keepAwake(true);
  const r = await suivre({ ex: c.ex, kind: c.kind, secs: c.kind === 'tenue' ? c.but : c.secs, reps: c.but, defi: c });
  if (!app.state.current) keepAwake(false);
  if (!r) return;
  if (r.ok) { debloquer(app.state, c, app.today, true); app.commit(); app.render(); return bravo(app, c); }
  const v = await ask('Pas encore validée', [r.raison, 'La caméra peut se tromper. Si tu es sûre de toi, tu peux la noter toi-même.'], [['Réessayer', 'encore', 'plein'], ['Je l’ai vraiment réussie', 'main'], ['Plus tard', null, 'lien']]);
  if (v === 'encore') return relever(app, c);
  if (v === 'main') noter(app, c);
}
function noter(app, c) { debloquer(app.state, c, app.today, false); app.commit(); app.render(); return bravo(app, c); }
async function ouvrir(app, c) {
  if (app.state.current) return toast('Termine d’abord ta séance en cours.');
  const f = fiche(c.ex, app.state.profile.accroche, c.cm), v = await ask(c.nom, [h('div', { svg: dessin(f.dessin, app.state.profile.accroche) }), h('p', null, f.consigne), h('p', null, h('strong', null, 'Erreur fréquente : '), f.erreur), c.aide && h('p', null, c.aide), h('p', { class: 'petit' }, `Téléphone : ${POSE[c.ex].place} Échauffe-toi avant, et arrête si tu as mal.`)].filter(Boolean),
    [['Valider avec la caméra', 'camera', 'plein'], ['Je l’ai déjà réussie', 'main'], ['Fermer', null, 'lien']]);
  if (v === 'camera') relever(app, c);
  if (v === 'main') noter(app, c);
}
async function revoir(app, c) {
  const f = c.faite, v = await ask(c.nom, f.implicite ? 'Validée grâce à une compétence plus difficile.' : `${f.camera ? 'Validée par la caméra' : 'Notée par toi'} le ${jour(f.date)}.`,
    [['Fermer', null, 'plein'], ...(f.camera ? [] : [['Valider avec la caméra', 'camera']]), ...(app.state.competences[c.id] ? [['Retirer', 'retirer', 'lien']] : [])]);
  if (v === 'camera') relever(app, c);
  if (v === 'retirer') { retirer(app.state, c); app.commit(); app.render(); }
}

export function defis(app) {
  const n = nombre(app.state);
  return h('main', null, h('h1', null, 'Tes compétences'),
    h('section', { class: 'carte' }, h('strong', null, `${n} débloquée${n > 1 ? 's' : ''} sur ${TOUTES.length}`), h('div', { class: 'jauge', role: 'img', 'aria-label': `${n} sur ${TOUTES.length}` }, h('i', { style: `width:${100 * n / TOUTES.length}%` })),
      h('p', { class: 'petit', style: 'margin-top:10px' }, 'La caméra regarde ton mouvement et valide la compétence s’il est bien fait. La suivante s’ouvre alors. À faire à ton rythme, en dehors ou pendant ta séance.')),
    arbre(app.state).map(b => h('section', { class: 'carte' }, h('h2', null, b.nom), h('ol', { class: 'arbre' }, b.liste.map(c => {
      const etat = c.faite ? 'fait' : c.ouverte ? 'ouvert' : 'ferme';
      const texte = [h('strong', null, c.nom), h('small', null, c.faite ? (c.faite.implicite ? 'Validée' : c.faite.camera ? 'Validée par la caméra' : 'Notée par toi') : c.ouverte ? 'À toi de jouer' : 'Se débloque après la précédente')];
      return h('li', { class: etat }, h('button', { type: 'button', disabled: etat === 'ferme', onclick: () => (c.faite ? revoir(app, c) : ouvrir(app, c)) }, h('span', { class: 'medaille' }, icon(c.faite ? 'coche' : c.ouverte ? 'camera' : 'cadenas')), h('span', null, texte)));
    })))),
    h('p', { class: 'petit' }, 'Validation en test : la caméra peut se tromper. L’image reste sur ton téléphone.'));
}
