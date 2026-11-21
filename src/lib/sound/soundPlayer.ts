import { SoundPack } from '@/types';

// Audio sample configurations mapping to static assets in /sounds
const PACK_SOUND_FILES: Record<Exclude<SoundPack, 'off'>, string[]> = {
  typewriter: [
    '/sounds/typewriter/1.wav',
    '/sounds/typewriter/2.wav',
    '/sounds/typewriter/3.wav',
    '/sounds/typewriter/4.wav',
    '/sounds/typewriter/5.wav',
    '/sounds/typewriter/6.wav',
  ],
  mechanical: [
    '/sounds/mechanical/1.wav',
    '/sounds/mechanical/2.wav',
    '/sounds/mechanical/3.wav',
    '/sounds/mechanical/4.wav',
    '/sounds/mechanical/5.wav',
    '/sounds/mechanical/6.wav',
    '/sounds/mechanical/7.wav',
    '/sounds/mechanical/8.wav',
    '/sounds/mechanical/9.wav',
    '/sounds/mechanical/10.wav',
  ],
  tactile: [
    '/sounds/tactile/1.wav',
    '/sounds/tactile/2.wav',
    '/sounds/tactile/3.wav',
    '/sounds/tactile/4.wav',
    '/sounds/tactile/5.wav',
    '/sounds/tactile/6.wav',
    '/sounds/tactile/7.wav',
    '/sounds/tactile/8.wav',
    '/sounds/tactile/9.wav',
    '/sounds/tactile/10.wav',
  ],
  thock: [
    '/sounds/thock/1.wav',
    '/sounds/thock/2.wav',
    '/sounds/thock/3.wav',
    '/sounds/thock/4.wav',
    '/sounds/thock/5.wav',
    '/sounds/thock/6.wav',
  ],
  pop: [
    '/sounds/pop/1.wav',
    '/sounds/pop/2.wav',
    '/sounds/pop/3.wav',
  ],
  beep: [
    '/sounds/beep/1.wav',
    '/sounds/beep/2.wav',
    '/sounds/beep/3.wav',
  ],
};

const TYPEWRITER_SPACE_FILE = '/sounds/typewriter/space.wav';
const TYPEWRITER_BELL_FILE = '/sounds/typewriter/bell.wav';
const ERROR_SOUND_FILE = '/sounds/error/1.wav';

class SoundSynthesizer {
  private ctx: AudioContext | null = null;
  private bufferCache = new Map<string, AudioBuffer>();
  private pendingFetches = new Map<string, Promise<AudioBuffer | null>>();
  private initialized = false;

