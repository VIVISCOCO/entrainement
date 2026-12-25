import { h, btn, ask, stepper, beep, signal, keepAwake, unlockSound, toast, puces } from './ui.js';
import { fiche, SUIVIS, context, buildSteps, estimateMinutes, needsRest, proposal, decide } from './program.js';
import { addDays } from './dates.js';
import * as E from './engine.js';
import { phaseAt, secondsLeft, mmss } from './timer.js';
import { dessin } from './drawings.js';
import { suivre, filmer } from './camera.js';
import { saveVideo, listVideos } from './store.js';
import { kiloPompe } from './corps.js';
import { prouvee, debloquer } from './skills.js';

export const MODES = { normale: 'normale', allegee: 'allégée', douce: 'douce', repos: 'repos' };
const exo = (app, s) => fiche(s.ex, app.state.profile.accroche, s.cm);
const objectif = s => ({
  temps: () => mmss(s.secs) + (s.secs < 60 ? ' s' : ' min'), tenue: () => `${s.secs} secondes`, lent: () => `${s.reps} × ${s.secs} secondes`,
  test: () => 'un essai', reps: () => `${s.repsMax ? `${s.reps} à ${s.repsMax}` : s.reps} répétitions`,
})[s.kind]();

/* ---------- Avant la séance ---------- */
export function avant(app) {
  const { state, today } = app;
  const p = app.avant ||= { type: app.planned().type, feel: null, period: false, noCore: false, mode: state.modeSuivant || 'normale' };
  const maj = o => { Object.assign(p, o); app.render(); };
  const choix = (label, aide, on, f) => h('button', { type: 'button', class: 'btn doux choix', 'aria-pressed': String(on), onclick: f }, label, aide && h('small', null, aide));
  const c = context(state, today, p.type);
  const minutes = (mode, type = p.type) => {
    const x = context(state, today, type);
    return estimateMinutes(buildSteps({ type, mode, levels: state.levels, adapt: x.adapt, deload: x.deload, noCore: p.noCore, test: x.testDue && mode === 'normale' && p.feel === 'forme' }));
  };
  const quitter = msg => { state.modeSuivant = null; app.avant = null; app.commit(); app.go(''); toast(msg); };
  const go = () => {
    unlockSound();
    state.current = E.createSession(state, { ...p, date: today }, Date.now());
    state.modeSuivant = null; app.avant = null; app.commit(); app.go('seance');
  };
  const repos = () => {
    state.sessions.push({ id: String(Date.now()), date: today, type: p.type, mode: 'repos', feel: p.feel, period: p.period, adapt: false, deload: false, levels: structuredClone(state.levels), plan: {}, sets: [], test: null, pain: [], records: [], note: '' });
    state.report = null;
    quitter('Repos noté. Il compte comme fait.');
  };
  const demain = () => { state.report = { date: addDays(today, 1), type: p.type }; quitter('Séance reportée à demain.'); };
  const bouge = p.mode === 'normale' || p.mode === 'allegee';
  return h('main', null,
    app.retour(''), h('h1', null, 'Comment tu te sens ?'),
    h('div', { class: 'trio', role: 'group', 'aria-label': 'Ressenti' }, [['forme', 'En forme'], ['moyen', 'Moyen'], ['difficile', 'Difficile']]
      .map(([k, l]) => choix(l, null, p.feel === k, () => maj({ feel: k, mode: k === 'forme' ? state.modeSuivant || 'normale' : p.mode })))),
    puces([...(state.profile.bienetre ? [['period', "J'ai mes règles"]] : []), ['noCore', "J'ai mal au ventre"]], k => p[k], k => maj({ [k]: !p[k] })),
    p.noCore && h('p', { class: 'petit' }, 'Le gainage et le handstand sont retirés de cette séance.'),
    needsRest(state, today) && h('section', { class: 'carte sauge' }, h('strong', null, 'Un jour de repos te ferait du bien.'), h('p', null, 'Ta dernière séance est toute récente. Attendre demain aide à récupérer, mais tu choisis.')),
    p.feel && (p.feel !== 'forme' || state.modeSuivant) && h('section', { class: 'pile' }, h('h2', null, 'Qu’est-ce qui t’irait ?'),
      choix('Séance normale', `Environ ${minutes('normale')} min`, p.mode === 'normale', () => maj({ mode: 'normale' })),
      choix('Séance allégée', `Moitié moins de tours, versions faciles. Environ ${minutes('allegee')} min`, p.mode === 'allegee', () => maj({ mode: 'allegee' })),
      choix('Séance douce', `Mobilité, étirements, respiration. Environ ${minutes('douce')} min`, p.mode === 'douce', () => maj({ mode: 'douce' })),
      choix('Repos', 'Compte comme fait, sans rien perdre', p.mode === 'repos', () => maj({ mode: 'repos' })),
      choix('Demain', 'La séance t’attend', p.mode === 'demain', () => maj({ mode: 'demain' }))),
    p.feel && bouge && h('div', null,
      h('h2', { style: 'margin-top:20px' }, 'Version'),
      h('div', { class: 'duo' },
        choix('Complète', `${minutes(p.mode, 'dimanche')} min`, p.type === 'dimanche', () => maj({ type: 'dimanche' })),
        choix('Courte', `${minutes(p.mode, 'mercredi')} min`, p.type === 'mercredi', () => maj({ type: 'mercredi' }))),
      c.deload && p.mode === 'normale' && h('p', { class: 'petit', style: 'margin-top:10px' }, 'Semaine allégée après ton test : moitié moins de tours.'),
      c.testDue && h('p', { class: 'petit', style: 'margin-top:10px' }, p.feel === 'forme' && p.mode === 'normale' ? 'Aujourd’hui, après l’échauffement : une traction et une pompe, pour voir où tu en es.' : 'Le test attendra un dimanche où tu te sens bien.'),
      h('section', { class: 'carte', style: 'margin-top:16px' }, h('h2', null, 'Avant de commencer, vérifie'), h('ul', { class: 'simple' },
        h('li', null, 'L’accroche des anneaux ou de la barre : tire fort dessus. Les deux anneaux sont à la même hauteur.'),
        h('li', null, 'Le support : il ne glisse pas et ne bascule pas.'),
        h('li', null, 'L’espace libre autour du mur, pour redescendre du handstand.')))),
    p.feel && h('div', { class: 'pile' }, p.mode === 'repos' ? btn('Noter ce repos', repos, 'plein gros') : p.mode === 'demain' ? btn('Reporter à demain', demain, 'plein gros') : btn(p.mode === 'douce' ? 'Commencer en douceur' : "C'est vérifié, on y va", go, 'plein gros')));
}

