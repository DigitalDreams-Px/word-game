// Tiny beeps from the Web Audio oscillator — no sound files, no network.
// Each effect is one short note (or two); the mute button silences them all.
export function createSound() {
  let context = null;
  let muted = false;
  function audio() {
    if (muted) return null;
    try {
      if (!context) context = new (window.AudioContext || window.webkitAudioContext)();
      if (context.state === 'suspended') void context.resume();
      return context;
    } catch {
      return null;
    }
  }
  function beep(frequency, seconds, delay = 0) {
    const ctx = audio();
    if (!ctx) return;
    try {
      const tone = ctx.createOscillator();
      const gain = ctx.createGain();
      tone.type = 'sine';
      tone.frequency.value = frequency;
      const start = ctx.currentTime + delay;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.12, start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
      tone.connect(gain).connect(ctx.destination);
      tone.start(start);
      tone.stop(start + seconds + 0.02);
    } catch {
      // Sound is garnish: a failure here must never break the game.
    }
  }
  return {
    get muted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    good() {
      beep(660, 0.09);
      beep(880, 0.12, 0.08);
    },
    power() {
      beep(523, 0.09);
      beep(659, 0.09, 0.07);
      beep(784, 0.16, 0.14);
    },
    bad() {
      beep(180, 0.16);
    },
    hint() {
      beep(440, 0.08);
    },
    end() {
      beep(392, 0.12);
      beep(330, 0.12, 0.11);
      beep(262, 0.22, 0.22);
    },
  };
}
