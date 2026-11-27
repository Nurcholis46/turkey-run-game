// Tiny synthesized sound effects with the Web Audio API: no audio files, no
// network. The context is created on the first user gesture (browser rule),
// and M mutes everything. Every sound is a few oscillators shaped by an
// envelope, so the whole soundscape costs a handful of lines.

export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context !== null) return true;
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return false;
    context = new Ctor();
    return true;
  }

  function tone(freqStart, freqEnd, seconds, type, volume, delay) {
    if (muted || !ensure()) return;
    const start = context.currentTime + (delay || 0);
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, start);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), start + seconds);
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0008, start + seconds);
    osc.connect(gain);
    gain.connect(context.destination);
    osc.start(start);
    osc.stop(start + seconds + 0.02);
  }

  return {
    /** Call from a click or key press so the browser lets audio start. */
    unlock() {
      if (ensure() && context.state === 'suspended') context.resume();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    gobble() {
      tone(520, 240, 0.12, 'square', 0.05, 0);
      tone(560, 260, 0.12, 'square', 0.05, 0.13);
      tone(600, 300, 0.16, 'square', 0.05, 0.26);
    },
    corn() {
      tone(880, 1320, 0.1, 'sine', 0.08, 0);
      tone(1320, 1760, 0.12, 'sine', 0.06, 0.07);
    },
    hit() {
      tone(200, 60, 0.28, 'sawtooth', 0.12, 0);
    },
    spotted() {
      tone(660, 660, 0.09, 'square', 0.07, 0);
      tone(660, 660, 0.09, 'square', 0.07, 0.12);
      tone(990, 990, 0.16, 'square', 0.07, 0.24);
    },
    knife() {
      tone(2400, 300, 0.14, 'triangle', 0.05, 0);
    },
    gate() {
      tone(523, 523, 0.12, 'triangle', 0.08, 0);
      tone(659, 659, 0.12, 'triangle', 0.08, 0.12);
      tone(784, 784, 0.12, 'triangle', 0.08, 0.24);
      tone(1046, 1046, 0.24, 'triangle', 0.09, 0.36);
    },
    escaped() {
      tone(523, 523, 0.14, 'triangle', 0.09, 0);
      tone(659, 659, 0.14, 'triangle', 0.09, 0.14);
      tone(784, 784, 0.14, 'triangle', 0.09, 0.28);
      tone(1046, 1318, 0.4, 'triangle', 0.1, 0.42);
    },
    caught() {
      tone(392, 392, 0.22, 'triangle', 0.09, 0);
      tone(370, 370, 0.22, 'triangle', 0.09, 0.24);
      tone(349, 349, 0.22, 'triangle', 0.09, 0.48);
      tone(311, 233, 0.55, 'triangle', 0.1, 0.72);
    },
  };
}