/* ---------- Pendant la séance ---------- */
export function seance(app) {
  const { state } = app, cur = state.current;
  if (!cur) { queueMicrotask(() => app.go('')); return h('main'); }
  keepAwake(true);
  const maj = () => { app.commit(); app.render(); };
  const fin = () => { E.finish(state, cur, '', Date.now()); keepAwake(false); app.commit(); app.go('bilan'); };
  const change = sig => {
    if (sig === 'serie') beep([660, 520]);
    if (cur.phase === 'fin') return fin();
    if (sig === 'repos') { beep([660, 880, 990], 0.2); signal('C’est reparti !'); }
    maj();
  };
  // Si l'heure a avancé pendant que l'appli était fermée, on rattrape avant d'afficher.
  const retard = cur.phase === 'fin' ? 'fin' : E.tick(cur, Date.now());
  if (retard) { queueMicrotask(() => change(retard)); return h('main'); }
  const s = E.step(cur);

  const mal = async () => {
    const deja = state.sessions.some(x => x.pain?.includes(s.ex)), nom = exo(app, s).nom.toLowerCase();
    const ok = await ask('Tu as mal ?', [`On saute « ${nom} » pour aujourd’hui. Ne force jamais sur une douleur.`,
      deja ? 'Tu as déjà eu mal sur cet exercice : arrête la séance et consulte un médecin.' : 'Si la douleur est vive ou si elle revient, arrête la séance et consulte.'],
    [['Sauter cet exercice', 'saut', 'plein'], ['Arrêter la séance', 'stop'], ['Revenir', null, 'lien']]);
    if (!ok || state.current !== cur) return;
    E.dropExercises(cur, [s.ex], { pain: true });
    if (ok === 'stop' || cur.phase === 'fin') return fin();
    maj();
  };
  const menu = async () => {
    const core = cur.steps.slice(cur.i).some(x => x.ex === 'gainage' || x.ex === 'handstand');
    const r = await ask('Ta séance', 'Tu peux aussi fermer l’appli : tu reprendras ici.', [['Continuer', null, 'plein'], ...(core ? [['Retirer le gainage et le handstand', 'ventre']] : []), ['Terminer maintenant', 'fin'], ...(cur.sets.length ? [] : [['Annuler cette séance', 'annule', 'lien']])]);
    if (state.current !== cur) return;
    if (r === 'ventre') { E.dropExercises(cur, ['gainage', 'handstand']); cur.phase === 'fin' ? fin() : maj(); }
    if (r === 'fin') fin();
    if (r === 'annule') { state.current = null; keepAwake(false); app.commit(); app.go(''); }
  };
  const haut = [
    h('div', { class: 'avance', role: 'progressbar', 'aria-valuenow': cur.i, 'aria-valuemax': cur.steps.length, 'aria-label': 'Avancée de la séance' }, cur.steps.map((_, i) => h('i', { class: i < cur.i ? 'fait' : '' }))),
    h('div', { class: 'barre-haut' }, h('button', { type: 'button', onclick: menu }, 'Pause ou fin'), h('span', null, s.rounds > 1 ? `Tour ${s.round} sur ${s.rounds}` : ''), h('button', { type: 'button', onclick: mal }, 'J’ai mal')),
  ];
  if (cur.phase === 'pret') return pret(app, cur, s, haut, { maj, change });
  if (cur.phase === 'travail') return travail(app, cur, s, haut, change);
  return repos(app, cur, s, haut, { maj, change });
}

