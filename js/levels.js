// Whisker Works: the Junkyard, Snowy Mountains and Sweet Land levels.
// Star crates, times and the mole's button timings come from js/tuned.js, which tools/lab/tune.js works out by playing each level.
(function (G) {
  const WW = G.WW, H = (cx, cy) => ['hamster', cx, cy];
  // The usual cart: two wheels under a frame, the hamster and a frame, with extra parts added round it.
  const cart = (wheel, frame, extra) => [[wheel, 1, 0], [wheel, 3, 0], [frame, 1, 1], H(2, 1), [frame, 3, 1]].concat(extra || []);
  // One level. o: helper parts, spare parts (count by name), and anything else a level can have.
  function lev(id, name, ground, goal, helper, spare, o) {
    o = o || {}; const parts = {}, base = ground[2] ? ground[1][1] : 2;
    helper.forEach(c => { if (c[0] !== 'hamster' && c[0] !== 'jar') parts[c[0]] = (parts[c[0]] || 0) + 1; });
    for (const k in (spare || {})) parts[k] = (parts[k] || 0) + spare[k];
    const cells = helper.map(c => ({ type: c[0], cx: c[1], cy: c[2], rot: c[3] || 0 }));
    return Object.assign({ id, name, ground, goal: [goal, 0], grid: { x: -2, y: base, w: 4, h: 3 }, parts, helper: cells, start: cells.filter(c => c.type === 'hamster' || c.type === 'jar'), crates: [], time: 20 }, o);
  }
  const F0 = [[-8, 5], [-4, 2]]; // every level starts on flat ground beside a slope
  const J = [
    lev('j1', 'Bumps', [...F0, [6, 2], [9, 2.8], [12, 2], [15.5, 3], [19, 2], [23, 3.4], [27, 2], [36, 2], [38, 5]], 32, cart('pwheel', 'frame'), { frame: 1 }),
    lev('j2', 'Blow it over', [...F0, [30, 2], [32, 5]], 26, cart('wheel', 'frame', [['dryer', 0, 1]]), { frame: 1 }, { boxes: [[12, 2.5, 1], [12, 3.5, 1], [13, 2.5, 1], [18, 2.5, 1], [18, 3.5, 1], [18, 4.5, 1]] }),
    lev('j3', 'Whirlybird', [...F0, [10, 2], [10.6, 5.5], [14, 5.5], [16.5, 2], [30, 2], [32, 5]], 26, cart('wheel', 'frame', [['fan', 0, 1], ['rotor', 2, 2]]), { frame: 1 }, { ceil: 13 }),
    lev('j4', 'Hop', [...F0, [9, 2], [9.4, 2.7], [17, 2.7], [17.4, 3.4], [30, 3.4], [32, 6.4]], 26, cart('pwheel', 'frame', [['glove', 2, 0, 3]]), { frame: 1 }),
    lev('j5', 'Heavy and light', [...F0, [8, 2], [9, -5], [18, -5], [19, 6], [34, 6], [36, 9]], 30, cart('wheel', 'frame', [['fan', 0, 1], ['balloon', 1, 2], ['balloon', 2, 2], ['balloon', 3, 2], ['sandbag', 2, 0]]), { balloon: 1 }, { ceil: 13 }),
    lev('j6', 'The big drop', [[-8, 17], [-4, 14], [5, 14], [6, 2], [14, 2], [20, 2.8], [30, 2.8], [32, 6]], 25, cart('pwheel', 'girder', [['umbrella', 1, 2], ['umbrella', 3, 2]]), { frame: 2 }, { ceil: 6 }),
    lev('j7', 'Rocket ramp', [...F0, [9, 2], [14, 5.5], [14.5, -5], [26, -5], [26.5, 3], [42, 3], [44, 6]], 37, cart('wheel', 'frame', [['bottle', 0, 1], ['bottle', 0, 2]]), { umbrella: 1, frame: 1 }),
    lev('j8', 'Careful!', [...F0, [6, 2], [12, 3.5], [18, 2], [24, 3.5], [30, 2], [40, 2], [42, 5]], 36, cart('pwheel', 'frame', [['jar', 2, 2]]), { frame: 2, spring: 2 }, { cargo: true }),
    lev('j9', 'Under and over', [...F0, [10, 2], [10.6, 7], [14, 7], [15.4, 1], [22, 1], [22.6, 7], [26, 7], [27.4, 2], [40, 2], [42, 5]], 36, cart('wheel', 'frame', [['dryer', 0, 1], ['rotor', 2, 2]]), { sandbag: 1 }, { ceil: 14 }),
    lev('j10', 'Scrapyard run', [...F0, [6, 2], [10, 4], [14, 2], [20, 2], [21, -5], [28, -5], [29, 4], [38, 4], [44, 7], [50, 4], [62, 4], [64, 7]], 58, cart('pwheel', 'girder', [['dryer', 0, 1], ['balloon', 1, 2], ['balloon', 2, 2], ['balloon', 3, 2]]), { frame: 2, glove: 1 }, { boxes: [[42, 6.8, 1], [52, 4.5, 1], [52, 5.5, 1], [53, 4.5, 1]], ceil: 12 }),
  ];
  const N = [
    lev('n1', 'Sledging', [[-8, 15], [-4, 12], [4, 11], [14, 5], [20, 3], [26, 2], [40, 2], [42, 5]], 35, [['sledge', 1, 0], ['sledge', 2, 0], ['sledge', 3, 0], ['frame', 1, 1], H(2, 1), ['frame', 3, 1], ['fan', 0, 1]], { wheel: 2 }),
    lev('n2', 'Sticky wheels', [...F0, [6, 2], [16, 10], [22, 10], [26, 8], [36, 8], [38, 11]], 32, cart('sucker', 'frame'), { pwheel: 2 }),
    lev('n3', 'Ski jump', [[-8, 17], [-4, 14], [3, 13], [13, 5], [17, 6.5], [17.5, -4], [28, -4], [28.5, 2], [44, 2], [46, 5]], 39, [['sledge', 1, 0], ['sledge', 2, 0], ['sledge', 3, 0], ['frame', 1, 1], H(2, 1), ['frame', 3, 1], ['bottle', 0, 1]], { umbrella: 1 }),
    lev('n4', 'Hair-dry', [...F0, [12, 2], [18, 3], [24, 2], [38, 2], [40, 5]], 34, [['sledge', 1, 0], ['sledge', 2, 0], ['sledge', 3, 0], ['frame', 1, 1], H(2, 1), ['frame', 3, 1], ['dryer', 0, 1]], { fan: 1 }),
    lev('n5', 'Over the top', [...F0, [6, 2], [14, 10], [18, 10], [28, 3], [33, 3], [39, 7], [48, 7], [50, 10]], 44, cart('sucker', 'frame'), { umbrella: 1, sandbag: 1 }),
    lev('n6', 'Mountain glider', [[-8, 25], [-4, 22], [5, 22], [6, 2], [40, 2], [46, 3], [60, 3], [62, 6]], 54, cart('wheel', 'frame', [['prop', 0, 1], ['wing', 1, 2], ['wing', 3, 2]]), { balloon: 1 }, { ceil: 6 }),
    lev('n7', 'Seeds on ice', [[-8, 11], [-4, 8], [4, 7.6], [14, 4], [24, 2], [38, 2], [40, 5]], 34, [['sledge', 1, 0], ['sledge', 2, 0], ['sledge', 3, 0], ['frame', 1, 1], H(2, 1), ['frame', 3, 1], ['jar', 2, 2], ['fan', 0, 1]], { umbrella: 1, spring: 1 }, { cargo: true }),
    lev('n8', 'Snowflake', [[-8, 25], [-4, 22], [5, 22], [6, 2], [24, 2], [26, 5]], 18, cart('sucker', 'frame', [['umbrella', 1, 2], ['umbrella', 3, 2]]), { balloon: 1 }, { ceil: 4 }),
    lev('n9', 'Crevasses', [...F0, [7, 2], [7.5, -6], [13, -6], [13.5, 3], [17, 3], [17.5, -6], [24, -6], [24.5, 4], [38, 4], [40, 7]], 34, cart('wheel', 'frame', [['dryer', 0, 1], ['rotor', 2, 2]]), { balloon: 2 }, { ceil: 9 }),
    lev('n10', 'The summit', [...F0, [6, 2], [13, 9], [18, 9], [19, 1], [25, 1], [38, 9], [43, 9], [53, 4], [64, 4], [66, 7]], 60, cart('sucker', 'girder', [['fan', 0, 1], ['umbrella', 1, 2], ['umbrella', 3, 2]]), { rotor: 1, balloon: 2 }, { ceil: 16 }),
  ].map(L => Object.assign(L, { slip: true }));
  const C = [
    lev('c1', 'Wobble', [[-8, 8], [-4, 5], [5, 5], [6, 2], [34, 2], [36, 5]], 30, cart('pwheel', 'frame'), { spring: 2 }, { pads: [[9, 5]] }),
    lev('c2', 'Jelly jump', [[-8, 9], [-4, 6], [6, 6], [7, 2], [30, 2], [32, 5]], 26, cart('pwheel', 'girder'), { umbrella: 1 }, { pads: [[11, 5]] }),
    lev('c3', 'Balloon tea', [...F0, [8, 2], [9, 10], [20, 10], [21, 3], [34, 3], [36, 6]], 30, cart('wheel', 'frame', [['fan', 0, 1], ['balloon', 1, 2], ['balloon', 2, 2], ['balloon', 3, 2]]), { balloon: 1, sandbag: 1 }, { ceil: 13 }),
    lev('c4', 'Sherbet rocket', [...F0, [9, 2], [14, 5], [14.5, -4], [27, -4], [27.5, 4], [42, 4], [44, 7]], 37, cart('wheel', 'frame', [['bottle', 0, 1], ['bottle', 0, 2], ['wing', 2, 2]]), { umbrella: 1 }),
    lev('c5', 'Lick the wall', [...F0, [7, 2], [16, 9], [20, 9], [21, 5], [34, 5], [36, 8]], 30, cart('sucker', 'girder'), { rotor: 1 }, { pads: [[24, 5]] }),
    lev('c6', 'Bing bong', [...F0, [9, 2], [9.6, 2.6], [16, 2.6], [16.6, 3.2], [23, 3.2], [23.6, 3.8], [34, 3.8], [36, 7]], 30, cart('pwheel', 'frame', [['glove', 2, 0, 3]]), { popper: 1 }),
    lev('c7', 'Cake delivery', [...F0, [6, 2], [12, 5], [18, 5], [26, 2], [40, 2], [42, 5]], 36, cart('sucker', 'frame', [['jar', 2, 2]]), { spring: 2, balloon: 1 }, { cargo: true }),
    lev('c8', 'Party time', [...F0, [30, 2], [32, 5]], 26, cart('wheel', 'frame', [['fan', 0, 1], ['popper', 2, 0], ['balloon', 2, 2]]), { popper: 1 }, { boxes: [[12, 2.5, 1], [12, 3.5, 1], [12, 4.5, 1], [13, 2.5, 1], [13, 3.5, 1]] }),
    lev('c9', 'Candyfloss copter', [...F0, [9, 2], [9.6, 7.5], [14, 7.5], [15.4, 1], [24, 1], [24.6, 7.5], [28, 7.5], [28.6, 3], [42, 3], [44, 6]], 38, cart('wheel', 'frame', [['dryer', 0, 1], ['rotor', 2, 2]]), { balloon: 2 }, { ceil: 17 }),
    lev('c10', 'The grand feast', [...F0, [6, 2], [12, 6], [16, 6], [17, -4], [26, -4], [27, 6], [36, 6], [42, 2], [54, 2], [60, 6], [72, 6], [74, 9]], 68, cart('pwheel', 'girder', [['dryer', 0, 1], ['balloon', 1, 2], ['rotor', 2, 2], ['balloon', 3, 2]]), { wing: 2, umbrella: 1 }, { ceil: 14, pads: [[48, 3]] }),
  ];
  // Free-play lands: a big grid, plenty of everything
  const LOTS = { frame: 12, girder: 6, wheel: 4, pwheel: 4, sucker: 4, sledge: 6, fan: 3, dryer: 2, prop: 2, rotor: 2, bottle: 4, bellows: 2, glove: 2, balloon: 6, sandbag: 3, umbrella: 2, spring: 3, wing: 4, popper: 3 };
  const land = (id, name, ground, helper, o) => Object.assign(lev(id, name, ground, 0, helper, {}, o), { sandbox: true, goal: null, grid: { x: -4, y: ground[1][1], w: 7, h: 5 }, parts: LOTS, helper: helper.map(c => ({ type: c[0], cx: c[1] + 1, cy: c[2], rot: c[3] || 0 })), start: [{ type: 'hamster', cx: 3, cy: 1, rot: 0 }], time: 0 });
  J.push(land('s2', 'Play junkyard', [[-10, 6], [-6, 3], [10, 3], [14, 6], [18, 3], [26, 3], [30, 8], [38, 8], [40, 2], [56, 2], [64, 6], [72, 2], [92, 2], [96, 8]], cart('pwheel', 'girder', [['dryer', 0, 1], ['balloon', 1, 2], ['balloon', 2, 2], ['balloon', 3, 2]]), { ceil: 16, boxes: [[22, 3.5, 1], [22, 4.5, 1], [22, 5.5, 1], [48, 2.5, 1], [48, 3.5, 1], [49, 2.5, 1], [80, 2.5, 1], [80, 3.5, 1]] }));
  N.push(Object.assign(land('s3', 'Play mountains', [[-10, 6], [-6, 3], [8, 3], [18, 12], [24, 12], [38, 2], [52, 2], [58, 7], [64, 2], [90, 2], [94, 8]], cart('sucker', 'frame', [['fan', 0, 1]]), { ceil: 20 }), { slip: true }));
  C.push(land('s4', 'Play sweets', [[-10, 6], [-6, 3], [12, 3], [18, 6], [26, 6], [28, 2], [46, 2], [54, 8], [60, 8], [62, 2], [90, 2], [94, 8]], cart('pwheel', 'frame', [['fan', 0, 1], ['balloon', 1, 2], ['balloon', 2, 2], ['balloon', 3, 2]]), { ceil: 16, pads: [[36, 4], [70, 4], [80, 3]] }));
  WW.addLevels('junk', J); WW.addLevels('snow', N); WW.addLevels('sweet', C);
  WW.LEVELS.forEach(L => { if (L.goal && !L.goal[1]) L.goal[1] = WW.groundY(L, L.goal[0]) + 1; const t = (WW.TUNED || {})[L.id]; if (t) Object.assign(L, t); });
  WW.WORLDS = ['meadow', 'junk', 'snow', 'sweet'];
})(typeof window !== 'undefined' ? window : globalThis);
