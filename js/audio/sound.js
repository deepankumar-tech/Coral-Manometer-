/**
 * Coral Manometer — Procedural Web Audio Synthesizer
 * Zero-dependency underwater acoustics, chimes, repulsion sparks, crystal cracks, and chords.
 */
(function (root, factory) {
  const exported = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = exported;
  }
  root.CoralManometer = root.CoralManometer || {};
  root.CoralManometer.SoundEngine = exported;
})(typeof globalThis !== 'undefined' ? globalThis : window, function () {
  function createSoundEngine(initialMuted) {
    let audioCtx = null;
    let muted = Boolean(initialMuted);

    function ensureContext() {
      if (muted || typeof window === 'undefined') return null;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!audioCtx) {
        audioCtx = new AC();
      }
      if (audioCtx.state === 'suspended') {
        audioCtx.resume().catch(function () {});
      }
      return audioCtx;
    }

    function playTone(freqStart, freqEnd, duration, type, volume, delay) {
      const ctx = ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime + (delay || 0);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freqStart, now);
      if (freqEnd && freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(volume || 0.12, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    function playNoiseBurst(duration, freqCutoff, volume) {
      const ctx = ensureContext();
      if (!ctx) return;
      const length = Math.max(1, Math.floor(ctx.sampleRate * duration));
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / length);
      }
      const src = ctx.createBufferSource();
      src.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = freqCutoff || 1400;
      filter.Q.value = 1.4;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(volume || 0.14, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start();
    }

    return {
      unlock() {
        ensureContext();
      },
      setMuted(flag) {
        muted = Boolean(flag);
      },
      isMuted() {
        return muted;
      },
      playSelect() {
        playTone(420, 690, 0.09, 'sine', 0.09);
      },
      playSnap(harmony) {
        const h = Math.max(0, Math.min(1, harmony || 0));
        const base = 320 + h * 220;
        playTone(base, base * 1.12, 0.18, 'triangle', 0.11);
        if (h > 0.85) {
          playTone(base * 1.5, base * 1.5, 0.28, 'sine', 0.08, 0.06);
        }
      },
      playBlocked() {
        playTone(170, 115, 0.11, 'square', 0.06);
      },
      playRepulsion() {
        playTone(290, 180, 0.11, 'sawtooth', 0.075, 0);
        playTone(210, 130, 0.12, 'sawtooth', 0.065, 0.08);
      },
      playBarrierWarn() {
        playTone(880, 820, 0.18, 'sine', 0.055, 0);
      },
      playBarrierCrack() {
        playNoiseBurst(0.24, 1850, 0.18);
        playTone(140, 62, 0.24, 'triangle', 0.14);
      },
      playWin() {
        const notes = [392, 493.88, 587.33, 783.99, 987.77];
        notes.forEach(function (f, i) {
          playTone(f, f * 1.005, 0.48, 'sine', 0.095, i * 0.085);
        });
      },
      playLose() {
        const notes = [261.63, 220, 174.61, 130.81];
        notes.forEach(function (f, i) {
          playTone(f, f * 0.94, 0.36, 'triangle', 0.09, i * 0.095);
        });
      }
    };
  }

  return {
    createSoundEngine
  };
});
