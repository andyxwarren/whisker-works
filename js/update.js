// Keeps the game up to date, and keeps a whole copy on the device for playing without the internet.
//
// make_site.py puts a list called Files in the page: { version, built, files: { path: fingerprint } }.
// Every file is asked for by its fingerprint and stored one by one, so an update fetches only what has
// changed, and one that is cut short carries on where it stopped. The page itself is stored last, once
// everything it needs is here, so the copy sw.js opens without the internet is always a complete one.
// Saved games live elsewhere (js/main.js) and are never touched. Without a list, none of this does anything.
const Update = (() => {
  const STORE = 'ww-files', SAVED = './?saved';                       // sw.js uses the same names
  const here = typeof Files === 'undefined' ? null : Files;
  const works = here && 'caches' in window && 'serviceWorker' in navigator && window.crypto && crypto.subtle;
  let state = 'checking', done = 0, all = 0, busy = false, lastLook = 0;

  const address = (path, files) => files[path] ? `${path}?v=${files[path]}` : path;

  // The same fingerprint as make_site.py: a picture's hidden notes (its C2PA part) don't count.
  async function fingerprint(path, body) {
    let bytes = new Uint8Array(body);
    if (path.endsWith('.webp')) {
      const view = new DataView(body), parts = [];
      for (let at = 12; at + 8 <= bytes.length;) {
        const size = view.getUint32(at + 4, true), end = at + 8 + size + (size & 1);
        if (view.getUint32(at) !== 0x43325041) parts.push(bytes.subarray(at, end));
        at = end;
      }
      bytes = new Uint8Array(await new Blob(parts).arrayBuffer());
    }
    const sum = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
    return [...sum.subarray(0, 5)].map(b => b.toString(16).padStart(2, '0')).join('');
  }

  // Fetches whichever of these files aren't on the device yet. Says whether they all are now.
  async function fetchAll(paths, files, progress = () => {}) {
    const store = await caches.open(STORE), have = new Set((await store.keys()).map(r => r.url));
    const missing = paths.filter(p => !have.has(new URL(address(p, files), location.href).href)), total = missing.length;
    let got = 0, failed = false;
    if (total) progress(0, total);
    const one = async path => {
      for (let go = 0; go < 3 && !failed; go++) {
        try {
          const answer = await fetch(address(path, files), go ? { cache: 'reload' } : {}), body = await answer.arrayBuffer();
          if (answer.ok && await fingerprint(path, body) === files[path]) {
            await store.put(address(path, files), new Response(body, { headers: { 'Content-Type': answer.headers.get('Content-Type') } }));
            return progress(++got, total);
          }
        } catch { /* try again */ }
        await new Promise(r => setTimeout(r, 700 * (go + 1)));
      }
      failed = true;
    };
    await Promise.all([1, 2, 3, 4].map(async () => { while (missing.length && !failed) await one(missing.shift()); }));
    return !failed;
  }

  async function keep(list, page) {
    if (!await fetchAll(Object.keys(list.files), list.files, (n, of) => { done = n; all = of; show(); })) return false;
    const store = await caches.open(STORE);
    await store.put(SAVED, new Response(page, { headers: { 'Content-Type': 'text/html; charset=utf-8' } }));
    // throw away what neither this version nor the new one uses
    const wanted = new Set([SAVED, ...[list, here].flatMap(l => Object.keys(l.files).map(p => address(p, l.files)))].map(a => new URL(a, location.href).href));
    for (const r of await store.keys()) if (!wanted.has(r.url)) await store.delete(r);
    return true;
  }

  // Is there a newer version? If so fetch it and offer it; if not, finish saving this one.
  async function look() {
    if (!works || busy || state === 'ready') return;
    busy = true; lastLook = Date.now();
    try {
      const page = await (await fetch('./?now', { cache: 'no-store' })).text();
      const list = JSON.parse(page.match(/const Files = (\{.*\});/)[1]);
      const newer = list.built > here.built;
      if (newer || list.version === here.version) {
        state = newer ? 'coming' : 'saving'; done = all = 0; show();
        state = await keep(list, page) ? (newer ? 'ready' : 'saved') : 'waiting';
      }
    } catch { state = 'waiting'; }
    busy = false; show();
  }

  function show() {
    const b = document.getElementById('update');
    b.hidden = state !== 'coming' && state !== 'ready';
    b.disabled = state === 'coming';
    b.textContent = state === 'ready' ? '✨ New version! Tap here' : `New version coming… ${all ? Math.floor(100 * done / all) : 0}%`;
    const line = document.getElementById('ver');
    if (line) line.textContent = about();
  }
  // The line under Saved games.
  function about() {
    if (!here) return '';
    const when = new Date(here.built * 1000).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
    const how = { saving: `saving for offline${all ? ` ${done} of ${all}` : '…'}`, saved: 'works offline', coming: 'new version coming', ready: 'new version ready', waiting: 'no internet just now' }[state];
    return `Version ${here.version}, ${when}${how ? ` · ${how}` : ''}`;
  }

  function start() {
    if (!works) return;
    if (location.search) history.replaceState(null, '', './');
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => {});
    document.getElementById('update').addEventListener('click', () => location.reload());
    window.addEventListener('online', look);
    // a game left open for days still hears about new versions
    document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - lastLook > 60000) look(); });
    setInterval(() => { if (!document.hidden) look(); }, 10 * 60000);
    // let the game start first, so an old iPad isn't doing both at once; look anyway if it hasn't started
    const begun = Date.now(), wait = setInterval(() => { if (window.done || Date.now() - begun > 15000) { clearInterval(wait); setTimeout(look, 3000); } }, 500);
  }
  start();
  return { about };
})();
window.Update = Update;