function pret(app, cur, s, haut, { maj, change }) {
  const { state } = app, suivi = SUIVIS.includes(s.ex);
  const camera = async () => {
    unlockSound();
    const r = await suivre({ ...s, nom: exo(app, s).nom });
    if (!r || state.current !== cur || E.step(cur) !== s) return;
    E.finishWork(cur, Date.now(), r.val);
    cur.conseil = r.conseil;
    const c = prouvee(state, s, r.valide);
    if (c) debloquer(state, c, app.today, true);
    maj();
    if (c) toast(`Compétence débloquée : ${c.nom} !`, 6000); // pas de fenêtre : le signal de fin de repos doit rester visible
  };
  const video = async () => {
    const blob = await filmer(s.ex);
    if (!blob) return;
    try { await saveVideo(s.ex, app.today, blob); toast('Vidéo gardée sur ton téléphone.'); app.filmes = null; app.render(); }
    catch (e) { toast(e.message === 'place' || e.name === 'QuotaExceededError' ? 'Il n’y a plus assez de place sur le téléphone.' : 'La vidéo n’a pas pu être gardée.'); }
  };
  const premiere = !state.sessions.length && suivi;
  if (premiere && !app.filmes) {
    app.filmes = new Set(); // vide en attendant la réponse, pour ne demander qu'une fois
    listVideos().then(v => { app.filmes = new Set(v.map(x => x.ex)); if (app.filmes.has(s.ex)) app.render(); }).catch(() => {});
  }
  return h('main', { class: 'plein' }, haut,
    h('div', { class: 'scene' }, h('div', { svg: dessin(exo(app, s).dessin, app.state.profile.accroche) }), h('h1', null, exo(app, s).nom), h('div', { class: 'cible' }, objectif(s)), s.detail && h('div', { class: 'suite' }, s.detail + (s.ex === 'pompes' && kiloPompe(state.profile.poids, s.cm) ? `, environ ${kiloPompe(state.profile.poids, s.cm)} kg` : '')), h('p', null, exo(app, s).consigne), suivi && (s.kind === 'reps' || s.kind === 'lent') && h('p', { class: 'petit' }, 'Garde 1 ou 2 répétitions en réserve.')),
    exo(app, s).erreur && h('details', { style: 'text-align:center' }, h('summary', null, 'Erreur fréquente'), h('p', null, `À éviter : ${exo(app, s).erreur}`)),
    premiere && !app.filmes.has(s.ex) && btn('Filmer mon point de départ', video, 'lien'),
    s.kind === 'test' ? essai(v => { unlockSound(); E.finishWork(cur, Date.now(), v); change('serie'); })
      : h('div', { class: 'pile', style: 'margin:0' },
        btn('Commencer', () => { unlockSound(); E.start(cur, Date.now()); if (E.timed(s)) beep([520]); maj(); }, 'plein gros'),
        suivi && btn('Avec la caméra (en test)', camera, 'doux')));
}
function essai(ok) {
  let v = 1;
  return h('div', { class: 'pile', style: 'margin:0' },
    stepper(1, { min: 1, max: 50, label: 'répétitions complètes', onchange: x => { v = x; } }),
    h('div', { class: 'duo' }, btn('Pas encore', () => ok(0), 'doux'), btn('Réussi', () => ok(v), 'plein')));
}

