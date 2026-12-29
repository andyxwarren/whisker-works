// Whisker Works: sounds made on the spot (no sound files): effects, engine noises that follow the machine, and a gentle tune.
(function (G) {
  const WW = G.WW; let ac = null, out = null, wet = null, on = true, tune = true;
  try { on = localStorage.getItem('ww-quiet') !== '1'; } catch (e) { }
  function ctx() {
    if (!ac) {
      const C = G.AudioContext || G.webkitAudioContext; if (!C) return null; ac = new C();
      const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5; comp.connect(ac.destination);
      out = ac.createGain(); out.gain.value = on ? 0.9 : 0; out.connect(comp);
      // a short, soft echo makes the little sounds feel like they are in a room
      const n = Math.floor(ac.sampleRate * 1.1), ir = ac.createBuffer(2, n, ac.sampleRate);
      for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.2); }
      const rev = ac.createConvolver(); rev.buffer = ir; wet = ac.createGain(); wet.gain.value = 0.22; wet.connect(rev); rev.connect(out);
    }
    if (ac.state === 'suspended') ac.resume(); return ac;
  }
  G.addEventListener('pointerdown', () => { ctx(); music(); }, { passive: true });
  // one note: several pure tones together (parts = [multiple of the pitch, loudness]), with a quick start and a fade
  function note(f, d, o) {
    const a = ctx(); if (!a || !on) return; o = o || {}; const t = a.currentTime + (o.at || 0), g = a.createGain(), vol = o.vol || 0.2;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + (o.att || 0.006)); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    g.connect(out); if (o.echo !== 0) g.connect(wet);
    for (const [m, v] of (o.parts || [[1, 1]])) {
      const osc = a.createOscillator(), pg = a.createGain(); osc.type = o.type || 'sine'; osc.frequency.setValueAtTime(f * m, t);
      if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to * m, t + (o.bend || d)); if (o.vib) { const l = a.createOscillator(), lg = a.createGain(); l.frequency.value = o.vib; lg.gain.value = f * 0.04; l.connect(lg).connect(osc.frequency); l.start(t); l.stop(t + d); }
      pg.gain.value = v; osc.connect(pg).connect(g); osc.start(t); osc.stop(t + d + 0.03);
    }
  }
  let noiseBuf = null;
  const noise = a => { if (!noiseBuf) { const n = a.sampleRate * 2; noiseBuf = a.createBuffer(1, n, a.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; } const s = a.createBufferSource(); s.buffer = noiseBuf; s.loop = true; return s; };
  // a burst of hiss through a filter that can slide (f to f2)
  function hiss(d, o) {
    const a = ctx(); if (!a || !on) return; o = o || {}; const t = a.currentTime + (o.at || 0), s = noise(a), f = a.createBiquadFilter(), g = a.createGain();
    f.type = o.kind || 'bandpass'; f.Q.value = o.q || 1; f.frequency.setValueAtTime(o.f || 1200, t); if (o.f2) f.frequency.exponentialRampToValueAtTime(o.f2, t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(o.vol || 0.3, t + (o.att || 0.004)); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    s.connect(f).connect(g); g.connect(out); if (o.echo) g.connect(wet); s.start(t, Math.random()); s.stop(t + d + 0.05);
  }
  const WOOD = [[1, 1], [2.76, 0.35], [5.4, 0.12]], BELL = [[1, 1], [2, 0.5], [3, 0.25], [4.2, 0.12]], MAR = [[1, 1], [4, 0.3], [10, 0.08]];
  const FX = {
    lift() { note(330, 0.09, { parts: WOOD, vol: 0.18 }); },
    place() { note(196, 0.16, { parts: WOOD, vol: 0.32 }); hiss(0.04, { f: 2500, vol: 0.12 }); note(784, 0.12, { parts: MAR, vol: 0.08, at: 0.02 }); },
    turn() { hiss(0.05, { f: 3000, vol: 0.12 }); note(880, 0.07, { parts: MAR, vol: 0.12 }); note(1175, 0.09, { parts: MAR, vol: 0.12, at: 0.05 }); },
    no() { note(180, 0.14, { type: 'triangle', to: 140, vol: 0.16 }); note(170, 0.14, { type: 'triangle', to: 130, vol: 0.14, at: 0.12 }); },
    tap() { note(660, 0.08, { parts: MAR, vol: 0.16 }); },
    go() { [392, 494, 587, 784].forEach((f, i) => note(f, 0.28, { parts: BELL, at: i * 0.075, vol: 0.14 })); hiss(0.35, { f: 500, f2: 4000, vol: 0.1, att: 0.2 }); },
    on() { note(140, 0.3, { type: 'triangle', to: 300, vol: 0.12 }); }, off() { note(300, 0.28, { type: 'triangle', to: 120, vol: 0.1 }); },
    pop() { hiss(0.1, { f: 1800, f2: 400, q: 0.6, vol: 0.7 }); note(520, 0.09, { to: 110, vol: 0.3, echo: 0 }); },
    bang() { hiss(0.55, { f: 900, f2: 120, kind: 'lowpass', vol: 0.8, echo: 1 }); note(110, 0.4, { to: 45, vol: 0.4 }); for (let i = 0; i < 9; i++) note(900 + Math.random() * 1800, 0.14, { parts: BELL, at: 0.12 + i * 0.045, vol: 0.06 }); },
    snap() { hiss(0.07, { f: 2600, q: 2, vol: 0.5 }); note(240, 0.12, { parts: WOOD, to: 150, vol: 0.3 }); note(170, 0.16, { parts: WOOD, vol: 0.2, at: 0.05 }); },
    fizz() { hiss(0.3, { f: 600, f2: 5000, vol: 0.3, att: 0.02 }); note(300, 0.1, { to: 900, vol: 0.12 }); }, spent() { hiss(0.35, { f: 4000, f2: 500, vol: 0.14 }); },
    puff() { hiss(0.22, { f: 500, f2: 1500, q: 0.7, vol: 0.4, att: 0.03 }); },
    crate() { [1047, 1319, 1568, 2093].forEach((f, i) => note(f, 0.35, { parts: BELL, at: i * 0.055, vol: 0.12 })); note(196, 0.12, { parts: WOOD, vol: 0.25 }); },
    win() { [[523, 0], [659, 0.12], [784, 0.24], [1047, 0.36], [784, 0.54], [1047, 0.66], [1319, 0.66], [1568, 0.66]].forEach(([f, at]) => note(f, at > 0.6 ? 0.9 : 0.3, { parts: BELL, at, vol: 0.13 })); [131, 196].forEach(f => note(f, 0.9, { type: 'triangle', at: 0.66, vol: 0.14 })); },
    star() { note(1568, 0.5, { parts: BELL, vol: 0.14 }); note(2093, 0.5, { parts: BELL, vol: 0.1, at: 0.07 }); },
    punch() { hiss(0.12, { f: 700, f2: 200, vol: 0.5 }); note(150, 0.25, { type: 'triangle', to: 380, vol: 0.25 }); }, drop() { note(260, 0.3, { to: 70, vol: 0.2 }); hiss(0.15, { f: 500, vol: 0.2, at: 0.25 }); },
    smash() { hiss(0.3, { f: 5000, f2: 2500, kind: 'highpass', vol: 0.4, echo: 1 }); for (let i = 0; i < 6; i++) note(1800 + Math.random() * 2200, 0.2, { parts: BELL, at: i * 0.03, vol: 0.05 }); },
    squeak() { note(1700, 0.09, { to: 2500, vol: 0.09, type: 'triangle' }); note(2100, 0.11, { to: 2900, vol: 0.09, type: 'triangle', at: 0.1 }); },
    uhoh() { note(1500, 0.22, { to: 900, vol: 0.08, type: 'triangle', vib: 18 }); },
    dizzy() { note(900, 0.5, { to: 500, vol: 0.08, type: 'triangle', vib: 9 }); },
    thud(v) { note(90, 0.18, { to: 50, vol: Math.min(0.5, 0.12 + v * 0.03), echo: 0 }); hiss(0.08, { f: 400, kind: 'lowpass', vol: Math.min(0.4, 0.1 + v * 0.03) }); },
    lost() { [392, 330, 262].forEach((f, i) => note(f, 0.3, { type: 'triangle', at: i * 0.16, vol: 0.14 })); },
  };
  WW.snd = (n, v) => { try { FX[n] && FX[n](v); } catch (e) { } };
  // engine noises: each stays running quietly and is turned up and down as the machine works
  const loops = {};
  function loop(name) {
    const a = ctx(); if (!a) return null; if (loops[name]) return loops[name];
    const g = a.createGain(); g.gain.value = 0; g.connect(out); const L = loops[name] = { g };
    if (name === 'fan') { const s = noise(a), f = a.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 650; f.Q.value = 0.8; const o = a.createOscillator(), og = a.createGain(); o.type = 'sawtooth'; o.frequency.value = 92; og.gain.value = 0.22; const lf = a.createBiquadFilter(); lf.type = 'lowpass'; lf.frequency.value = 500; s.connect(f).connect(g); o.connect(lf).connect(og).connect(g); s.start(); o.start(); L.max = 0.2; }
    if (name === 'roll') { const s = noise(a), f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 220; s.connect(f).connect(g); s.start(); L.f = f; L.max = 0.5; }
    if (name === 'fizz') { const s = noise(a), f = a.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 3000; s.connect(f).connect(g); s.start(); L.max = 0.22; }
    if (name === 'motor') { const o = a.createOscillator(), f = a.createBiquadFilter(); o.type = 'square'; o.frequency.value = 38; f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 2; o.connect(f).connect(g); o.start(); L.o = o; L.max = 0.3; }
    if (name === 'wind') { const s = noise(a), f = a.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1500; f.Q.value = 0.5; s.connect(f).connect(g); s.start(); L.f = f; L.max = 0.16; }
    return L;
  }
  WW.hum = function (name, level, tone) { // level 0 to 1
    if (!ac && !level) return; const L = loop(name); if (!L) return; const t = ac.currentTime;
    L.g.gain.setTargetAtTime(on ? L.max * Math.max(0, Math.min(1, level)) : 0, t, 0.08);
    if (tone && L.f) L.f.frequency.setTargetAtTime(tone, t, 0.1); if (tone && L.o) L.o.frequency.setTargetAtTime(tone, t, 0.1);
  };
  WW.hush = () => { for (const n in loops) WW.hum(n, 0); };
  // a gentle tune that goes round: plucked notes over a soft bass
  const TUNE = [[0, 4, 7, 4, 9, 7, 4, 2], [0, 4, 7, 9, 12, 9, 7, 4], [5, 9, 12, 9, 14, 12, 9, 7], [7, 11, 14, 11, 12, 7, 4, 2]], BASS = [0, 0, 5, 7];
  let step = 0, nextT = 0, timer = null;
  function music() {
    if (timer || !ac) return; nextT = ac.currentTime + 0.3;
    timer = setInterval(() => {
      if (!ac || ac.state !== 'running') return; if (nextT < ac.currentTime) nextT = ac.currentTime + 0.1;
      while (nextT < ac.currentTime + 0.4) {
        if (on && tune) {
          const bar = Math.floor(step / 8) % 4, i = step % 8, at = nextT - ac.currentTime, hz = n => 261.63 * Math.pow(2, n / 12);
          note(hz(TUNE[bar][i]), 0.5, { parts: MAR, vol: i % 2 ? 0.035 : 0.05, at });
          if (i === 0 || i === 4) note(hz(BASS[bar] - 12), 0.9, { type: 'triangle', vol: 0.06, at, att: 0.02 });
          if (i === 2 || i === 6) hiss(0.05, { f: 6000, kind: 'highpass', vol: 0.02, at });
        }
        nextT += 0.26; step++;
      }
    }, 120);
  }
  // sound setting: 0 everything, 1 no tune, 2 silent
  WW.soundMode = function (m) {
    if (m !== undefined) { on = m < 2; tune = m === 0; try { localStorage.setItem('ww-quiet', m === 2 ? '1' : '0'); localStorage.setItem('ww-tune', m === 0 ? '1' : '0'); } catch (e) { } if (out) out.gain.value = on ? 0.9 : 0; if (!on) WW.hush(); }
    return !on ? 2 : tune ? 0 : 1;
  };
  try { tune = localStorage.getItem('ww-tune') !== '0'; } catch (e) { }
})(window);
