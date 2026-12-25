// Caméra : suivi du mouvement et courtes vidéos. Rien n'est envoyé : l'image reste dans cette page.
import { h, btn, beep, toast } from './ui.js';
import { EX } from './program.js';
import { POSE } from './pose-config.js';
import { createTracker } from './pose.js';

const OS = [[11, 13], [13, 15], [12, 14], [14, 16], [11, 12], [23, 24], [11, 23], [12, 24], [23, 25], [25, 27], [24, 26], [26, 28]];
let modele;
// Chargé seulement quand elle ouvre la caméra ; la séance n'en dépend jamais.
async function charger() {
  if (modele) return modele;
  const v = await import('../vendor/vision_bundle.mjs');
  const url = f => new URL('../vendor/' + f, import.meta.url).href;
  const files = { wasmLoaderPath: url('vision_wasm_internal.js'), wasmBinaryPath: url('vision_wasm_internal.wasm') };
  const make = delegate => v.PoseLandmarker.createFromOptions(files, { baseOptions: { modelAssetPath: url('pose_landmarker_lite.task'), delegate }, runningMode: 'VIDEO', numPoses: 1 });
  return modele = await make('GPU').catch(() => make('CPU'));
}
const flux = face => navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: face, width: { ideal: 960 }, height: { ideal: 720 } } });
export function raison(e) {
  if (e?.name === 'NotAllowedError') return "La caméra est refusée. Tu peux l'autoriser dans les réglages de l'iPhone. La séance continue sans elle.";
  if (e?.name === 'NotFoundError' || !navigator.mediaDevices) return "Aucune caméra n'est disponible ici. La séance continue sans elle.";
  return "La caméra ne s'ouvre pas. La séance continue sans elle.";
}
function ecran(titre) {
  const video = h('video', { playsinline: '', autoplay: true, 'aria-label': 'Image de la caméra' });
  video.muted = true;
  const dit = h('p', { class: 'dit', role: 'status' }), actions = h('div', { class: 'pile' }), vue = h('div', { class: 'vue' }, video);
  const el = h('div', { class: 'cam', role: 'dialog', 'aria-label': titre }, h('strong', null, titre), vue, dit, actions);
  document.body.append(el);
  let stream = null, face = 'user';
  const stop = () => { stream?.getTracks().forEach(t => t.stop()); stream = null; };
  return {
    el, video, vue, dit, actions, stop,
    fermer() { stop(); el.remove(); },
    get stream() { return stream; },
    get miroir() { return face === 'user'; },
    async ouvrir(f = face) {
      stop(); face = f; stream = await flux(f);
      video.srcObject = stream; video.classList.toggle('miroir', f === 'user');
      await video.play().catch(() => {});
    },
    tourner() { return this.ouvrir(face === 'user' ? 'environment' : 'user'); },
  };
}

// Suit un exercice. Rend { val, conseil } ou null si elle ferme.
export function suivre(s) {
  return new Promise(async fin => {
    const c = POSE[s.ex], e = ecran(s.defi?.nom || s.nom || EX[s.ex].nom), but = s.kind === 'tenue' ? s.secs : s.reps;
    let marche = true;
    const quitter = v => { marche = false; e.fermer(); fin(v); };
    if (!c.verifie) e.el.firstChild.append(' ', h('span', { class: 'etiquette' }, 'en test'));
    e.dit.textContent = c.place;
    e.actions.append(h('small', null, "L'image reste sur ton téléphone. La caméra peut se tromper : c'est une aide, pas un juge."), btn('Fermer la caméra', () => quitter(null), 'doux'));
    try { await e.ouvrir(); } catch (err) { if (marche) { quitter(null); toast(raison(err), 6000); } return; }
    if (!marche) return e.stop();
    const attente = h('small', null, 'Préparation du suivi…');
    e.actions.prepend(attente);
    let lm;
    try { lm = await charger(); } catch { if (marche) { quitter(null); toast('Le suivi ne se charge pas. La séance continue sans la caméra.', 6000); } return; }
    if (!marche) return;
    attente.remove();
    const tr = createTracker(s.ex, { secs: s.secs });
    const toile = h('canvas'), compte = h('div', { class: 'compte' }, '0');
    e.vue.append(toile, compte);
    e.actions.prepend(h('div', { class: 'duo' },
      btn("J'ai fini", () => quitter(bilan())),
      btn('Autre caméra', () => e.tourner().catch(x => { quitter(null); toast(raison(x), 6000); }), 'doux')));
    const bilan = () => ({ val: tr.valeur(), conseil: tr.conseil(), valide: tr.valide, ok: !!s.defi && tr.valide(s.defi), raison: s.defi && tr.raison(s.defi) });
    const g = toile.getContext('2d');
    let avant = 0, dernierT = -1, bip = false;
    const boucle = () => {
      if (!marche) return;
      const v = e.video, t = performance.now();
      if (v.readyState >= 2 && v.videoWidth && v.currentTime !== dernierT) {
        dernierT = v.currentTime;
        let pts;
        try { pts = lm.detectForVideo(v, t).landmarks[0]; } catch { quitter(null); return toast('Le suivi s’est arrêté. La séance continue sans la caméra.', 6000); }
        const r = tr.update(pts, t, v.videoWidth / v.videoHeight);
        toile.width = v.videoWidth; toile.height = v.videoHeight; toile.classList.toggle('miroir', e.miroir);
        if (pts) {
          g.strokeStyle = r.visible ? '#e58ba5' : '#8d7a80'; g.lineWidth = Math.max(4, v.videoWidth / 130); g.lineCap = 'round';
          for (const [a, b] of OS) if (pts[a].visibility > 0.4 && pts[b].visibility > 0.4) {
            g.beginPath(); g.moveTo(pts[a].x * toile.width, pts[a].y * toile.height); g.lineTo(pts[b].x * toile.width, pts[b].y * toile.height); g.stroke();
          }
        }
        const n = s.defi ? tr.compte(s.defi) : tr.valeur();
        compte.textContent = n + (s.kind === 'tenue' ? ' s' : '') + (s.defi ? ` / ${s.defi.but}` : '');
        e.dit.textContent = !r.visible ? `Je te vois mal. ${c.place}` : c.type === 'tenue' ? (r.enPlace ? 'Je te vois, tiens bon.' : 'Je te vois. Prends la position.') : 'Je te vois, vas-y.';
        if (n > avant && s.kind !== 'tenue') beep([720], 0.07);
        if (s.defi && tr.valide(s.defi)) return quitter(bilan()); // réussi : pas besoin de toucher l'écran
        if (n >= but && !bip) { bip = true; beep([660, 880]); }
        avant = n;
      }
      requestAnimationFrame(boucle);
    };
    boucle();
  });
}

