// Synthesised sound: every tone is built with WebAudio oscillators, so the
// game ships no audio files at all. All calls are safe before the first
// gesture and when audio is muted or unavailable.
export function createAudio() {
  const audio = { ctx: null, muted: false, thrustGain: null, thrustOsc: null };

  function ensure() {
    if (audio.ctx) return audio.ctx;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      audio.ctx = new Ctx();
    } catch {
      audio.ctx = null;
    }
    return audio.ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (audio.muted) return;
    const ctx = ensure();
    if (!ctx) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
      gain.gain.setValueAtTime(vol || 0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + dur + 0.02);
    } catch {
      // Sound is garnish; a failure here must never break the game.
    }
  }

  audio.unlock = function unlock() {
    const ctx = ensure();
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
  };

  audio.setMuted = function setMuted(muted) {
    audio.muted = muted;
    audio.setThrust(false);
  };

  audio.blip = function blip() {
    tone(660, 0.09, 'square', 0.045);
  };

  audio.scanTick = function scanTick() {
    tone(440, 0.07, 'sine', 0.05, 880);
  };

  audio.discovery = function discovery() {
    tone(523, 0.16, 'triangle', 0.09);
    setTimeout(() => tone(659, 0.16, 'triangle', 0.09), 110);
    setTimeout(() => tone(784, 0.28, 'triangle', 0.1), 220);
  };

  audio.relic = function relic() {
    tone(392, 0.2, 'triangle', 0.09);
    setTimeout(() => tone(523, 0.2, 'triangle', 0.09), 130);
    setTimeout(() => tone(659, 0.2, 'triangle', 0.09), 260);
    setTimeout(() => tone(1046, 0.42, 'sine', 0.1), 390);
  };

  audio.dock = function dock() {
    tone(330, 0.12, 'sine', 0.08, 220);
    setTimeout(() => tone(220, 0.2, 'sine', 0.08), 120);
  };

  audio.thud = function thud() {
    tone(140, 0.22, 'sawtooth', 0.12, 55);
  };

  audio.alarm = function alarm() {
    tone(220, 0.14, 'square', 0.05, 180);
  };

  audio.setThrust = function setThrust(on) {
    if (audio.muted || !on) {
      if (audio.thrustGain) {
        try {
          audio.thrustGain.gain.setTargetAtTime(0, audio.ctx.currentTime, 0.05);
        } catch { /* ignore */ }
      }
      return;
    }
    const ctx = ensure();
    if (!ctx) return;
    try {
      if (!audio.thrustOsc) {
        audio.thrustOsc = ctx.createOscillator();
        audio.thrustGain = ctx.createGain();
        audio.thrustOsc.type = 'sawtooth';
        audio.thrustOsc.frequency.setValueAtTime(58, ctx.currentTime);
        audio.thrustGain.gain.setValueAtTime(0, ctx.currentTime);
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(320, ctx.currentTime);
        audio.thrustOsc.connect(filter);
        filter.connect(audio.thrustGain);
        audio.thrustGain.connect(ctx.destination);
        audio.thrustOsc.start();
      }
      audio.thrustGain.gain.setTargetAtTime(0.045, ctx.currentTime, 0.08);
    } catch {
      // Sound is garnish; a failure here must never break the game.
    }
  };

  return audio;
}
