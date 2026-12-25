// "Read it to me": the scene cards read aloud. Every scene has a recording (data/voice/ID.mp3) in the map maker's own voice, made with ElevenLabs.
// If a recording cannot be loaded or played, the voice that is built into the phone or computer reads the card instead.
import { CLIPS } from './voiceclips.js';

export function initVoice(opt = {}) {
  const S = window.speechSynthesis, tts = !!(S && window.SpeechSynthesisUtterance), rec = !!window.Audio, ok = tts || rec;
  let run = 0, busy = false, primed = false, vo = null, guard = 0, tick = 0, el = null;
  const NICE = /natural|neural|enhanced|premium|samantha|ava|allison|aria|jenny|google us/i;
  function pick() { if (!tts) return null; const L = S.getVoices().filter(v => /^en\b/i.test(v.lang)); if (!L.length) return null; const sc = v => (/^en[-_]us/i.test(v.lang) ? 4 : 0) + (NICE.test(v.name) ? 3 : 0) + (v.localService ? 1 : 0) + (v.default ? 0.5 : 0); return L.sort((a, b) => sc(b) - sc(a))[0]; }
  if (tts) { vo = pick(); try { S.addEventListener('voiceschanged', () => { vo = pick(); }); } catch (e) { } }
  if (ok) document.addEventListener('visibilitychange', () => { if (document.hidden && busy) stop(); });
  // whole sentences, so each one can be lit up while it is read; short bits ("No. 9", "a.m.") stay with what follows
  function sentences(text) {
    const parts = text.match(/[^.!?]+(?:[.!?]+["”’]?(?=\s|$)|$|[.!?])/g) || [text], out = [];
    for (const p of parts) { const last = out[out.length - 1]; if (last != null && (/(?:\b(?:St|Mr|Mrs|Dr|No|Jr|vs|[A-Z])|[ap]\.m|\d)\.$/.test(last.trim()) && !/^\s+["“]?[A-Z]/.test(p) || !/^\s/.test(p) || /\b(?:St|Mr|Mrs|Dr|No|[A-Z])\.$/.test(last.trim()))) out[out.length - 1] = last + p; else out.push(p); }
    return out.filter(s => s.trim());
  }
  const say = s => s.replace(/ · /g, ', ').replace(/–/g, ' to ').replace(/\bIND\b/g, 'I N D').replace(/\bIRT\b/g, 'I R T').replace(/\bBMT\b/g, 'B M T').replace(/[“”"]/g, '');
  function stop() { run++; clearTimeout(guard); clearInterval(tick); if (busy) { busy = false; if (tts) try { S.cancel(); } catch (e) { } if (el) try { el.pause(); } catch (e) { } } }

  // recordings: fetched whole (so the offline copy works too) and kept for the last few scenes
  const got = new Map();
  function clip(id) {
    if (!rec || !CLIPS[id]) return Promise.reject(new Error('no recording'));
    if (!got.has(id)) {
      const p = (async () => {
        const r = await fetch(`data/voice/${id}.${opt.b64 ? 'b64.txt' : 'mp3'}?v=${opt.ver || 1}`); if (!r.ok) throw new Error('voice ' + r.status); let raw;
        if (opt.b64) { const t = atob((await r.text()).trim()); raw = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) raw[i] = t.charCodeAt(i); } else raw = await r.arrayBuffer();
        return URL.createObjectURL(new Blob([raw], { type: 'audio/mpeg' }));
      })();
      got.set(id, p); p.catch(() => got.delete(id));
      if (got.size > 4) { const [old, q] = got.entries().next().value; got.delete(old); q.then(u => setTimeout(() => URL.revokeObjectURL(u), 60000), () => { }); }
    }
    return got.get(id);
  }
  function player() { if (!el) { el = new Audio(); el.preload = 'auto'; el.setAttribute('playsinline', ''); } return el; }

  function speak(me, Q, on, done) {   // the device's own voice, one sentence at a time
    if (!tts) { busy = false; if (done) done(); return; }
    let i = -1;
    const next = () => {
      if (me !== run) return; clearTimeout(guard); i++; if (i >= Q.length) { busy = false; if (done) done(); return; }
      const u = new SpeechSynthesisUtterance(say(Q[i])); if (vo) { u.voice = vo; u.lang = vo.lang; } else u.lang = 'en-US'; u.rate = 0.95; let went = false; const go = () => { if (!went) { went = true; next(); } };
      on(i - 1); u.onend = go; u.onerror = e => { if (e.error === 'not-allowed') { stop(); on(-2); if (done) done(e.error); } else go(); };
      guard = setTimeout(go, 3500 + Q[i].length * 110);   // some browsers forget to say when they are finished
      try { S.speak(u); } catch (e) { go(); }
    };
    next();
  }
  async function playClip(me, id, on, done) {
    const url = await Promise.race([clip(id), new Promise((_, no) => setTimeout(() => no(new Error('slow')), 8000))]); if (me !== run) return;
    const a = player(), T = CLIPS[id][1]; a.src = url; a.muted = false; await a.play(); if (me !== run) { if (!busy) a.pause(); return; }
    let shown = -9, was = -1, still = 0; const fin = () => { if (me !== run) return; clearInterval(tick); busy = false; if (done) done(); }; a.onended = fin;
    const look = () => {
      if (me !== run) return; const t = a.currentTime; let k = 0; while (k + 1 < T.length && t >= T[k + 1] - 0.05) k++; if (k !== shown) { shown = k; on(k - 1); }
      if (a.ended) fin(); else if (t === was) { if (++still > 60) { stop(); if (done) done(); } } else { was = t; still = 0; }   // stuck for six seconds: let the story go on
    };
    clearInterval(tick); tick = setInterval(look, 100); look();
  }

  return {
    ok, sentences, stop, busy: () => busy, has: id => rec && !!CLIPS[id], len: id => (CLIPS[id] || [0])[0],
    warm(id) { if (rec && CLIPS[id]) clip(id).catch(() => { }); },   // have the next one ready
    prime() {   // phones only let a page make a sound after a tap
      if (!ok || primed) return; primed = true;
      if (rec) try { const a = player(); a.src = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQQAAAAAAAAA'; const p = a.play(); if (p) p.catch(() => { }); } catch (e) { }
      if (tts) try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; S.speak(u); } catch (e) { }
    },
    read(title, list, on, done, id) {   // on(i): sentence i is being read, −1 for the title
      stop(); if (!ok) { if (done) done(); return; } const me = ++run, Q = [title, ...list]; busy = true;
      if (!rec || !CLIPS[id] || CLIPS[id][1].length !== Q.length) { speak(me, Q, on, done); return; }
      playClip(me, id, on, done).catch(e => { if (me !== run) return; if (e && e.name === 'NotAllowedError') { stop(); on(-2); if (done) done('not-allowed'); } else speak(me, Q, on, done); });
    },
  };
}
