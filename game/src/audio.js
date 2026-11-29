// All sound is synthesised with WebAudio at the moment it is needed: no audio
// files, no network. A swing is filtered noise swept downward, a hit is a
// sine thump with a noise click, a block is a bright metallic tick, the KO a
// falling saw, and the round bell two clean sine strikes. The context is
// created lazily on unlock() (a key press or click), as browsers require.

export function createAudio() {
  let ctx = null;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function tone({ type = 'sine', from = 440, to = from, at = 0, dur = 0.15, gain = 0.2 }) {
    const ac = ensure();
    if (!ac) return;
    const t0 = ac.currentTime + at;
    const osc = ac.createOscillator();
    const amp = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), t0 + dur);
    amp.gain.setValueAtTime(gain, t0);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(amp).connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noise({ at = 0, dur = 0.1, gain = 0.15, from = 3000, to = 400 }) {
    const ac = ensure();
    if (!ac) return;
    const t0 = ac.currentTime + at;
    const length = Math.max(1, Math.floor(ac.sampleRate * dur));
    const buffer = ac.createBuffer(1, length, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
    const src = ac.createBufferSource();
    src.buffer = buffer;
    const filter = ac.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 1.1;
    filter.frequency.setValueAtTime(from, t0);
    filter.frequency.exponentialRampToValueAtTime(Math.max(20, to), t0 + dur);
    const amp = ac.createGain();
    amp.gain.setValueAtTime(gain, t0);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(amp).connect(ac.destination);
    src.start(t0);
  }

  return {
    /** Call from any user gesture; safe to call repeatedly. */
    unlock() {
      const ac = ensure();
      if (ac && ac.state === 'suspended') ac.resume();
    },
    swing(heavy) {
      noise({ dur: heavy ? 0.16 : 0.1, gain: heavy ? 0.16 : 0.1, from: heavy ? 1800 : 2600, to: 300 });
    },
    hit(heavy) {
      tone({ type: 'sine', from: heavy ? 200 : 240, to: 48, dur: heavy ? 0.22 : 0.14, gain: 0.32 });
      noise({ dur: 0.05, gain: 0.18, from: 3600, to: 900 });
    },
    block() {
      tone({ type: 'square', from: 1250, to: 900, dur: 0.06, gain: 0.08 });
      tone({ type: 'sine', from: 2100, to: 1700, dur: 0.09, gain: 0.1 });
    },
    ko() {
      tone({ type: 'sawtooth', from: 420, to: 55, dur: 0.65, gain: 0.22 });
      noise({ dur: 0.4, gain: 0.12, from: 900, to: 120 });
    },
    bell() {
      tone({ type: 'sine', from: 880, dur: 0.35, gain: 0.16 });
      tone({ type: 'sine', from: 1318, at: 0.02, dur: 0.3, gain: 0.1 });
    },
  };
}
