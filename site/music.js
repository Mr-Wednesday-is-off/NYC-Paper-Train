// Music: Edvard Grieg's "In the Hall of the Mountain King" (1875, public domain), played from the notes by
// the browser's own synthesiser, so there is no recording to license. The theme repeats, getting faster
// and louder each time round, the way Grieg wrote it, then ends on three big chords and starts again.
// A small orchestra: bassoons and cellos (two detuned reeds), plucked basses, a violin section of three
// slightly detuned bows, brass that joins halfway, timpani and a cymbal, all placed left to right and sent
// through a hall reverb and a gentle compressor. It pauses with the timeline and picks up where it left off.
const THEME = [   // [semitones above B, length in eighth notes]: B minor, as Grieg wrote it
  [0, 1], [2, 1], [3, 1], [5, 1], [7, 1], [3, 1], [7, 2],
  [6, 1], [2, 1], [6, 2], [5, 1], [1, 1], [5, 2],
  [0, 1], [2, 1], [3, 1], [5, 1], [7, 1], [3, 1], [7, 1], [12, 1],
  [10, 1], [7, 1], [3, 1], [7, 1], [10, 4],
];
const B2 = 47;   // MIDI note number of the B below the bass clef's middle line
const hz = m => 440 * Math.pow(2, (m - 69) / 12);

