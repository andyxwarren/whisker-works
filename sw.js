// Opens the game with or without the internet. js/update.js does the storing.
// The page comes fresh whenever the internet answers in time, so a new version shows the first time it is opened.
const STORE = 'ww-files', SAVED = './?saved';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

const late = ms => new Promise((_, no) => setTimeout(() => no(new Error('too slow')), ms));
async function page(request) {
  const saved = await (await caches.open(STORE)).match(SAVED);
  if (saved && request.url.endsWith('?saved')) return saved;
  try {
    const fresh = await Promise.race([fetch('./', { cache: 'no-cache' }), ...(saved ? [late(4000)] : [])]);
    if (fresh.ok || !saved) return fresh;
  } catch (e) { if (!saved) throw e; }
  return saved;
}
async function file(request) {
  const store = await caches.open(STORE), newest = async () => (await store.matchAll(request, { ignoreSearch: true })).pop();
  // scripts are asked for by fingerprint and must be exactly that version; pictures and models are asked for by name
  if (!new URL(request.url).search) return await newest() || fetch(request);
  return await store.match(request) || fetch(request);
}
self.addEventListener('fetch', e => {
  const { method, url, mode, cache } = e.request, home = new URL('./', self.location).href;
  if (method !== 'GET' || !url.startsWith(home) || cache === 'no-store') return;
  if (mode !== 'navigate') return e.respondWith(file(e.request));
  if (['', 'index.html'].includes(url.slice(home.length).split(/[?#]/)[0])) e.respondWith(page(e.request));
});
