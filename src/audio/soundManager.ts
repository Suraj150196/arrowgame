/**
 * Procedural Web Audio API synthesizer for Arrow Escape Ultimate.
 * Generates zero-latency SFX and gentle ambient puzzle music 100% offline.
 */
class SoundManager {
  private ctx: AudioContext | null = null;
  private soundEnabled = true;
  private musicEnabled = true;
  private musicTimer: number | null = null;
  private musicStep = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public configure(soundEnabled: boolean, musicEnabled: boolean) {
    this.soundEnabled = soundEnabled;
    this.musicEnabled = musicEnabled;
    if (musicEnabled) {
      this.startMusic();
    } else {
      this.stopMusic();
    }
  }

  public unlockAudio() {
    this.ensureContext();
    if (this.musicEnabled && this.musicTimer === null) {
      this.startMusic();
    }
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.14,
    slideToFreq?: number,
    delay = 0
  ) {
    if (!this.soundEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideToFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideToFreq), now + duration);
    }

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playButton() {
    this.playTone(540, 0.06, 'triangle', 0.09, 720);
  }

  public playArrowSlide() {
    this.playTone(360, 0.16, 'sine', 0.14, 880);
    this.playTone(720, 0.12, 'triangle', 0.07, 1180, 0.03);
  }

  public playSnakeHiss() {
    if (!this.soundEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const duration = 0.24;
    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(3400, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(1600, ctx.currentTime + duration);
    filter.Q.value = 3.2;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.28, ctx.currentTime + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start();
    noise.stop(ctx.currentTime + duration + 0.02);
  }

  public playSpiderScurry() {
    [1350, 1720, 1240, 1880].forEach((f, idx) => {
      this.playTone(f, 0.045, 'square', 0.09, f * 0.7, idx * 0.032);
    });
  }

  public playScorpionSnap() {
    this.playTone(260, 0.06, 'sawtooth', 0.16, 120);
    this.playTone(680, 0.14, 'triangle', 0.14, 1520, 0.035);
  }

  public playBlocked() {
    this.playTone(150, 0.11, 'sawtooth', 0.09, 85);
    this.playTone(110, 0.12, 'triangle', 0.1, 70, 0.04);
  }

  public playCoin() {
    this.playTone(987.77, 0.09, 'sine', 0.12);
    this.playTone(1318.51, 0.18, 'sine', 0.12, undefined, 0.07);
  }

  public playHint() {
    this.playTone(659.25, 0.14, 'sine', 0.1);
    this.playTone(880, 0.2, 'sine', 0.1, undefined, 0.08);
  }

  public playLevelComplete() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      this.playTone(n, 0.24, 'triangle', 0.13, undefined, i * 0.09);
    });
  }

  public playVictory() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    notes.forEach((n, i) => {
      this.playTone(n, 0.3, 'sine', 0.14, undefined, i * 0.1);
    });
  }

  public playTick(urgency: number) {
    const clamped = Math.max(0, Math.min(1, urgency));
    const vol = 0.24 + clamped * 0.42;
    const freq = 880 + clamped * 460;
    this.playTone(freq, 0.075, 'triangle', vol, freq * 0.72);
    this.playTone(freq * 1.5, 0.045, 'square', vol * 0.38, freq, 0.005);
  }

  public playBuzzer() {
    this.playTone(165, 0.65, 'sawtooth', 0.42, 115);
    this.playTone(173, 0.65, 'square', 0.3, 120, 0.02);
  }

  public startMusic() {
    if (!this.musicEnabled || typeof window === 'undefined' || this.musicTimer !== null) return;
    // Gentle pentatonic ambient pad pulse every 1.4s
    const scale = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 392.0, 329.63];
    this.musicTimer = window.setInterval(() => {
      if (!this.musicEnabled || !this.ctx || this.ctx.state !== 'running') return;
      const ctx = this.ctx;
      const freq = scale[this.musicStep % scale.length];
      this.musicStep++;

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.025, now + 0.35);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.3);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 1.35);
    }, 1400);
  }

  public stopMusic() {
    if (this.musicTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}

export const soundManager = new SoundManager();
