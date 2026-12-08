/**
 * Procedural Web Audio API synthesizer for Arrow Escape Ultimate.
 * Generates zero-latency SFX and gentle ambient puzzle music 100% offline.
 */
class SoundManager {
  private ctx: AudioContext | null = null;
  private musicGain: GainNode | null = null;
  private soundEnabled = true;
  private musicEnabled = true;
  private activeThemeId = 'midnight_sapphire';
  private musicTimer: number | null = null;
  private musicStep = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (!this.musicGain) {
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.setValueAtTime(this.musicEnabled ? 1 : 0, this.ctx.currentTime);
      this.musicGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private getMusicDest(): AudioNode | null {
    const ctx = this.ensureContext();
    if (!ctx || !this.musicGain) return null;
    return this.musicGain;
  }

  public configure(soundEnabled: boolean, musicEnabled: boolean, themeId?: string) {
    this.soundEnabled = soundEnabled;
    const prevMusic = this.musicEnabled;
    this.musicEnabled = musicEnabled;
    const themeChanged = Boolean(themeId && themeId !== this.activeThemeId);
    if (themeId) {
      this.activeThemeId = themeId;
    }
    if (musicEnabled) {
      this.startMusic(!prevMusic || themeChanged);
    } else {
      this.stopMusic();
    }
  }

  public setTheme(themeId: string) {
    if (this.activeThemeId === themeId) return;
    this.activeThemeId = themeId;
    if (this.musicEnabled) {
      this.playAmbientStep();
    }
  }

  public unlockAudio() {
    this.ensureContext();
    if (this.musicEnabled && this.musicTimer === null) {
      this.startMusic(true);
    }
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.14,
    slideToFreq?: number,
    delay = 0,
    ignoreSoundToggle = false,
    dest?: AudioNode | null
  ) {
    if (!ignoreSoundToggle && !this.soundEnabled) return;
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
    gain.gain.exponentialRampToValueAtTime(volume, now + Math.min(0.025, duration * 0.3));
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(dest ?? ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private playFilteredNoise(
    duration: number,
    filterType: BiquadFilterType,
    freqStart: number,
    freqEnd: number,
    volume: number,
    q = 1.5,
    delay = 0,
    attack = 0.15,
    dest?: AudioNode | null
  ) {
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    const now = ctx.currentTime + delay;
    const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(Math.max(40, freqStart), now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
    filter.Q.value = q;

    const gain = ctx.createGain();
    const peakTime = Math.min(duration * 0.5, attack);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + peakTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(dest ?? ctx.destination);
    noise.start(now);
    noise.stop(now + duration + 0.03);
  }

  // --- Theme-specific organic sound emitters ---

  private playBirdChirp(delay = 0, volumeScale = 1, dest?: AudioNode | null) {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running') return;
    const v = 0.015 * volumeScale;
    // Soft, warm woodland songbird chirp (gentle mid-high sine, never piercing)
    this.playTone(1250, 0.11, 'sine', v, 1780, delay, true, dest);
    this.playTone(1480, 0.12, 'sine', v * 0.9, 2020, delay + 0.13, true, dest);
    if (this.musicStep % 2 === 0) {
      this.playTone(1680, 0.1, 'sine', v * 0.75, 2150, delay + 0.28, true, dest);
    }
  }

  private playMonkeyCall(delay = 0, volumeScale = 1, dest?: AudioNode | null) {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running') return;
    // Soft, distant mellow jungle monkey whoops
    const whoops = [
      { offset: 0.0, f1: 290, f2: 430, dur: 0.13 },
      { offset: 0.16, f1: 320, f2: 470, dur: 0.13 },
      { offset: 0.34, f1: 380, f2: 530, dur: 0.16 },
    ];
    whoops.forEach((w) => {
      const now = ctx.currentTime + delay + w.offset;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(w.f1, now);
      osc.frequency.exponentialRampToValueAtTime(w.f2, now + w.dur * 0.55);
      osc.frequency.exponentialRampToValueAtTime(w.f1 * 0.9, now + w.dur);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(750, now);
      filter.Q.value = 1.4;

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.022 * volumeScale, now + 0.035);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + w.dur);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(dest ?? ctx.destination);
      osc.start(now);
      osc.stop(now + w.dur + 0.03);
    });
  }

  private playOceanWave(delay = 0, volumeScale = 1, dest?: AudioNode | null) {
    this.playFilteredNoise(2.3, 'lowpass', 120, 360, 0.022 * volumeScale, 0.9, delay, 0.95, dest);
    this.playFilteredNoise(1.8, 'lowpass', 340, 110, 0.017 * volumeScale, 0.9, delay + 1.15, 0.35, dest);
  }

  private playOceanBubbles(delay = 0, volumeScale = 1, dest?: AudioNode | null) {
    const v = 0.016 * volumeScale;
    this.playTone(260, 0.085, 'sine', v, 520, delay, true, dest);
    this.playTone(340, 0.075, 'sine', v * 0.85, 660, delay + 0.11, true, dest);
    this.playTone(420, 0.07, 'sine', v * 0.75, 780, delay + 0.22, true, dest);
  }

  private playVolcanoRumble(delay = 0, volumeScale = 1, dest?: AudioNode | null) {
    this.playFilteredNoise(1.8, 'lowpass', 95, 55, 0.032 * volumeScale, 1.4, delay, 0.55, dest);
    this.playTone(54, 1.4, 'sine', 0.015 * volumeScale, 44, delay, true, dest);
  }

  private playVolcanoCrackle(delay = 0, volumeScale = 1, dest?: AudioNode | null) {
    this.playFilteredNoise(0.05, 'bandpass', 1100, 1700, 0.014 * volumeScale, 2.0, delay, 0.012, dest);
    this.playFilteredNoise(0.045, 'bandpass', 950, 1450, 0.012 * volumeScale, 2.0, delay + 0.16, 0.012, dest);
    // Soft warm magma bubble pop
    this.playTone(95, 0.16, 'sine', 0.018 * volumeScale, 175, delay + 0.28, true, dest);
  }

  private playIceChime(freq: number, delay = 0, volumeScale = 1, dest?: AudioNode | null) {
    this.playTone(freq, 1.4, 'sine', 0.015 * volumeScale, undefined, delay, true, dest);
    this.playTone(freq * 1.5, 0.85, 'sine', 0.006 * volumeScale, undefined, delay + 0.04, true, dest);
  }

  private playIceWind(delay = 0, volumeScale = 1, dest?: AudioNode | null) {
    this.playFilteredNoise(1.9, 'bandpass', 620, 1050, 0.011 * volumeScale, 2.2, delay, 0.75, dest);
  }

  private playGalaxyDrone(freq: number, delay = 0, volumeScale = 1, dest?: AudioNode | null) {
    this.playTone(freq, 2.2, 'sine', 0.014 * volumeScale, undefined, delay, true, dest);
    this.playTone(freq * 1.005, 2.2, 'sine', 0.011 * volumeScale, undefined, delay, true, dest);
  }

  private playStarTwinkle(delay = 0, volumeScale = 1, dest?: AudioNode | null) {
    const stars = [659.25, 783.99, 880.0, 987.77];
    const f = stars[this.musicStep % stars.length];
    this.playTone(f, 0.85, 'sine', 0.011 * volumeScale, f * 1.02, delay, true, dest);
  }

  public playThemePreview(themeId: string) {
    if (!this.soundEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    switch (themeId) {
      case 'forest_canopy':
        this.playBirdChirp(0, 1.25);
        this.playMonkeyCall(0.38, 1.15);
        break;
      case 'ocean_abyss':
        this.playOceanWave(0, 1.3);
        this.playOceanBubbles(0.18, 1.3);
        break;
      case 'volcano_magma':
        this.playVolcanoRumble(0, 1.3);
        this.playVolcanoCrackle(0.16, 1.3);
        break;
      case 'ice_kingdom':
        this.playIceWind(0, 1.2);
        this.playIceChime(659.25, 0, 1.3);
        this.playIceChime(880.0, 0.18, 1.2);
        break;
      case 'cosmic_galaxy':
        this.playGalaxyDrone(130.81, 0, 1.3);
        this.playStarTwinkle(0.12, 1.3);
        break;
      default:
        this.playTone(329.63, 0.35, 'sine', 0.04, undefined, 0);
        this.playTone(392.0, 0.45, 'sine', 0.035, undefined, 0.14);
        break;
    }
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

  private playRelaxingPadChord(notes: number[], peakVol = 0.0055, duration = 2.8) {
    const ctx = this.ctx;
    const dest = this.getMusicDest();
    if (!ctx || !dest || ctx.state !== 'running') return;

    const now = ctx.currentTime;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(480, now);
    filter.Q.value = 0.7;
    filter.connect(dest);

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);

      const start = now + idx * 0.06;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(peakVol, start + 0.95);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

      osc.connect(gain);
      gain.connect(filter);
      osc.start(start);
      osc.stop(start + duration + 0.06);
    });
  }

  private playAmbientStep() {
    if (!this.musicEnabled || !this.ctx || this.ctx.state !== 'running') return;
    const dest = this.getMusicDest();
    if (!dest) return;
    const step = this.musicStep++;

    switch (this.activeThemeId) {
      case 'forest_canopy': {
        // Pure nature forest sounds only (no default synth pad)
        if (step % 2 === 0) {
          this.playBirdChirp(0.2, 0.9, dest);
        }
        if (step % 6 === 3) {
          this.playMonkeyCall(0.3, 0.85, dest);
        }
        if (step % 3 === 1) {
          this.playFilteredNoise(1.6, 'bandpass', 650, 1050, 0.011, 1.8, 0.05, 0.65, dest);
        }
        break;
      }

      case 'ocean_abyss': {
        // Pure ocean waves & soft underwater bubbles only
        if (step % 2 === 0) {
          this.playOceanWave(0.05, 0.95, dest);
        }
        if (step % 3 === 1) {
          this.playOceanBubbles(0.35, 0.9, dest);
        }
        break;
      }

      case 'volcano_magma': {
        // Pure soft lava rumble & ember crackles only
        if (step % 2 === 0) {
          this.playVolcanoRumble(0.05, 0.9, dest);
        }
        if (step % 3 === 1) {
          this.playVolcanoCrackle(0.25, 0.9, dest);
        }
        break;
      }

      case 'ice_kingdom': {
        // Soft crystalline ice chimes & gentle winter breeze only
        const iceScale = [523.25, 659.25, 783.99, 880.0, 987.77, 783.99, 659.25, 587.33];
        if (step % 2 === 0) {
          this.playIceChime(iceScale[(step / 2) % iceScale.length], 0.15, 0.9, dest);
        }
        if (step % 3 === 1) {
          this.playIceWind(0.05, 0.9, dest);
        }
        break;
      }

      case 'cosmic_galaxy': {
        // Soft deep-space drone & gentle starlight shimmer only
        const galaxyScale = [110.0, 130.81, 146.83, 164.81, 196.0, 164.81, 146.83, 130.81];
        if (step % 2 === 0) {
          this.playGalaxyDrone(galaxyScale[(step / 2) % galaxyScale.length], 0.0, 0.9, dest);
        }
        if (step % 3 === 1) {
          this.playStarTwinkle(0.3, 0.9, dest);
        }
        break;
      }

      case 'obsidian_gold': {
        if (step % 2 === 0) {
          const chords = [
            [146.83, 196.0, 220.0],
            [130.81, 164.81, 196.0],
            [174.61, 220.0, 261.63],
            [146.83, 174.61, 220.0],
          ];
          this.playRelaxingPadChord(chords[(step / 2) % chords.length]);
        }
        break;
      }

      case 'emerald_sanctum': {
        if (step % 2 === 0) {
          const chords = [
            [164.81, 196.0, 246.94],
            [146.83, 196.0, 220.0],
            [130.81, 164.81, 246.94],
            [146.83, 174.61, 220.0],
          ];
          this.playRelaxingPadChord(chords[(step / 2) % chords.length]);
        }
        break;
      }

      case 'cyber_amethyst': {
        if (step % 2 === 0) {
          const chords = [
            [130.81, 174.61, 220.0],
            [146.83, 196.0, 246.94],
            [110.0, 164.81, 196.0],
            [130.81, 164.81, 220.0],
          ];
          this.playRelaxingPadChord(chords[(step / 2) % chords.length]);
        }
        break;
      }

      default: {
        // Warm, lush, soft spa-like ambient chord progression for default board
        if (step % 2 === 0) {
          const chords = [
            [130.81, 164.81, 196.0],  // Cmaj
            [110.0, 146.83, 196.0],   // Am7
            [174.61, 220.0, 261.63],  // Fmaj
            [146.83, 196.0, 246.94],  // G6
          ];
          this.playRelaxingPadChord(chords[(step / 2) % chords.length]);
        }
        break;
      }
    }
  }

  public startMusic(triggerImmediately = false) {
    if (!this.musicEnabled || typeof window === 'undefined') return;
    const ctx = this.ensureContext();
    if (ctx && this.musicGain) {
      this.musicGain.gain.cancelScheduledValues(ctx.currentTime);
      this.musicGain.gain.setTargetAtTime(1, ctx.currentTime, 0.06);
    }
    if (this.musicTimer === null) {
      this.musicTimer = window.setInterval(() => {
        this.playAmbientStep();
      }, 1400);
    }
    if (triggerImmediately) {
      this.playAmbientStep();
    }
  }

  public stopMusic() {
    if (this.ctx && this.musicGain) {
      this.musicGain.gain.cancelScheduledValues(this.ctx.currentTime);
      this.musicGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.03);
    }
    if (this.musicTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}

export const soundManager = new SoundManager();
