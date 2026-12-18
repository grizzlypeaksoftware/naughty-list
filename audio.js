/* Naughty List — every sound is synthesised here with the Web Audio API. No audio files. */
const AudioSys = (() => {
  'use strict';
  let ac = null, out = null, mus = null, nbuf = null;
  let muted = false, musTimer = null, step = 0, nextT = 0, tempo = 118;

  let stuck = 0;
  function build() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ac = new AC();
    out = ac.createGain(); out.gain.value = muted ? 0 : 0.65;
    try { const comp = ac.createDynamicsCompressor(); out.connect(comp); comp.connect(ac.destination); }
    catch (e) { out.connect(ac.destination); }
    mus = ac.createGain(); mus.gain.value = 0.61; mus.connect(out);
    nbuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const d = nbuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    nextT = 0; primed = false;
    return true;
  }
  function init() {
    if (!ac && !build()) return false;
    unlock();
    return true;
  }

  /* ---- iOS: three separate things must all happen inside a real tap ----
     1. resume() the context (it starts 'suspended', and can become 'interrupted')
     2. actually start a sound in that same tap, or Safari keeps the context locked
     3. Web Audio obeys the ring/silent switch unless a media element is playing,
        so loop a silent <audio> (generated here, no file) to move the page onto
        the media channel; newer iOS also has navigator.audioSession for this. */
  let silentEl = null, primed = false;
  function silentWav() {
    const rate = 22050, n = rate, b = new Uint8Array(44 + n * 2), v = new DataView(b.buffer);   // 1s, 16-bit mono, all zeros
    const str = (o, t) => { for (let i = 0; i < t.length; i++) b[o + i] = t.charCodeAt(i); };
    str(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); str(8, 'WAVEfmt '); v.setUint32(16, 16, true);
    v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true);
    v.setUint16(32, 2, true); v.setUint16(34, 16, true); str(36, 'data'); v.setUint32(40, n * 2, true);
    return URL.createObjectURL(new Blob([b], { type: 'audio/wav' }));
  }
  function unlock() {
    if (!ac) return;
    // a context that refuses to wake after a couple of real taps gets thrown away and rebuilt inside this tap
    if (ac.state !== 'running' && ++stuck >= 3) { stuck = 0; try { ac.close(); } catch (e) {} ac = null; if (!build()) return; }
    if (ac.state === 'running') stuck = 0;
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
    if (ac.state !== 'running') { try { const p = ac.resume(); if (p && p.catch) p.catch(() => {}); } catch (e) {} }
    if (!primed || ac.state !== 'running') {
      try { const s = ac.createBufferSource(); s.buffer = ac.createBuffer(1, 1, 22050); s.connect(ac.destination); s.start(0); primed = true; } catch (e) {}
    }
    try {
      if (!silentEl) {
        silentEl = document.createElement('audio');
        silentEl.setAttribute('playsinline', ''); silentEl.setAttribute('x-webkit-airplay', 'deny');
        silentEl.loop = true; silentEl.preload = 'auto'; silentEl.src = silentWav();
      }
      if (silentEl.paused && !document.hidden) { const p = silentEl.play(); if (p && p.catch) p.catch(() => {}); }
    } catch (e) {}
  }
  // any touch at all re-arms audio: covers the first tap, returning from another app, a phone call, etc.
  for (const ev of ['touchstart', 'touchend', 'pointerdown', 'pointerup', 'mousedown', 'click', 'keydown'])
    window.addEventListener(ev, () => { if (ac) unlock(); }, { capture: true, passive: true });

  // schedule even while the context is still waking up: the first sounds then play the moment it does
  const ok = () => ac && ac.state !== 'closed';
  const R = (a, b) => a + Math.random() * (b - a);
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);

  // one enveloped oscillator
  function osc(type, f, t, dur, vol, dest, f2) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest || out);
    o.start(t); o.stop(t + dur + 0.05);
  }
  // one filtered, enveloped burst of noise
  function noise(t, dur, vol, ftype, freq, q, dest, freq2) {
    const s = ac.createBufferSource(); s.buffer = nbuf; s.loop = true;
    const f = ac.createBiquadFilter(); f.type = ftype; f.Q.value = q || 1;
    f.frequency.setValueAtTime(freq, t);
    if (freq2) f.frequency.exponentialRampToValueAtTime(freq2, t + dur);
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.02, dur * 0.3));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(dest || out);
    s.start(t, Math.random()); s.stop(t + dur + 0.05);
  }
  // a "voice": sawtooth through vowel formants, with a pitch contour and vibrato
  function voice(t, dur, pitch, formants, vol, vib) {
    const o = ac.createOscillator(); o.type = 'sawtooth';
    pitch.forEach(([dt, f], i) => i ? o.frequency.linearRampToValueAtTime(f, t + dt) : o.frequency.setValueAtTime(f, t));
    const l = ac.createOscillator(), lg = ac.createGain();
    l.frequency.value = vib ? vib[0] : 6; lg.gain.setValueAtTime(0, t);
    lg.gain.linearRampToValueAtTime(vib ? vib[1] : 6, t + dur);
    l.connect(lg); lg.connect(o.frequency);
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.06);
    g.gain.setValueAtTime(vol, t + dur * 0.6);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    formants.forEach(([f1, f2, q]) => {
      const b = ac.createBiquadFilter(); b.type = 'bandpass'; b.Q.value = q || 5;
      b.frequency.setValueAtTime(f1, t); b.frequency.linearRampToValueAtTime(f2, t + dur * 0.5);
      o.connect(b); b.connect(g);
    });
    g.connect(out);
    o.start(t); l.start(t); o.stop(t + dur + 0.05); l.stop(t + dur + 0.05);
  }

  /* ---------- the game's sounds ---------- */
  function thunk() {              // coal lands in a chimney
    if (!ok()) return; const t = ac.currentTime;
    osc('sine', 170, t, 0.3, 0.95, out, 38);
    osc('square', 95, t, 0.09, 0.25, out, 50);
    noise(t, 0.12, 0.7, 'lowpass', 900, 0.7, out, 150);
    noise(t + 0.05, 0.35, 0.12, 'bandpass', 300, 2);   // sooty rattle down the flue
  }
  function tok() {                // coal leaves the sleigh
    if (!ok()) return; const t = ac.currentTime;
    osc('triangle', 240, t, 0.08, 0.3, out, 120);
    noise(t, 0.16, 0.12, 'bandpass', 900, 1.5, out, 300);
  }
  function jingle(vol) {          // sleigh bells for a present
    if (!ok()) return; const t = ac.currentTime, v = vol || 1;
    for (let i = 0; i < 4; i++) {
      const tt = t + i * 0.075 + R(0, 0.012);
      [2637, 3322, 4186, 5274, 6645].forEach(f =>
        osc(i % 2 ? 'sine' : 'triangle', f * R(0.985, 1.015), tt, 0.22, 0.055 * v));
      noise(tt, 0.05, 0.1 * v, 'highpass', 7500, 1);
    }
  }
  function chime() {              // present lands
    if (!ok()) return; const t = ac.currentTime;
    [1568, 2093, 2637].forEach((f, i) => osc('sine', f, t + i * 0.04, 0.3, 0.1));
  }
  function cheer(big) {           // right!
    if (!ok()) return; const t = ac.currentTime + 0.05;
    const s = ac.createBufferSource(); s.buffer = nbuf; s.loop = true;
    const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1500; f.Q.value = 0.6;
    const g = ac.createGain(), len = big ? 1.5 : 0.95;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.42, t + 0.12);
    g.gain.exponentialRampToValueAtTime(0.22, t + len * 0.55);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random()); s.stop(t + len + 0.05);
    const n = big ? 8 : 5;
    for (let i = 0; i < n; i++) {             // a little crowd going "yaaay!"
      const f0 = R(250, 520), d = R(0.55, 0.85) * (big ? 1.4 : 1);
      voice(t + R(0, 0.07), d, [[0, f0 * 0.8], [0.16, f0 * 1.3], [d, f0 * 1.18]],
        [[2300, 950, 4], [600, 1250, 4]], 0.13, [R(5, 8), 10]);
    }
    (big ? [1047, 1319, 1568, 2093, 2637] : [1047, 1319, 1568, 2093])
      .forEach((fr, i) => osc('triangle', fr, t + i * 0.05, 0.4, 0.11));
  }
  function wail() {               // wrong!
    if (!ok()) return; const t = ac.currentTime + 0.03;
    for (let i = 0; i < 3; i++) {
      const k = [1, 1.26, 0.75][i];
      voice(t + i * 0.03, 1.15, [[0, 520 * k], [0.13, 700 * k], [0.5, 520 * k], [1.15, 230 * k]],
        [[950, 800, 5], [1400, 1150, 5]], 0.2, [6.5, 30]);
    }
    osc('sine', 120, t, 0.5, 0.5, out, 48);
    noise(t, 0.25, 0.25, 'lowpass', 500, 0.7);
  }
  function plop() {               // dropped in the snow, nobody home
    if (!ok()) return; const t = ac.currentTime;
    noise(t, 0.18, 0.3, 'lowpass', 700, 0.8, out, 200);
    osc('sine', 200, t, 0.12, 0.2, out, 90);
  }
  function evil() {               // the snowman arrives: a low dissonant sting, a growl, and a slow deep laugh
    if (!ok()) return; const t = ac.currentTime;
    [55, 58.3, 77.8, 110, 116.5].forEach(f => osc('sawtooth', f, t, 1.5, 0.15, out, f * 0.93));
    noise(t, 1.4, 0.32, 'lowpass', 140, 1.2, out, 900);
    osc('sine', 41, t, 1.6, 0.6, out, 33);
    osc('sine', 1865, t, 1.1, 0.035, out, 1720); osc('sine', 1976, t, 1.1, 0.035, out, 1800);
    for (let i = 0; i < 4; i++)
      voice(t + 0.3 + i * 0.24, 0.2, [[0, 118 - i * 10], [0.2, 74 - i * 6]], [[480, 360, 5], [860, 700, 5]], 0.7, [32, 12]);
  }
  function throwS() {             // snowball leaves his claw
    if (!ok()) return; const t = ac.currentTime;
    noise(t, 0.45, 0.4, 'bandpass', 400, 1.5, out, 2800);
    osc('sine', 300, t, 0.4, 0.2, out, 900);
  }
  function freeze() {             // sleigh hit: a button ices over
    if (!ok()) return; const t = ac.currentTime;
    noise(t, 0.3, 0.6, 'highpass', 5000, 1);
    noise(t, 0.2, 0.5, 'lowpass', 900, 0.7, out, 200);
    [3136, 2637, 2093, 1568].forEach((f, i) => osc('triangle', f, t + i * 0.05, 0.3, 0.12));
    osc('sine', 130, t, 0.3, 0.5, out, 50);
  }
  function block() {              // snowball swatted out of the air
    if (!ok()) return; const t = ac.currentTime;
    noise(t, 0.18, 0.5, 'bandpass', 1800, 0.8, out, 500);
    osc('square', 520, t, 0.1, 0.12, out, 1040); osc('triangle', 1568, t + 0.06, 0.25, 0.12);
  }
  function clink() {              // tapping a frozen button
    if (!ok()) return; const t = ac.currentTime;
    osc('triangle', 2400, t, 0.06, 0.1); noise(t, 0.04, 0.15, 'highpass', 6000, 1);
  }
  function smash() {              // snowman explodes
    if (!ok()) return; const t = ac.currentTime;
    noise(t, 0.35, 0.7, 'bandpass', 2200, 0.6, out, 350);
    noise(t, 0.1, 0.5, 'highpass', 4000, 1);
    osc('sine', 210, t, 0.3, 0.8, out, 45);
  }
  function splat() {              // snowball buries the list
    if (!ok()) return; const t = ac.currentTime;
    noise(t, 0.4, 0.8, 'lowpass', 1600, 0.7, out, 180);
    osc('sine', 150, t, 0.25, 0.6, out, 50);
  }
  function perfect() {            // dead-centre drop
    if (!ok()) return; const t = ac.currentTime + 0.02;
    [2093, 2637, 3136, 4186].forEach((f, i) => osc('triangle', f, t + i * 0.035, 0.28, 0.1));
  }
  function gust() {               // blizzard rush
    if (!ok()) return; const t = ac.currentTime;
    noise(t, 1.6, 0.4, 'bandpass', 300, 1.5, out, 2600);
    noise(t + 0.9, 1.6, 0.3, 'bandpass', 2600, 1.5, out, 400);
  }
  function fanfare() {            // new list!
    if (!ok()) return; const t = ac.currentTime;
    [784, 988, 1175, 1568].forEach((f, i) => {
      osc('square', f, t + i * 0.09, 0.2, 0.09);
      osc('triangle', f * 2, t + i * 0.09, 0.3, 0.08);
    });
    noise(t, 0.5, 0.12, 'bandpass', 2500, 1.2, out, 6000);   // paper unrolling
    jingle(0.6);
  }
  function combo(n) {
    if (!ok()) return; const t = ac.currentTime;
    for (let i = 0; i < 5; i++) osc('square', 660 * Math.pow(1.122, i + n), t + i * 0.045, 0.12, 0.08);
  }
  function gameOver() {           // Christmas is cancelled
    if (!ok()) return; const t = ac.currentTime + 0.25;
    [392, 370, 349, 330, 311, 294, 277, 196].forEach((f, i) => {
      osc('sawtooth', f, t + i * 0.2, i === 7 ? 1.6 : 0.26, 0.13);
      osc('sine', f / 2, t + i * 0.2, i === 7 ? 1.6 : 0.26, 0.22);
    });
    osc('sine', 70, t + 1.4, 2.2, 0.7, out, 30);
    noise(t + 1.4, 1.8, 0.3, 'lowpass', 400, 0.7, out, 60);
  }

  /* ---------- a tiny original sleigh-ride loop ---------- */
  const MEL = [67, 71, 74, 71, 79, 74, 71, 74, 64, 67, 71, 67, 76, 71, 67, 71,
               72, 76, 79, 76, 72, 76, 79, 81, 74, 78, 81, 78, 74, 69, 66, 69];
  const MEL2 = [79, 0, 74, 71, 74, 0, 79, 83, 76, 0, 71, 67, 71, 0, 76, 79,
                84, 0, 79, 76, 79, 0, 84, 81, 78, 0, 74, 69, 74, 78, 81, 86];
  const BASS = [43, 40, 36, 38];
  function tick() {
    if (!ok()) return;
    if (nextT < ac.currentTime) nextT = ac.currentTime + 0.05;
    while (nextT < ac.currentTime + 0.25) {
      const i = step % 32, spb = 60 / tempo / 2, pass = (step >> 5) % 2;
      noise(nextT, 0.05, i % 2 ? 0.035 : 0.075, 'highpass', 7000, 1, mus);
      const m = (pass ? MEL2 : MEL)[i];
      if (m) { osc('triangle', mtof(m), nextT, spb * 1.7, 0.085, mus); osc('sine', mtof(m + 12), nextT, spb * 0.8, 0.03, mus); }
      if (i % 4 === 0) osc('triangle', mtof(BASS[i >> 3]), nextT, spb * 3.6, 0.2, mus);
      if (i % 4 === 2) osc('sine', mtof(BASS[i >> 3] + 12), nextT, spb * 1.5, 0.1, mus);
      nextT += spb; step++;
    }
  }
  function musicStart() { if (!ac) return; musicStop(); step = 0; nextT = ac.currentTime + 0.1; musTimer = setInterval(tick, 60); }
  function musicStop() { if (musTimer) clearInterval(musTimer); musTimer = null; }
  function setLevel(n) { tempo = Math.min(118 + (n - 1) * 7, 190); }

  function setMuted(m) {
    muted = m;
    if (out) out.gain.value = m ? 0 : 0.65;
  }
  function suspend() { if (ac && ac.state === 'running') ac.suspend(); if (silentEl) silentEl.pause(); }
  function resume() { unlock(); }

  return { init, thunk, tok, jingle, chime, cheer, wail, plop, fanfare, combo, gameOver, evil, throwS, freeze, block, clink, smash, splat, perfect, gust,
           musicStart, musicStop, setLevel, setMuted, isMuted: () => muted, suspend, resume, state: () => (ac ? ac.state : 'none'),
           debug: () => `ctx:${ac ? ac.state : 'none'} t:${ac ? ac.currentTime.toFixed(1) : '-'} sr:${ac ? ac.sampleRate : '-'} muted:${muted} el:${silentEl ? (silentEl.paused ? 'paused' : 'playing') : 'none'} sess:${navigator.audioSession ? navigator.audioSession.type : 'n/a'}` };
})();
