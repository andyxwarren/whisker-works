// Whisker Works: screens, building, driving and the camera.
(async function () {
  const WW = window.WW, P = window.PIXI, $ = id => document.getElementById(id);
  const app = new P.Application();
  await app.init({ resizeTo: window, backgroundAlpha: 0, antialias: true, resolution: Math.min(window.devicePixelRatio || 1, 2), autoDensity: true });
  $('stage').appendChild(app.canvas);
  const lsGet = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { } };
  const far = new P.Container(), wc = new P.Container(); app.stage.addChild(far, wc);
  const L = { back: new P.Container(), ground: new P.Graphics(), deco: new P.Container(), grid: new P.Graphics(), parts: new P.Container(), fx: new P.Graphics() };
  wc.addChild(L.back, L.deco, L.ground, L.grid, L.parts, L.fx);
  await WW.loadArt();
  let world = await WW.loadWorld('meadow'), worldName = 'meadow';
  const sky = new P.Sprite(world.sky), hillsOf = () => new P.TilingSprite({ texture: world.hills, width: 100, height: world.hills.height }), hills2 = hillsOf(), hills = hillsOf();
  hills2.alpha = 0.9; hills2.tint = world.far; far.addChild(sky, hills2, hills);
  async function useWorld(w) { if (w === worldName) return; const d = await WW.loadWorld(w); world = d; worldName = w; sky.texture = d.sky; hills.texture = hills2.texture = d.hills; hills2.tint = d.far; }
  L.soil = new P.Graphics(); L.turf = new P.Container(); L.front = new P.Container();
  wc.removeChildren(); wc.addChild(L.back, L.deco, L.soil, L.turf, L.ground, L.front, L.grid, L.parts, L.fx);

  const S = { screen: 'menu', mode: 'easy', li: 0, level: null, cells: {}, sim: null, views: [], cam: { x: 0, y: 0, s: 60 }, fly: null, acc: 0, bits: [], drag: null };
  // Saved on this device. Every player picture has up to 6 saved games: { who, players: { name: { cur, slots: [{ stars, pow, met, mode, when }] } } }
  const RIDERS = ['hamster', 'fluffy', 'dwarf', 'panda', 'ginger'], POWS = ['glue', 'magnet', 'turbo', 'clock', 'chute', 'extra', 'trophy'], KEY = 'ww-save-1', MAX = 6;
  const fresh = () => ({ stars: {}, pow: { glue: 3, magnet: 3, turbo: 3, clock: 3, chute: 3, extra: 3, trophy: 1 }, met: {}, mode: 'easy', when: Date.now(), world: 'meadow', bays: {} });
  // Free play has three bays in every land, and each keeps its machine: a list of [part, turn, column, row], or null for none yet
  const tidyMachine = (L, m) => {
    if (!Array.isArray(m)) return null; const n = {}, at = {}, out = [];
    for (const c of m) { if (!Array.isArray(c)) continue; const [t, r, x, y] = c, k = x + ',' + y; if (!WW.PART[t] || !Number.isInteger(x) || !Number.isInteger(y) || x < 0 || y < 0 || x >= L.grid.w || y >= L.grid.h || at[k]) continue; n[t] = (n[t] || 0) + 1; if (n[t] > (t === 'hamster' ? 1 : L.parts[t] || 0)) continue; at[k] = 1; out.push([t, (r | 0) & 3, x, y]); }
    return n.hamster ? out : null;
  };
  const tidy = g => { const f = fresh(), o = g && typeof g === 'object' ? g : {}, n = { stars: {}, pow: f.pow, met: Object.assign({}, o.met), mode: WW.MODES[o.mode] ? o.mode : 'easy', when: +o.when || Date.now(), world: WW.WORLDS.includes(o.world) ? o.world : 'meadow', bays: {} };
    for (const L of WW.LEVELS) if (L.sandbox && o.bays && o.bays[L.id]) { const b = o.bays[L.id]; n.bays[L.id] = { cur: [0, 1, 2].includes(b.cur) ? b.cur : 0, m: [0, 1, 2].map(i => tidyMachine(L, b.m && b.m[i])) }; }
    for (const k in o.stars || {}) if (/^(easy|medium|hard)[a-z]\d+$/.test(k) && Array.isArray(o.stars[k])) n.stars[k] = [0, 1, 2].map(i => o.stars[k][i] ? 1 : 0); POWS.forEach(p => { if (o.pow && o.pow[p] >= 0) n.pow[p] = Math.min(99, Math.floor(o.pow[p])); }); return n; };
  let store = null; try { store = JSON.parse(lsGet(KEY)); } catch (e) { }
  if (!store || !store.players) { // first time: bring over stars from the sample
    store = { who: 'hamster', players: {} }; try { const old = JSON.parse(lsGet('ww-sample-1')); if (old) ['hamster', 'fluffy', 'dwarf'].forEach((n, i) => { if (old.players[i]) store.players[n] = { cur: 0, slots: [tidy(Object.assign({ mode: lsGet('ww-mode') }, old.players[i]))] }; }); } catch (e) { }
  }
  if (!RIDERS.includes(store.who)) store.who = 'hamster';
  RIDERS.forEach(n => { const p = store.players[n] = store.players[n] || { cur: 0, slots: [] }; p.slots = (Array.isArray(p.slots) ? p.slots : []).slice(0, MAX).map(tidy); if (!p.slots.length) p.slots = [fresh()]; p.cur = Math.max(0, Math.min(p.slots.length - 1, p.cur | 0)); });
  const pl = () => store.players[store.who], me = () => pl().slots[pl().cur], keep = () => { me().when = Date.now(); lsSet(KEY, JSON.stringify(store)); }, snd = WW.snd;
  WW.rider = () => store.who; S.pow = {}; S.mode = me().mode; await WW.loadRider(store.who);
  const starsIn = (g, w) => Object.keys(g.stars).filter(k => !w || WW.LEVELS.some(L => L.world === w && k.endsWith(L.id) && k.length === S.mode.length + L.id.length && k.startsWith(S.mode))).reduce((n, k) => n + g.stars[k].reduce((a, b) => a + b, 0), 0);
  const wonAny = id => ['easy', 'medium', 'hard'].some(m => (me().stars[m + id] || [0])[0]);
  // Two levels past the furthest one won are always open; the next world opens after 5 wins. Free-play lands open with their world.
  const inWorld = w => WW.LEVELS.filter(L => L.world === w);
  const worldOpen = w => { const i = WW.WORLDS.indexOf(w); return i === 0 || wonAnyIn(w) || inWorld(WW.WORLDS[i - 1]).filter(L => !L.sandbox && wonAny(L.id)).length >= 5; }, wonAnyIn = w => inWorld(w).some(L => wonAny(L.id));
  const goWorld = w => { S.world = me().world = w; }, lastWorld = () => { S.world = worldOpen(me().world) ? me().world : 'meadow'; }; // back to the land this game was last in
  lastWorld();
  const levelOpen = L => { if (!worldOpen(L.world)) return false; if (L.sandbox) return true; const ls = inWorld(L.world).filter(x => !x.sandbox); let far = -1; ls.forEach((x, i) => { if (wonAny(x.id)) far = i; }); return ls.indexOf(L) <= far + 2; };
  const W = () => app.screen.width, H = () => app.screen.height;
  const icon = n => WW.icon(n), setBg = (el, n) => { el.style.backgroundImage = `url(${icon(n)})`; };
  [['bHome', 'home'], ['bHelp', 'helper'], ['bGo', 'go'], ['bBuild', 'build'], ['bRetry', 'retry'], ['wBuild', 'build'], ['wMenu', 'home'], ['wNext', 'next'], ['bHint', 'help'], ['bHow', 'help'], ['meetOk', 'go']].forEach(([id, n]) => setBg($(id), n));
  setBg($('st0'), 'goal'); setBg($('st1'), 'crate'); setBg($('st2'), 'clock');
  const show = (id, on) => $(id).classList.toggle('hide', !on);

  // ---------- menu ----------
  const img = n => `<i class="pic" style="background-image:url(${icon(n)})"></i>`;
  async function menu() {
    S.screen = 'menu'; S.sim = null; clearViews(); WW.hush();
    ['hud', 'tray', 'bGo', 'acts', 'runBtns', 'win', 'pows', 'meet', 'saves', 'bays'].forEach(id => show(id, false)); show('menu', true); show('titlePic', true);
    for (const id of ['players', 'modes', 'worlds', 'levels']) $(id).innerHTML = '';
    RIDERS.forEach(r => { const b = document.createElement('button'); b.className = 'pl' + (store.who === r ? ' on' : ''); b.style.backgroundImage = `url(art/${r}-calm.webp)`; b.onclick = async () => { if (store.who === r) return saves(); store.who = r; S.mode = me().mode; lastWorld(); lsSet(KEY, JSON.stringify(store)); snd('squeak'); WW.loadRider(r); menu(); }; $('players').appendChild(b); });
    [['easy', 1], ['medium', 2], ['hard', 3]].forEach(([m, n]) => {
      const b = document.createElement('button'); b.className = 'md' + (S.mode === m ? ' on' : ''); b.innerHTML = img('seed').repeat(n);
      b.onclick = () => { S.mode = me().mode = m; keep(); snd('tap'); menu(); }; $('modes').appendChild(b);
    });
    WW.WORLDS.forEach(w => {
      const open = worldOpen(w), b = document.createElement('button'), all = inWorld(w).length * 3; b.className = 'wd' + (S.world === w ? ' on' : '') + (open ? '' : ' locked'); setBg(b, 'w-' + w);
      b.innerHTML = open ? `<b>${starsIn(me(), w)}<small>/${all}</small></b>` : img('lock'); b.onclick = () => { if (!open) return snd('no'); snd('tap'); goWorld(w); keep(); menu(); }; $('worlds').appendChild(b);
    });
    let num = 0;
    WW.LEVELS.forEach((lv, i) => {
      if (lv.world !== S.world) return; if (!lv.sandbox) num++; const open = levelOpen(lv), b = document.createElement('button'); b.className = 'lv ' + S.world + (open ? '' : ' locked'); const got = (me().stars[S.mode + lv.id] || [0, 0, 0]);
      b.innerHTML = open ? `<span>${lv.sandbox ? img('build') : num}</span><small>${got.map(x => `<i class="st ${x ? 'on' : ''}" style="background-image:url(${icon('star')})"></i>`).join('')}</small>` : img('lock');
      b.onclick = () => { if (!open) return snd('no'); snd('tap'); startLevel(i); }; $('levels').appendChild(b);
    });
    setBg($('bSound'), SND[WW.soundMode()]); setBg($('bSave'), store.who === 'hamster' ? 'hamster-calm' : store.who + '-calm');
  }
  const SND = ['music', 'sound', 'mute'];
  $('bSound').onclick = () => { WW.soundMode((WW.soundMode() + 1) % 3); setBg($('bSound'), SND[WW.soundMode()]); snd('tap'); };

  // ---------- saved games ----------
  let bin = -1; // the saved game waiting for a second tap on its bin
  function saves() {
    show('saves', true); const el = $('slots'); el.innerHTML = '';
    pl().slots.forEach((g, i) => {
      const d = document.createElement('div'); d.className = 'slot' + (i === pl().cur ? ' on' : ''); const t = new Date(g.when);
      d.innerHTML = `<b>${i + 1}</b>${img('star')}<span>${starsIn(g)}</span><em>${t.toLocaleDateString()} ${t.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</em>`;
      const btn = (n, f, cls) => { const b = document.createElement('button'); b.className = 'rnd ' + (cls || ''); if (n) setBg(b, n); else b.innerHTML = '<svg viewBox="0 0 24 24" aria-label="Copy"><rect x="4" y="3" width="11" height="14" rx="2" fill="#fff" stroke="#5b3a1a" stroke-width="2"/><rect x="9" y="7" width="11" height="14" rx="2" fill="#ffd84d" stroke="#5b3a1a" stroke-width="2"/></svg>'; b.onclick = e => { e.stopPropagation(); f(); }; d.appendChild(b); };
      if (i !== pl().cur) btn('go', () => { pl().cur = i; bin = -1; S.mode = me().mode; lastWorld(); lsSet(KEY, JSON.stringify(store)); snd('go'); show('saves', false); menu(); }); else btn('tick', () => { bin = -1; show('saves', false); });
      if (pl().slots.length < MAX) btn('', () => { bin = -1; pl().slots.push(tidy(JSON.parse(JSON.stringify(g)))); lsSet(KEY, JSON.stringify(store)); snd('place'); saves(); });
      btn('bin', () => { if (bin !== i) { bin = i; snd('no'); return saves(); } bin = -1; pl().slots.splice(i, 1); if (!pl().slots.length) pl().slots.push(fresh()); if (pl().cur > i || pl().cur >= pl().slots.length) pl().cur = Math.max(0, pl().cur - 1); S.mode = me().mode; lastWorld(); lsSet(KEY, JSON.stringify(store)); snd('snap'); menu(); saves(); }, bin === i ? 'sure' : '');
      el.appendChild(d);
    });
    show('sNew', pl().slots.length < MAX); $('ver').textContent = window.Update ? Update.about() : '';
  }
  $('bSave').onclick = () => { snd('tap'); bin = -1; saves(); }; $('sX').onclick = () => { snd('tap'); show('saves', false); };
  $('sNew').onclick = () => { pl().slots.push(fresh()); pl().cur = pl().slots.length - 1; S.mode = 'easy'; S.world = 'meadow'; lsSet(KEY, JSON.stringify(store)); snd('go'); menu(); saves(); };
  // A saved game as a file, to move it to another device (only where the browser allows downloads)
  const files = /github\.io$|^localhost$/.test(location.hostname); show('sOut', files); show('sIn', files);
  $('sOut').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({ game: 'whisker-works', save: me() })], { type: 'application/json' })); a.download = 'whisker-works-save.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
  $('sIn').onclick = () => $('sFile').click();
  $('sFile').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f || f.size > 2e5 || pl().slots.length >= MAX) return snd('no'); try { const d = JSON.parse(await f.text()); if (d.game !== 'whisker-works') throw 0; pl().slots.push(tidy(d.save)); pl().cur = pl().slots.length - 1; S.mode = me().mode; lastWorld(); lsSet(KEY, JSON.stringify(store)); snd('win'); menu(); saves(); } catch (x) { snd('no'); } };

  function drawPows() {
    const el = $('pows'); el.innerHTML = '';
    POWS.forEach(n => {
      if ((n === 'clock' || n === 'trophy' || n === 'extra') && S.level.sandbox) return; const have = me().pow[n] || 0, b = document.createElement('button'); b.className = 'pow' + (S.pow[n] ? ' on' : '') + (have || S.pow[n] ? '' : ' none'); setBg(b, n); b.innerHTML = `<b>${have}</b>`;
      b.onclick = () => { if (S.pow[n]) { S.pow[n] = false; me().pow[n]++; } else if (have > 0) { S.pow[n] = true; me().pow[n]--; } else return snd('no'); keep(); snd('tap'); drawPows(); if (n === 'extra') { if (!S.pow.extra) for (const k in S.cells) if (S.level.parts[S.cells[k].type] && left(S.cells[k].type) < 0) delete S.cells[k]; refreshBuild(); } if (n === 'clock') $('clock').textContent = Math.round(S.level.time * WW.MODES[S.mode].timeMul * (S.pow.clock ? 1.5 : 1)); }; el.appendChild(b);
    });
  }

  // ---------- level scenery ----------
  function drawLevel(lv) { // needs the level's world loaded (useWorld)
    S.level = lv; const g = L.soil; g.clear(); L.ground.clear();
    const pts = lv.ground, low = Math.min(...pts.map(p => p[1])) - 30, poly = [pts[0][0], -(pts[0][1] + 40)];
    pts.forEach(p => poly.push(p[0], -p[1])); const last = pts[pts.length - 1];
    poly.push(last[0], -(last[1] + 40), last[0] + 60, -(last[1] + 40), last[0] + 60, -low, pts[0][0] - 60, -low, pts[0][0] - 60, -(pts[0][1] + 40));
    g.poly(poly).fill({ texture: world.soil, textureSpace: 'global', matrix: new P.Matrix().scale(7 / 512, 7 / 512) });
    g.poly(poly).fill({ color: 0x3a2412, alpha: 0.12 });
    (lv.blocks || []).forEach(b => L.ground.rect(b.x - b.w / 2, -b.y - b.h / 2, b.w, b.h).fill(0xb98a55).stroke({ width: 0.06, color: 0x4a2e14 }));
    // the grassy edge follows the ground like a ribbon
    L.turf.removeChildren().forEach(v => v.destroy()); const T = world.top, up = 0.33, down = 1.17, rep = (up + down) * T.width / T.height;
    const line = [[pts[0][0], pts[0][1] + 40]].concat(pts, [[last[0], last[1] + 40]]), vs = [], uv = [], ix = []; let run = 0;
    for (let i = 0; i < line.length; i++) {
      const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
      if (i) run += Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]);
      vs.push(line[i][0] + nx * up, -(line[i][1] + ny * up), line[i][0] - nx * down, -(line[i][1] - ny * down)); uv.push(run / rep, 0.01, run / rep, 0.99);
      if (i) { const k = i * 2; ix.push(k - 2, k - 1, k, k - 1, k + 1, k); }
    }
    L.turf.addChild(new P.MeshSimple({ texture: T, vertices: new Float32Array(vs), uvs: new Float32Array(uv), indices: new Uint32Array(ix) }));
    // scenery, the same every time for a level
    L.deco.removeChildren().forEach(v => v.destroy()); L.front.removeChildren().forEach(v => v.destroy());
    let seed = lv.id.charCodeAt(0) * 31 + (+lv.id.slice(1)) * 77 + 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const KINDS = world.things;
    for (let x = pts[0][0] + 2; x < last[0] - 1; x += 2.2 + rnd() * 3.5) {
      const y = WW.groundY(lv, x), slope = Math.abs(WW.groundY(lv, x + 0.6) - WW.groundY(lv, x - 0.6)) / 1.2, kind = KINDS[Math.floor(rnd() * KINDS.length)];
      if (slope > 0.45 || (lv.goal && Math.abs(x - lv.goal[0]) < 2.5)) continue;
      const s = WW.thing(kind[0], kind[1] * (0.85 + rnd() * 0.3)); s.x = x; s.y = -(y - 0.12); if (rnd() < 0.5) s.scale.x *= -1; (kind[2] && rnd() < 0.5 ? L.front : L.deco).addChild(s);
    }
    if (lv.goal) { const s = WW.thing('goal', 4.2); s.x = lv.goal[0]; s.y = -(WW.groundY(lv, lv.goal[0]) - 0.15); L.deco.addChild(s); S.goalView = s; }
    S.crateViews = (lv.crates || []).map(c => { const s = WW.thing('crate', 1); s.anchor.set(0.5); s.x = c[0]; s.y = -c[1]; L.front.addChild(s); return s; });
    (lv.pads || []).forEach(p => { const s = WW.thing('sweet-jelly', 1.25); s.scale.x = (p[1] + 0.5) / WW.tex['sweet-jelly'].width; s.x = p[0]; s.y = -(WW.groundY(lv, p[0]) - 0.4); L.front.addChild(s); });
    S.boxViews = (lv.boxes || []).map(b => { const t = WW.tex[world.box], s = new P.Sprite(t); s.anchor.set(0.5); s.width = b[2] * 1.05; s.height = b[2] * 1.05; s.x = b[0]; s.y = -b[1]; L.front.addChild(s); return s; });
  }
  function drawGrid() {
    const g = L.grid, q = S.level.grid; g.clear(); g.visible = true;
    g.roundRect(q.x - 0.12, -(q.y + q.h) - 0.12, q.w + 0.24, q.h + 0.24, 0.2).fill({ color: 0x2f6fb8, alpha: 0.55 }).stroke({ width: 0.07, color: 0xffffff, alpha: 0.9 });
    for (let i = 1; i < q.w; i++) g.moveTo(q.x + i, -q.y).lineTo(q.x + i, -(q.y + q.h));
    for (let j = 1; j < q.h; j++) g.moveTo(q.x, -(q.y + j)).lineTo(q.x + q.w, -(q.y + j));
    g.stroke({ width: 0.035, color: 0xffffff, alpha: 0.7 });
  }
  function clearViews() { L.parts.removeChildren().forEach(v => v.destroy({ children: true })); S.views = []; S.bits = []; L.fx.clear(); }

  // ---------- building ----------
  const bays = () => S.level.sandbox ? me().bays[S.level.id] = me().bays[S.level.id] || { cur: 0, m: [null, null, null] } : null;
  function fillGrid() {
    const b = bays(), m = b && b.m[b.cur]; S.cells = {};
    if (m) m.forEach(([t, r, x, y]) => { S.cells[x + ',' + y] = { type: t, rot: r }; }); else (S.level.start || []).forEach(c => { S.cells[c.cx + ',' + c.cy] = { type: c.type, rot: c.rot || 0 }; });
  }
  function keepMachine() { // as soon as anything on the grid changes
    const b = bays(); if (!b) return; const now = Object.keys(S.cells).map(k => [S.cells[k].type, S.cells[k].rot, ...k.split(',').map(Number)]);
    if (JSON.stringify(now) !== JSON.stringify(b.m[b.cur]) && (b.m[b.cur] || now.length > S.level.start.length)) { b.m[b.cur] = now; keep(); drawBays(); }
  }
  function drawBays() {
    const b = bays(), el = $('bays'); show('bays', !!b && S.screen === 'build'); if (!b) return; el.innerHTML = '';
    b.m.forEach((m, i) => { const e = document.createElement('button'); e.className = 'bay' + (i === b.cur ? ' on' : ''); e.textContent = i + 1; e.setAttribute('aria-label', 'Machine ' + (i + 1)); if (m && m.length > 1) e.insertAdjacentHTML('beforeend', img('build'));
      e.onclick = () => { if (S.drag || i === b.cur) return; b.cur = i; keep(); snd('tap'); fillGrid(); refreshBuild(); drawBays(); }; el.appendChild(e); });
  }
  async function startLevel(i) {
    S.li = i; const lv = WW.LEVELS[i]; await Promise.all([useWorld(lv.world), WW.loadRider(store.who)]); goWorld(lv.world); keep(); show('titlePic', false); drawLevel(lv); fillGrid(); S.pow = {};
    S.hint = lv.world === 'meadow' && i < 3 && !Object.keys(me().stars).some(k => k.endsWith(lv.id) && me().stars[k][0]); $('bHint').classList.toggle('on', S.hint);
    show('menu', false); build(true); meet(lv);
  }
  // The first time a child gets a new part, a card says what it does
  const MEET = { fan: 'Blows your machine along. Tap it on the grid to turn it, and tap its button to switch it on.', balloon: 'Lifts your machine up. Tap its button to pop one when you want to come down.', pwheel: 'A wheel with an engine. Its button makes it go. Good for hills.', bottle: 'A rocket! One tap and it fizzes off. It only works once.', prop: 'Pulls hard, and pulls best when you are flying.', wing: 'Holds you up in the air when you go fast.', bellows: 'Gives a little puff each time you tap. Tap, tap, tap!', popper: 'BANG! Throws everything near it into the air.', umbrella: 'Open it to fall slowly.', spring: 'Bendy and bouncy. Soaks up bumps.',
    girder: 'Strong and heavy. It is very hard to break.', rotor: 'Lifts you straight up and keeps you level. Tap again to come down.', sucker: 'A slow engine wheel that sticks to steep hills and ice.', sledge: 'Slides beautifully on snow and slopes. Put it underneath.', glove: 'Punches what is in front of it and throws you back. Point it at the ground to jump!', dryer: 'A very strong fan.', sandbag: 'Heavy. It holds balloons down. Tap to drop it and up you go!', jar: 'Deliver this jar of seeds to the sunflower. On two and three seeds it can smash, so drive gently.' };
  function meet(lv) {
    if (lv.sandbox) return; const news = Object.keys(lv.parts).concat(lv.cargo ? ['jar'] : []).filter(t => MEET[t] && lv.helper.some(c => c.type === t) && !me().met[t]); if (!news.length) return;
    $('meetRows').innerHTML = news.slice(0, 3).map(t => `<div class="mrow">${img(t)}<p>${MEET[t]}</p></div>`).join(''); news.forEach(t => { me().met[t] = 1; }); keep(); show('meet', true); snd('star');
  }
  $('meetOk').onclick = () => { snd('tap'); show('meet', false); };
  function left(type) { const used = Object.values(S.cells).filter(c => c.type === type).length; return (S.level.parts[type] || 0) + (S.pow.extra && S.level.parts[type] ? 1 : 0) - used; }
  function buildCam() { const q = S.level.grid, s = Math.min(H() * 0.52 / q.h, W() * 0.55 / q.w, H() / 6); return { x: q.x + q.w / 2, y: q.y + q.h / 2 - (H() * 0.09) / s, s }; }
  function build(first) {
    S.screen = 'build'; S.sim = null; clearViews(); WW.hush(); drawGrid(); S.crateViews.forEach(v => { v.visible = true; }); (S.level.boxes || []).forEach((b, i) => { const v = S.boxViews[i]; v.x = b[0]; v.y = -b[1]; v.rotation = 0; });
    ['hud', 'tray', 'bGo', 'pows', 'helpers'].forEach(id => show(id, true)); ['acts', 'runBtns', 'win', 'menu'].forEach(id => show(id, false)); show('bHelp', true); drawPows(); drawBays();
    const sb = !!S.level.sandbox; setBg($('st0'), sb ? 'crate' : 'goal'); setBg($('st2'), sb ? 'crate' : 'clock'); show('clock', !sb);
    $('clock').textContent = Math.round(S.level.time * WW.MODES[S.mode].timeMul * (S.pow.clock ? 1.5 : 1)); $('clock').classList.remove('late');
    ['st0', 'st1', 'st2'].forEach(id => $(id).classList.remove('on'));
    const t = buildCam();
    if (first && S.level.goal) { S.cam = { x: S.level.goal[0], y: S.level.goal[1] + 2, s: H() / 13 }; S.fly = { from: Object.assign({}, S.cam), to: t, t: -0.9, d: 2.2 }; } else S.fly = { from: Object.assign({}, S.cam), to: t, t: 0, d: 0.6 };
    refreshBuild();
  }
  function refreshBuild() {
    L.parts.removeChildren().forEach(v => v.destroy({ children: true }));
    const q = S.level.grid;
    for (const k in S.cells) { const [cx, cy] = k.split(',').map(Number), c = S.cells[k], v = WW.partView(c.type, c.rot); v.x = q.x + cx + 0.5; v.y = -(q.y + cy + 0.5); if (v.arrow) v.arrow.visible = true; L.parts.addChild(v); c.view = v; }
    const tray = $('tray'); tray.innerHTML = '';
    WW.ORDER.filter(t => S.level.parts[t]).forEach(t => {
      const n = left(t), b = document.createElement('div'); b.className = 'item' + (n ? '' : ' none'); b.dataset.t = t; setBg(b, t); b.innerHTML = `<b>${n}</b>`;
      tray.appendChild(b);
    });
    $('bGo').classList.toggle('no', !Object.values(S.cells).some(c => c.type === 'hamster')); keepMachine();
  }
  const toWorld = (px, py) => ({ x: (px - wc.x) / wc.scale.x, y: -(py - wc.y) / wc.scale.y });
  function cellAt(px, py) { const w = toWorld(px, py), q = S.level.grid, cx = Math.floor(w.x - q.x), cy = Math.floor(w.y - q.y); return cx >= 0 && cy >= 0 && cx < q.w && cy < q.h ? cx + ',' + cy : null; }
  // The tray: a part comes with the finger at once. When there are more parts than fit, sliding along the tray
  // scrolls it and the part comes once the finger leaves the top of the tray, however flat the movement.
  // The browser's own scrolling is off (style.css), because it takes the finger away in the middle of a drag.
  let slide = null;
  const pull = (e, t) => { if (left(t) > 0) { snd('lift'); beginDrag(e, { type: t, rot: WW.PART[t].rot0 || 0 }, null); } else snd('no'); };
  $('tray').addEventListener('pointerdown', e => {
    if (S.screen !== 'build' || S.drag || slide) return;
    const tray = $('tray'), item = e.target.closest('.item'), t = item && item.dataset.t;
    if (tray.scrollWidth <= tray.clientWidth + 2) { if (t) pull(e, t); return; }
    e.preventDefault(); slide = { id: e.pointerId, t, x: e.clientX, from: tray.scrollLeft, top: tray.getBoundingClientRect().top }; if (t && !left(t)) snd('no');
  });
  window.addEventListener('pointermove', e => {
    if (!slide || e.pointerId !== slide.id) return;
    if (slide.t && e.clientY < slide.top && S.screen === 'build' && !S.drag) { const t = slide.t; slide = null; if (left(t) > 0) pull(e, t); return; }
    $('tray').scrollLeft = slide.from + slide.x - e.clientX;
  });
  for (const end of ['pointerup', 'pointercancel']) window.addEventListener(end, e => { if (slide && e.pointerId === slide.id) slide = null; });
  function beginDrag(e, part, from) {
    e.preventDefault(); const v = WW.partView(part.type, part.rot); v.alpha = 0.9; v.scale.set(1.15); L.parts.addChild(v);
    S.drag = { id: e.pointerId, part, from, v, sx: e.clientX, sy: e.clientY, moved: !from }; moveDrag(e);
  }
  function moveDrag(e) {
    const d = S.drag; if (!d || e.pointerId !== d.id) return; if (Math.hypot(e.clientX - d.sx, e.clientY - d.sy) > 10) d.moved = true;
    if (!d.moved) return; const w = toWorld(e.clientX, e.clientY - (e.pointerType === 'touch' ? H() * 0.07 : 0)); d.v.x = w.x; d.v.y = -w.y; d.px = e.clientX; d.py = e.clientY - (e.pointerType === 'touch' ? H() * 0.07 : 0);
  }
  function endDrag(e) {
    const d = S.drag; if (!d || e.pointerId !== d.id) return; // a second finger or a resting palm changes nothing
    S.drag = null;
    if (!d.moved) { // a tap on a placed part turns it
      if (WW.PART[d.part.type].rot) { d.part.rot = (d.part.rot + 1) % 4; snd('turn'); } S.cells[d.from] = d.part; return refreshBuild();
    }
    const k = cellAt(d.px, d.py); snd(k || d.part.type === 'hamster' ? 'place' : 'lift');
    if (k && !S.cells[k]) S.cells[k] = { type: d.part.type, rot: d.part.rot };
    else if (k && d.from && S.cells[k]) { S.cells[d.from] = S.cells[k]; S.cells[k] = { type: d.part.type, rot: d.part.rot }; } // swap
    else if (d.from && (d.part.type === 'hamster' || d.part.type === 'jar' || k)) S.cells[d.from] = { type: d.part.type, rot: d.part.rot }; // the hamster never leaves the grid
    refreshBuild();
  }
  app.canvas.addEventListener('pointerdown', e => {
    if (S.screen !== 'build' || S.drag) return; const k = cellAt(e.clientX, e.clientY);
    if (k && S.cells[k]) { const part = S.cells[k]; delete S.cells[k]; if (part.view) part.view.visible = false; beginDrag(e, { type: part.type, rot: part.rot }, k); }
  });
  window.addEventListener('pointermove', moveDrag); window.addEventListener('pointerup', endDrag); window.addEventListener('pointercancel', endDrag);
  $('bHelp').onclick = () => { if (S.screen !== 'build') return; snd('go'); S.cells = {}; S.level.helper.forEach(c => { S.cells[c.cx + ',' + c.cy] = { type: c.type, rot: c.rot || 0 }; }); refreshBuild(); };

  // ---------- driving ----------
  function go() {
    const cells = Object.keys(S.cells).map(k => { const [cx, cy] = k.split(',').map(Number); return { type: S.cells[k].type, rot: S.cells[k].rot, cx, cy }; });
    if (!cells.some(c => c.type === 'hamster')) return;
    S.screen = 'run'; clearViews(); L.grid.visible = false; S.acc = 0;
    const m = WW.MODES[S.mode]; S.sim = new WW.Sim(S.level, cells, { breakForce: S.pow.glue ? 1e9 : m.breakForce, turbo: S.pow.turbo ? 1.5 : 1, magnet: S.pow.magnet ? 2.5 : 0, chute: S.pow.chute }); S.limit = S.level.time * m.timeMul * (S.pow.clock ? 1.5 : 1); snd('go');
    S.views = S.sim.parts.map(p => { const v = WW.partView(p.type, p.rot); L.parts.addChild(v); v.part = p; return v; });
    S.hv = S.views.find(v => v.part.type === 'hamster'); L.parts.addChild(S.hv); S.mood = { m: 'calm', t: 0 };
    S.crateViews.forEach(v => { v.visible = true; }); $('win').classList.remove('champ');
    ['tray', 'bGo', 'win', 'pows', 'bHelp', 'bays'].forEach(id => show(id, false)); S.planI = 0; S.plan = (S.level.plan || S.sim.actions().filter(a => a.kind === 'toggle').map(a => '0.3:' + a.type).join(',')).split(',').filter(Boolean).map(x => ({ t: +x.split(':')[0], k: x.split(':')[1] })); S.vy = 0; ['acts', 'runBtns'].forEach(id => show(id, true)); $('bRetry').classList.remove('pulse');
    const acts = $('acts'); acts.innerHTML = ''; S.actEls = {};
    S.sim.actions().forEach(a => {
      const b = document.createElement('button'); b.className = 'act'; setBg(b, a.type); if (a.kind === 'once' || a.kind === 'pop') b.innerHTML = `<b>${a.left}</b>`;
      b.onpointerdown = e => { e.preventDefault(); if (S.sim && S.screen === 'run') { S.sim.act(a.type); if (S.plan[S.planI] && S.plan[S.planI].k === a.type) S.planI++; } }; acts.appendChild(b); S.actEls[a.type] = b;
    });
  }
  function mood(m, hold) { if (S.mood.m === m) { S.mood.t = Math.max(S.mood.t, hold || 0); return; } if (S.mood.t > 0 && m !== 'dizzy' && m !== 'cheer') return; S.mood = { m, t: hold || 0 }; S.hv.mood(m); if (m === 'cheer') snd('squeak'); if (m === 'worried') snd('uhoh'); if (m === 'dizzy') snd('dizzy'); }
  function burst(x, y, n, cols, sp) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = sp * (0.4 + Math.random()); S.bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v + 2, life: 0.6 + Math.random() * 0.7, c: cols[i % cols.length], r: 0.06 + Math.random() * 0.08 }); } }
  const CONF = [0xe8412f, 0xf6c93b, 0x49b36b, 0x3d7fd9, 0x8e56d9, 0xffffff];
  function events() {
    const s = S.sim; for (const e of s.ev) {
      snd(e.k);
      if (e.k === 'pop') burst(e.x, e.y, 10, [0xe8412f, 0xffffff], 5);
      if (e.k === 'bang') { burst(e.x, e.y, 60, CONF, 9); mood('dizzy', 1.5); }
      if (e.k === 'snap') { burst(e.x, e.y, 6, [0xe2b877, 0xffffff], 4); mood('dizzy', 1.2); }
      if (e.k === 'smash') { burst(e.x, e.y, 40, [0x4a3b2a, 0xf0e2c0, 0xbfe0f0], 7); mood('dizzy', 9); }
      if (e.k === 'crate') { burst(e.x, e.y, 24, [0xf6c93b, 0xffffff], 6); S.crateViews[s.crates.findIndex(c => c.x === e.x && c.y === e.y)].visible = false; mood('cheer', 1); }
      if (e.k === 'win') win();
    } s.ev.length = 0;
  }
  // after a world's tenth level comes the next world's first
  const nextLevel = () => { let i = S.li + 1; while (i < WW.LEVELS.length && WW.LEVELS[i].sandbox) i++; return WW.LEVELS[Math.min(i, WW.LEVELS.length - 1)]; };
  function win() {
    mood('cheer', 99); const gx = S.level.goal ? S.level.goal[0] : S.sim.hamster.body.getPosition().x, gy = S.level.goal ? S.level.goal[1] + 1.5 : S.sim.hamster.body.getPosition().y; burst(gx, gy, 80, CONF, 9);
    const s = S.sim; s.level = Object.assign({}, s.level, { time: S.limit }); const st = s.stars().map(Number), key = S.mode + S.level.id, old = me().stars[key] || [0, 0, 0];
    const newStars = st.filter((x, i) => x && !old[i]).length, prize = []; for (let i = 0; i < newStars * (S.pow.trophy ? 2 : 1); i++) { const n = POWS[Math.floor(Math.random() * POWS.length)]; me().pow[n]++; prize.push(n); }
    me().stars[key] = old.map((o, i) => Math.max(o, st[i])); S.pow = {}; keep();
    setTimeout(() => {
      if (S.screen !== 'run' || S.sim !== s) return; S.screen = 'won'; show('acts', false); show('runBtns', false); show('win', true); show('wNext', S.li + 1 < WW.LEVELS.length && !S.level.sandbox && levelOpen(nextLevel()));
      $('winStars').innerHTML = st.map(x => `<i class="st ${x ? 'on' : ''}" style="background-image:url(${icon('star')})"></i>`).join('') + prize.map(n => `<i class="st on prize" style="background-image:url(${icon(n)})"></i>`).join('');
      [...$('winStars').children].forEach((el, i) => setTimeout(() => { el.classList.add('show'); if (el.classList.contains('on')) snd('star'); }, 150 + i * 350));
    }, 1300);
  }
  $('bGo').onclick = () => { if ($('bGo').classList.contains('no')) return snd('no'); go(); }; $('bBuild').onclick = () => { snd('tap'); build(); }; $('bRetry').onclick = go; $('wBuild').onclick = () => { snd('tap'); build(); };
  $('bHome').onclick = () => { POWS.forEach(n => { if (S.pow[n]) me().pow[n]++; }); S.pow = {}; keep(); snd('tap'); menu(); }; $('wMenu').onclick = () => { snd('tap'); menu(); }; $('wNext').onclick = () => { snd('tap'); startLevel(WW.LEVELS.indexOf(nextLevel())); };

  // ---------- every frame ----------
  app.ticker.add(tk => {
    const dt = Math.min(tk.deltaMS / 1000, 0.05), s = S.sim;
    if (s && (S.screen === 'run' || S.screen === 'won')) {
      S.acc += dt; let n = 0; while (S.acc >= 1 / 60 && n++ < 3) { s.step(1 / 60); S.acc -= 1 / 60; } if (n >= 3) S.acc = 0;
      events();
      for (const v of S.views) {
        const p = v.part; if (!p.alive) { v.visible = false; continue; }
        const b = p.body.getPosition(); v.x = b.x; v.y = -b.y; v.rotation = -p.body.getAngle();
        if (p.type === 'sandbag' && p.spent && p.alive) v.alpha = 0.9;
        if (v.spin) v.spin.scale.y = v.spin.k * (p.on ? Math.cos(s.t * 40) : 1); v.setOn(p.on);
        if (p.type === 'bottle' && p.on && Math.random() < 0.8) { const d = s.dir(p); S.bits.push({ x: b.x - d.x * 0.5, y: b.y - d.y * 0.5, vx: -d.x * 5 + Math.random() - 0.5, vy: -d.y * 5 + Math.random() - 0.5, life: 0.5, c: 0xffffff, r: 0.1 }); }
        if ((p.type === 'fan' || p.type === 'prop' || p.type === 'dryer') && p.on && Math.random() < 0.25) { const d = s.dir(p); S.bits.push({ x: b.x - d.x * 0.6, y: b.y - d.y * 0.6 + (Math.random() - 0.5) * 0.6, vx: -d.x * 6, vy: -d.y * 6, life: 0.3, c: 0xffffff, r: 0.04 }); }
      }
      s.boxes.forEach((b, i) => { const v = S.boxViews[i], q = b.body.getPosition(); v.x = q.x; v.y = -q.y; v.rotation = -b.body.getAngle(); });
      const hb = s.hamster.body, hp = hb.getPosition(), hvv = hb.getLinearVelocity();
      if (S.screen === 'run') {
        const live = t => s.parts.some(p => p.alive && p.on && p.type === t), sp0 = hvv.length(), high = hp.y - WW.groundY(S.level, hp.x) > 2.4;
        WW.hum('fan', live('fan') || live('prop') || live('dryer') || live('rotor') ? 1 : 0); WW.hum('motor', live('pwheel') || live('sucker') ? 1 : 0, 30 + sp0 * 4); WW.hum('fizz', live('bottle') ? 1 : 0);
        WW.hum('roll', high ? 0 : sp0 / 9, 150 + sp0 * 25); WW.hum('wind', high ? sp0 / 12 : sp0 / 30, 900 + sp0 * 90);
        if (S.vy < -4.5 && hvv.y > S.vy + 3.5) snd('thud', -S.vy); S.vy = hvv.y;
      } else WW.hush();
      S.mood.t -= dt; if (!s.won) { if (s.lost) mood('dizzy', 9); else if (hvv.y < -7 || Math.abs(hb.getAngularVelocity()) > 5) mood('worried', 0.4); else if (hvv.length() > 6) mood('cheer', 0.3); else mood('calm'); }
      for (const a of s.actions()) { const el = S.actEls[a.type]; if (!el) continue; el.classList.toggle('on', a.on); el.classList.toggle('spent', a.kind !== 'toggle' && a.kind !== 'tap' && a.left === 0); if (el.firstChild) el.firstChild.textContent = a.left; }
      if (S.screen === 'run') {
        const leftT = S.limit - (s.won ? s.winTime : s.t); $('clock').textContent = Math.max(0, Math.ceil(leftT)); $('clock').classList.toggle('late', leftT <= 0);
        if (S.level.sandbox) s.crates.forEach((c, i) => $('st' + i).classList.toggle('on', c.got)); else { $('st0').classList.toggle('on', s.won); $('st1').classList.toggle('on', s.crates.every(c => c.got)); $('st2').classList.toggle('on', s.won && leftT >= 0); }
        $('bRetry').classList.toggle('pulse', !s.won && (s.lost || (s.t > 2.5 && s.stillFor > 2.5)));
        const sp = hvv.length(), ts = H() / ((H() < 520 ? 8.5 : 11) + Math.min(5, sp * 0.35)), k = 1 - Math.pow(0.02, dt);
        S.cam.x += (hp.x + hvv.x * 0.35 + 2 - S.cam.x) * k; S.cam.y += (Math.max(hp.y, s.minY + 14) + 1 - S.cam.y) * k; S.cam.s += (ts - S.cam.s) * k * 0.5;
      }
    }
    if (S.fly) { const f = S.fly; f.t += dt; const u = Math.max(0, Math.min(1, f.t / f.d)), e = u * u * (3 - 2 * u); for (const a of ['x', 'y', 's']) S.cam[a] = f.from[a] + (f.to[a] - f.from[a]) * e; if (u >= 1) S.fly = null; }
    else if (S.screen === 'build') S.cam = buildCam();
    // particles
    const fx = L.fx; fx.clear();
    S.bits = S.bits.filter(b => { b.life -= dt; b.vy -= 9 * dt; b.x += b.vx * dt; b.y += b.vy * dt; if (b.life > 0) fx.circle(b.x, -b.y, b.r).fill({ color: b.c, alpha: Math.min(1, b.life * 2) }); return b.life > 0; });
    if (S.drag && S.drag.moved) { const k = cellAt(S.drag.px, S.drag.py); if (k) { const [cx, cy] = k.split(',').map(Number), q = S.level.grid; fx.rect(q.x + cx, -(q.y + cy + 1), 1, 1).fill({ color: 0xffffff, alpha: 0.35 }); } }
    wc.scale.set(S.cam.s); wc.x = W() / 2 - S.cam.x * S.cam.s; wc.y = H() / 2 + S.cam.y * S.cam.s;
    // sky stays put, the two rows of hills drift at different speeds
    const w = W(), h = H(), sk = Math.max(w / sky.texture.width, h / sky.texture.height); sky.scale.set(sk); sky.x = (w - sky.texture.width * sk) / 2; sky.y = (h - sky.texture.height * sk) * 0.3;
    const lift = Math.max(-h * 0.2, Math.min(h * 0.25, (S.cam.y - 4) * 5));
    for (const [sp, par, sc, top] of [[hills2, 0.06, 0.55, 0.5], [hills, 0.16, 0.86, 0.55]]) {
      const ts = h * sc * 0.5 / sp.texture.height; sp.tileScale.set(ts); sp.width = w; sp.height = sp.texture.height * ts; sp.y = h * top + lift * (par * 6); sp.tilePosition.x = -S.cam.x * S.cam.s * par;
    }
    S.crateViews && S.crateViews.forEach((v, i) => { v.rotation = Math.sin(performance.now() / 500 + i) * 0.12; });
  });
  // ---------- showing how: a hand that points at the next thing to do ----------
  const hand = $('hand'), mid = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  function hintTarget() {
    if (!S.hint || S.drag || S.fly || !$('meet').classList.contains('hide')) return null;
    if (S.screen === 'build') {
      const q = S.level.grid;
      for (const c of S.level.helper) {
        const have = S.cells[c.cx + ',' + c.cy], to = [wc.x + (q.x + c.cx + 0.5) * S.cam.s, wc.y - (q.y + c.cy + 0.5) * S.cam.s];
        if (!have) { const el = [...$('tray').children].find(e => e.dataset.t === c.type); if (!el || left(c.type) <= 0) continue; return { from: mid(el), to }; }
        if (have.type === c.type && (have.rot || 0) !== (c.rot || 0)) return { to };
      }
      return { to: mid($('bGo')) };
    }
    if (S.screen === 'run' && S.sim && !S.sim.won) {
      const s = S.sim, step = S.plan[S.planI];
      if (s.lost || (s.t > 2.5 && s.stillFor > 2.5 && !step)) return { to: mid($('bRetry')) };
      if (step && s.t >= step.t - 0.2 && S.actEls[step.k]) return { to: mid(S.actEls[step.k]) };
    }
    return null;
  }
  let handT = 0, handKey = '';
  app.ticker.add(tk => {
    const h = hintTarget(); if (!h) { hand.classList.add('hide'); handKey = ''; return; }
    const key = JSON.stringify(h).replace(/\.\d+/g, ''); if (key !== handKey) { handKey = key; handT = 0; } handT += tk.deltaMS / 1000;
    let x, y, press = 1, alpha = 1;
    if (h.from) { const u = (handT % 2.1) / 2.1, m = Math.max(0, Math.min(1, (u - 0.25) / 0.45)), e = m * m * (3 - 2 * m); x = h.from[0] + (h.to[0] - h.from[0]) * e; y = h.from[1] + (h.to[1] - h.from[1]) * e; press = u > 0.12 && u < 0.8 ? 0.85 : 1; alpha = u < 0.06 ? u / 0.06 : u > 0.9 ? (1 - u) / 0.1 : 1; }
    else { const u = (handT % 0.9) / 0.9; x = h.to[0]; y = h.to[1]; press = u < 0.3 ? 0.82 : 1; }
    hand.classList.remove('hide'); hand.style.opacity = alpha; hand.style.transform = `translate(${x - H() * 0.033}px,${y - H() * 0.011}px) scale(${press})`;
  });
  $('bHint').onclick = () => { S.hint = !S.hint; $('bHint').classList.toggle('on', S.hint); snd('tap'); };
  // How to play: one level worked through step by step, each page a real picture of the game (made by tools/lab/howshots.mjs)
  const HOW = [["The aim", "Your hamster wants to reach the giant sunflower at the far end of the land. It can't walk there, so you build it a machine to ride."], ["Build", "Parts wait at the bottom. Drag them onto the blue grid, next to your hamster. Parts that touch each other stick together."], ["Make it roll", "Here two frames each hold a wheel, with the hamster in between. Wheels go at the bottom so they touch the ground. Then press the green button."], ["It flopped? Good!", "This one has no wheels, so it just sits there. Nothing is lost. Press the hammer to go back and change your machine, or the orange arrow to try the same one again."], ["Fixed", "With wheels on, it rolls down the hill by itself. Drive through the star crate on the way for an extra star."], ["Stars", "Touch the sunflower and you win. One star for getting there, one for the star crate, and one for beating the clock at the top. Each new star wins a power-up."], ["Parts that push", "On flat ground a machine needs a push. Fans, bottles, bellows and propellers push the way their white arrow points. Tap one on the grid to turn it."], ["Switch it on", "Parts that do something get a round button while you drive. Tap it to switch a fan on or off, pop a balloon or fire a bottle, at the moment you choose."], ["Help", "The blue ? shows a hand pointing at the next move. The mole builds a machine that works. On the left are power-ups: glue stops breaks, the magnet grabs crates, lightning makes engines stronger, the clock gives more time, the umbrella lets you land softly, the cog gives you one more of every part, and the cup doubles your prizes."]];
  // The very first time, just three short pages. The rest waits behind the blue ?
  const FIRST = [["The aim", "Get your hamster to the giant sunflower!"], ["Build", "Drag parts onto the blue grid, next to your hamster."], ["Go!", "Wheels go at the bottom. Press the green button."]];
  let howI = 0, pages = HOW; HOW.forEach((x, i) => { new Image().src = `art/how/${i + 1}.webp`; });
  function how(i, which) {
    if (which) pages = which; howI = Math.max(0, Math.min(pages.length - 1, i)); show('how', true); $('how').classList.toggle('short', pages === FIRST);
    $('howT').textContent = (howI + 1) + '. ' + pages[howI][0]; $('howPic').src = `art/how/${howI + 1}.webp`; $('howText').textContent = pages[howI][1];
    $('howDots').innerHTML = pages.map((x, k) => `<i class="${k === howI ? 'on' : ''}"></i>`).join(''); $('howBack').classList.toggle('off', howI === 0);
  }
  const howClose = () => { show('how', false); lsSet('ww-how-2', '1'); };
  setBg($('howNext'), 'go'); setBg($('howBack'), 'go');
  $('howNext').onclick = () => { snd('tap'); if (howI === pages.length - 1) howClose(); else how(howI + 1); }; $('howBack').onclick = () => { snd('tap'); how(howI - 1); };
  $('howX').onclick = () => { snd('tap'); howClose(); }; $('bHow').onclick = () => { snd('tap'); how(0, HOW); };
  WW.S = S; WW.go = go; WW.startLevel = startLevel; WW.build = build; WW.menu = menu;
  drawLevel(WW.LEVELS[0]); S.cam = { x: 8, y: 5, s: H() / 16 }; WW.save = () => store; await menu(); if (!lsGet('ww-how-2')) how(0, FIRST); window.done = true;
})();
