import { h, btn, link, ask, toast, shareFile, puces } from './ui.js';
import { EX, SUIVIS, milestones, muscleLoad, bests, repere } from './program.js';
import { court, joli } from './dates.js';
import { carteCorps, NOMS } from './drawings.js';
import { listVideos, saveVideo, deleteVideo, videoId } from './store.js';
import { filmer } from './camera.js';
import { MODES } from './session-view.js';
import { kiloPompe } from './corps.js';
import { TOUTES } from './skills.js';
import { SRC } from './sources.js';

const points = (sessions, ex, val) => sessions.map(s => {
  const x = s.sets.filter(y => y.ex === ex && y.val > 0 && !y.facile);
  return x.length ? { date: s.date, y: val(x) } : null;
}).filter(Boolean);
const max = (x, k) => Math.max(...x.map(y => y[k]));

function courbe(pts, { unite, nom, inverse = false, dire = v => `${v} ${unite}` }) {
  if (!pts.length) return h('div', { class: 'vide' }, 'La courbe commence après ta première séance.');
  const W = 320, H = 130, g = 34, d = 14, t = 20, b = 24;
  const ys = pts.map(p => p.y);
  let lo = Math.min(...ys), hi = Math.max(...ys);
  if (lo === hi) { lo = Math.max(0, lo - 1); hi += 1; }
  const x = i => (pts.length === 1 ? (g + W - d) / 2 : g + i * (W - g - d) / (pts.length - 1));
  const y = v => { const k = (v - lo) / (hi - lo); return t + (inverse ? k : 1 - k) * (H - t - b); };
  const P = pts.map((p, i) => [x(i).toFixed(1), y(p.y).toFixed(1)]);
  let l = `M${P[0]}`; // courbe douce, sans dépasser les vraies valeurs
  for (let i = 1; i < P.length; i++) { const m = ((+P[i - 1][0] + +P[i][0]) / 2).toFixed(1); l += `C${m},${P[i - 1][1]} ${m},${P[i][1]} ${P[i]}`; }
  const der = pts.at(-1), [dx, dy] = P.at(-1), r = pts.length > 12 ? 3 : 4.5, axe = inverse ? [lo, hi] : [hi, lo];
  const svg = `<svg class="courbe" viewBox="0 0 ${W} ${H}" role="img" aria-label="${nom} : ${pts.length} mesure${pts.length > 1 ? 's' : ''}, dernière ${dire(der.y)}">
<path class="axe" d="M${g} ${t}H${W - d}M${g} ${H - b}H${W - d}"/><text x="${g - 8}" y="${t + 4}" text-anchor="end">${unite ? axe[0] : ''}</text><text x="${g - 8}" y="${H - b + 4}" text-anchor="end">${unite ? axe[1] : ''}</text>
${pts.length > 1 ? `<path class="ligne" d="${l}"/>` : ''}${P.map((p, i) => `<circle cx="${p[0]}" cy="${p[1]}" r="${i === P.length - 1 ? 5.5 : r}"/>`).join('')}
<text class="fort" x="${unite ? Math.min(+dx, W - 26) : Math.max(+dx, 170)}" y="${+dy < 34 ? +dy + 21 : +dy - 11}" text-anchor="${unite ? 'middle' : 'end'}">${dire(der.y)}</text>
<text x="${g}" y="${H - 6}">${pts.length > 1 ? court(pts[0].date) : ''}</text><text x="${W - d}" y="${H - 6}" text-anchor="end">${court(der.date)}</text></svg>`;
  return h('div', null, h('div', { svg }), pts.length > 1 && h('details', null, h('summary', null, 'Voir les chiffres'), h('ul', { class: 'simple' }, [...pts].reverse().map(p => h('li', null, `${court(p.date)} : ${dire(p.y)}`)))));
}

