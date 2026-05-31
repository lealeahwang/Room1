/* audio.js — 외부 음원 파일 없이 WebAudio로 앰비언스/효과음을 절차적으로 생성 */
(function () {
  const Audio = {
    ctx: null,
    muted: false,
    droneNodes: null,

    _ensure() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        this.ctx = new AC();
      }
      if (this.ctx.state === "suspended") this.ctx.resume();
      return this.ctx;
    },

    setMuted(m) {
      this.muted = m;
      if (m) this.stopDrone();
    },

    /* 짧은 효과음: type별 톤 */
    sfx(type) {
      const ctx = this._ensure();
      if (!ctx || this.muted) return;
      const now = ctx.currentTime;
      const gain = ctx.createGain();
      gain.connect(ctx.destination);
      const osc = ctx.createOscillator();

      const presets = {
        click:  { wave: "square",   f: 220, f2: 180, dur: 0.06, vol: 0.05 },
        shoot:  { wave: "sawtooth", f: 660, f2: 120, dur: 0.10, vol: 0.10 },
        hit:    { wave: "square",   f: 90,  f2: 40,  dur: 0.18, vol: 0.14 },
        correct:{ wave: "triangle", f: 520, f2: 880, dur: 0.22, vol: 0.10 },
        wrong:  { wave: "sawtooth", f: 160, f2: 70,  dur: 0.30, vol: 0.10 },
        unlock: { wave: "triangle", f: 300, f2: 700, dur: 0.5,  vol: 0.10 },
        scare:  { wave: "sawtooth", f: 70,  f2: 40,  dur: 0.7,  vol: 0.18 },
        hurt:   { wave: "square",   f: 130, f2: 60,  dur: 0.25, vol: 0.13 },
      };
      const p = presets[type] || presets.click;
      osc.type = p.wave;
      osc.frequency.setValueAtTime(p.f, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, p.f2), now + p.dur);
      gain.gain.setValueAtTime(p.vol, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + p.dur);
      osc.connect(gain);
      osc.start(now);
      osc.stop(now + p.dur + 0.02);
    },

    /* 저음 드론 앰비언스 (지속) */
    startDrone() {
      const ctx = this._ensure();
      if (!ctx || this.muted || this.droneNodes) return;
      const master = ctx.createGain();
      master.gain.value = 0.05;
      master.connect(ctx.destination);

      const o1 = ctx.createOscillator(); o1.type = "sine"; o1.frequency.value = 55;
      const o2 = ctx.createOscillator(); o2.type = "sine"; o2.frequency.value = 58.7; // 비트 효과
      // 느린 LFO로 음량을 흔들어 불안한 느낌
      const lfo = ctx.createOscillator(); lfo.frequency.value = 0.12;
      const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.03;
      lfo.connect(lfoGain); lfoGain.connect(master.gain);

      o1.connect(master); o2.connect(master);
      o1.start(); o2.start(); lfo.start();
      this.droneNodes = { o1, o2, lfo, master };
    },

    stopDrone() {
      if (!this.droneNodes) return;
      const { o1, o2, lfo, master } = this.droneNodes;
      try {
        master.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + 0.4);
        o1.stop(this.ctx.currentTime + 0.5);
        o2.stop(this.ctx.currentTime + 0.5);
        lfo.stop(this.ctx.currentTime + 0.5);
      } catch (e) { /* 이미 정지 */ }
      this.droneNodes = null;
    },
  };

  window.GameAudio = Audio;
})();