export function createMusic() {
  let ctx = null, bus = null, music = null, fx = null, noise = null, timer = null;
  let on = false, held = false, next = 0, step = 0, round = 0, note = 0;
  const pans = {};
  const ROUNDS = 10, BPM0 = 84, BPM1 = 210, VOL = 0.8;

  function impulse(sec, decay) {   // a hall: two channels of noise that die away, darker as they fade
    const n = Math.floor(ctx.sampleRate * sec), buf = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c); let lp = 0;
      for (let i = 0; i < n; i++) { const k = i / n, a = 0.18 + 0.8 * (1 - k); lp += a * ((Math.random() * 2 - 1) - lp); d[i] = lp * Math.pow(1 - k, decay); }
    }
    return buf;
  }
  function setup() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16; comp.knee.value = 14; comp.ratio.value = 3.2; comp.attack.value = 0.006; comp.release.value = 0.22;
    bus = ctx.createGain(); bus.gain.value = 1;
    const rev = ctx.createConvolver(); rev.buffer = impulse(2.4, 2.6);
    const wet = ctx.createGain(); wet.gain.value = 0.32;
    const pre = ctx.createBiquadFilter(); pre.type = 'highpass'; pre.frequency.value = 180;   // keep the bass out of the reverb
    bus.connect(comp); bus.connect(pre); pre.connect(rev); rev.connect(wet); wet.connect(comp); comp.connect(ctx.destination);
    music = ctx.createGain(); music.gain.value = 0.0001; music.connect(bus);
    fx = ctx.createGain(); fx.gain.value = 0.9; fx.connect(bus);
    noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const nd = noise.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  }
  function out(dst, p) {   // one stereo position per section, shared by its notes
    const k = (dst === fx ? 'f' : 'm') + p;
    if (!pans[k]) { const s = ctx.createStereoPanner ? ctx.createStereoPanner() : ctx.createGain(); if (s.pan) s.pan.value = p; s.connect(dst); pans[k] = s; }
    return pans[k];
  }
  function env(g, t, a, peak, dur, rel) {
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.setValueAtTime(peak, t + Math.max(a, dur - rel)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  }
  function osc(type, f, det, t, stop, to) { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = det; o.connect(to); o.start(t); o.stop(stop); return o; }

  // bassoons and cellos: a reedy pair, the filter closing a little after each attack
  function reed(t, midi, dur, vol, dst = music, p = -0.35) {
    const f = hz(midi), g = ctx.createGain(), lp = ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.Q.value = 1.2; lp.frequency.setValueAtTime(Math.min(5000, f * 7), t); lp.frequency.exponentialRampToValueAtTime(Math.min(3000, f * 3.2), t + 0.09);
    env(g, t, 0.012, vol, dur, Math.min(0.06, dur * 0.4));
    osc('sawtooth', f, -6, t, t + dur + 0.05, lp); osc('square', f, 5, t, t + dur + 0.05, lp);
    lp.connect(g); g.connect(out(dst, p));
  }
  // a section of violins: three bows slightly out of tune with each other
  function bows(t, midi, dur, vol, dst = music, p = 0.35) {
    const f = hz(midi), g = ctx.createGain(), lp = ctx.createBiquadFilter(), hp = ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = Math.min(7000, f * 6); lp.Q.value = 0.5; hp.type = 'highpass'; hp.frequency.value = 220;
    env(g, t, Math.min(0.03, dur * 0.3), vol, dur, Math.min(0.08, dur * 0.4));
    const os = [-9, 0, 8].map(d => osc('sawtooth', f, d, t, t + dur + 0.05, lp));
    if (dur > 0.45) { const v = ctx.createOscillator(), vg = ctx.createGain(); v.frequency.value = 5.5; vg.gain.value = 7; v.connect(vg); for (const o of os) vg.connect(o.detune); v.start(t); v.stop(t + dur + 0.05); }
    lp.connect(hp); hp.connect(g); g.connect(out(dst, p));
  }
  // plucked basses
  function pluck(t, midi, vol, dst = music, p = -0.15) {
    const f = hz(midi), g = ctx.createGain(), lp = ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.setValueAtTime(f * 8, t); lp.frequency.exponentialRampToValueAtTime(f * 1.5, t + 0.25);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
    osc('triangle', f, 0, t, t + 0.6, lp); osc('sine', f * 2, 3, t, t + 0.3, lp);
    lp.connect(g); g.connect(out(dst, p));
  }
  // brass: the filter opens with a blat on every note
  function brass(t, midi, dur, vol, dst = music, p = 0.08) {
    const f = hz(midi), g = ctx.createGain(), lp = ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.Q.value = 2.2;
    lp.frequency.setValueAtTime(f * 1.2, t); lp.frequency.exponentialRampToValueAtTime(Math.min(6000, f * 9), t + 0.05); lp.frequency.exponentialRampToValueAtTime(Math.min(4000, f * 4.5), t + 0.22);
    env(g, t, 0.025, vol, dur, Math.min(0.12, dur * 0.4));
    osc('sawtooth', f, -4, t, t + dur + 0.05, lp); osc('sawtooth', f, 4, t, t + dur + 0.05, lp);
    lp.connect(g); g.connect(out(dst, p));
  }
  function timp(t, vol, midi = B2 - 12, dst = music) {
    const f = hz(midi), g = ctx.createGain(), o = ctx.createOscillator(), o2 = ctx.createOscillator();
    o.type = 'sine'; o.frequency.setValueAtTime(f * 1.5, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.08);
    o2.type = 'sine'; o2.frequency.setValueAtTime(f * 2.4, t); o2.frequency.exponentialRampToValueAtTime(f * 1.5, t + 0.08);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
    const g2 = ctx.createGain(); g2.gain.value = 0.35; o.connect(g); o2.connect(g2); g2.connect(g);
    const n = ctx.createBufferSource(), nf = ctx.createBiquadFilter(), ng = ctx.createGain(); n.buffer = noise; nf.type = 'lowpass'; nf.frequency.value = 500;
    ng.gain.setValueAtTime(vol * 0.6, t); ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.12); n.connect(nf); nf.connect(ng); ng.connect(g);
    g.connect(out(dst, 0)); o.start(t); o.stop(t + 1.2); o2.start(t); o2.stop(t + 1.2); n.start(t, Math.random()); n.stop(t + 0.15);
  }
  function cymbal(t, vol, len = 2.6, dst = music) {
    const n = ctx.createBufferSource(), hp = ctx.createBiquadFilter(), bp = ctx.createBiquadFilter(), g = ctx.createGain();
    n.buffer = noise; n.loop = true; hp.type = 'highpass'; hp.frequency.value = 4500; bp.type = 'peaking'; bp.frequency.value = 8200; bp.gain.value = 6;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.004); g.gain.exponentialRampToValueAtTime(vol * 0.3, t + 0.3); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    n.connect(hp); hp.connect(bp); bp.connect(g); g.connect(out(dst, 0.2)); n.start(t, Math.random()); n.stop(t + len + 0.05);
  }

  function schedule() {
    if (held || !on) return;
    if (next < ctx.currentTime) next = ctx.currentTime + 0.05;   // after the tab slept: skip ahead rather than play a pile of late notes
    while (next < ctx.currentTime + 0.2) {
      const k = round / (ROUNDS - 1), bpm = BPM0 + (BPM1 - BPM0) * k * k, e = 30 / bpm;   // seconds per eighth note
      if (round >= ROUNDS) {   // three big chords, a rest, and round again
        if (step < 3) {
          for (const m of [B2 - 12, B2]) reed(next, m, 1.25, 0.08);
          for (const m of [B2 + 3, B2 + 7, B2 + 12]) bows(next, m + 12, 1.3, 0.035);
          for (const m of [B2 + 7, B2 + 12, B2 + 15]) brass(next, m, 1.2, 0.05);
          timp(next, 0.6); if (step === 2) cymbal(next, 0.12, 3.2);
          next += 0.95; step++;
        } else { next += 3.5; step = 0; round = 0; note = 0; }
        continue;
      }
      const half = step >= THEME.length ? 7 : 0, [semi, len] = THEME[step % THEME.length];   // the second half goes up a fifth
      const loud = 0.06 + 0.09 * k, dur = e * len * (len > 1 ? 0.8 : 0.55), m = B2 + half + semi;
      reed(next, m, dur, loud);                                                  // bassoons and cellos: staccato
      if (round >= 3) bows(next, m + 12, dur, loud * 0.42);                      // violins join in
      if (round >= 5) bows(next, m + 24, dur * 0.85, loud * 0.22, music, 0.5);   // and the high violins
      if (round >= 6) brass(next, m + 12, dur, loud * 0.32);                     // horns and trumpets
      if (note % 2 === 0) pluck(next, B2 - 12 + (half ? 7 : 0) + (note % 4 === 0 ? 0 : 7), 0.1 + 0.08 * k);   // basses on the beat
      if (round >= 4 && note % 4 === 0) timp(next, 0.1 + 0.32 * k);
      if (round >= 8 && note % 16 === 0) cymbal(next, 0.03 + 0.05 * k, 1.4);
      next += e * len; note += len; step++;
      if (step >= THEME.length * 2) { step = 0; round++; }
    }
  }
  function ensure() { if (!ctx) setup(); if (ctx.state !== 'running') ctx.resume(); }
  function fadeTo(v, tc = 0.12) { if (!ctx) return; music.gain.cancelScheduledValues(ctx.currentTime); music.gain.setTargetAtTime(Math.max(0.0001, v), ctx.currentTime, tc); }
  function run() { next = ctx.currentTime + 0.08; fadeTo(VOL, 0.05); clearInterval(timer); timer = setInterval(schedule, 50); schedule(); }
  function halt() { clearInterval(timer); timer = null; fadeTo(0.0001, 0.08); }
  function start() { ensure(); on = true; step = 0; round = 0; note = 0; if (!held) run(); }
  function stop() { on = false; halt(); }
  document.addEventListener('visibilitychange', () => { if (!on) return; if (document.hidden) halt(); else if (!held) run(); });

  return {
    toggle() { if (on) stop(); else start(); return on; },
    get on() { return on; },
    // pause and resume with the timeline: the music remembers where it was
    hold(h) { h = !!h; if (h === held) return; held = h; if (!on) return; if (h) halt(); else run(); },
    // a drum break of our own for the first hip-hop party: kick, snare and hats, going round and round. Returns a stop function.
    beat(bpm, secs) {
      ensure(); const t0 = ctx.currentTime + 1.2, st = 60 / bpm / 4, out = ctx.createGain(); out.gain.value = 0.5; out.connect(ctx.destination);
      if (on && !held) { music.gain.cancelScheduledValues(ctx.currentTime); music.gain.setTargetAtTime(VOL * 0.12, ctx.currentTime, 0.2); }
      const nb = ctx.createBuffer(1, ctx.sampleRate * 0.3, ctx.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const kick = (t, v) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(44, t + 0.09); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.22); o.connect(g).connect(out); o.start(t); o.stop(t + 0.24); };
      const noise = (t, v, len, type, f) => { const s = ctx.createBufferSource(), g = ctx.createGain(), q = ctx.createBiquadFilter(); s.buffer = nb; q.type = type; q.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + len); s.connect(q).connect(g).connect(out); s.start(t); s.stop(t + len + 0.02); };
      const K = [1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0], S = [0, 0, 0, 0, 1, 0, 0, 0.18, 0, 0.22, 0, 0, 1, 0, 0, 0.2], A = [1, 0.5, 0.8, 0.4], n = Math.min(400, Math.floor((secs - 2.5) / st));
      for (let i = 0; i < n; i++) { const t = t0 + i * st + (i % 2 ? st * 0.12 : 0), b = i % 16; if (K[b]) kick(t, 0.95); if (S[b]) { noise(t, 0.6 * S[b], 0.16, 'bandpass', 1900); noise(t, 0.25 * S[b], 0.08, 'highpass', 5200); } if (i > 31 || i % 2 === 0) noise(t, 0.12 * A[i % 4], 0.045, 'highpass', 8200); }
      return () => { out.gain.setTargetAtTime(0, ctx.currentTime, 0.12); setTimeout(() => out.disconnect(), 900); if (on && !held) music.gain.setTargetAtTime(VOL, ctx.currentTime, 0.6); };
    },
    // a swing band of our own for the Savoy: a twelve-bar blues with a walking bass, a ride cymbal and horns trading a riff
    swing(bpm, secs) {
      ensure(); const t0 = ctx.currentTime + 1.4, q = 60 / bpm, out = ctx.createGain(); out.gain.value = 0.62; out.connect(ctx.destination);
      if (on && !held) { music.gain.cancelScheduledValues(ctx.currentTime); music.gain.setTargetAtTime(VOL * 0.1, ctx.currentTime, 0.2); }
      const nb = ctx.createBuffer(1, ctx.sampleRate * 0.4, ctx.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const hz = m => 440 * 2 ** ((m - 69) / 12);
      const tick = (t, v, len, f) => { const s = ctx.createBufferSource(), g = ctx.createGain(), b = ctx.createBiquadFilter(); s.buffer = nb; b.type = 'highpass'; b.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0008, t + len); s.connect(b).connect(g).connect(out); s.start(t); s.stop(t + len + 0.02); };
      const bass = (t, m) => { const o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter(); o.type = 'triangle'; o.frequency.value = hz(m); f.type = 'lowpass'; f.frequency.value = 520; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.5, t + 0.012); g.gain.exponentialRampToValueAtTime(0.01, t + q * 0.95); o.connect(f).connect(g).connect(out); o.start(t); o.stop(t + q); };
      const horn = (t, m, len, v, saw = 'sawtooth') => { const o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter(); o.type = saw; o.frequency.setValueAtTime(hz(m) * 0.985, t); o.frequency.linearRampToValueAtTime(hz(m), t + 0.05); f.type = 'lowpass'; f.frequency.setValueAtTime(700, t); f.frequency.linearRampToValueAtTime(2300, t + 0.05); f.frequency.linearRampToValueAtTime(1100, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.025); g.gain.setValueAtTime(v, t + len * 0.7); g.gain.linearRampToValueAtTime(0, t + len); o.connect(f).connect(g).connect(out); o.start(t); o.stop(t + len + 0.02); };
      const ROOT = [46, 46, 46, 46, 51, 51, 46, 46, 53, 51, 46, 53], WALK = [[0, 4, 7, 9], [12, 9, 7, 4], [0, 4, 5, 6], [7, 5, 4, 2]], bars = Math.floor((secs - 2.6) / (q * 4)), sw = q * 0.66;
      for (let b = 0; b < bars; b++) { const T = t0 + b * 4 * q, r = ROOT[b % 12]; for (let i = 0; i < 4; i++) { bass(T + i * q, r - 12 + WALK[b % 4][i]); tick(T + i * q, 0.1, 0.22, 7500); if (i % 2) { tick(T + i * q, 0.13, 0.05, 5200); tick(T + i * q + sw, 0.07, 0.14, 7800); } }
        if (b % 2 === 0) { for (const [o, n, l] of [[0, 0, 0.5], [0.66, 4, 0.3], [1, 7, 0.55], [1.66, 9, 0.9], [2.66, 7, 0.3]]) for (const [h, v] of [[12, 0.075], [16, 0.05], [19, 0.04]]) horn(T + o * q, r + h + n - (h > 12 ? 1 : 0), l * q, v); }
        else for (const o of [0.66, 1.66, 3]) for (const n of [4, 10, 14]) horn(T + o * q, r + 12 + n, 0.24 * q, 0.05, 'square'); }
      return () => { out.gain.setTargetAtTime(0, ctx.currentTime, 0.15); setTimeout(() => out.disconnect(), 1100); if (on && !held) music.gain.setTargetAtTime(VOL, ctx.currentTime, 0.6); };
    },
    // a church bell far off across the fields, tolling slowly
    bells(gap, secs) {
      ensure(); const t0 = ctx.currentTime + 2.2, out = ctx.createGain(); out.gain.value = 0.3; out.connect(ctx.destination);
      if (on && !held) { music.gain.cancelScheduledValues(ctx.currentTime); music.gain.setTargetAtTime(VOL * 0.12, ctx.currentTime, 0.3); }
      for (let i = 0; i < Math.floor((secs - 5) / gap); i++) for (const [r, v, l] of [[0.5, 0.3, 5], [1, 0.34, 3.6], [1.19, 0.2, 2.6], [1.5, 0.12, 2], [2, 0.16, 1.8], [2.74, 0.08, 1.1]]) { const o = ctx.createOscillator(), g = ctx.createGain(), t = t0 + i * gap; o.frequency.value = 311 * r; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0008, t + l); o.connect(g).connect(out); o.start(t); o.stop(t + l); }
      return () => { out.gain.setTargetAtTime(0, ctx.currentTime, 0.4); setTimeout(() => out.disconnect(), 2500); if (on && !held) music.gain.setTargetAtTime(VOL, ctx.currentTime, 0.8); };
    },
    // a short brass fanfare with a cymbal; returns the seconds until the big final note
    fanfare() {
      ensure(); const t = ctx.currentTime + 0.06, hit = 0.96;
      if (on && !held) { music.gain.cancelScheduledValues(ctx.currentTime); music.gain.setTargetAtTime(VOL * 0.25, ctx.currentTime, 0.05); music.gain.setTargetAtTime(VOL, t + hit + 1.2, 0.4); }
      const C4 = 60, tr = [[0, C4 + 7, 0.11], [0.14, C4 + 7, 0.11], [0.28, C4 + 7, 0.11], [0.42, C4 + 12, 0.3], [0.72, C4 + 16, 0.22], [hit, C4 + 19, 1.5]];
      for (const [d, mm, l] of tr) { brass(t + d, mm, l, 0.11, fx, 0.15); brass(t + d, mm - 12, l, 0.07, fx, -0.15); }
      for (const mm of [C4 - 12, C4 - 5, C4, C4 + 4]) brass(t + hit, mm, 1.6, 0.06, fx, -0.05);
      for (let i = 0; i < 6; i++) timp(t + 0.42 + i * 0.09, 0.12 + i * 0.03, 43, fx);
      timp(t + hit, 0.7, 36, fx); cymbal(t + hit, 0.2, 2.8, fx);
      for (const mm of [C4 + 24, C4 + 28, C4 + 31, C4 + 36]) bows(t + hit + 0.02, mm, 1.2, 0.025, fx, 0.4);   // a sparkle on top
      return hit + 0.06;
    },
  };
}