export function progres(app) {
  const { state, today } = app, S = state.sessions, load = muscleLoad(S, today), tops = bests(S);
  const maj = () => { app.commit(); app.render(); };
  const etape = async e => {
    if (e.date) {
      if (await ask(e.nom, 'Retirer cette étape de ta frise ?', [['Retirer', true, 'plein'], ['Garder', null]])) { delete state.milestones[e.id]; const c = TOUTES.find(x => x.etape === e.id); if (c) delete state.competences[c.id]; maj(); }
    } else if (await ask(e.nom, 'Tu l’as réussi aujourd’hui ?', [['Oui, je l’ai fait', true, 'plein'], ['Pas encore', null]])) { state.milestones[e.id] = today; maj(); toast('Étape ajoutée à ta frise. Bravo !'); }
  };
  const tests = S.filter(s => s.test), pompes = points(S, 'pompes', x => max(x, 'val')), { cm } = state.levels.pompes, kilos = cm > 0 && kiloPompe(state.profile.poids, cm);
  const carte = (titre, aide, ...k) => h('section', { class: 'carte' }, h('h2', null, titre), aide && h('p', { class: 'petit' }, aide), ...k);
  return h('main', null, h('h1', null, 'Tes progrès'),
    h('p', { class: 'petit' }, S.length ? `${S.length} séance${S.length > 1 ? 's' : ''} depuis le ${joli(S[0].date, { day: 'numeric', month: 'long' })}, adaptées comprises.` : 'Tout s’affichera ici après ta première séance.'),
    carte('Descente de traction', 'Durée de chaque descente.', courbe(points(S, 'descente', x => max(x, 'secs')), { unite: 's', nom: 'Durée de la descente' })),
    carte('Pompes', 'Meilleure série de la séance.', courbe(pompes, { unite: 'rép.', nom: 'Répétitions de pompes' }),
      pompes.length > 0 && [h('p', { class: 'petit', style: 'margin-top:12px' }, 'Hauteur de tes mains. La courbe monte quand tu descends d’un cran.'), courbe(points(S, 'pompes', x => Math.min(...x.map(y => y.cm))), { nom: 'Hauteur des mains', inverse: true, dire: repere })],
      kilos && h('p', { class: 'petit', style: 'margin-top:12px' }, `Mains ${repere(cm)}, tu pousses environ ${kilos} kg à chaque pompe. Mains au sol, ce sera environ ${kiloPompe(state.profile.poids, 0)} kg. `, link('Source', SRC.surelevees[1]))),
    carte('Handstand', 'Meilleure tenue de la séance.', courbe(points(S, 'handstand', x => max(x, 'val')), { unite: 's', nom: 'Secondes de handstand' })),
    tops.length > 0 && carte('Tes meilleures marques', null, h('ul', { class: 'simple' }, tops.map(t => h('li', null, t)))),
    carte('Les grandes étapes', null, h('ol', { class: 'frise' }, milestones(state).map(e => h('li', { class: e.date ? 'fait' : '' }, h('strong', null, e.nom), h('small', null, e.date ? joli(e.date, { day: 'numeric', month: 'long', year: 'numeric' }) : 'à venir'), !e.auto && h('button', { type: 'button', onclick: () => etape(e) }, e.date ? 'Modifier' : 'Je l’ai fait')))),
      tests.length > 0 && h('details', null, h('summary', null, `Tes tests (${tests.length})`), h('ul', { class: 'simple' }, [...tests].reverse().map(s => h('li', null, `${court(s.date)} : traction ${s.test.traction || 'pas encore'}, pompe ${s.test.pompe || 'pas encore'}`))))),
    carte('Muscles travaillés', 'Ces 7 derniers jours. Plus c’est rose, plus ils ont travaillé.', h('div', { svg: carteCorps(load) }), h('p', { class: 'petit', style: 'text-align:center' }, Object.entries(load).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([m]) => NOMS[m]).join(', ') || 'Rien pour l’instant')),
    videos(app),
    S.length > 0 && h('section', { class: 'carte' }, h('details', null, h('summary', null, 'Toutes tes séances'), h('ul', { class: 'simple' }, [...S].reverse().map(s => h('li', null, `${joli(s.date, { weekday: 'short', day: 'numeric', month: 'short' })}, ${MODES[s.mode]}${s.records?.length ? `, ${s.records.length} record${s.records.length > 1 ? 's' : ''}` : ''}`, s.note && h('small', null, s.note)))))));
}

