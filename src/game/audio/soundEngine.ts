export interface AmbientTrack {
  id: number;
  title: string;
  subtitle: string;
  bpm: number;
  scale: number[];
  rootHz: number;
  padFilterHz: number;
  wave: OscillatorType;
}

export const AMBIENT_TRACKS: AmbientTrack[] = [
  {
    id: 0,
    title: 'Victoria Harbour Breeze',
    subtitle: 'Pentatónica Lo-Fi · Paseo Marítimo',
    bpm: 74,
    scale: [0, 2, 4, 7, 9, 12, 14, 16],
    rootHz: 220,
    padFilterHz: 750,
    wave: 'triangle',
  },
  {
    id: 1,
    title: 'Midnight Neon Lo-Fi',
    subtitle: 'Nathan Road · Chill Nocturno',
    bpm: 68,
    scale: [0, 3, 5, 7, 10, 12, 15, 17],
    rootHz: 196,
    padFilterHz: 620,
    wave: 'sine',
  },
  {
    id: 2,
    title: 'Kowloon Morning Tea',
    subtitle: 'Cha Chaan Teng · Acústica Suave',
    bpm: 82,
    scale: [0, 2, 5, 7, 9, 12, 14],
    rootHz: 246.94,
    padFilterHz: 900,
    wave: 'sine',
  },
  {
    id: 3,
    title: 'Rainy Star Ferry',
    subtitle: 'Lluvia sobre el Puerto · Ambiental',
    bpm: 62,
    scale: [0, 2, 3, 7, 9, 12, 14],
    rootHz: 174.61,
    padFilterHz: 540,
    wave: 'triangle',
  },
];

