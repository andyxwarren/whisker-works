// Whisker Works: the physics. No drawing in here, so it can also run in tests (node tools/lab/sim-test.js).
(function (G) {
  const pl = G.planck, V = pl.Vec2;
  const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
  // act: toggle (on/off), once (one fires per tap), tap (every tap), pop (one pops per tap)
  const PART = {
    hamster: { r: 0.42, den: 1.0 },
    frame: { h: 0.47, den: 0.55 },
    wheel: { r: 0.48, den: 0.6, wheel: true },
    pwheel: { r: 0.48, den: 0.8, wheel: true, act: 'toggle' },
    fan: { h: 0.4, den: 0.5, act: 'toggle', rot: true, push: 6.5 },
    prop: { h: 0.4, den: 0.6, act: 'toggle', rot: true, push: 10 },
    bottle: { h: 0.38, den: 0.5, act: 'once', rot: true, push: 30, burn: 2.2 },
    bellows: { h: 0.38, den: 0.4, act: 'tap', rot: true, puff: 5 },
    balloon: { r: 0.4, den: 0.08, act: 'pop', lift: 9.5 },
    umbrella: { h: 0.36, den: 0.3, act: 'toggle' },
    spring: { h: 0.4, den: 0.4 },
    wing: { hx: 0.48, hy: 0.12, den: 0.3 },
    popper: { h: 0.4, den: 0.5, act: 'once' },
    girder: { h: 0.47, den: 1.0, tough: 4 },                                   // heavy, very hard to break
    rotor: { h: 0.36, den: 0.5, act: 'toggle', lift: 34 },                     // lifts straight up and keeps the machine level
    sucker: { r: 0.48, den: 0.8, wheel: true, act: 'toggle', grip: 22 },       // slow powered wheel that sticks to steep ground
    sledge: { hx: 0.48, hy: 0.16, oy: -0.32, den: 0.5, fr: 0.01 },             // slides
    glove: { h: 0.36, den: 0.6, act: 'tap', rot: true, rot0: 3, punch: 9 },   // punches what is in front, which throws the machine back
    dryer: { h: 0.4, den: 0.8, act: 'toggle', rot: true, push: 14 },           // a strong fan
    sandbag: { h: 0.42, den: 3.2, act: 'pop' },                                // heavy, tap to drop
    jar: { h: 0.36, den: 0.7 },                                                // the seeds to deliver in some levels
  };
  const clampLen = (v, m) => { const l = v.length(); if (l > m) v.mul(m / l); return v; };

  class Sim {
    // level: see data.js. cells: [{type, cx, cy, rot}]. opts: {breakForce, turbo, magnet}
    constructor(level, cells, opts) {
      this.level = level; this.opts = Object.assign({ breakForce: 1e9, turbo: 1, magnet: 0 }, opts || {});
      this.t = 0; this.ev = []; this.won = false; this.lost = false; this.snapped = 0; this.stillFor = 0;
      const w = this.world = new pl.World({ gravity: V(0, -10) });
      const g = this.ground = w.createBody();
      const pts = level.ground.map(p => V(p[0], p[1]));
      const first = pts[0], last = pts[pts.length - 1];
      g.createFixture({ shape: pl.Chain([V(first.x, first.y + 40)].concat(pts, [V(last.x, last.y + 40)]), false), friction: level.slip ? 0.08 : 0.9 });
      (level.blocks || []).forEach(b => g.createFixture({ shape: pl.Box(b.w / 2, b.h / 2, V(b.x, b.y), b.a || 0), friction: 0.9 }));
      // bouncy jellies: [x, width], sitting on the ground; loose boxes: [x, y, size]
      this.pads = (level.pads || []).map(p => { const y = G.WW.groundY(level, p[0]); g.createFixture({ shape: pl.Box(p[1] / 2, 0.45, V(p[0], y + 0.25), 0), friction: 0.6, restitution: 1.05 }); return { x: p[0], y, w: p[1] }; });
      this.boxes = (level.boxes || []).map(b => { const o = w.createBody({ type: 'dynamic', position: V(b[0], b[1]) }); o.createFixture({ shape: pl.Box(b[2] / 2, b[2] / 2), density: 0.18, friction: 0.5 }); return { body: o, size: b[2] }; });
      this.minY = Math.min.apply(null, level.ground.map(p => p[1])) - 12;
      this.ceil = level.grid.y + (level.ceil || 12);
      this.crates = (level.crates || []).map(c => ({ x: c[0], y: c[1], got: false }));
      this.parts = []; const at = {};
      cells.forEach(c => {
        const d = PART[c.type], x = level.grid.x + c.cx + 0.5, y = level.grid.y + c.cy + 0.5;
        const b = w.createBody({ type: 'dynamic', position: V(x, y), angularDamping: 0.05, linearDamping: 0.3 });
        const shape = d.r ? pl.Circle(d.r) : d.oy ? pl.Box(d.hx, d.hy, V(0, d.oy), 0) : pl.Box(d.hx || d.h, d.hy || d.h);
        b.createFixture({ shape, density: d.den, friction: d.fr !== undefined ? d.fr : d.grip ? 4 : d.wheel ? 1.4 : 0.6, restitution: c.type === 'balloon' ? 0.4 : 0.1, filterGroupIndex: -1 });
        const p = { type: c.type, def: d, rot: c.rot || 0, body: b, on: false, spent: false, alive: true, burn: 0, cool: 0, cx: c.cx, cy: c.cy, joints: [] };
        this.parts.push(p); at[c.cx + ',' + c.cy] = p; if (c.type === 'hamster') this.hamster = p; if (c.type === 'jar') this.jar = p;
      });
      this.joints = [];
      const weld = (a, b, mx, my) => {
        const soft = a.type === 'spring' || b.type === 'spring';
        const j = w.createJoint(pl.WeldJoint(soft ? { frequencyHz: 4, dampingRatio: 0.35 } : {}, a.body, b.body, V(mx, my)));
        const o = { j, a, b, soft }; this.joints.push(o); a.joints.push(o); b.joints.push(o);
      };
      this.parts.forEach(p => {
        if (p.def.wheel) { // a wheel hangs on one neighbour: above first, then the sides, then below
          for (const d of [[0, 1], [-1, 0], [1, 0], [0, -1]]) {
            const n = at[(p.cx + d[0]) + ',' + (p.cy + d[1])];
            if (n && !n.def.wheel) {
              const j = w.createJoint(pl.RevoluteJoint({ enableMotor: false, maxMotorTorque: 0 }, n.body, p.body, p.body.getPosition()));
              const o = { j, a: n, b: p, axle: true }; this.joints.push(o); p.joints.push(o); n.joints.push(o); p.axle = j; break;
            }
          }
          return;
        }
        for (const d of [[1, 0], [0, 1]]) {
          const n = at[(p.cx + d[0]) + ',' + (p.cy + d[1])];
          if (n && !n.def.wheel) { const a = p.body.getPosition(); weld(p, n, a.x + d[0] / 2, a.y + d[1] / 2); }
        }
      });
    }
    // which buttons to show while driving: [{type, kind, left}]
    actions() {
      const seen = {}, out = [];
      this.parts.forEach(p => {
        if (!p.def.act) return;
        let o = seen[p.type]; if (!o) { o = seen[p.type] = { type: p.type, kind: p.def.act, left: 0, on: false }; out.push(o); }
        if (p.alive && !p.spent) o.left++; if (p.on) o.on = true;
      });
      return out;
    }
    act(type) {
      const ps = this.parts.filter(p => p.type === type && p.alive), d = PART[type];
      if (d.act === 'toggle') { const on = !ps.some(p => p.on); ps.forEach(p => { p.on = on; }); this.ev.push({ k: on ? 'on' : 'off', type }); }
      else if (d.act === 'tap') ps.forEach(p => { if (type === 'glove') { if (p.cool <= 0) { p.cool = 0.7; this.punch(p); } } else if (p.cool <= 0) { p.cool = 0.35; this.push(p, d.puff, true); this.ev.push({ k: 'puff', p }); } });
      else {
        const p = ps.find(p => !p.spent); if (!p) return;
        p.spent = true;
        if (type === 'bottle') { p.on = true; p.burn = d.burn; this.ev.push({ k: 'fizz', p }); }
        if (type === 'sandbag') { p.joints.forEach(o => this.cut(o)); this.ev.push({ k: 'drop', p }); }
        if (type === 'balloon') { this.ev.push({ k: 'pop', p, x: p.body.getPosition().x, y: p.body.getPosition().y }); this.remove(p); }
        if (type === 'popper') this.bang(p);
      }
    }
    dir(p) { const d = DIRS[p.rot]; return p.body.getWorldVector(V(d[0], d[1])); }
    push(p, f, impulse) {
      const v = this.dir(p).mul(f * this.opts.turbo);
      if (impulse) { this.grace = Math.max(this.grace || 0, this.t + 0.12); p.body.applyLinearImpulse(v, p.body.getPosition(), true); } else p.body.applyForceToCenter(v, true);
    }
    punch(p) {
      const a = p.body.getPosition(), d = this.dir(p), b = V(a.x + d.x * 1.7, a.y + d.y * 1.7); let hit = null; const mine = new Set(this.parts.map(q => q.body));
      this.world.rayCast(a, b, (f, pt, n, fr) => { if (mine.has(f.getBody())) return -1; hit = f.getBody(); return fr; });
      if (hit) { this.grace = Math.max(this.grace || 0, this.t + 0.12); const j = p.def.punch * this.opts.turbo; p.body.applyLinearImpulse(V(-d.x * j, -d.y * j), a, true); if (hit.isDynamic()) hit.applyLinearImpulse(V(d.x * 6, d.y * 6), hit.getPosition(), true); }
      this.ev.push({ k: hit ? 'punch' : 'puff', p });
    }
    remove(p) { p.alive = false; p.joints.forEach(o => this.cut(o)); this.world.destroyBody(p.body); }
    cut(o) { if (o.dead) return; o.dead = true; this.world.destroyJoint(o.j); if (o.axle) o.b.axle = null; }
    bang(p) {
      const c = p.body.getPosition().clone();
      this.ev.push({ k: 'bang', x: c.x, y: c.y }); this.grace = this.t + 0.3;
      this.remove(p);
      this.parts.forEach(q => {
        if (!q.alive) return; const d = V.sub(q.body.getPosition(), c), l = d.length();
        if (l < 3.5) q.body.applyLinearImpulse(d.mul(7 / ((l + 0.4) * (l + 0.4))).add(V(0, 2.6)), q.body.getPosition(), true);
      });
    }
    step(dt) {
      if (this.lost) return;
      this.t += dt;
      for (const p of this.parts) {
        if (!p.alive) continue; const d = p.def, b = p.body; p.cool -= dt;
        if (p.type === 'balloon') b.applyForceToCenter(V(0, d.lift * Math.max(0, Math.min(1, (this.ceil - b.getPosition().y) / 4))), true);
        else if (p.type === 'pwheel') { if (p.axle) { p.axle.enableMotor(p.on); p.axle.setMotorSpeed(-13 * this.opts.turbo); p.axle.setMaxMotorTorque(p.on ? 9 : 0); } }
        else if (p.type === 'sucker') {
          if (p.axle) { p.axle.enableMotor(p.on); p.axle.setMotorSpeed(-9 * this.opts.turbo); p.axle.setMaxMotorTorque(p.on ? 16 : 0); }
          if (p.on) for (let c = b.getContactList(); c; c = c.next) { // hold on to whatever it touches
            if (!c.contact.isTouching() || c.other.isDynamic()) continue; const m = c.contact.getWorldManifold(null); if (!m) continue;
            const q = m.points[0], a = b.getPosition(), v = V(q.x - a.x, q.y - a.y), l = v.length() || 1; b.applyForceToCenter(V(v.x / l * d.grip, v.y / l * d.grip), true); break;
          }
        }
        else if (p.type === 'rotor' && p.on) {
          const up = b.getWorldVector(V(0, 1)), k = Math.max(0, Math.min(1, (this.ceil - b.getPosition().y) / 4)); b.applyForceToCenter(V(up.x * d.lift * k * this.opts.turbo, up.y * d.lift * k), true);
          b.applyTorque(up.x * 30 - b.getAngularVelocity() * 6, true);
        }
        else if ((p.type === 'fan' || p.type === 'prop' || p.type === 'dryer') && p.on) this.push(p, d.push);
        else if (p.type === 'bottle' && p.on) { this.push(p, d.push); p.burn -= dt; if (p.burn <= 0) { p.on = false; this.ev.push({ k: 'spent', p }); } }
        else if (p.type === 'umbrella' && p.on) { const v = b.getLinearVelocity(); b.applyForceToCenter(clampLen(V(-1.6 * v.x * Math.abs(v.x), -1.6 * v.y * Math.abs(v.y)), 45), true); }
        else if (p.type === 'hamster' && this.opts.chute && b.getLinearVelocity().y < -4) b.applyForceToCenter(V(0, 9 * (-4 - b.getLinearVelocity().y)), true); // parachute power-up: never falls fast
        else if (p.type === 'wing') {
          const n = b.getWorldVector(V(0, 1)), f = b.getWorldVector(V(1, 0)), v = b.getLinearVelocity();
          const vf = V.dot(v, f), vn = V.dot(v, n);
          let F = 0.22 * vf * Math.abs(vf) - 2.5 * vn * Math.abs(vn); F = Math.max(-50, Math.min(50, F));
          b.applyForceToCenter(V(n.x * F, n.y * F), true);
        }
      }
      this.world.step(dt, 8, 3);
      if (this.t > 0.4 && this.t > (this.grace || 0) && this.opts.breakForce < 1e8) { // a machine's own pushes never break it, only bumps do
        for (const o of this.joints) {
          if (o.dead || o.soft) continue;
          const f = o.j.getReactionForce(1 / dt).length();
          if (f > this.opts.breakForce * (o.axle ? 1.3 : 1) * Math.max(o.a.def.tough || 1, o.b.def.tough || 1)) { const a = o.b.body.getPosition(); this.cut(o); this.snapped++; this.ev.push({ k: 'snap', x: a.x, y: a.y }); }
        }
      }
      if (this.jar && this.jar.alive && this.opts.breakForce < 1e8) { // a hard bump breaks the jar (never on Easy)
        const v = this.jar.body.getLinearVelocity(), dv = this.jv ? Math.hypot(v.x - this.jv.x, v.y - this.jv.y) : 0; this.jv = { x: v.x, y: v.y };
        if (this.t > 0.6 && dv > 6.5) { const a = this.jar.body.getPosition(); this.ev.push({ k: 'smash', x: a.x, y: a.y }); this.remove(this.jar); this.lost = true; }
      }
      const h = this.hamster.body, hp = h.getPosition(), L = this.level;
      for (const c of this.crates) {
        if (c.got) continue; const dx = c.x - hp.x, dy = c.y - hp.y, d2 = dx * dx + dy * dy, reach = 1.1 + this.opts.magnet;
        if (d2 < reach * reach) { c.got = true; this.ev.push({ k: 'crate', x: c.x, y: c.y }); }
      }
      if (!this.won && L.sandbox) { if (this.crates.every(c => c.got)) { this.won = true; this.winTime = this.t; this.ev.push({ k: 'win' }); } }
      else if (!this.won) {
        const dx = L.goal[0] - hp.x, dy = L.goal[1] - hp.y;
        /* anywhere on the tall sunflower counts */ if (Math.abs(dx) < 1.8 && dy > -4.5 && dy < 2.2 && (!L.cargo || (this.jar && this.jar.alive && Math.abs(L.goal[0] - this.jar.body.getPosition().x) < 5))) { this.won = true; this.winTime = this.t; this.ev.push({ k: 'win' }); }
      }
      if (hp.y < this.minY) { this.lost = true; this.ev.push({ k: 'lost' }); }
      this.stillFor = h.getLinearVelocity().length() < 0.25 ? this.stillFor + dt : 0;
    }
    stars() {
      const L = this.level, got = this.crates.filter(c => c.got).length;
      if (L.sandbox) return this.crates.map(c => c.got);
      return [this.won, this.won && got === this.crates.length, this.won && this.winTime <= L.time];
    }
  }
  G.WW = G.WW || {}; G.WW.Sim = Sim; G.WW.PART = PART; G.WW.DIRS = DIRS;
})(typeof window !== 'undefined' ? window : globalThis);
