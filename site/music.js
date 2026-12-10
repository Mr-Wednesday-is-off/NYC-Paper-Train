// Music: Edvard Grieg's "In the Hall of the Mountain King" (1875, public domain), played from the notes by
// the browser's own synthesiser, so there is no recording to license. The theme repeats, getting faster
// and louder each time round, the way Grieg wrote it, then ends on three big chords and starts again.
const THEME = [   // [semitones above B, length in eighth notes]: B minor, as Grieg wrote it
  [0, 1], [2, 1], [3, 1], [5, 1], [7, 1], [3, 1], [7, 2],
  [6, 1], [2, 1], [6, 2], [5, 1], [1, 1], [5, 2],
  [0, 1], [2, 1], [3, 1], [5, 1], [7, 1], [3, 1], [7, 1], [12, 1],
  [10, 1], [7, 1], [3, 1], [7, 1], [10, 4],
];
const B2 = 47;   // MIDI note number of the B below the bass clef's middle line
const hz = m => 440 * Math.pow(2, (m - 69) / 12);

export function createMusic() {
  let ctx = null, master = null, timer = null, on = false, next = 0, step = 0, round = 0, note = 0;
  const ROUNDS = 10, BPM0 = 84, BPM1 = 210;
  function voice(t, midi, dur, type, vol, cutoff) {
    const o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
    o.type = type; o.frequency.value = hz(midi);
    f.type = 'lowpass'; f.frequency.value = cutoff; f.Q.value = 0.7;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(f); f.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
  }
  function drum(t, vol) {   // a soft timpani thump
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(hz(B2 - 12) * 1.6, t); o.frequency.exponentialRampToValueAtTime(hz(B2 - 12), t + 0.12);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.6);
  }
  function schedule() {
    while (next < ctx.currentTime + 0.25) {
      const k = round / (ROUNDS - 1), bpm = BPM0 + (BPM1 - BPM0) * k * k, e = 30 / bpm;   // seconds per eighth note
      if (round >= ROUNDS) {   // three big chords, a rest, and round again
        if (step < 3) { for (const m of [B2 - 12, B2, B2 + 3, B2 + 7, B2 + 12]) voice(next, m, 1.2, 'sawtooth', 0.09, 1800); drum(next, 0.5); next += 0.9; step++; }
        else { next += 3.5; step = 0; round = 0; note = 0; }
        continue;
      }
      const half = step >= THEME.length ? 7 : 0, [semi, len] = THEME[step % THEME.length];   // the second half goes up a fifth
      const loud = 0.05 + 0.1 * k, dur = e * len * (len > 1 ? 0.8 : 0.55);
      voice(next, B2 + half + semi, dur, 'square', loud, 900 + 1400 * k);                    // bassoons and cellos: staccato
      if (round >= 3) voice(next, B2 + 12 + half + semi, dur, 'triangle', loud * 0.8, 3000); // violins join in
      if (round >= 6) voice(next, B2 + 24 + half + semi, dur * 0.8, 'sawtooth', loud * 0.35, 4200);
      if (note % 2 === 0) voice(next, B2 - 12 + (half ? 7 : 0) + (note % 4 === 0 ? 0 : 7), e * 0.9, 'triangle', 0.06 + 0.06 * k, 600);   // pizzicato bass on the beat
      if (round >= 5 && note % 4 === 0) drum(next, 0.12 + 0.3 * k);
      next += e * len; note += len; step++;
      if (step >= THEME.length * 2) { step = 0; round++; }
    }
  }
  function start() {
    if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)(); master = ctx.createGain(); master.gain.value = 0.55; master.connect(ctx.destination); }
    ctx.resume(); on = true; next = ctx.currentTime + 0.1; step = 0; round = 0; note = 0;
    master.gain.cancelScheduledValues(ctx.currentTime); master.gain.setValueAtTime(0.55, ctx.currentTime);
    timer = setInterval(schedule, 60); schedule();
  }
  function stop() {
    on = false; clearInterval(timer); timer = null;
    if (ctx) { master.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.15); }
  }
  return { toggle() { if (on) stop(); else start(); return on; }, get on() { return on; } };
}
