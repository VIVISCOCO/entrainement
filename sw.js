// sw.js est fabriqué par « npm run sw » à partir de tools/sw.modele.js : ne pas le modifier à la main.
const VERSION = 'entrainement-v-e02f8f8e9a', LOURD = 'entrainement-lourd-9ad7e62758', META = 'entrainement-meta';
const BASE = ["index.html","manifest.webmanifest","css/style.css","js/ai.js","js/app.js","js/assistant-view.js","js/camera.js","js/coach.js","js/conseils.js","js/corps.js","js/cycle.js","js/dates.js","js/drawings.js","js/engine.js","js/foods.js","js/meals-view.js","js/meals.js","js/pose-config.js","js/pose.js","js/program.js","js/progress-view.js","js/session-view.js","js/skills-view.js","js/skills.js","js/sources.js","js/store.js","js/timer.js","js/ui.js","js/wellness-view.js","fonts/figtree-latin-wght-normal.woff2","icons/icone-180.png","icons/icone-192.png","icons/icone-512.png"];
const CAMERA = ["vendor/pose_landmarker_lite.task","vendor/vision_bundle.mjs","vendor/vision_wasm_internal.js","vendor/vision_wasm_internal.wasm"];
const ici = f => new URL(f, self.registration.scope).href;
// La version servie est notée à part. Installer une nouvelle version la prépare sans rien changer à l'écran :
// l'appli bascule seulement quand la page le demande, donc jamais pendant une séance.
const active = async () => (await (await caches.open(META)).match(ici('version')))?.text();
const activer = async v => (await caches.open(META)).put(ici('version'), new Response(v));
const copier = async (nom, fichiers) => {
  const c = await caches.open(nom);
  await Promise.all(fichiers.map(async f => { if (!await c.match(ici(f))) await c.add(new Request(ici(f), { cache: 'reload' })); }));
};
// La caméra pèse lourd : elle arrive après la séance, et ne se retélécharge que si elle change.
const camera = async () => { try { await copier(LOURD, CAMERA); return true; } catch { return false; } };

self.addEventListener('install', e => e.waitUntil((async () => {
  await copier(VERSION, BASE);
  if (!await active()) await activer(VERSION);
  await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('message', e => e.waitUntil((async () => {
  const port = e.ports[0];
  if (e.data === 'camera') return port.postMessage(await camera());
  if (e.data === 'installer') {
    await activer(VERSION);
    if (await camera()) for (const k of await caches.keys()) if (k.startsWith('entrainement-') && ![VERSION, LOURD, META].includes(k)) await caches.delete(k);
    return port.postMessage(true);
  }
  const l = await caches.open(LOURD), v = await active();
  port.postMessage({ base: !!v, nouvelle: !!v && v !== VERSION, camera: (await Promise.all(CAMERA.map(f => l.match(ici(f))))).every(Boolean) });
})()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || !u.href.startsWith(self.registration.scope)) return;
  e.respondWith((async () => {
    u.search = ''; u.hash = '';
    const cle = e.request.mode === 'navigate' ? ici('index.html') : u.href, v = await active();
    return (v && await (await caches.open(v)).match(cle)) || await (await caches.open(LOURD)).match(cle) || fetch(e.request);
  })());
});