function videos(app) {
  const zone = h('div');
  app.videoEx ||= 'handstand';
  const garder = async () => {
    const id = videoId(app.videoEx, app.today), tous = await listVideos().catch(() => []);
    if (tous.some(v => v.id === id) && !await ask('Une vidéo par mois', 'Tu as déjà une vidéo de cet exercice ce mois-ci. La remplacer ?', [['La remplacer', true, 'plein'], ['Garder l’ancienne', null]])) return;
    const blob = await filmer(app.videoEx);
    if (!blob) return;
    try { await saveVideo(app.videoEx, app.today, blob); toast('Vidéo gardée sur ton téléphone.'); dessine(); }
    catch (e) { toast(e.message === 'place' || e.name === 'QuotaExceededError' ? 'Il n’y a plus assez de place. Enregistre d’anciennes vidéos dans Photos, puis supprime-les ici.' : 'La vidéo n’a pas pu être gardée.', 6000); }
  };
  const figure = (x, titre) => {
    const url = URL.createObjectURL(new Blob([x.data], { type: x.type }));
    app.urls.push(url);
    const v = h('video', { src: url, playsinline: '', controls: true, loop: true, preload: 'metadata', 'aria-label': `${titre}, ${court(x.date)}` });
    v.muted = true;
    const enregistrer = () => shareFile(new File([x.data], `${x.ex}-${x.date}.${x.type.includes('webm') ? 'webm' : x.type.includes('quicktime') ? 'mov' : 'mp4'}`, { type: x.type }));
    const supprimer = async () => { if (await ask('Supprimer cette vidéo ?', 'Elle disparaîtra de l’appli pour toujours.', [['Supprimer', true, 'plein'], ['Garder', null]])) { await deleteVideo(x.id); dessine(); } };
    return h('figure', null, v, h('figcaption', null, `${titre}, ${court(x.date)}`), h('button', { type: 'button', class: 'mini', onclick: enregistrer }, 'Enregistrer'), ' ', h('button', { type: 'button', class: 'mini', onclick: supprimer }, 'Supprimer'));
  };
  const dessine = async () => {
    let tous;
    try { tous = await listVideos(); } catch { return zone.replaceChildren(h('div', { class: 'vide' }, 'Les vidéos ne sont pas disponibles ici.')); }
    (app.urls || []).forEach(u => URL.revokeObjectURL(u)); app.urls = [];
    const v = tous.filter(x => x.ex === app.videoEx).sort((a, b) => a.date.localeCompare(b.date));
    zone.replaceChildren(v.length ? h('div', { class: 'videos' }, figure(v[0], 'La première'), v.length > 1 ? figure(v.at(-1), 'La dernière') : h('div', { class: 'vide' }, 'La prochaine se placera ici, le mois prochain.')) : h('div', { class: 'vide' }, 'Pas encore de vidéo pour cet exercice.'));
    if (v.length > 1) zone.append(btn('Lancer les deux', () => zone.querySelectorAll('video').forEach(x => { x.currentTime = 0; x.play(); }), 'doux'));
    const est = await navigator.storage?.estimate?.();
    if (est?.quota && est.usage / est.quota > 0.8) zone.append(h('p', { class: 'petit' }, 'La place commence à manquer sur le téléphone.'));
  };
  dessine();
  return h('section', { class: 'carte' }, h('h2', null, 'Avant et après, en vidéo'), h('p', { class: 'petit' }, 'Une courte vidéo par mois et par exercice. La sauvegarde ne contient pas les vidéos : touche « Enregistrer » pour les mettre dans Photos.'),
    puces(SUIVIS.map(e => [e, EX[e].nom]), e => e === app.videoEx, e => { app.videoEx = e; app.render(); }), zone, h('div', { class: 'pile' }, btn('Filmer', garder)));
}
