export type SoundEffect = 'click' | 'bat' | 'win' | 'loss' | 'homerun' | 'deal' | 'alert' | 'champion';

let soundEnabled = true;
let soundVolume = 0.65;
let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!audioCtx) {
    try {
      audioCtx = new Ctor();
    } catch {
      return null;
    }
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function setSoundConfig(opts: { enabled?: boolean; volume?: number }): void {
  if (typeof opts.enabled === 'boolean') soundEnabled = opts.enabled;
  if (typeof opts.volume === 'number' && Number.isFinite(opts.volume)) {
    soundVolume = Math.max(0, Math.min(1, opts.volume));
  }
}

export function getSoundConfig(): { enabled: boolean; volume: number } {
  return { enabled: soundEnabled, volume: soundVolume };
}

function playTone(
  ctx: AudioContext,
  freq: number,
  startOffset: number,
  duration: number,
  gainPeak: number,
  type: OscillatorType = 'triangle',
  endFreq?: number,
): void {
  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (endFreq !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
  }
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(Math.max(0.0002, gainPeak * soundVolume), now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

function playNoiseBurst(
  ctx: AudioContext,
  startOffset: number,
  duration: number,
  gainPeak: number,
  filterType: BiquadFilterType,
  freq: number,
  q = 1.2,
  attack = 0.008,
): void {
  const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * duration));
  const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < sampleCount; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = filterType;
  filter.frequency.value = freq;
  filter.Q.value = q;

  const gain = ctx.createGain();
  const now = ctx.currentTime + startOffset;
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(Math.max(0.0002, gainPeak * soundVolume), now + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  src.start(now);
  src.stop(now + duration + 0.02);
}

export function playSound(effect: SoundEffect): void {
  if (!soundEnabled || soundVolume <= 0.005) return;
  const ctx = getCtx();
  if (!ctx) return;

  try {
    switch (effect) {
      case 'click': {
        playTone(ctx, 560, 0, 0.045, 0.09, 'sine', 380);
        break;
      }
      case 'bat': {
        // Woody crack + brief leather thud
        playNoiseBurst(ctx, 0, 0.075, 0.34, 'bandpass', 1650, 1.8, 0.003);
        playTone(ctx, 290, 0, 0.09, 0.16, 'triangle', 105);
        playTone(ctx, 180, 0.09, 0.055, 0.08, 'sine', 95);
        break;
      }
      case 'win': {
        // Cheerful major triad chime
        playTone(ctx, 523.25, 0, 0.14, 0.14, 'triangle');
        playTone(ctx, 659.25, 0.09, 0.16, 0.14, 'triangle');
        playTone(ctx, 783.99, 0.18, 0.24, 0.16, 'triangle');
        playTone(ctx, 1046.5, 0.28, 0.36, 0.15, 'sine');
        break;
      }
      case 'loss': {
        // Soft descending minor tone
        playTone(ctx, 392.0, 0, 0.18, 0.11, 'sine', 349.23);
        playTone(ctx, 311.13, 0.16, 0.28, 0.1, 'sine', 261.63);
        break;
      }
      case 'homerun': {
        // Crisp crack + rising crowd cheer swell + organ stinger
        playNoiseBurst(ctx, 0, 0.09, 0.4, 'bandpass', 1800, 1.6, 0.002);
        playTone(ctx, 320, 0, 0.1, 0.2, 'triangle', 120);
        playNoiseBurst(ctx, 0.08, 0.85, 0.22, 'bandpass', 920, 0.7, 0.18);
        playTone(ctx, 523.25, 0.14, 0.12, 0.13, 'sawtooth');
        playTone(ctx, 659.25, 0.24, 0.12, 0.13, 'sawtooth');
        playTone(ctx, 783.99, 0.34, 0.14, 0.13, 'sawtooth');
        playTone(ctx, 1046.5, 0.46, 0.42, 0.16, 'triangle');
        break;
      }
      case 'deal': {
        // Crisp double chime stamp
        playTone(ctx, 660, 0, 0.11, 0.13, 'triangle');
        playTone(ctx, 990, 0.085, 0.22, 0.14, 'sine');
        break;
      }
      case 'alert': {
        // Subtle two-pulse warning ping
        playTone(ctx, 440, 0, 0.11, 0.12, 'triangle', 390);
        playTone(ctx, 370, 0.12, 0.16, 0.12, 'triangle', 320);
        break;
      }
      case 'champion': {
        // Grand brass-style championship fanfare + crowd roar
        playNoiseBurst(ctx, 0.05, 1.4, 0.24, 'bandpass', 880, 0.6, 0.25);
        playTone(ctx, 523.25, 0, 0.16, 0.14, 'sawtooth');
        playTone(ctx, 523.25, 0.18, 0.12, 0.13, 'sawtooth');
        playTone(ctx, 659.25, 0.32, 0.16, 0.15, 'sawtooth');
        playTone(ctx, 783.99, 0.5, 0.22, 0.16, 'sawtooth');
        playTone(ctx, 1046.5, 0.72, 0.65, 0.18, 'triangle');
        playTone(ctx, 783.99, 0.72, 0.65, 0.11, 'sine');
        playTone(ctx, 523.25, 0.72, 0.65, 0.1, 'sine');
        break;
      }
    }
  } catch {
    // Ignore audio errors on restricted devices
  }
}
