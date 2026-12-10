class RetroSoundEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public unlock(): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    delay = 0
  ): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
    }

    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  private playNoise(duration: number, filterFreq: number, volume: number, delay = 0): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const sampleRate = ctx.sampleRate;
    const frameCount = Math.max(1, Math.floor(sampleRate * duration));
    const buffer = ctx.createBuffer(1, frameCount, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < frameCount; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const source = ctx.createBufferSource();
    source.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(filterFreq, ctx.currentTime + delay);

    const gain = ctx.createGain();
    const now = ctx.currentTime + delay;
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    source.start(now);
    source.stop(now + duration + 0.01);
  }

  public playShoot(isRapid = false): void {
    if (isRapid) {
      this.playTone(640, 220, 0.055, 'square', 0.06);
      this.playNoise(0.035, 2200, 0.045);
    } else {
      this.playTone(460, 150, 0.075, 'square', 0.07);
      this.playNoise(0.045, 1600, 0.055);
    }
  }

  public playBulletImpact(): void {
    this.playTone(280, 110, 0.045, 'triangle', 0.07);
  }

  public playSegmentDestroy(): void {
    this.playTone(340, 75, 0.14, 'sawtooth', 0.09);
    this.playNoise(0.14, 1400, 0.11);
    this.playTone(520, 680, 0.07, 'square', 0.05, 0.04);
  }

  public playFireballLaunch(): void {
    this.playTone(240, 70, 0.34, 'sawtooth', 0.12);
    this.playNoise(0.32, 1100, 0.13);
    this.playTone(580, 290, 0.18, 'square', 0.06);
  }

  public playExplosion(): void {
    this.playNoise(0.24, 900, 0.15);
    this.playTone(150, 42, 0.22, 'sawtooth', 0.1);
  }

  public playPowerUpActivate(): void {
    // Classic Nokia 16-bit jewel chime arpeggio
    this.playTone(523.25, 523.25, 0.07, 'square', 0.08, 0.0);
    this.playTone(659.25, 659.25, 0.07, 'square', 0.08, 0.06);
    this.playTone(783.99, 783.99, 0.07, 'square', 0.08, 0.12);
    this.playTone(1046.5, 1046.5, 0.16, 'square', 0.09, 0.18);
  }

  public playBarReady(): void {
    this.playTone(698.46, 698.46, 0.07, 'triangle', 0.09, 0.0);
    this.playTone(987.77, 987.77, 0.14, 'triangle', 0.1, 0.07);
  }

  public playGameOver(): void {
    this.playTone(392.0, 349.23, 0.16, 'sawtooth', 0.1, 0.0);
    this.playTone(329.63, 293.66, 0.16, 'sawtooth', 0.1, 0.17);
    this.playTone(261.63, 196.0, 0.22, 'sawtooth', 0.1, 0.34);
    this.playTone(164.81, 98.0, 0.42, 'sawtooth', 0.11, 0.56);
  }

  public playVictory(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
    const times = [0.0, 0.09, 0.18, 0.27, 0.39, 0.48];
    const durs = [0.08, 0.08, 0.08, 0.11, 0.08, 0.26];
    notes.forEach((n, idx) => {
      this.playTone(n, n, durs[idx], 'square', 0.085, times[idx]);
    });
  }

  public playUiClick(): void {
    this.playTone(720, 480, 0.035, 'square', 0.05);
  }
}

export const soundEngine = new RetroSoundEngine();