const duree = f => new Promise(ok => {
  const v = document.createElement('video'), url = URL.createObjectURL(f), end = d => { URL.revokeObjectURL(url); ok(d); };
  v.preload = 'metadata';
  v.onloadedmetadata = () => end(Number.isFinite(v.duration) ? v.duration : 0);
  v.onerror = () => end(0);
  v.src = url;
});
// Filme 10 secondes après un compte à rebours. Rend un Blob ou null.
export function filmer(ex) {
  return new Promise(async fin => {
    const e = ecran(`Filmer : ${EX[ex].nom}`);
    let ouvert = true, minuteur;
    const quitter = v => { ouvert = false; clearInterval(minuteur); e.fermer(); fin(v); };
    const fichier = h('input', { type: 'file', accept: 'video/*', hidden: true, onchange: async () => {
      const f = fichier.files[0];
      if (!f) return;
      if (await duree(f) > 20.5) e.dit.textContent = 'Choisis une vidéo de 20 secondes au plus.'; else quitter(f);
    } });
    e.dit.textContent = POSE[ex].place;
    e.actions.append(btn('Choisir une vidéo existante', () => fichier.click(), 'doux'), btn('Fermer', () => quitter(null), 'doux'), fichier);
    try { await e.ouvrir(); } catch (err) { if (ouvert) e.dit.textContent = raison(err).replace('La séance continue sans elle.', 'Tu peux choisir une vidéo existante.'); return; }
    if (!ouvert) return e.stop();
    if (!window.MediaRecorder) { e.dit.textContent = 'Filme avec l’appareil photo, puis choisis la vidéo ici.'; return; }
    const compte = h('div', { class: 'compte' });
    e.vue.append(compte);
    const lancer = () => {
      const type = ['video/mp4', 'video/webm'].find(t => MediaRecorder.isTypeSupported(t));
      const rec = new MediaRecorder(e.stream, { mimeType: type, videoBitsPerSecond: 2_000_000 }), bouts = [];
      rec.ondataavailable = x => x.data.size && bouts.push(x.data);
      rec.onstop = () => ouvert && relire(new Blob(bouts, { type }));
      const t0 = Date.now();
      let filme = false;
      e.actions.replaceChildren(btn('Annuler', () => quitter(null), 'doux'));
      e.dit.textContent = 'Mets-toi en place.';
      minuteur = setInterval(() => {
        const s = (Date.now() - t0) / 1000;
        compte.textContent = Math.ceil(s < 5 ? 5 - s : Math.max(0, 15 - s));
        if (s >= 5 && !filme) { filme = true; rec.start(); beep([880]); e.dit.textContent = 'Ça filme.'; }
        if (s >= 15) { clearInterval(minuteur); rec.stop(); beep([880, 660]); }
      }, 100);
    };
    const relire = blob => {
      const v = e.video;
      v.srcObject = null; v.src = URL.createObjectURL(blob); v.loop = true; v.classList.remove('miroir'); v.play().catch(() => {});
      compte.textContent = '';
      e.dit.textContent = 'Tu gardes cette vidéo ?';
      e.actions.replaceChildren(btn('Garder', () => quitter(blob)),
        btn('Refaire', async () => { v.removeAttribute('src'); try { await e.ouvrir(); lancer(); } catch (x) { quitter(null); toast(raison(x)); } }, 'doux'),
        btn('Fermer', () => quitter(null), 'doux'));
    };
    e.actions.prepend(btn('Filmer 10 secondes', lancer), btn('Autre caméra', () => e.tourner().catch(x => { e.dit.textContent = raison(x); }), 'doux'));
  });
}