class SoundEngine {
  private ctx: AudioContext | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private timerId: number | null = null;
  private step = 0;
  private trackIndex = 0;
  private musicEnabled = true;
  private musicVolume = 0.35;
  private sfxVolume = 0.6;
  private started = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.musicEnabled ? this.musicVolume * 0.3 : 0;
      this.musicGain.connect(this.ctx.destination);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.sfxVolume * 0.45;
      this.sfxGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => undefined);
    }
    return this.ctx;
  }

  public unlockAndStart() {
    this.ensureContext();
    if (!this.started) {
      this.started = true;
      this.startLoop();
    }
  }

  public setConfig(opts: {
    musicEnabled?: boolean;
    musicVolume?: number;
    sfxVolume?: number;
    trackIndex?: number;
  }) {
    if (opts.musicEnabled !== undefined) this.musicEnabled = opts.musicEnabled;
    if (opts.musicVolume !== undefined) this.musicVolume = opts.musicVolume;
    if (opts.sfxVolume !== undefined) this.sfxVolume = opts.sfxVolume;
    if (opts.trackIndex !== undefined && opts.trackIndex !== this.trackIndex) {
      this.trackIndex = opts.trackIndex % AMBIENT_TRACKS.length;
      this.step = 0;
      if (this.started) {
        this.stopLoop();
        this.startLoop();
      }
    }
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setTargetAtTime(
        this.musicEnabled ? this.musicVolume * 0.3 : 0,
        this.ctx.currentTime,
        0.12
      );
    }
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setTargetAtTime(this.sfxVolume * 0.45, this.ctx.currentTime, 0.05);
    }
  }

  private stopLoop() {
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  private startLoop() {
    this.stopLoop();
    const track = AMBIENT_TRACKS[this.trackIndex] || AMBIENT_TRACKS[0];
    const stepMs = Math.round((60 / track.bpm / 2) * 1000);
    this.timerId = window.setInterval(() => {
      if (!this.musicEnabled || !this.ctx || this.ctx.state !== 'running' || !this.musicGain) return;
      this.playMusicStep(track);
    }, stepMs);
  }

  private playMusicStep(track: AmbientTrack) {
    if (!this.ctx || !this.musicGain) return;
    const now = this.ctx.currentTime;
    const s = this.step++;

    // Soft electric-piano / lo-fi bell melody on selected steps
    if (s % 2 === 0 || s % 7 === 0) {
      const idx = (s * 3 + (s % 5)) % track.scale.length;
      const semitones = track.scale[idx];
      const freq = track.rootHz * Math.pow(2, semitones / 12);

      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const env = this.ctx.createGain();

      osc.type = track.wave;
      osc.frequency.setValueAtTime(freq, now);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(track.padFilterHz, now);

      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(0.14, now + 0.06);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 1.3);

      osc.connect(filter);
      filter.connect(env);
      env.connect(this.musicGain);

      osc.start(now);
      osc.stop(now + 1.35);
    }

    // Warm sub-pad chord every 8 steps
    if (s % 8 === 0) {
      const chordIntervals = [0, 4, 7];
      for (const semi of chordIntervals) {
        const osc = this.ctx.createOscillator();
        const env = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime((track.rootHz * 0.5) * Math.pow(2, semi / 12), now);
        env.gain.setValueAtTime(0.0001, now);
        env.gain.linearRampToValueAtTime(0.06, now + 0.4);
        env.gain.exponentialRampToValueAtTime(0.0001, now + 2.8);
        osc.connect(env);
        env.connect(this.musicGain);
        osc.start(now);
        osc.stop(now + 2.9);
      }
    }
  }

  public playOctopusDoot() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1046.5, now); // C6
    osc.frequency.setValueAtTime(1318.5, now + 0.08); // E6
    env.gain.setValueAtTime(0.001, now);
    env.gain.linearRampToValueAtTime(0.28, now + 0.015);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
    osc.connect(env);
    env.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  public playCameraShutter() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const bufferSize = ctx.sampleRate * 0.08;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.25));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1900;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.35, now);
    env.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    noise.connect(filter);
    filter.connect(env);
    env.connect(this.sfxGain);
    noise.start(now);
  }

  public playElevatorDing() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(880, now);
    env.gain.setValueAtTime(0.22, now);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.75);
    osc.connect(env);
    env.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.8);
  }

  public playMissionComplete() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.08);
      env.gain.setValueAtTime(0.001, now + idx * 0.08);
      env.gain.linearRampToValueAtTime(0.2, now + idx * 0.08 + 0.02);
      env.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.08 + 0.45);
      osc.connect(env);
      env.connect(this.sfxGain!);
      osc.start(now + idx * 0.08);
      osc.stop(now + idx * 0.08 + 0.5);
    });
  }

  public playSoftTone(freq = 580) {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    env.gain.setValueAtTime(0.08, now);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
    osc.connect(env);
    env.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  private vehicleOsc1: OscillatorNode | null = null;
  private vehicleOsc2: OscillatorNode | null = null;
  private vehicleFilter: BiquadFilterNode | null = null;
  private vehicleGain: GainNode | null = null;
  private currentVehicleKind: string | null = null;

  private nitroNoiseNode: AudioBufferSourceNode | null = null;
  private nitroTurbineOsc: OscillatorNode | null = null;
  private nitroSubOsc: OscillatorNode | null = null;
  private nitroGain: GainNode | null = null;
  private nitroActive = false;

  public updateVehicleAudio(kind: string | null, speedAbs: number, maxSpeed: number) {
    if (!kind || kind === 'bicycle') {
      this.stopVehicleAudio();
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;

    const now = ctx.currentTime;
    const speedRatio = Math.min(1, Math.max(0, speedAbs / Math.max(1, maxSpeed)));

    if (!this.vehicleGain || this.currentVehicleKind !== kind) {
      this.stopVehicleAudio();
      this.currentVehicleKind = kind;

      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      if (kind === 'tesla') {
        osc1.type = 'sine';
        osc2.type = 'triangle';
        filter.type = 'bandpass';
        filter.frequency.value = 520;
        filter.Q.value = 1.4;
      } else if (kind === 'bus' || kind === 'van') {
        osc1.type = 'sawtooth';
        osc2.type = 'triangle';
        filter.type = 'lowpass';
        filter.frequency.value = 190;
      } else if (kind === 'motorbike') {
        osc1.type = 'sawtooth';
        osc2.type = 'square';
        filter.type = 'lowpass';
        filter.frequency.value = 420;
      } else if (kind === 'yacht') {
        osc1.type = 'triangle';
        osc2.type = 'sawtooth';
        filter.type = 'lowpass';
        filter.frequency.value = 150;
      } else {
        // taxi / sport petrol sedan
        osc1.type = 'sawtooth';
        osc2.type = 'sine';
        filter.type = 'lowpass';
        filter.frequency.value = 260;
      }

      gain.gain.setValueAtTime(0.001, now);
      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);
      osc1.start(now);
      osc2.start(now);

      this.vehicleOsc1 = osc1;
      this.vehicleOsc2 = osc2;
      this.vehicleFilter = filter;
      this.vehicleGain = gain;
    }

    if (!this.vehicleOsc1 || !this.vehicleOsc2 || !this.vehicleFilter || !this.vehicleGain) return;

    if (kind === 'tesla') {
      // Smooth futuristic electric inverter tone rising cleanly with velocity
      const baseHz = 115 + speedRatio * 340;
      this.vehicleOsc1.frequency.setTargetAtTime(baseHz, now, 0.06);
      this.vehicleOsc2.frequency.setTargetAtTime(baseHz * 2.01, now, 0.06);
      this.vehicleFilter.frequency.setTargetAtTime(340 + speedRatio * 950, now, 0.06);
      this.vehicleGain.gain.setTargetAtTime(0.02 + speedRatio * 0.14, now, 0.08);
    } else if (kind === 'bus' || kind === 'van') {
      const rpmHz = 36 + speedRatio * 68;
      this.vehicleOsc1.frequency.setTargetAtTime(rpmHz, now, 0.07);
      this.vehicleOsc2.frequency.setTargetAtTime(rpmHz * 1.5, now, 0.07);
      this.vehicleFilter.frequency.setTargetAtTime(140 + speedRatio * 280, now, 0.08);
      this.vehicleGain.gain.setTargetAtTime(0.075 + speedRatio * 0.12, now, 0.08);
    } else if (kind === 'motorbike') {
      const rpmHz = 68 + speedRatio * 145;
      this.vehicleOsc1.frequency.setTargetAtTime(rpmHz, now, 0.05);
      this.vehicleOsc2.frequency.setTargetAtTime(rpmHz * 2.0, now, 0.05);
      this.vehicleFilter.frequency.setTargetAtTime(280 + speedRatio * 620, now, 0.06);
      this.vehicleGain.gain.setTargetAtTime(0.055 + speedRatio * 0.11, now, 0.06);
    } else if (kind === 'yacht') {
      const marineHz = 34 + speedRatio * 48;
      this.vehicleOsc1.frequency.setTargetAtTime(marineHz, now, 0.1);
      this.vehicleOsc2.frequency.setTargetAtTime(marineHz * 0.5, now, 0.1);
      this.vehicleFilter.frequency.setTargetAtTime(130 + speedRatio * 220, now, 0.1);
      this.vehicleGain.gain.setTargetAtTime(0.07 + speedRatio * 0.12, now, 0.1);
    } else {
      const sportMult = kind === 'sport' ? 1.25 : 1.0;
      const rpmHz = (46 + speedRatio * 98) * sportMult;
      this.vehicleOsc1.frequency.setTargetAtTime(rpmHz, now, 0.06);
      this.vehicleOsc2.frequency.setTargetAtTime(rpmHz * 2.0, now, 0.06);
      this.vehicleFilter.frequency.setTargetAtTime(220 + speedRatio * 480, now, 0.07);
      this.vehicleGain.gain.setTargetAtTime(0.065 + speedRatio * 0.12, now, 0.07);
    }
  }

  public startNitroAudio() {
    if (this.nitroActive) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    this.nitroActive = true;
    const now = ctx.currentTime;

    // 1. Initial high-pressure N2O purge valve blast ("PSSSHHH!") + supersonic spool chirp
    const purgeDur = 0.48;
    const purgeSize = Math.floor(ctx.sampleRate * purgeDur);
    const purgeBuf = ctx.createBuffer(1, purgeSize, ctx.sampleRate);
    const pData = purgeBuf.getChannelData(0);
    for (let i = 0; i < purgeSize; i++) {
      const env = i < purgeSize * 0.08 ? i / (purgeSize * 0.08) : Math.exp(-(i - purgeSize * 0.08) / (purgeSize * 0.35));
      pData[i] = (Math.random() * 2 - 1) * env;
    }
    const purgeSrc = ctx.createBufferSource();
    purgeSrc.buffer = purgeBuf;
    const purgeBp = ctx.createBiquadFilter();
    purgeBp.type = 'bandpass';
    purgeBp.Q.value = 2.1;
    purgeBp.frequency.setValueAtTime(5200, now);
    purgeBp.frequency.exponentialRampToValueAtTime(1600, now + purgeDur);
    const purgeGain = ctx.createGain();
    purgeGain.gain.setValueAtTime(0.45, now);
    purgeGain.gain.exponentialRampToValueAtTime(0.001, now + purgeDur);
    purgeSrc.connect(purgeBp);
    purgeBp.connect(purgeGain);
    purgeGain.connect(this.sfxGain);
    purgeSrc.start(now);

    // 2. Looping continuous N2O afterburner jet noise + twin-spool scream + sub rumble
    const loopLen = ctx.sampleRate * 2;
    const loopBuf = ctx.createBuffer(1, loopLen, ctx.sampleRate);
    const lData = loopBuf.getChannelData(0);
    for (let i = 0; i < loopLen; i++) {
      lData[i] = (Math.random() * 2 - 1) * 0.85;
    }
    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = loopBuf;
    noiseSrc.loop = true;

    const jetFilter = ctx.createBiquadFilter();
    jetFilter.type = 'bandpass';
    jetFilter.Q.value = 1.1;
    jetFilter.frequency.setValueAtTime(900, now);
    jetFilter.frequency.exponentialRampToValueAtTime(2400, now + 0.55);

    const turbineOsc = ctx.createOscillator();
    turbineOsc.type = 'sawtooth';
    turbineOsc.frequency.setValueAtTime(340, now);
    turbineOsc.frequency.exponentialRampToValueAtTime(980, now + 0.65);

    const subOsc = ctx.createOscillator();
    subOsc.type = 'triangle';
    subOsc.frequency.setValueAtTime(62, now);
    subOsc.frequency.linearRampToValueAtTime(94, now + 0.5);

    const turbineFilter = ctx.createBiquadFilter();
    turbineFilter.type = 'lowpass';
    turbineFilter.frequency.setValueAtTime(1800, now);

    const masterNitroGain = ctx.createGain();
    masterNitroGain.gain.setValueAtTime(0.001, now);
    masterNitroGain.gain.linearRampToValueAtTime(0.32, now + 0.14);

    const subGain = ctx.createGain();
    subGain.gain.value = 0.45;
    const turbGain = ctx.createGain();
    turbGain.gain.value = 0.22;

    noiseSrc.connect(jetFilter);
    jetFilter.connect(masterNitroGain);
    turbineOsc.connect(turbineFilter);
    turbineFilter.connect(turbGain);
    turbGain.connect(masterNitroGain);
    subOsc.connect(subGain);
    subGain.connect(masterNitroGain);

    masterNitroGain.connect(this.sfxGain);

    noiseSrc.start(now);
    turbineOsc.start(now);
    subOsc.start(now);

    this.nitroNoiseNode = noiseSrc;
    this.nitroTurbineOsc = turbineOsc;
    this.nitroSubOsc = subOsc;
    this.nitroGain = masterNitroGain;
  }

  public stopNitroAudio() {
    if (!this.nitroActive) return;
    this.nitroActive = false;
    const ctx = this.ctx;
    if (ctx && this.sfxGain) {
      // Short blow-off valve flutter ("stu-tu-tu") when releasing NOS
      const now = ctx.currentTime;
      [0, 0.075, 0.15].forEach((offset, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(920 - idx * 180, now + offset);
        osc.frequency.exponentialRampToValueAtTime(320, now + offset + 0.06);
        g.gain.setValueAtTime(0.11 / (idx + 1), now + offset);
        g.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.065);
        osc.connect(g);
        g.connect(this.sfxGain!);
        osc.start(now + offset);
        osc.stop(now + offset + 0.07);
      });
    }
    try {
      this.nitroNoiseNode?.stop();
      this.nitroTurbineOsc?.stop();
      this.nitroSubOsc?.stop();
      this.nitroNoiseNode?.disconnect();
      this.nitroTurbineOsc?.disconnect();
      this.nitroSubOsc?.disconnect();
      this.nitroGain?.disconnect();
    } catch {
      // already stopped
    }
    this.nitroNoiseNode = null;
    this.nitroTurbineOsc = null;
    this.nitroSubOsc = null;
    this.nitroGain = null;
  }

  public stopVehicleAudio() {
    this.stopNitroAudio();
    this.currentVehicleKind = null;
    try {
      this.vehicleOsc1?.stop();
      this.vehicleOsc2?.stop();
      this.vehicleOsc1?.disconnect();
      this.vehicleOsc2?.disconnect();
      this.vehicleFilter?.disconnect();
      this.vehicleGain?.disconnect();
    } catch {
      // already stopped
    }
    this.vehicleOsc1 = null;
    this.vehicleOsc2 = null;
    this.vehicleFilter = null;
    this.vehicleGain = null;
  }

  public playVehicleHorn(kind: string | null) {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const freqs =
      kind === 'bus'
        ? [185, 233]
        : kind === 'yacht'
        ? [130, 164]
        : kind === 'motorbike'
        ? [620, 740]
        : kind === 'tesla'
        ? [440, 554]
        : [392, 493];

    const dur = kind === 'yacht' ? 0.65 : kind === 'bus' ? 0.42 : 0.24;
    freqs.forEach((f) => {
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = kind === 'tesla' ? 'sine' : 'sawtooth';
      osc.frequency.setValueAtTime(f, now);
      env.gain.setValueAtTime(0.001, now);
      env.gain.linearRampToValueAtTime(0.18, now + 0.02);
      env.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(env);
      env.connect(this.sfxGain!);
      osc.start(now);
      osc.stop(now + dur + 0.03);
    });
  }

  public playFireworkBurst() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    // Deep harbour boom + crackle
    const osc = ctx.createOscillator();
    const boomGain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(115, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.35);
    boomGain.gain.setValueAtTime(0.28, now);
    boomGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
    osc.connect(boomGain);
    boomGain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.48);

    const bufSize = Math.floor(ctx.sampleRate * 0.42);
    const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufSize * 0.3));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    const lp = ctx.createBiquadFilter();
    lp.type = 'bandpass';
    lp.frequency.value = 1100;
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.16, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
    noise.connect(lp);
    lp.connect(nGain);
    nGain.connect(this.sfxGain);
    noise.start(now);
  }

  public playBilliardHit(intensity = 0.7) {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1650 + intensity * 450, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.045);
    env.gain.setValueAtTime(Math.min(0.45, 0.14 + intensity * 0.25), now);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);
    osc.connect(env);
    env.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.075);
  }

  public playMetalCheckerStep() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    [1980, 3120].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.012);
      env.gain.setValueAtTime(0.16, now + i * 0.012);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.14 + i * 0.02);
      osc.connect(env);
      env.connect(this.sfxGain!);
      osc.start(now + i * 0.012);
      osc.stop(now + 0.17);
    });
  }

  public playDiceRoll() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    for (let i = 0; i < 4; i++) {
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(360 + i * 110, now + i * 0.055);
      env.gain.setValueAtTime(0.11, now + i * 0.055);
      env.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.055 + 0.04);
      osc.connect(env);
      env.connect(this.sfxGain);
      osc.start(now + i * 0.055);
      osc.stop(now + i * 0.055 + 0.045);
    }
  }

  public playExplosionSfx() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.28);
    env.gain.setValueAtTime(0.26, now);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);
    osc.connect(env);
    env.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.32);
  }

  public playWhatsAppChime() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    [880, 1174.66].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.07);
      env.gain.setValueAtTime(0.14, now + idx * 0.07);
      env.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.07 + 0.16);
      osc.connect(env);
      env.connect(this.sfxGain!);
      osc.start(now + idx * 0.07);
      osc.stop(now + idx * 0.07 + 0.18);
    });
  }

  public playBusDoorAirSound(opening: boolean) {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    // Pneumatic compressed air hiss
    const dur = 0.34;
    const bufSize = Math.floor(ctx.sampleRate * dur);
    const noiseBuf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufSize * 0.42));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuf;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 1.8;
    bp.frequency.setValueAtTime(opening ? 2400 : 1450, now);
    bp.frequency.exponentialRampToValueAtTime(opening ? 900 : 520, now + dur);

    const airGain = ctx.createGain();
    airGain.gain.setValueAtTime(0.16, now);
    airGain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    noise.connect(bp);
    bp.connect(airGain);
    airGain.connect(this.sfxGain);
    noise.start(now);

    // Mechanical latch + HK bus door tone
    const thump = ctx.createOscillator();
    const tGain = ctx.createGain();
    thump.type = 'triangle';
    thump.frequency.setValueAtTime(opening ? 135 : 95, now + (opening ? 0.02 : 0.2));
    thump.frequency.exponentialRampToValueAtTime(42, now + (opening ? 0.14 : 0.32));
    tGain.gain.setValueAtTime(0.18, now + (opening ? 0.02 : 0.2));
    tGain.gain.exponentialRampToValueAtTime(0.001, now + (opening ? 0.15 : 0.34));
    thump.connect(tGain);
    tGain.connect(this.sfxGain);
    thump.start(now + (opening ? 0.02 : 0.2));
    thump.stop(now + (opening ? 0.16 : 0.35));

    // Gentle HK door chime (2 ascending tones on open, single warning beep on close)
    const tones = opening ? [880, 1175] : [698];
    tones.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      const t0 = now + idx * 0.08;
      osc.frequency.setValueAtTime(f, t0);
      g.gain.setValueAtTime(0.075, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.12);
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(t0);
      osc.stop(t0 + 0.13);
    });
  }

  public playFfxvCursor(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1174.66, now); // D6
    osc.frequency.exponentialRampToValueAtTime(1567.98, now + 0.05); // G6
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  public playFfxvConfirm(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const notes: readonly number[] = [587.33, 880, 1174.66, 1760]; // D5-A5-D6-A6 crystal harp
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      const t0 = now + idx * 0.055;
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(0.095, t0 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.42);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(t0);
      osc.stop(t0 + 0.45);
    });
  }

  public playFfxvError(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const notes: readonly number[] = [246.94, 185.0]; // B3 -> F#3
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(620, now);
      const t0 = now + idx * 0.09;
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0.075, t0);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.22);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(t0);
      osc.stop(t0 + 0.24);
    });
  }

  public dispose() {
    this.stopVehicleAudio();
    this.stopLoop();
    if (this.ctx) {
      this.ctx.close().catch(() => undefined);
      this.ctx = null;
    }
  }
}

export const soundEngine = new SoundEngine();
