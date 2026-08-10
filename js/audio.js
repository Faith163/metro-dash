(function (root) {
  const api = (root.MetroDash = root.MetroDash || {});
  let audioContext = null;
  let musicGain = null;
  let musicOscillator = null;
  let musicTimer = null;

  function ensureContext() {
    if (!audioContext) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (AudioContext) {
        audioContext = new AudioContext();
      }
    }
    return audioContext;
  }

  function setMusicEnabled(enabled) {
    const context = ensureContext();
    if (!context) return;
    if (!musicGain) {
      musicGain = context.createGain();
      musicGain.connect(context.destination);
    }
    musicGain.gain.setValueAtTime(enabled ? api.audio.musicVolume * 0.01 : 0, context.currentTime);
  }

  function startMusicLoop() {
    const context = ensureContext();
    if (!context) return;
    stopMusicLoop();
    if (!musicGain) {
      musicGain = context.createGain();
      musicGain.connect(context.destination);
    }
    musicOscillator = context.createOscillator();
    musicOscillator.type = "sine";
    musicOscillator.frequency.setValueAtTime(220, context.currentTime);
    musicOscillator.connect(musicGain);
    musicGain.gain.setValueAtTime(0, context.currentTime);
    musicGain.gain.linearRampToValueAtTime(api.audio.musicVolume * 0.0007, context.currentTime + 0.2);
    musicOscillator.start(context.currentTime);
    const frequencyPattern = [220, 330, 262, 392];
    let index = 0;
    musicTimer = window.setInterval(() => {
      if (!musicOscillator) return;
      const nextFrequency = frequencyPattern[index % frequencyPattern.length];
      musicOscillator.frequency.setValueAtTime(nextFrequency, context.currentTime);
      index += 1;
    }, 900);
  }

  function stopMusicLoop() {
    if (musicOscillator) {
      const context = ensureContext();
      if (context) {
        musicGain?.gain.cancelScheduledValues(context.currentTime);
        musicGain?.gain.setValueAtTime(0, context.currentTime);
      }
      musicOscillator.stop(context.currentTime);
      musicOscillator.disconnect();
      musicOscillator = null;
    }
    if (musicTimer) {
      clearInterval(musicTimer);
      musicTimer = null;
    }
  }

  api.audio = {
    enabled: true,
    musicVolume: 70,
    sfxVolume: 80,
    graphicsQuality: "medium",
    fullscreen: false,
    init() {
      const state = api.getSaveState ? api.getSaveState() : {};
      const settings = state.settings || {};
      this.musicVolume = settings.musicVolume ?? 70;
      this.sfxVolume = settings.sfxVolume ?? 80;
      this.graphicsQuality = settings.graphicsQuality ?? "medium";
      this.fullscreen = Boolean(settings.fullscreen);
      ensureContext();
      this.applySettings();
    },
    applySettings() {
      const context = ensureContext();
      if (!context) return;
      if (!musicGain) {
        musicGain = context.createGain();
        musicGain.connect(context.destination);
      }
      musicGain.gain.setValueAtTime(this.musicVolume * 0.0007, context.currentTime);
      if (this.musicVolume > 0) {
        startMusicLoop();
      } else {
        stopMusicLoop();
      }
      api.ui?.syncSettings?.();
    },
    play(type) {
      if (!this.enabled) return;
      const context = ensureContext();
      if (!context) return;
      const gainValue = Math.max(0, (this.sfxVolume || 0) * 0.0008);
      if (gainValue <= 0) return;
      const now = context.currentTime;
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.connect(gain);
      gain.connect(context.destination);

      const presets = {
        jump: { frequency: 560, duration: 0.1, type: "triangle" },
        slide: { frequency: 420, duration: 0.12, type: "square" },
        coin: { frequency: 860, duration: 0.12, type: "sine" },
        click: { frequency: 700, duration: 0.08, type: "sine" },
        hit: { frequency: 220, duration: 0.18, type: "sawtooth" },
        start: { frequency: 660, duration: 0.16, type: "square" },
        gameover: { frequency: 180, duration: 0.24, type: "sawtooth" },
      };

      const preset = presets[type] || presets.jump;
      oscillator.type = preset.type;
      oscillator.frequency.setValueAtTime(preset.frequency, now);
      oscillator.frequency.exponentialRampToValueAtTime(preset.frequency * 1.12, now + preset.duration);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(gainValue, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + preset.duration);

      oscillator.start(now);
      oscillator.stop(now + preset.duration);
    },
    saveSettings() {
      const settings = {
        musicVolume: this.musicVolume,
        sfxVolume: this.sfxVolume,
        graphicsQuality: this.graphicsQuality,
        fullscreen: this.fullscreen,
      };
      if (api.saveProgress) {
        api.saveProgress({ settings });
      }
    },
    loadSettings() {
      const state = api.getSaveState ? api.getSaveState() : {};
      const settings = state.settings || {};
      this.musicVolume = settings.musicVolume ?? 70;
      this.sfxVolume = settings.sfxVolume ?? 80;
      this.graphicsQuality = settings.graphicsQuality ?? "medium";
      this.fullscreen = Boolean(settings.fullscreen);
      this.applySettings();
    },
    resetSettings() {
      this.musicVolume = 70;
      this.sfxVolume = 80;
      this.graphicsQuality = "medium";
      this.fullscreen = false;
      this.saveSettings();
      this.applySettings();
    },
  };

  api.audio.init();
})(window);