function travail(app, cur, s, haut, change) {
  const chrono = h('div', { class: 'chrono', role: 'timer' }), etat = h('div', { class: 'etat' });
  const dire = p => p.phase === 'prep' ? 'Mets-toi en place'
    : p.phase === 'remontee' ? (s.ex === 'descente_pompe' ? 'Remonte sur les genoux' : 'Remonte avec le support')
      : s.kind === 'lent' ? `Descends, ${p.rep} sur ${s.reps}` : s.kind === 'temps' ? 'Doucement' : 'Tiens';
  let vu = '';
  app.every(() => {
    const t = Date.now();
    if (!E.timed(s)) { chrono.textContent = mmss((t - cur.t0) / 1000); chrono.className = 'chrono moyen'; etat.textContent = objectif(s); return; }
    const sig = E.tick(cur, t);
    if (sig) return change(sig);
    const p = phaseAt(E.spec(s), cur.t0, t), cle = p.phase + p.rep;
    chrono.textContent = mmss(Math.ceil(p.left)); chrono.className = 'chrono' + (p.phase === 'travail' ? '' : ' prep');
    if (cle !== vu) {
      if (vu) beep(p.phase === 'travail' ? [880] : [560]);
      vu = cle; etat.textContent = dire(p);
    }
  });
  return h('main', { class: 'plein' }, haut,
    h('div', { class: 'scene' }, h('div', { svg: dessin(exo(app, s).dessin, app.state.profile.accroche) }), h('h1', { style: 'font-size:24px' }, exo(app, s).nom), etat, chrono),
    btn('J’ai fini', () => { E.stopWork(cur, Date.now()); change('serie'); }, 'plein gros'));
}

