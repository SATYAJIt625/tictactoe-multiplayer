// utils/sounds.js
// Web Audio API sound effects — no external files needed

let audioCtx = null;

function getCtx() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  return audioCtx;
}

function playTone({ frequency = 440, type = "sine", duration = 0.15, gain = 0.3, delay = 0 } = {}) {
  try {
    const ctx = getCtx();
    const osc = ctx.createOscillator();
    const gainNode = ctx.createGain();
    osc.connect(gainNode);
    gainNode.connect(ctx.destination);
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, ctx.currentTime + delay);
    gainNode.gain.setValueAtTime(gain, ctx.currentTime + delay);
    gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + duration);
    osc.start(ctx.currentTime + delay);
    osc.stop(ctx.currentTime + delay + duration);
  } catch {
    // Audio not supported — fail silently
  }
}

export const sounds = {
  /** Click sound when placing a piece */
  move() {
    playTone({ frequency: 520, type: "sine", duration: 0.08, gain: 0.2 });
  },

  /** Victory fanfare */
  win() {
    playTone({ frequency: 523, duration: 0.15, gain: 0.3 });
    playTone({ frequency: 659, duration: 0.15, gain: 0.3, delay: 0.15 });
    playTone({ frequency: 784, duration: 0.25, gain: 0.4, delay: 0.3 });
    playTone({ frequency: 1047, duration: 0.35, gain: 0.4, delay: 0.55 });
  },

  /** Low thud for loss */
  lose() {
    playTone({ frequency: 220, type: "sawtooth", duration: 0.4, gain: 0.2 });
    playTone({ frequency: 180, type: "sawtooth", duration: 0.4, gain: 0.15, delay: 0.2 });
  },

  /** Neutral draw sound */
  draw() {
    playTone({ frequency: 440, duration: 0.2, gain: 0.2 });
    playTone({ frequency: 440, duration: 0.2, gain: 0.15, delay: 0.25 });
  },

  /** Ping when opponent joins */
  join() {
    playTone({ frequency: 800, duration: 0.1, gain: 0.15 });
    playTone({ frequency: 1000, duration: 0.15, gain: 0.2, delay: 0.1 });
  },
};
