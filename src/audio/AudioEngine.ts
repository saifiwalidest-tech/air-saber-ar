export class AudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private streamDest: MediaStreamAudioDestinationNode | null = null;

  private humOsc1: OscillatorNode | null = null;
  private humOsc2: OscillatorNode | null = null;
  private humFilter: BiquadFilterNode | null = null;
  private humGain: GainNode | null = null;

  private drawOsc: OscillatorNode | null = null;
  private drawGain: GainNode | null = null;

  private noiseBuffer: AudioBuffer | null = null;
  private enabled = true;
  private volume = 0.7;
  private saberActive = false;
  private lastSparkTime = 0;

  public async init(): Promise<void> {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        await this.ctx.resume();
      }
      return;
    }

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.enabled ? this.volume : 0;
    this.masterGain.connect(this.ctx.destination);

    // Optional stream destination so video recordings can include lightsaber audio
    try {
      this.streamDest = this.ctx.createMediaStreamDestination();
      this.masterGain.connect(this.streamDest);
    } catch {
      this.streamDest = null;
    }

    // Create reusable white noise buffer for snap-hiss & sparks
    const sampleRate = this.ctx.sampleRate;
    const length = sampleRate * 1.5;
    this.noiseBuffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    // Setup continuous lightsaber hum oscillators
    this.humFilter = this.ctx.createBiquadFilter();
    this.humFilter.type = 'lowpass';
    this.humFilter.frequency.value = 240;
    this.humFilter.Q.value = 4.5;

    this.humGain = this.ctx.createGain();
    this.humGain.gain.value = 0;

    this.humOsc1 = this.ctx.createOscillator();
    this.humOsc1.type = 'sawtooth';
    this.humOsc1.frequency.value = 92;

    this.humOsc2 = this.ctx.createOscillator();
    this.humOsc2.type = 'triangle';
    this.humOsc2.frequency.value = 138; // Fifth harmonic

    this.humOsc1.connect(this.humFilter);
    this.humOsc2.connect(this.humFilter);
    this.humFilter.connect(this.humGain);
    this.humGain.connect(this.masterGain);

    this.humOsc1.start();
    this.humOsc2.start();

    // Setup energy drawing shimmer oscillator
    this.drawGain = this.ctx.createGain();
    this.drawGain.gain.value = 0;
    this.drawOsc = this.ctx.createOscillator();
    this.drawOsc.type = 'sine';
    this.drawOsc.frequency.value = 320;
    this.drawOsc.connect(this.drawGain);
    this.drawGain.connect(this.masterGain);
    this.drawOsc.start();
  }

  public getAudioStream(): MediaStream | null {
    return this.streamDest?.stream ?? null;
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        enabled ? this.volume : 0,
        this.ctx.currentTime,
        0.04
      );
    }
  }

  public setVolume(volume: number): void {
    this.volume = Math.max(0, Math.min(1, volume));
    if (this.masterGain && this.ctx && this.enabled) {
      this.masterGain.gain.setTargetAtTime(
        this.volume,
        this.ctx.currentTime,
        0.04
      );
    }
  }

  public playIgnition(): void {
    if (!this.ctx || !this.masterGain || !this.enabled) return;
    if (this.saberActive) return;
    this.saberActive = true;

    const now = this.ctx.currentTime;

    // Snap-hiss noise burst
    if (this.noiseBuffer) {
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1800, now);
      filter.frequency.exponentialRampToValueAtTime(450, now + 0.38);
      filter.Q.value = 1.8;

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.01, now);
      gain.gain.linearRampToValueAtTime(0.45, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      noise.start(now);
      noise.stop(now + 0.45);
    }

    // Rising ignition sweep
    const sweep = this.ctx.createOscillator();
    const sweepGain = this.ctx.createGain();
    sweep.type = 'sawtooth';
    sweep.frequency.setValueAtTime(55, now);
    sweep.frequency.exponentialRampToValueAtTime(190, now + 0.25);
    sweepGain.gain.setValueAtTime(0.28, now);
    sweepGain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

    sweep.connect(sweepGain);
    sweepGain.connect(this.masterGain);
    sweep.start(now);
    sweep.stop(now + 0.38);

    // Fade in steady hum
    if (this.humGain) {
      this.humGain.gain.setTargetAtTime(0.16, now + 0.08, 0.08);
    }
  }

  public playDeactivate(): void {
    if (!this.ctx || !this.masterGain) return;
    if (!this.saberActive) return;
    this.saberActive = false;

    const now = this.ctx.currentTime;
    if (this.humGain) {
      this.humGain.gain.setTargetAtTime(0, now, 0.06);
    }
    if (this.drawGain) {
      this.drawGain.gain.setTargetAtTime(0, now, 0.04);
    }

    if (!this.enabled) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(155, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.34);

    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.38);
  }

  public updateMotion(speedNormalized: number, isDrawing: boolean): void {
    if (!this.ctx || !this.humOsc1 || !this.humOsc2 || !this.humFilter || !this.humGain) {
      return;
    }
    const now = this.ctx.currentTime;
    const clampedSpeed = Math.min(Math.max(speedNormalized, 0), 3);

    if (this.saberActive && this.enabled) {
      // Doppler pitch & filter shift on fast swings
      const baseFreq = 92 + clampedSpeed * 42;
      this.humOsc1.frequency.setTargetAtTime(baseFreq, now, 0.05);
      this.humOsc2.frequency.setTargetAtTime(baseFreq * 1.5, now, 0.05);
      this.humFilter.frequency.setTargetAtTime(
        220 + clampedSpeed * 520,
        now,
        0.05
      );
      this.humGain.gain.setTargetAtTime(
        0.14 + Math.min(clampedSpeed * 0.12, 0.24),
        now,
        0.05
      );

      if (this.drawOsc && this.drawGain) {
        if (isDrawing) {
          this.drawOsc.frequency.setTargetAtTime(
            280 + clampedSpeed * 220,
            now,
            0.05
          );
          this.drawGain.gain.setTargetAtTime(
            0.04 + Math.min(clampedSpeed * 0.04, 0.07),
            now,
            0.05
          );
        } else {
          this.drawGain.gain.setTargetAtTime(0, now, 0.05);
        }
      }

      // Trigger spark crackle on very fast swings
      if (clampedSpeed > 1.35 && performance.now() - this.lastSparkTime > 160) {
        this.lastSparkTime = performance.now();
        this.playSpark();
      }
    }
  }

  public playSpark(): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer || !this.enabled) {
      return;
    }
    const now = this.ctx.currentTime;
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 2600 + Math.random() * 1600;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    noise.start(now);
    noise.stop(now + 0.1);
  }

  public playClear(): void {
    if (!this.ctx || !this.masterGain || !this.enabled) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(160, now + 0.24);
    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.27);
  }

  public playShapeSnap(): void {
    if (!this.ctx || !this.masterGain || !this.enabled) return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.045);
      gain.gain.setValueAtTime(0.12, now + idx * 0.045);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.045 + 0.22);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now + idx * 0.045);
      osc.stop(now + idx * 0.045 + 0.24);
    });
  }

  public dispose(): void {
    try {
      this.humOsc1?.stop();
      this.humOsc2?.stop();
      this.drawOsc?.stop();
      this.ctx?.close();
    } catch {
      // Ignore cleanup errors
    }
    this.ctx = null;
  }
}
