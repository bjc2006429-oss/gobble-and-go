export function createAudio() {
  let context = null;
  let muted = false;
  let noiseBuffer = null;

  const ensure = () => {
    if (!context) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      context = new AudioContext();
      noiseBuffer = context.createBuffer(1, context.sampleRate * 0.18, context.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    if (context.state === 'suspended') context.resume();
  };

  const tone = (frequency, duration, type = 'sine', volume = 0.06, endFrequency = frequency) => {
    if (!context || muted) return;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, context.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, endFrequency), context.currentTime + duration);
    gain.gain.setValueAtTime(volume, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + duration);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + duration + 0.02);
  };

  const noise = (duration = 0.12, volume = 0.08) => {
    if (!context || muted || !noiseBuffer) return;
    const source = context.createBufferSource();
    const gain = context.createGain();
    source.buffer = noiseBuffer;
    gain.gain.setValueAtTime(volume, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + duration);
    source.connect(gain).connect(context.destination);
    source.start();
  };

  return {
    ensure,
    gobble() {
      tone(230, 0.12, 'square', 0.07, 150);
      setTimeout(() => tone(170, 0.16, 'square', 0.06, 110), 90);
    },
    jump() {
      tone(220, 0.18, 'triangle', 0.07, 570);
    },
    land() {
      noise(0.08, 0.05);
      tone(90, 0.08, 'triangle', 0.04, 55);
    },
    corn() {
      tone(620, 0.1, 'sine', 0.06, 920);
      tone(920, 0.12, 'sine', 0.04, 1200);
    },
    pie() {
      tone(500, 0.12, 'triangle', 0.06, 760);
      setTimeout(() => tone(760, 0.16, 'triangle', 0.05, 1040), 100);
    },
    stumble() {
      noise(0.16, 0.11);
      tone(180, 0.3, 'sawtooth', 0.08, 45);
    },
    stageUp() {
      tone(392, 0.12, 'triangle', 0.06, 520);
      setTimeout(() => tone(520, 0.12, 'triangle', 0.06, 784), 120);
      setTimeout(() => tone(784, 0.2, 'triangle', 0.07, 1040), 240);
    },
    caught() {
      tone(330, 0.22, 'sine', 0.08, 220);
      setTimeout(() => tone(220, 0.35, 'sine', 0.08, 90), 180);
    },
    escaped() {
      tone(523, 0.14, 'triangle', 0.07, 660);
      setTimeout(() => tone(660, 0.14, 'triangle', 0.07, 784), 130);
      setTimeout(() => tone(784, 0.28, 'triangle', 0.08, 1047), 260);
    },
    click() {
      tone(480, 0.06, 'square', 0.04, 700);
    },
    setMuted(value) {
      muted = !!value;
    },
    get muted() {
      return muted;
    }
  };
}