  private initContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    if (!this.initialized && this.ctx) {
      this.initialized = true;
      // Preload default typewriter and common sounds immediately
      this.preloadPack('typewriter');
      this.loadBuffer(TYPEWRITER_SPACE_FILE);
      this.loadBuffer(TYPEWRITER_BELL_FILE);
      this.loadBuffer(ERROR_SOUND_FILE);
    }
    return this.ctx;
  }

  // Pre-load all sound files for a specific sound pack
  public preloadPack(pack: SoundPack): void {
    if (pack === 'off') return;
    const files = PACK_SOUND_FILES[pack];
    if (files) {
      files.forEach((file) => this.loadBuffer(file));
    }
  }

  // Load and decode a WAV file into AudioBuffer
  private async loadBuffer(url: string): Promise<AudioBuffer | null> {
    if (this.bufferCache.has(url)) {
      return this.bufferCache.get(url)!;
    }
    if (this.pendingFetches.has(url)) {
      return this.pendingFetches.get(url)!;
    }

    const fetchPromise = (async () => {
      try {
        const ctx = this.initContext();
        if (!ctx) return null;
        const resp = await fetch(url);
        if (!resp.ok) return null;
        const arrayBuffer = await resp.arrayBuffer();
        const audioBuffer = await ctx.decodeAudioData(arrayBuffer);
        this.bufferCache.set(url, audioBuffer);
        return audioBuffer;
      } catch {
        return null;
      } finally {
        this.pendingFetches.delete(url);
      }
    })();

    this.pendingFetches.set(url, fetchPromise);
    return fetchPromise;
  }

  // Play an in-memory AudioBuffer with slight pitch jitter for humanized acoustic realism
  private playBuffer(
    buffer: AudioBuffer,
    volume: number,
    pitchVariation: number = 0.05
  ): boolean {
    const ctx = this.initContext();
    if (!ctx) return false;

    try {
      const now = ctx.currentTime;
      const source = ctx.createBufferSource();
      source.buffer = buffer;

      // Organic acoustic variation (prevents machine-gun effect)
      if (pitchVariation > 0) {
        const jitter = 1 + (Math.random() - 0.5) * pitchVariation;
        source.playbackRate.setValueAtTime(jitter, now);
      }

      const gainNode = ctx.createGain();
      gainNode.gain.setValueAtTime(Math.min(1, Math.max(0, volume)), now);

      source.connect(gainNode);
      gainNode.connect(ctx.destination);
      source.start(now);
      return true;
    } catch {
      return false;
    }
  }

  public playKey(
    pack: SoundPack,
    volume: number = 0.5,
    isSpace = false,
    isError = false
  ) {
    if (pack === 'off' || volume <= 0) return;
    const ctx = this.initContext();
    if (!ctx) return;

    // 1. Error keystroke
    if (isError) {
      const errBuf = this.bufferCache.get(ERROR_SOUND_FILE);
      if (errBuf && this.playBuffer(errBuf, volume * 0.7, 0.04)) {
        return;
      }
      this.playSyntheticError(ctx, volume, ctx.currentTime);
      return;
    }

    // 2. Typewriter Spacebar: Authentic mechanical carriage ratchet escapement
    if (pack === 'typewriter' && isSpace) {
      const spaceBuf = this.bufferCache.get(TYPEWRITER_SPACE_FILE);
      if (spaceBuf && this.playBuffer(spaceBuf, volume * 0.85, 0.05)) {
        return;
      }
    }

    // 3. Sample-based playback
    const files = PACK_SOUND_FILES[pack];
    if (files && files.length > 0) {
      const randomFile = files[Math.floor(Math.random() * files.length)];
      const cached = this.bufferCache.get(randomFile);
      if (cached) {
        this.playBuffer(cached, volume, 0.06);
        return;
      }
      // Trigger background load if not yet cached
      this.loadBuffer(randomFile);
    }

    // 4. Synthesis Fallback (guarantees sound even while samples are streaming)
    const now = ctx.currentTime;
    const master = ctx.createGain();
    master.gain.setValueAtTime(volume * 0.45, now);
    master.connect(ctx.destination);

    switch (pack) {
      case 'typewriter':
        this.playSyntheticTypewriter(ctx, master, now, isSpace);
        break;
      case 'mechanical':
        this.playSyntheticMechanical(ctx, master, now, isSpace);
        break;
      case 'tactile':
        this.playSyntheticTactile(ctx, master, now, isSpace);
        break;
      case 'thock':
        this.playSyntheticThock(ctx, master, now, isSpace);
        break;
      case 'pop':
        this.playSyntheticPop(ctx, master, now, isSpace);
        break;
      case 'beep':
        this.playSyntheticBeep(ctx, master, now, isSpace);
        break;
      default:
        this.playSyntheticTypewriter(ctx, master, now, isSpace);
        break;
    }
  }

  // Typewriter carriage return bell ('Ding!')
  public playBell(volume: number = 0.5) {
    if (volume <= 0) return;
    const ctx = this.initContext();
    if (!ctx) return;

    // Try authentic sampled typewriter bell
    const bellBuf = this.bufferCache.get(TYPEWRITER_BELL_FILE);
    if (bellBuf && this.playBuffer(bellBuf, volume * 0.9, 0.02)) {
      return;
    }

    // Fallback: synthesized physical bell chime
    try {
      const now = ctx.currentTime;
      const master = ctx.createGain();
      master.gain.setValueAtTime(volume * 0.5, now);
      master.connect(ctx.destination);

      const osc = ctx.createOscillator();
      const oscGain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(2637, now); // E7 pristine bell chime
      oscGain.gain.setValueAtTime(0.85, now);
      oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.8);

      osc.connect(oscGain);
      oscGain.connect(master);
      osc.start(now);
      osc.stop(now + 0.85);

      const harm = ctx.createOscillator();
      const harmGain = ctx.createGain();
      harm.type = 'sine';
      harm.frequency.setValueAtTime(5274, now);
      harmGain.gain.setValueAtTime(0.35, now);
      harmGain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);

      harm.connect(harmGain);
      harmGain.connect(master);
      harm.start(now);
      harm.stop(now + 0.55);
    } catch {
      // ignore
    }
  }

  // Synthetic Typewriter Fallback
  private playSyntheticTypewriter(
    ctx: AudioContext,
    master: GainNode,
    now: number,
    isSpace: boolean
  ) {
    const jitter = (Math.random() - 0.5) * 0.12;
    if (isSpace) {
      const thud = ctx.createOscillator();
      const thudGain = ctx.createGain();
      thud.type = 'triangle';
      thud.frequency.setValueAtTime(180 * (1 + jitter), now);
      thud.frequency.exponentialRampToValueAtTime(60, now + 0.05);

      thudGain.gain.setValueAtTime(0.7, now);
      thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

      thud.connect(thudGain);
      thudGain.connect(master);
      thud.start(now);
      thud.stop(now + 0.055);
      this.playNoise(ctx, master, now, 0.03, 1600, 0.5);
      return;
    }

    // Typebar impact
    const slug = ctx.createOscillator();
    const slugGain = ctx.createGain();
    slug.type = 'triangle';
    slug.frequency.setValueAtTime((2600 + (Math.random() - 0.5) * 300) * (1 + jitter), now);
    slug.frequency.exponentialRampToValueAtTime(380, now + 0.025);

    slugGain.gain.setValueAtTime(0.9, now);
    slugGain.gain.exponentialRampToValueAtTime(0.001, now + 0.025);

    slug.connect(slugGain);
    slugGain.connect(master);
    slug.start(now);
    slug.stop(now + 0.028);

    // Chassis body resonance
    const body = ctx.createOscillator();
    const bodyGain = ctx.createGain();
    body.type = 'sine';
    body.frequency.setValueAtTime(320 * (1 + jitter), now);
    body.frequency.exponentialRampToValueAtTime(80, now + 0.045);

    bodyGain.gain.setValueAtTime(0.75, now);
    bodyGain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);

    body.connect(bodyGain);
    bodyGain.connect(master);
    body.start(now);
    body.stop(now + 0.05);

    this.playNoise(ctx, master, now, 0.025, 2400, 0.65);
    this.playNoise(ctx, master, now + 0.002, 0.035, 1100, 0.35);
  }

  private playSyntheticMechanical(
    ctx: AudioContext,
    master: GainNode,
    now: number,
    isSpace: boolean
  ) {
    const jitter = (Math.random() - 0.5) * 0.1;
    const baseFreq = isSpace ? 280 : 380 * (1 + jitter);

    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(baseFreq * 2.5, now);
    osc.frequency.exponentialRampToValueAtTime(80, now + 0.035);

    oscGain.gain.setValueAtTime(0.7, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);

    osc.connect(oscGain);
    oscGain.connect(master);
    osc.start(now);
    osc.stop(now + 0.04);

    this.playNoise(ctx, master, now, 0.02, 1800, 0.5);
  }

  private playSyntheticTactile(
    ctx: AudioContext,
    master: GainNode,
    now: number,
    isSpace: boolean
  ) {
    const jitter = (Math.random() - 0.5) * 0.08;
    const freq = isSpace ? 190 : 260 * (1 + jitter);

    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(70, now + 0.05);

    oscGain.gain.setValueAtTime(0.8, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

    osc.connect(oscGain);
    oscGain.connect(master);
    osc.start(now);
    osc.stop(now + 0.055);

    this.playNoise(ctx, master, now, 0.025, 900, 0.35);
  }

  private playSyntheticThock(
    ctx: AudioContext,
    master: GainNode,
    now: number,
    isSpace: boolean
  ) {
    const freq = isSpace ? 110 : 150 + (Math.random() - 0.5) * 20;

    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq * 1.5, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.6, now + 0.06);

    oscGain.gain.setValueAtTime(1.0, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);

    osc.connect(oscGain);
    oscGain.connect(master);
    osc.start(now);
    osc.stop(now + 0.065);

    this.playNoise(ctx, master, now, 0.04, 600, 0.5);
  }

  private playSyntheticPop(
    ctx: AudioContext,
    master: GainNode,
    now: number,
    isSpace: boolean
  ) {
    const baseFreq = isSpace ? 340 : 480 + (Math.random() - 0.5) * 60;
    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseFreq * 0.5, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 2.2, now + 0.015);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.4, now + 0.04);

    oscGain.gain.setValueAtTime(0.8, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);

    osc.connect(oscGain);
    oscGain.connect(master);
    osc.start(now);
    osc.stop(now + 0.045);
  }

  private playSyntheticBeep(
    ctx: AudioContext,
    master: GainNode,
    now: number,
    isSpace: boolean
  ) {
    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(isSpace ? 440 : 587.33, now);

    oscGain.gain.setValueAtTime(0.2, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);

    osc.connect(oscGain);
    oscGain.connect(master);
    osc.start(now);
    osc.stop(now + 0.04);
  }

  private playSyntheticError(ctx: AudioContext, volume: number, now: number) {
    const master = ctx.createGain();
    master.gain.setValueAtTime(volume * 0.45, now);
    master.connect(ctx.destination);

    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(60, now + 0.08);

    oscGain.gain.setValueAtTime(0.5, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

    osc.connect(oscGain);
    oscGain.connect(master);
    osc.start(now);
    osc.stop(now + 0.085);
  }

  private playNoise(
    ctx: AudioContext,
    master: GainNode,
    now: number,
    duration: number,
    filterFreq: number,
    volume: number
  ) {
    const bufferSize = Math.floor(ctx.sampleRate * duration);
    if (bufferSize <= 0) return;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterFreq, now);
    filter.Q.setValueAtTime(1.2, now);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(volume, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(master);

    noise.start(now);
    noise.stop(now + duration);
  }
}

export const soundPlayer = new SoundSynthesizer();
