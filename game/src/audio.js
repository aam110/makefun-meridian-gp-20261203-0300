// audio.js — WebAudio oscillator sounds only: engine hum, skid, pickup blips.
// No audio files, no network. Sound starts on the first key press (browser rule).

const AudioSys = {
  ctx: null, engineOsc: null, engineGain: null, muted: false,
  init() {
    if (this.ctx) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
      this.engineOsc = this.ctx.createOscillator();
      this.engineOsc.type = 'sawtooth';
      this.engineOsc.frequency.value = 60;
      this.engineGain = this.ctx.createGain();
      this.engineGain.gain.value = 0;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass'; filter.frequency.value = 900;
      this.engineOsc.connect(filter); filter.connect(this.engineGain); this.engineGain.connect(this.ctx.destination);
      this.engineOsc.start();
    } catch (e) { this.ctx = null; }
  },
  engine(speed, maxSpeed) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    this.engineOsc.frequency.setTargetAtTime(55 + (speed / maxSpeed) * 180, t, 0.08);
    this.engineGain.gain.setTargetAtTime(0.05 + (speed / maxSpeed) * 0.05, t, 0.1);
  },
  blip(freq, dur) {
    if (!this.ctx || this.muted) return;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = 'square'; o.frequency.value = freq;
    g.gain.setValueAtTime(0.08, this.ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + dur);
    o.connect(g); g.connect(this.ctx.destination);
    o.start(); o.stop(this.ctx.currentTime + dur);
  },
  pickup() { this.blip(880, 0.18); setTimeout(() => this.blip(1320, 0.15), 70); },
  skid() { this.blip(220, 0.12); },
  toggleMute() { this.muted = !this.muted; if (this.engineGain) this.engineGain.gain.value = 0; return this.muted; },
};
