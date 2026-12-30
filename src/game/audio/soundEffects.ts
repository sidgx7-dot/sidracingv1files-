export interface AudioEngineParams {
  rpm: number;
  redlineRpm: number;
  idleRpm: number;
  throttle: number;
  speedMs: number;
  gear: number;
  isShifting: boolean;
  tireSlipRatio: number;
  isBraking: boolean;
  onCurbs: boolean;
  surfaceGrip: number;
  engineType: string;
  isBoosting?: boolean;
}

class SoundEffectsEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private engineGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;

  private oscBase: OscillatorNode | null = null;
  private oscSub: OscillatorNode | null = null;
  private oscHarmonic: OscillatorNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private engineDistortion: WaveShaperNode | null = null;
  private engineLoadGain: GainNode | null = null;

  private turboOsc: OscillatorNode | null = null;
  private turboFilter: BiquadFilterNode | null = null;
  private turboGain: GainNode | null = null;
  private lastThrottle: number = 0;
  private turboSpoolAmount: number = 0;

  private tireNoiseNode: AudioBufferSourceNode | null = null;
  private tireFilter: BiquadFilterNode | null = null;
  private tireGain: GainNode | null = null;

  private windNoiseNode: AudioBufferSourceNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private windGain: GainNode | null = null;

  private kerbOsc: OscillatorNode | null = null;
  private kerbGain: GainNode | null = null;

  private nitroNoiseNode: AudioBufferSourceNode | null = null;
  private nitroFilter: BiquadFilterNode | null = null;
  private nitroGain: GainNode | null = null;

  private initialized: boolean = false;
  private muted: boolean = false;
  private masterVolume: number = 0.8;
  private engineVolume: number = 0.85;
  private sfxVolume: number = 0.8;
  private noiseBuffer: AudioBuffer | null = null;
  private limiterBounceTimer: number = 0;
  private lastUpdateMs: number = 0;

  public init() {
    if (this.initialized) return;

    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(this.muted ? 0 : this.masterVolume, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);

      this.engineGain = this.ctx.createGain();
      this.engineGain.gain.setValueAtTime(this.engineVolume, this.ctx.currentTime);
      this.engineGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.setValueAtTime(this.sfxVolume, this.ctx.currentTime);
      this.sfxGain.connect(this.masterGain);

      const sampleRate = this.ctx.sampleRate;
      const bufferLength = sampleRate * 2;
      this.noiseBuffer = this.ctx.createBuffer(1, bufferLength, sampleRate);
      const output = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferLength; i++) {
        output[i] = Math.random() * 2 - 1;
      }

      this.setupEngineNodes();
      this.setupTurboNodes();
      this.setupTireNodes();
      this.setupWindNodes();
      this.setupKerbNodes();
      this.setupNitroNodes();

      this.initialized = true;
    } catch {
    }
  }

  public resume() {
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  public getContext(): AudioContext | null {
    return this.ctx;
  }

  private createDistortionCurve(amount: number = 20): Float32Array<ArrayBuffer> {
    const k = amount;
    const n = 256;
    const buffer = new ArrayBuffer(n * Float32Array.BYTES_PER_ELEMENT);
    const curve = new Float32Array(buffer);
    const deg = Math.PI / 180;
    for (let i = 0; i < n; ++i) {
      const x = (i * 2) / n - 1;
      curve[i] = ((3 + k) * x * 20 * deg) / (Math.PI + k * Math.abs(x));
    }
    return curve;
  }

  private setupEngineNodes() {
    if (!this.ctx || !this.engineGain) return;

    this.oscBase = this.ctx.createOscillator();
    this.oscBase.type = 'sawtooth';
    this.oscBase.frequency.setValueAtTime(65, this.ctx.currentTime);

    this.oscSub = this.ctx.createOscillator();
    this.oscSub.type = 'square';
    this.oscSub.frequency.setValueAtTime(32, this.ctx.currentTime);

    this.oscHarmonic = this.ctx.createOscillator();
    this.oscHarmonic.type = 'sawtooth';
    this.oscHarmonic.frequency.setValueAtTime(130, this.ctx.currentTime);

    this.engineFilter = this.ctx.createBiquadFilter();
    this.engineFilter.type = 'lowpass';
    this.engineFilter.frequency.setValueAtTime(900, this.ctx.currentTime);
    this.engineFilter.Q.setValueAtTime(4.2, this.ctx.currentTime);

    this.engineDistortion = this.ctx.createWaveShaper();
    this.engineDistortion.curve = this.createDistortionCurve(32);
    this.engineDistortion.oversample = 'none';

    this.engineLoadGain = this.ctx.createGain();
    this.engineLoadGain.gain.setValueAtTime(0.35, this.ctx.currentTime);

    this.oscBase.connect(this.engineDistortion);
    this.oscSub.connect(this.engineDistortion);
    this.oscHarmonic.connect(this.engineDistortion);
    this.engineDistortion.connect(this.engineFilter);
    this.engineFilter.connect(this.engineLoadGain);
    this.engineLoadGain.connect(this.engineGain);

    this.oscBase.start();
    this.oscSub.start();
    this.oscHarmonic.start();
  }

  private setupTurboNodes() {
    if (!this.ctx || !this.engineGain) return;

    this.turboOsc = this.ctx.createOscillator();
    this.turboOsc.type = 'sine';
    this.turboOsc.frequency.setValueAtTime(1800, this.ctx.currentTime);

    this.turboFilter = this.ctx.createBiquadFilter();
    this.turboFilter.type = 'bandpass';
    this.turboFilter.frequency.setValueAtTime(2400, this.ctx.currentTime);
    this.turboFilter.Q.setValueAtTime(6.0, this.ctx.currentTime);

    this.turboGain = this.ctx.createGain();
    this.turboGain.gain.setValueAtTime(0, this.ctx.currentTime);

    this.turboOsc.connect(this.turboFilter);
    this.turboFilter.connect(this.turboGain);
    this.turboGain.connect(this.engineGain);

    this.turboOsc.start();
  }

  private setupTireNodes() {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer) return;

    this.tireNoiseNode = this.ctx.createBufferSource();
    this.tireNoiseNode.buffer = this.noiseBuffer;
    this.tireNoiseNode.loop = true;

    this.tireFilter = this.ctx.createBiquadFilter();
    this.tireFilter.type = 'bandpass';
    this.tireFilter.frequency.setValueAtTime(1100, this.ctx.currentTime);
    this.tireFilter.Q.setValueAtTime(4.5, this.ctx.currentTime);

    this.tireGain = this.ctx.createGain();
    this.tireGain.gain.setValueAtTime(0, this.ctx.currentTime);

    this.tireNoiseNode.connect(this.tireFilter);
    this.tireFilter.connect(this.tireGain);
    this.tireGain.connect(this.sfxGain);

    this.tireNoiseNode.start();
  }

  private setupWindNodes() {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer) return;

    this.windNoiseNode = this.ctx.createBufferSource();
    this.windNoiseNode.buffer = this.noiseBuffer;
    this.windNoiseNode.loop = true;

    this.windFilter = this.ctx.createBiquadFilter();
    this.windFilter.type = 'lowpass';
    this.windFilter.frequency.setValueAtTime(250, this.ctx.currentTime);
    this.windFilter.Q.setValueAtTime(1.0, this.ctx.currentTime);

    this.windGain = this.ctx.createGain();
    this.windGain.gain.setValueAtTime(0, this.ctx.currentTime);

    this.windNoiseNode.connect(this.windFilter);
    this.windFilter.connect(this.windGain);
    this.windGain.connect(this.sfxGain);

    this.windNoiseNode.start();
  }

  private setupKerbNodes() {
    if (!this.ctx || !this.sfxGain) return;

    this.kerbOsc = this.ctx.createOscillator();
    this.kerbOsc.type = 'triangle';
    this.kerbOsc.frequency.setValueAtTime(65, this.ctx.currentTime);

    this.kerbGain = this.ctx.createGain();
    this.kerbGain.gain.setValueAtTime(0, this.ctx.currentTime);

    this.kerbOsc.connect(this.kerbGain);
    this.kerbGain.connect(this.sfxGain);

    this.kerbOsc.start();
  }

  private setupNitroNodes() {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer) return;

    this.nitroNoiseNode = this.ctx.createBufferSource();
    this.nitroNoiseNode.buffer = this.noiseBuffer;
    this.nitroNoiseNode.loop = true;

    this.nitroFilter = this.ctx.createBiquadFilter();
    this.nitroFilter.type = 'bandpass';
    this.nitroFilter.frequency.setValueAtTime(1950, this.ctx.currentTime);
    this.nitroFilter.Q.setValueAtTime(2.2, this.ctx.currentTime);

    this.nitroGain = this.ctx.createGain();
    this.nitroGain.gain.setValueAtTime(0, this.ctx.currentTime);

    this.nitroNoiseNode.connect(this.nitroFilter);
    this.nitroFilter.connect(this.nitroGain);
    this.nitroGain.connect(this.sfxGain);

    this.nitroNoiseNode.start();
  }

  public update(params: AudioEngineParams) {
    if (!this.ctx || !this.initialized || this.muted || this.ctx.state !== 'running') return;
    const nowMs = performance.now();
    if (nowMs - this.lastUpdateMs < 40) return;
    this.lastUpdateMs = nowMs;

    const t = this.ctx.currentTime;
    const {
      rpm,
      redlineRpm,
      idleRpm,
      throttle,
      speedMs,
      isShifting,
      tireSlipRatio,
      isBraking,
      onCurbs,
      engineType,
    } = params;

    let cylinders = 8;
    if (engineType.includes('V12')) cylinders = 12;
    else if (engineType.includes('W16')) cylinders = 16;
    else if (engineType.includes('I6') || engineType.includes('V6')) cylinders = 6;
    else if (engineType.includes('Boxer') || engineType.includes('4')) cylinders = 4;
    else if (engineType.includes('Electric')) cylinders = 0;

    const isElectric = cylinders === 0;

    if (isElectric) {
      const evFreq = 120 + speedMs * 45;
      if (this.oscBase) this.oscBase.frequency.setTargetAtTime(evFreq, t, 0.05);
      if (this.oscSub) this.oscSub.frequency.setTargetAtTime(evFreq * 2, t, 0.05);
      if (this.oscHarmonic) this.oscHarmonic.frequency.setTargetAtTime(evFreq * 3.5, t, 0.05);
      if (this.engineFilter) this.engineFilter.frequency.setTargetAtTime(Math.min(8000, 800 + speedMs * 70), t, 0.05);
      if (this.engineLoadGain) {
        const evVol = (0.1 + (throttle * 0.25) + (speedMs / 100) * 0.25);
        this.engineLoadGain.gain.setTargetAtTime(evVol, t, 0.05);
      }
    } else {
      const fundamental = (Math.max(idleRpm * 0.8, rpm) / 60) * (cylinders / 2);

      let isHittingRevLimiter = false;
      if (rpm >= redlineRpm - 50 && throttle > 0.8) {
        this.limiterBounceTimer += 0.016;
        if (Math.sin(this.limiterBounceTimer * 75) > 0.2) {
          isHittingRevLimiter = true;
        }
      }

      if (this.oscBase) {
        const targetFreq = isHittingRevLimiter ? fundamental * 0.85 : fundamental;
        this.oscBase.frequency.setTargetAtTime(Math.max(20, targetFreq), t, 0.03);
      }
      if (this.oscSub) {
        this.oscSub.frequency.setTargetAtTime(Math.max(15, fundamental * 0.5), t, 0.04);
      }
      if (this.oscHarmonic) {
        this.oscHarmonic.frequency.setTargetAtTime(fundamental * 2.0, t, 0.03);
      }

      if (this.engineFilter) {
        const rpmRatio = (rpm - idleRpm) / (redlineRpm - idleRpm);
        const targetCutoff = 350 + rpmRatio * 2200 + throttle * 1800;
        this.engineFilter.frequency.setTargetAtTime(Math.min(12000, targetCutoff), t, 0.04);
      }

      if (this.engineLoadGain) {
        let baseVol = 0.22 + (throttle * 0.28) + (rpm / redlineRpm) * 0.25;
        if (isShifting) baseVol *= 0.15;
        if (isHittingRevLimiter) baseVol *= 0.25;
        this.engineLoadGain.gain.setTargetAtTime(baseVol, t, 0.02);
      }
    }

    const hasTurbo = engineType.includes('Turbo');
    if (hasTurbo && !isElectric) {
      if (throttle > 0.4 && rpm > 2800) {
        this.turboSpoolAmount = Math.min(1.0, this.turboSpoolAmount + 0.02);
      } else {
        if (this.lastThrottle > 0.7 && throttle < 0.2 && this.turboSpoolAmount > 0.4) {
          this.playBlowOffValve(this.turboSpoolAmount);
        }
        this.turboSpoolAmount = Math.max(0, this.turboSpoolAmount - 0.035);
      }

      if (this.turboOsc && this.turboGain) {
        const turboPitch = 1200 + this.turboSpoolAmount * 2800 + (rpm / redlineRpm) * 800;
        this.turboOsc.frequency.setTargetAtTime(turboPitch, t, 0.05);
        this.turboGain.gain.setTargetAtTime(this.turboSpoolAmount * 0.08, t, 0.05);
      }
    } else {
      if (this.turboGain) {
        this.turboGain.gain.setTargetAtTime(0, t, 0.05);
      }
    }
    this.lastThrottle = throttle;

    if (this.tireGain && this.tireFilter) {
      const isSquealing = (tireSlipRatio > 0.15 || (isBraking && speedMs > 5 && tireSlipRatio > 0.1));
      if (isSquealing) {
        const slipIntensity = Math.min(1.0, (tireSlipRatio - 0.15) * 2.2);
        const squealVol = 0.05 + slipIntensity * 0.35;
        const squealFreq = 950 + slipIntensity * 600 + Math.random() * 80;
        this.tireGain.gain.setTargetAtTime(squealVol, t, 0.04);
        this.tireFilter.frequency.setTargetAtTime(squealFreq, t, 0.04);
      } else {
        this.tireGain.gain.setTargetAtTime(0, t, 0.08);
      }
    }

    if (this.windGain && this.windFilter) {
      const speedKmh = speedMs * 3.6;
      if (speedKmh > 20) {
        const normalizedSpeed = Math.min(1.0, speedKmh / 350);
        const windVol = Math.pow(normalizedSpeed, 1.8) * 0.45;
        const windCutoff = 200 + normalizedSpeed * 2200;
        this.windGain.gain.setTargetAtTime(windVol, t, 0.05);
        this.windFilter.frequency.setTargetAtTime(windCutoff, t, 0.05);
      } else {
        this.windGain.gain.setTargetAtTime(0, t, 0.1);
      }
    }

    if (this.kerbGain && this.kerbOsc) {
      if (onCurbs && speedMs > 4) {
        const kerbFreq = 40 + Math.min(90, speedMs * 2.2);
        this.kerbOsc.frequency.setTargetAtTime(kerbFreq, t, 0.03);
        this.kerbGain.gain.setTargetAtTime(0.25, t, 0.02);
      } else {
        this.kerbGain.gain.setTargetAtTime(0, t, 0.05);
      }
    }

    if (this.nitroGain && this.nitroFilter) {
      if (params.isBoosting) {
        const speedSweep = 1600 + Math.min(2200, speedMs * 22);
        this.nitroGain.gain.setTargetAtTime(0.38, t, 0.04);
        this.nitroFilter.frequency.setTargetAtTime(speedSweep, t, 0.05);
      } else {
        this.nitroGain.gain.setTargetAtTime(0, t, 0.08);
      }
    }
  }

  public playBlowOffValve(intensity: number = 0.7) {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer || this.muted) return;

    try {
      const baseT = this.ctx.currentTime;
      const pulses = 3;
      for (let i = 0; i < pulses; i++) {
        const t = baseT + i * 0.075;
        const amp = intensity * (0.28 - i * 0.07);
        const bovSource = this.ctx.createBufferSource();
        bovSource.buffer = this.noiseBuffer;

        const bovFilter = this.ctx.createBiquadFilter();
        bovFilter.type = 'bandpass';
        bovFilter.frequency.setValueAtTime(3400 - i * 480, t);
        bovFilter.frequency.exponentialRampToValueAtTime(1250, t + 0.09);
        bovFilter.Q.setValueAtTime(5.5, t);

        const bovGain = this.ctx.createGain();
        bovGain.gain.setValueAtTime(Math.max(0.05, amp), t);
        bovGain.gain.exponentialRampToValueAtTime(0.001, t + 0.095);

        bovSource.connect(bovFilter);
        bovFilter.connect(bovGain);
        bovGain.connect(this.sfxGain);

        bovSource.onended = () => {
          bovSource.disconnect();
          bovFilter.disconnect();
          bovGain.disconnect();
        };
        bovSource.start(t);
        bovSource.stop(t + 0.1);
      }
    } catch {
    }
  }

  public playExhaustBackfire(volume: number = 0.5) {
    if (!this.ctx || !this.engineGain || this.muted) return;

    try {
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(140, t);
      osc.frequency.exponentialRampToValueAtTime(35, t + 0.12);

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1200, t);
      filter.frequency.exponentialRampToValueAtTime(200, t + 0.14);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(volume * 0.4, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.engineGain);

      osc.onended = () => {
        osc.disconnect();
        filter.disconnect();
        gain.disconnect();
      };
      osc.start(t);
      osc.stop(t + 0.16);
    } catch {
    }
  }

  private lastCollisionSoundMs = 0;

  public playCollisionSound(intensity: number = 0.6) {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer || this.muted) return;

    const nowMs = performance.now();
    if (nowMs - this.lastCollisionSoundMs < 95) return;
    this.lastCollisionSoundMs = nowMs;

    try {
      const t = this.ctx.currentTime;
      const lvl = Math.min(1.0, Math.max(0.12, intensity));

      const thumpOsc = this.ctx.createOscillator();
      thumpOsc.type = 'triangle';
      thumpOsc.frequency.setValueAtTime(110 + lvl * 55, t);
      thumpOsc.frequency.exponentialRampToValueAtTime(28, t + 0.16);

      const thumpGain = this.ctx.createGain();
      thumpGain.gain.setValueAtTime(lvl * 0.55, t);
      thumpGain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);

      thumpOsc.connect(thumpGain);
      thumpGain.connect(this.sfxGain);
      thumpOsc.onended = () => {
        thumpOsc.disconnect();
        thumpGain.disconnect();
      };
      thumpOsc.start(t);
      thumpOsc.stop(t + 0.21);

      const noise = this.ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(750 + lvl * 1100, t);
      filter.frequency.exponentialRampToValueAtTime(190, t + 0.26);
      filter.Q.setValueAtTime(1.4, t);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(Math.min(0.65, 0.1 + lvl * 0.5), t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);

      noise.onended = () => {
        noise.disconnect();
        filter.disconnect();
        gain.disconnect();
      };
      noise.start(t);
      noise.stop(t + 0.32);
    } catch {
    }
  }

  public playGearShift(direction: -1 | 1 = 1) {
    if (!this.ctx || !this.sfxGain || this.muted) return;

    try {
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      osc.type = direction > 0 ? 'triangle' : 'sawtooth';
      if (direction > 0) {
        osc.frequency.setValueAtTime(320, t);
        osc.frequency.exponentialRampToValueAtTime(72, t + 0.065);
      } else {
        osc.frequency.setValueAtTime(160, t);
        osc.frequency.exponentialRampToValueAtTime(420, t + 0.04);
        osc.frequency.exponentialRampToValueAtTime(190, t + 0.095);
      }

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(direction > 0 ? 0.22 : 0.16, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + (direction > 0 ? 0.085 : 0.11));

      osc.connect(gain);
      gain.connect(this.sfxGain);

      osc.onended = () => {
        osc.disconnect();
        gain.disconnect();
      };
      osc.start(t);
      osc.stop(t + (direction > 0 ? 0.095 : 0.12));
    } catch {
    }
  }

  public playLapChime(isNewBest: boolean = false) {
    if (!this.ctx || !this.sfxGain || this.muted) return;

    try {
      const notes = isNewBest ? [523.25, 659.25, 783.99, 1046.5] : [440, 554.37, 659.25];
      notes.forEach((freq, idx) => {
        if (!this.ctx || !this.sfxGain) return;
        const t = this.ctx.currentTime + idx * 0.09;
        const osc = this.ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t);

        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.2, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);

        osc.connect(gain);
        gain.connect(this.sfxGain);

        osc.start(t);
        osc.stop(t + 0.38);
      });
    } catch {
    }
  }

  public playCountdownBeep(isGo: boolean = false) {
    if (!this.ctx || !this.sfxGain || this.muted) return;

    try {
      const t = this.ctx.currentTime;
      const freqs = isGo ? [880, 1318.5] : [587.33];
      const dur = isGo ? 0.34 : 0.14;
      freqs.forEach((f) => {
        if (!this.ctx || !this.sfxGain) return;
        const osc = this.ctx.createOscillator();
        osc.type = isGo ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(f, t);

        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(isGo ? 0.24 : 0.18, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + dur);

        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(t);
        osc.stop(t + dur + 0.02);
      });
    } catch {
    }
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(muted ? 0 : this.masterVolume, this.ctx.currentTime);
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMasterVolume(vol: number) {
    this.masterVolume = Math.max(0, Math.min(1, vol));
    if (this.masterGain && this.ctx && !this.muted) {
      this.masterGain.gain.setValueAtTime(this.masterVolume, this.ctx.currentTime);
    }
  }

  public setEngineVolume(vol: number) {
    this.engineVolume = Math.max(0, Math.min(1, vol));
    if (this.engineGain && this.ctx) {
      this.engineGain.gain.setValueAtTime(this.engineVolume, this.ctx.currentTime);
    }
  }

  public setSfxVolume(vol: number) {
    this.sfxVolume = Math.max(0, Math.min(1, vol));
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setValueAtTime(this.sfxVolume, this.ctx.currentTime);
    }
  }
}

export const soundEngine = new SoundEffectsEngine();
