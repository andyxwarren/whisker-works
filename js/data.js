// Whisker Works: parts, levels and settings. Distances are in grid squares (one part = one square).
(function (G) {
  const WW = G.WW = G.WW || {};
  // Names are for grown-ups reading the code; children see pictures only.
  WW.PARTINFO = {
    hamster: { name: 'Hamster' }, frame: { name: 'Wooden frame' }, wheel: { name: 'Wheel' }, pwheel: { name: 'Wind-up wheel' },
    fan: { name: 'Fan' }, prop: { name: 'Propeller' }, bottle: { name: 'Fizzy bottle' }, bellows: { name: 'Bellows' },
    balloon: { name: 'Balloon' }, umbrella: { name: 'Umbrella' }, spring: { name: 'Spring' }, wing: { name: 'Wing' }, popper: { name: 'Party popper' },
    girder: { name: 'Metal frame' }, rotor: { name: 'Helicopter rotor' }, sucker: { name: 'Sucker wheel' }, sledge: { name: 'Sledge runner' }, glove: { name: 'Boxing glove' }, dryer: { name: 'Hairdryer' }, sandbag: { name: 'Sandbag' }, jar: { name: 'Jar of seeds' },
  };
  WW.ORDER = ['frame', 'girder', 'wheel', 'pwheel', 'sucker', 'sledge', 'fan', 'dryer', 'prop', 'rotor', 'bottle', 'bellows', 'glove', 'balloon', 'sandbag', 'umbrella', 'spring', 'wing', 'popper'];
  // breakForce: how hard a bump must be to snap a join. Easy never breaks.
  WW.MODES = { easy: { breakForce: 1e9, timeMul: 1.6 }, medium: { breakForce: 220, timeMul: 1.25 }, hard: { breakForce: 150, timeMul: 1 } };
  const H = (cx, cy) => ({ type: 'hamster', cx, cy, rot: 0 }), P = (type, cx, cy, rot) => ({ type, cx, cy, rot: rot || 0 });
  const PUFFS = Array.from({ length: 30 }, (x, i) => (0.3 + i * 0.45).toFixed(2) + ':bellows').join(',');
  WW.LEVELS = [
    { id: 'm1', name: 'Roll', ground: [[-8, 9], [-3, 7.4], [5, 6], [14, 2.5], [20, 1.2], [26, 1], [36, 1], [38, 3]],
      grid: { x: 0, y: 6.9, w: 3, h: 2 }, parts: { frame: 2, wheel: 2 }, start: [H(1, 1)], goal: [32, 2], crates: [[17, 2.9]], time: 9,
      helper: [P('wheel', 0, 0), P('wheel', 2, 0), P('frame', 0, 1), H(1, 1), P('frame', 2, 1)] },
    { id: 'm2', name: 'Whirr', ground: [[-8, 4], [-4, 2], [10, 2], [16, 3.6], [22, 2], [40, 2], [42, 4]],
      grid: { x: -2, y: 2, w: 4, h: 3 }, parts: { frame: 3, wheel: 2, fan: 1 }, start: [H(2, 1)], goal: [36, 3], crates: [[16, 5.3]], time: 10,
      helper: [P('wheel', 1, 0), P('wheel', 3, 0), P('fan', 0, 1), P('frame', 1, 1), H(2, 1), P('frame', 3, 1)] },
    { id: 'm3', name: 'Float', ground: [[-8, 5], [-4, 3], [8, 3], [9, -5], [16, -5], [17, 3], [32, 3], [34, 5]],
      grid: { x: -2, y: 3, w: 4, h: 3 }, parts: { frame: 3, wheel: 2, fan: 1, balloon: 3 }, start: [H(2, 1)], goal: [28, 4], crates: [[13, 7.4]], time: 9,
      helper: [P('wheel', 1, 0), P('wheel', 3, 0), P('fan', 0, 1), P('frame', 1, 1), H(2, 1), P('frame', 3, 1), P('balloon', 1, 2), P('balloon', 2, 2), P('balloon', 3, 2)], plan: '0.3:fan,4.6:balloon,5.2:balloon' },
    { id: 'm4', name: 'Wind-up', ground: [[-8, 4], [-4, 2], [6, 2], [20, 6], [30, 6], [32, 8]],
      grid: { x: -2, y: 2, w: 4, h: 3 }, parts: { frame: 3, wheel: 2, pwheel: 2 }, start: [H(2, 1)], goal: [27, 7], crates: [[14, 5.8]], time: 7,
      helper: [P('pwheel', 1, 0), P('pwheel', 3, 0), P('frame', 1, 1), H(2, 1), P('frame', 3, 1)] },
    { id: 'm5', name: 'Fizz', ground: [[-8, 4], [-4, 2], [8, 2], [13, 4.5], [13.5, -4], [22, -4], [22.5, 3], [36, 3], [38, 5]],
      grid: { x: -2, y: 2, w: 4, h: 3 }, parts: { frame: 3, wheel: 2, bottle: 2, umbrella: 1 }, start: [H(2, 1)], goal: [28.5, 4], crates: [[18, 7.5]], time: 6,
      helper: [P('wheel', 1, 0), P('wheel', 3, 0), P('bottle', 0, 1), P('frame', 1, 1), H(2, 1), P('frame', 3, 1)], plan: '0.2:bottle' },
    { id: 'm6', name: 'Glide', ground: [[-8, 14], [-4, 12], [4, 12], [5, 0], [34, 0], [40, 1.5], [52, 1.5], [54, 4]], ceil: 6,
      grid: { x: -2, y: 12, w: 4, h: 3 }, parts: { frame: 3, wheel: 2, prop: 1, wing: 2, balloon: 1 }, start: [H(2, 1)], goal: [47, 2.5], crates: [[20, 4.8]], time: 7,
      helper: [P('wheel', 1, 0), P('wheel', 3, 0), P('prop', 0, 1), P('frame', 1, 1), H(2, 1), P('frame', 3, 1), P('wing', 1, 2), P('wing', 3, 2)] },
    { id: 'm7', name: 'Puff', ground: [[-8, 4], [-4, 2], [12, 2], [18, 3], [24, 2], [30, 2], [32, 4]],
      grid: { x: -2, y: 2, w: 4, h: 3 }, parts: { frame: 3, wheel: 2, bellows: 2 }, start: [H(2, 1)], goal: [26, 3], crates: [[18, 4.6]], time: 6,
      helper: [P('wheel', 1, 0), P('wheel', 3, 0), P('bellows', 0, 1), P('frame', 1, 1), H(2, 1), P('frame', 3, 1), P('bellows', 1, 2)], plan: PUFFS },
    { id: 'm8', name: 'Pop', ground: [[-8, 4], [-4, 2], [10, 2], [10.4, 3.4], [30, 3.4], [32, 6]],
      grid: { x: -2, y: 2, w: 4, h: 3 }, parts: { frame: 3, wheel: 2, fan: 1, popper: 2, balloon: 1 }, start: [H(2, 1)], goal: [25, 4.4], crates: [[11.5, 6.5]], time: 9,
      helper: [P('wheel', 1, 0), P('wheel', 3, 0), P('fan', 0, 1), P('frame', 1, 1), H(2, 1), P('frame', 3, 1), P('popper', 2, 0), P('balloon', 2, 2)], plan: '0.3:fan,2.0:popper' },
    { id: 'm9', name: 'Brolly', ground: [[-8, 22], [-4, 20], [6, 20], [7, 2], [20, 2], [22, 5]], ceil: 4,
      grid: { x: -2, y: 20, w: 4, h: 3 }, parts: { frame: 2, wheel: 2, bellows: 1, umbrella: 2 }, start: [H(2, 1)], goal: [15, 3], crates: [[9.5, 10]], time: 6,
      helper: [P('wheel', 1, 0), P('wheel', 3, 0), P('bellows', 0, 1), P('frame', 1, 1), H(2, 1), P('frame', 3, 1), P('umbrella', 1, 2), P('umbrella', 3, 2)], plan: '0.3:bellows,0.8:bellows,1.3:bellows,1.8:bellows,2.3:bellows,2.8:bellows,3.3:bellows,3.8:umbrella' },
    { id: 'm10', name: 'Big day out', ground: [[-8, 8], [-4, 6], [6, 6], [14, 3], [22, 3], [26, 5], [27, -4], [34, -4], [35, 4], [44, 4], [52, 8], [62, 8], [64, 10]],
      grid: { x: -3, y: 6, w: 5, h: 3 }, parts: { frame: 4, wheel: 2, pwheel: 2, fan: 1, balloon: 3, bottle: 1 }, start: [H(2, 1)], goal: [58, 9], crates: [[30, 7.5]], time: 15,
      helper: [P('pwheel', 1, 0), P('pwheel', 3, 0), P('fan', 0, 1), P('frame', 1, 1), H(2, 1), P('frame', 3, 1), P('balloon', 1, 2), P('balloon', 2, 2), P('balloon', 3, 2)], plan: '0.3:pwheel,0.3:fan' },
    { id: 's1', name: 'Play meadow', sandbox: true, ground: [[-10, 6], [-6, 3], [8, 3], [14, 5], [20, 2], [30, 2], [36, 7], [44, 7], [46, 1], [60, 1], [70, 4], [80, 1], [95, 1], [100, 8]], ceil: 14,
      grid: { x: -4, y: 3, w: 7, h: 5 }, parts: { frame: 12, wheel: 4, pwheel: 4, fan: 3, prop: 2, bottle: 4, bellows: 2, balloon: 6, umbrella: 2, spring: 3, wing: 2, popper: 3 }, start: [H(3, 1)], crates: [[17, 7.5], [40, 10.5], [75, 6.5]], time: 0,
      helper: [P('pwheel', 2, 0), P('pwheel', 4, 0), P('fan', 1, 1), P('frame', 2, 1), H(3, 1), P('frame', 4, 1), P('balloon', 2, 2), P('balloon', 3, 2), P('balloon', 4, 2)] },
  ];
  // Round off the corners of each level's ground (the same rounded line is used for driving and for drawing).
  const round = pts => { let p = pts; for (let n = 0; n < 2; n++) { const q = [p[0]]; for (let i = 0; i < p.length - 1; i++) { const a = p[i], b = p[i + 1]; q.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); } q.push(p[p.length - 1]); p = q; } return p; };
  WW.addLevels = (world, list) => { list.forEach(L => { L.world = world; L.ground = round(L.ground); }); if (WW.LEVELS !== list) WW.LEVELS.push(...list); };
  WW.addLevels('meadow', WW.LEVELS);
  WW.groundY = (L, x) => { const g = L.ground; for (let i = 0; i < g.length - 1; i++) if (x >= g[i][0] && x <= g[i + 1][0]) { const u = (x - g[i][0]) / Math.max(1e-6, g[i + 1][0] - g[i][0]); return g[i][1] + (g[i + 1][1] - g[i][1]) * u; } return g[0][1]; };
})(typeof window !== 'undefined' ? window : globalThis);