// Le chrono du repos tourne déjà pendant qu'elle note sa série.
function repos(app, cur, s, haut, { maj, change }) {
  const suiv = cur.steps[cur.i + 1], chrono = h('div', { class: 'chrono', role: 'timer' }), etat = h('div', { class: 'etat' });
  let fini = Date.now() >= cur.restEnd;
  const noter = note => { E.rate(cur, note); cur.conseil = null; const sig = E.tick(cur, Date.now()); sig ? change(sig) : maj(); };
  if (suiv) app.every(() => {
    const t = Date.now(), sig = E.tick(cur, t);
    if (sig) return change(sig);
    const r = secondsLeft(cur.restEnd, t);
    chrono.textContent = mmss(r); etat.textContent = r ? 'Repos' : 'Repos terminé, note ta série';
    if (!r && !fini) { fini = true; beep([660, 880, 990], 0.2); signal('Repos terminé !'); }
  });
  return h('main', { class: 'plein' }, haut,
    h('div', { class: 'scene' }, suiv ? [etat, chrono] : h('h1', null, 'Dernière série faite')),
    cur.conseil && h('section', { class: 'carte sauge', style: 'margin:0' }, h('strong', null, 'Avis de la caméra, en test : '), cur.conseil),
    !cur.rated && h('section', { class: 'carte', style: 'margin:0' }, h('h2', { style: 'text-align:center' }, `${exo(app, s).nom} : tu as fait`),
      stepper(cur.val, { max: 99, unite: s.kind === 'tenue' ? 's' : '', label: s.kind === 'tenue' ? 'secondes' : 'répétitions', onchange: v => { cur.val = v; app.commit(); } }),
      h('div', { class: 'trio', style: 'margin-top:16px' }, [['facile', 'Facile'], ['bien', 'Bien'], ['dur', 'Dur']].map(([k, l]) => btn(l, () => noter(k), 'doux')))),
    cur.rated && suiv && h('div', { class: 'scene', style: 'flex:none' }, h('div', { class: 'suite' }, 'Ensuite'), h('h2', { style: 'margin:0' }, `${exo(app, suiv).nom}, ${objectif(suiv)}`)),
    cur.rated && btn(suiv ? 'Passer le repos' : 'Terminer', () => { E.next(cur); change(null); }, suiv ? 'doux' : 'plein gros'));
}

/* ---------- Changement proposé, bilan ---------- */
export function carteProposition(app) {
  const p = proposal(app.state);
  if (!p) return null;
  const choisir = ok => { decide(app.state, p.ex, ok, app.today); app.commit(); app.render(); toast(ok ? 'C’est noté pour la prochaine séance.' : 'On garde le même niveau.'); };
  return h('section', { class: 'carte' }, h('h2', null, 'Prête pour un petit cran de plus ?'), h('p', null, p.texte), h('p', { class: 'petit' }, 'Tu as réussi cet exercice deux séances de suite.'),
    h('div', { class: 'duo' }, btn('Pas maintenant', () => choisir(false), 'doux'), btn('J’accepte', () => choisir(true))));
}
const COCHE = '<svg width="30" height="30" viewBox="0 0 30 30"><circle cx="15" cy="15" r="12"/><path d="M9.5 15.5l4 4 7.5-8.5"/></svg>';
export function bilan(app) {
  const s = app.state.sessions.at(-1);
  if (!s) { queueMicrotask(() => app.go('')); return h('main'); }
  const note = h('textarea', { rows: 3, maxlength: 1000, placeholder: 'Si tu as envie', oninput: () => { s.note = note.value; app.commit(); } });
  note.value = s.note || '';
  const min = Math.max(1, Math.round((s.endedAt - s.startedAt) / 60000)), n = s.sets.length, pl = n > 1 ? 's' : '';
  return h('main', null, h('h1', null, s.mode === 'normale' ? 'Séance faite, bravo.' : 'C’est fait, et ça compte.'),
    h('p', null, `Séance ${MODES[s.mode]}, ${min} min${n ? `, ${n} série${pl} notée${pl}` : ''}.`),
    s.records?.length > 0 && h('section', { class: 'carte' }, h('h2', null, s.records.length > 1 ? 'Tes records du jour' : 'Un record aujourd’hui'), s.records.map(r => h('div', { class: 'record' }, h('span', { svg: COCHE }), r))),
    s.test && h('section', { class: 'carte sauge' }, h('strong', null, 'Test noté. '), `Traction : ${s.test.traction || 'pas encore'}. Pompe complète : ${s.test.pompe || 'pas encore'}. La semaine prochaine sera plus légère, pour bien récupérer.`),
    s.pain?.length > 0 && h('section', { class: 'carte sauge' }, 'Tu as eu mal aujourd’hui. Si la douleur revient ou reste, arrête et consulte.'),
    carteProposition(app),
    h('label', { class: 'champ' }, 'Un petit mot sur cette séance', note),
    btn('Terminer', () => app.go(''), 'plein gros'));
}
