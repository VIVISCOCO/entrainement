// Petits outils d'affichage. Tout texte passe par des nœuds de texte : rien venant d'une IA ou d'un fichier n'est lu comme du HTML.
// Espaces insécables : ni « : » ni unité seuls en début de ligne.
const insecable = t => t.replace(/ ([:;?!»%])/g, '\u00a0$1').replace(/« /g, '«\u00a0').replace(/(\d) (min|cm|s|g|kcal)\b/g, '$1\u00a0$2');
export function h(tag, props, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'svg') e.innerHTML = v; // seulement nos propres dessins
    else if (k in e && typeof v !== 'string') e[k] = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...kids.flat(9).filter(x => x != null && x !== false).map(x => (typeof x === 'string' ? insecable(x) : x)));
  return e;
}
export const btn = (label, onclick, cls = 'plein', props) => h('button', { type: 'button', class: 'btn ' + cls, onclick, ...props }, label);
export const link = (label, href) => h('a', { href, target: '_blank', rel: 'noopener noreferrer' }, label);
export const carte = (...k) => h('section', { class: 'carte' }, ...k);

const P = {
  seance: 'M12 7v5l3 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z', progres: 'M4 19V5M4 19h16M7 15l4-5 3 3 5-7',
  bien: 'M12 20c-5-3-8-6.5-8-10.5 3 0 6 1.5 8 4.5 2-3 5-4.5 8-4.5 0 4-3 7.5-8 10.5ZM12 14c-2-3-2-6 0-10 2 4 2 7 0 10Z',
  repas: 'M7 3v7a2 2 0 0 0 4 0V3M9 12v9M17 3c-2 1-3 3.5-3 7h3m0-7v18', ia: 'M5 5h14a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-7l-5 4v-4H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1ZM8 9.5h8M8 12.5h5',
  reglages: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 9.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5ZM9 19.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z',
  retour: 'M15 5l-7 7 7 7', camera: 'M4 8h3l2-3h6l2 3h3v11H4zM12 16.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z', defis: 'M8 4h8v5a4 4 0 0 1-8 0V4ZM8 5.5H4.5C4.500 9 6 10.500 8.500 10.500M16 5.500h3.500c0 3.500-1.500 5-4 5M12 13v4M8.500 20h7M10 20l.5-3h3l.5 3', cadenas: 'M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3', coche: 'M5 12.5l4.5 4.5L19 7.5', croix: 'M6 6l12 12M18 6L6 18',
};
export const icon = (n, size = 24) => h('span', { class: 'ico', 'aria-hidden': 'true', svg: `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${P[n]}"/></svg>` });

export function toast(text, ms = 3500) {
  document.querySelector('.toast')?.remove();
  const t = h('div', { class: 'toast', role: 'status' }, text);
  document.body.append(t);
  setTimeout(() => t.remove(), ms);
}
// Fenêtre de choix. Rend la valeur du bouton touché, ou null.
export function ask(title, body, choices) {
  return new Promise(ok => {
    const d = h('dialog', { class: 'dialogue', 'aria-label': title });
    const end = v => { d.close(); d.remove(); ok(v); };
    d.append(h('h2', null, title), ...[body].flat().map(b => (typeof b === 'string' ? h('p', null, b) : b)),
      h('div', { class: 'pile' }, choices.map(([label, val, cls = 'doux']) => btn(label, () => end(val), cls))));
    d.addEventListener('cancel', e => { e.preventDefault(); end(null); });
    document.body.append(d);
    d.showModal();
  });
}
export function stepper(value, { min = 0, max = 999, pas = 1, unite = '', label, onchange }) {
  const out = h('output', { class: 'val' });
  const set = v => { value = Math.max(min, Math.min(max, v)); out.textContent = value + (unite && ' ' + unite); };
  set(value);
  const b = (t, d, l) => h('button', { type: 'button', class: 'rond', 'aria-label': `${l} ${label}`, onclick: () => { set(value + d); onchange(value); } }, t);
  return h('div', { class: 'stepper', role: 'group', 'aria-label': label }, b('−', -pas, 'Moins :'), out, b('+', pas, 'Plus :'));
}
export const interrupteur = (label, on, onchange, aide) => h('label', { class: 'inter' },
  h('span', null, label, aide && h('small', null, aide)), h('input', { type: 'checkbox', role: 'switch', checked: on, onchange: e => onchange(e.target.checked) }));
export const puces = (items, isOn, toggle) => h('div', { class: 'puces' }, items.map(([id, label]) => {
  const b = h('button', { type: 'button', class: 'puce', 'aria-pressed': String(!!isOn(id)), onclick: () => { toggle(id); b.setAttribute('aria-pressed', String(!!isOn(id))); } }, label);
  return b;
}));

// Partage iPhone (« Enregistrer dans Fichiers / Photos »), sinon téléchargement classique.
export async function shareFile(file) {
  if (navigator.canShare?.({ files: [file] }) && /iPhone|iPad|Android/.test(navigator.userAgent)) {
    try { await navigator.share({ files: [file] }); return true; } catch (e) { if (e.name === 'AbortError') return false; }
  }
  const url = URL.createObjectURL(file);
  h('a', { href: url, download: file.name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 60e3);
  return true;
}

/* ---------- Son et écran ---------- */
let ac;
export const unlockSound = () => { try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') ac.resume(); } catch { /* pas de son : le signal visuel suffit */ } };
export function beep(freqs = [660], dur = 0.16) {
  if (!ac) return;
  if (ac.state !== 'running') ac.resume();
  freqs.forEach((f, i) => {
    const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * (dur + 0.05);
    o.frequency.value = f; o.connect(g).connect(ac.destination);
    g.gain.setValueAtTime(0.01, t); g.gain.exponentialRampToValueAtTime(0.5, t + 0.02); g.gain.exponentialRampToValueAtTime(0.01, t + dur);
    o.start(t); o.stop(t + dur + 0.02);
  });
  window.__bips = (window.__bips || 0) + 1; // lu par tests/e2e.mjs
}
export function signal(text) {
  document.querySelector('.signal')?.remove();
  const s = h('div', { class: 'signal', role: 'alert' }, text);
  document.body.append(s);
  setTimeout(() => s.remove(), 1800);
}
let lock = null, wantLock = false;
export async function keepAwake(on) {
  wantLock = on;
  if (!on) { lock?.release().catch(() => {}); lock = null; return; }
  if (lock && !lock.released) return;
  try { lock = await navigator.wakeLock?.request('screen'); } catch { lock = null; } // batterie faible : iOS peut refuser
}
document.addEventListener('visibilitychange', () => { if (wantLock && document.visibilityState === 'visible') keepAwake(true); });
