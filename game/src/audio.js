// audio.js — synth WebAudio, tanpa file suara.
// Semua bunyi dibuat dari oscillator + noise buffer; diam bila AudioContext tak ada.

export function createAudio() {
  let ctx = null;
  let master = null;

  function ensure() {
    if (ctx) { if (ctx.state === "suspended") ctx.resume(); return true; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.16;
      master.connect(ctx.destination);
      return true;
    } catch { return false; }
  }

  function tone(freq, dur, type = "square", slideTo = 0, vol = 1) {
    if (!ensure()) return;
    const t0 = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    o.connect(g); g.connect(master);
    o.start(t0); o.stop(t0 + dur + 0.02);
  }

  function noise(dur, vol = 1, lowpass = 1200) {
    if (!ensure()) return;
    const t0 = ctx.currentTime;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = "lowpass"; f.frequency.value = lowpass;
    const g = ctx.createGain();
    g.gain.value = vol;
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t0);
  }

  return {
    unlock() { ensure(); },
    hit() { noise(0.09, 0.9, 2400); tone(180, 0.1, "square", 60, 0.8); },
    block() { tone(320, 0.08, "triangle", 220, 0.7); noise(0.05, 0.4, 900); },
    whiff() { noise(0.06, 0.25, 1600); },
    jump() { tone(280, 0.12, "sine", 520, 0.5); },
    special() { tone(140, 0.22, "sawtooth", 620, 0.6); noise(0.16, 0.35, 3000); },
    ko() { tone(90, 0.7, "sawtooth", 40, 0.9); noise(0.5, 0.7, 800); },
    round() { tone(440, 0.12, "square", 440, 0.6); setTimeout(() => tone(660, 0.16, "square", 660, 0.6), 120); },
  };
}
