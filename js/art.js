// Whisker Works: how everything looks. Painted pictures from art/, cut out by tools/slice.py.
// Every part sits in one grid square: sizes below are in squares. Parts that push are painted so they push RIGHT.
(function (G) {
  const WW = G.WW, P = G.PIXI;
  const NAMES = ['frame', 'wheel', 'pwheel', 'fan', 'balloon', 'bottle', 'spring', 'umbrella', 'bellows', 'prop', 'wing', 'popper', 'umbrella-shut',
    'girder', 'rotor', 'sucker', 'sledge', 'glove', 'dryer', 'sandbag', 'jar', 'sunflower', 'crate'];
  // Each world has its own folder (sky, hills, soil, top) and its own things: [picture, height, may stand in front]
  const WORLD = {
    meadow: { things: [['tree', 5.2, 0], ['bush', 1.5, 0], ['flowers', 1.1, 1], ['rock', 1.0, 0], ['toadstool', 0.8, 1], ['fence', 1.3, 0], ['tree', 4.4, 0], ['bush', 1.2, 1]], far: 0xcfe8e0, box: 'junk-washer' },
    junk: { things: [['junk-tyres', 2.2, 0], ['junk-barrel', 1.6, 0], ['junk-cone', 1.0, 1], ['junk-signpost', 2.6, 0], ['junk-pallet', 1.7, 0], ['junk-chair', 1.8, 0], ['junk-cogs', 1.1, 1], ['junk-bath', 1.4, 0], ['junk-trolley', 1.7, 0]], far: 0xe8cfae, box: 'junk-washer' },
    snow: { things: [['snow-pine', 5.0, 0], ['snow-snowman', 2.0, 0], ['snow-igloo', 2.2, 0], ['snow-ice', 1.6, 0], ['snow-toboggan', 1.7, 0], ['snow-fence', 1.3, 0], ['snow-logs', 1.2, 1], ['snow-lamp', 3.4, 0], ['snow-pine', 4.0, 0], ['snow-bush', 1.3, 1], ['snow-sign', 1.6, 0]], far: 0xdcebf7, box: 'snow-ice' },
    sweet: { things: [['sweet-lolly', 4.2, 0], ['sweet-cane', 2.6, 0], ['sweet-cupcake', 1.8, 0], ['sweet-cookie', 1.8, 0], ['sweet-men', 1.2, 0], ['sweet-doughnut', 1.6, 0], ['sweet-gums', 1.1, 1], ['sweet-sign', 1.7, 0], ['sweet-lolly', 3.2, 0]], far: 0xffe2ec, box: 'sweet-choc' },
  };
  WW.tex = {};
  const get = async n => { if (!WW.tex[n]) WW.tex[n] = await P.Assets.load('art/' + n + '.webp'); };
  WW.loadArt = () => Promise.all(NAMES.map(get));
  WW.loadRider = r => Promise.all(['calm', 'cheer', 'worried', 'dizzy'].map(m => get(r + '-' + m)));
  // Worlds load when first visited, so the game starts quickly.
  WW.loadWorld = async function (w) {
    const d = WORLD[w]; await Promise.all(['sky', 'hills', 'soil', 'top'].map(n => get(w + '/' + n)).concat(d.things.map(t => get(t[0])), get(d.box), w === 'sweet' ? get('sweet-jelly') : 0));
    WW.tex[w + '/soil'].source.style.addressMode = 'repeat';
    for (const n of ['top', 'hills']) { const st = WW.tex[w + '/' + n].source.style; st.addressModeU = 'repeat'; st.addressModeV = 'clamp-to-edge'; }
    return Object.assign({ sky: WW.tex[w + '/sky'], hills: WW.tex[w + '/hills'], soil: WW.tex[w + '/soil'], top: WW.tex[w + '/top'] }, d);
  };
  // w or h: size in squares. ox, oy: nudge. a: turn (radians) to straighten a picture painted at a slant.
  const SPEC = {
    frame: { w: 1.02 }, wheel: { w: 0.98 }, pwheel: { w: 0.98 }, fan: { h: 0.98, flip: true }, balloon: { w: 0.8, oy: 0.2 }, bottle: { w: 1.0, a: 0.1 },
    spring: { h: 0.98 }, umbrella: { w: 1.5, oy: 0.08 }, bellows: { w: 1.02, a: 0.3 }, prop: { h: 1.05, ox: 0.2 }, wing: { w: 1.08, a: -0.19 }, popper: { w: 0.88, ay: 0.4 }, 'umbrella-shut': { h: 1.0 },
    girder: { w: 1.02 }, rotor: { w: 2.1, oy: 0.12 }, sucker: { w: 1.02 }, sledge: { w: 1.1, oy: 0.26 }, glove: { w: 1.05 }, dryer: { w: 1.0, oy: 0.06 }, sandbag: { h: 0.96 }, jar: { h: 0.96 },
    hamster: { h: 1.12, oy: -0.04 },
  };
  function sprite(name, spec) {
    const t = WW.tex[name], s = new P.Sprite(t); s.anchor.set(0.5);
    const k = spec.w ? spec.w / t.width : spec.h / t.height; s.scale.set(k); s.x = spec.ox || 0; s.y = spec.oy || 0; s.rotation = spec.a || 0; s.k = k; if (spec.ay) s.anchor.y = spec.ay; if (spec.flip) s.scale.x = -k;
    return s;
  }
  // A part's picture. The inner 'turn' container is rotated to show which way the part pushes.
  WW.partView = function (type, rot) {
    const c = new P.Container(), turn = new P.Container(); c.addChild(turn); c.turn = turn; c.type = type;
    turn.rotation = -(rot || 0) * Math.PI / 2;
    if (type === 'hamster') {
      const m = {}; for (const n of ['calm', 'cheer', 'worried', 'dizzy']) { m[n] = sprite(WW.rider() + '-' + n, SPEC.hamster); m[n].visible = n === 'calm'; turn.addChild(m[n]); }
      c.mood = n => { for (const k in m) m[k].visible = k === n; }; c.setOn = () => { }; return c;
    }
    const s = sprite(type, SPEC[type]); turn.addChild(s); c.mood = () => { };
    if (type === 'sledge') { const legs = new P.Graphics(); for (const x of [-0.27, 0.27]) legs.rect(x - 0.07, -0.52, 0.14, 0.72); legs.fill(0x9a6230).stroke({ width: 0.04, color: 0x4a2e14 }); turn.addChildAt(legs, 0); } // posts that hold the machine up
    if (type === 'prop') c.spin = s;
    if (type === 'umbrella') { const shut = sprite('umbrella-shut', SPEC['umbrella-shut']); turn.addChild(shut); c.setOn = on => { s.visible = on; shut.visible = !on; }; c.setOn(false); }
    else if (type === 'rotor') c.setOn = on => { s.scale.x = s.k * (on ? Math.cos(performance.now() / 22) : 1); };
    else if (type === 'fan' || type === 'dryer') c.setOn = on => { s.rotation = on ? Math.sin(performance.now() / 18) * 0.05 : 0; };
    else c.setOn = () => { };
    if (WW.PART[type].rot) { // a little arrow shows which way it pushes (while building)
      const a = new P.Graphics().poly([0.2, -0.13, 0.46, 0, 0.2, 0.13]).fill(0xffffff).stroke({ width: 0.035, color: 0x4a2e14, join: 'round' }); a.y = -0.36; a.scale.set(0.8); a.visible = false; turn.addChild(a); c.arrow = a;
    }
    return c;
  };
  const SIGN = { goal: 'sunflower', helper: 'mole', next: 'go', chute: 'umbrella', extra: 'gear' };
  WW.icon = name => 'art/' + (name === 'hamster' ? WW.rider() + '-calm' : SIGN[name] || name) + '.webp';
  // A scenery picture standing on the ground: h is its height in squares.
  WW.thing = function (name, h) { const t = WW.tex[SIGN[name] || name], s = new P.Sprite(t); s.anchor.set(0.5, 1); s.scale.set(h / t.height); return s; };
})(window);
