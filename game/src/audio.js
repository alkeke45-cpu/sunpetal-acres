// All sound is synthesised with WebAudio: no audio files, nothing fetched.
// A splash for water, a plip for planting, a little arpeggio for a harvest,
// a buzz for a pest, a pop for a weed, a chime when the day ends.
export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context === null) {
      try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        context = new AudioContext();
      } catch {
        context = null;
      }
    }
    if (context !== null && context.state === 'suspended') context.resume();
    return context;
  }

  function tone(freq, dur, type, gain, when = 0) {
    const ctx = ensure();
    if (ctx === null || muted) return;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    amp.gain.setValueAtTime(gain, ctx.currentTime + when);
    amp.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + when + dur);
    osc.connect(amp);
    amp.connect(ctx.destination);
    osc.start(ctx.currentTime + when);
    osc.stop(ctx.currentTime + when + dur);
  }

  function noise(dur, gain, freq) {
    const ctx = ensure();
    if (ctx === null || muted) return;
    const length = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = freq;
    const amp = ctx.createGain();
    amp.gain.value = gain;
    source.connect(filter);
    filter.connect(amp);
    amp.connect(ctx.destination);
    source.start();
  }

  return {
    get muted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    unlock() {
      ensure();
    },
    plant() {
      tone(520, 0.12, 'sine', 0.15);
      tone(780, 0.1, 'sine', 0.1, 0.05);
    },
    water() {
      noise(0.35, 0.2, 1200);
    },
    harvest() {
      tone(660, 0.12, 'triangle', 0.18);
      tone(880, 0.12, 'triangle', 0.18, 0.08);
      tone(1320, 0.2, 'triangle', 0.15, 0.16);
    },
    pest() {
      tone(140, 0.25, 'sawtooth', 0.1);
    },
    weed() {
      tone(300, 0.08, 'square', 0.08);
      tone(180, 0.1, 'square', 0.08, 0.06);
    },
    wilt() {
      tone(220, 0.3, 'sine', 0.12);
      tone(160, 0.4, 'sine', 0.12, 0.15);
    },
    dayEnd() {
      tone(523, 0.15, 'triangle', 0.15);
      tone(784, 0.25, 'triangle', 0.15, 0.12);
    },
    buy() {
      tone(980, 0.08, 'sine', 0.12);
      tone(1240, 0.12, 'sine', 0.12, 0.07);
    },
    over() {
      tone(392, 0.25, 'triangle', 0.15);
      tone(330, 0.25, 'triangle', 0.15, 0.2);
      tone(262, 0.5, 'triangle', 0.15, 0.4);
    },
  };
}
