// 程序化音频系统（Web Audio API），无外部音频文件
// 含 8-bit 循环背景音乐 + 各类音效
const AudioSys = {
  ctx: null,
  enabled: false,
  musicOn: true,          // 音乐开关（用户偏好）
  musicGain: null,        // 音乐总线增益（控制音量）
  bgmTimer: null,         // 音乐调度定时器
  _stepDur: 0,
  _bgmStep: 0,
  _bgmNext: 0,

  // —— 8-bit 主旋律（A 小调，16 分音符 * 32 步 = 2 小节）——
  _melody: [
    440, 0, 523.25, 0, 659.25, 0, 783.99, 0,
    698.46, 659.25, 587.33, 523.25, 440, 0, 493.88, 523.25,
    440, 0, 523.25, 0, 659.25, 0, 783.99, 880,
    783.99, 659.25, 587.33, 523.25, 440, 0, 0, 0,
  ],
  // —— 低音线 ——
  _bass: [
    110, 0, 0, 0, 110, 0, 0, 0, 130.81, 0, 0, 0, 130.81, 0, 0, 0,
    98, 0, 0, 0, 98, 0, 0, 0, 123.47, 0, 0, 0, 123.47, 0, 123.47, 0,
  ],

  init() {
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.enabled = true;
    } catch (e) {
      this.enabled = false;
    }
    this._bindBgmBtn();
  },

  // 绑定音乐开关按钮
  _bindBgmBtn() {
    const btn = document.getElementById('bgmBtn');
    if (!btn) return;
    btn.addEventListener('click', () => {
      this.resume();
      this.toggleBgm();
      btn.classList.toggle('muted', !this.musicOn);
    });
  },

  // 用户首次交互时恢复上下文（浏览器自动播放策略要求）
  resume() {
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  },

  // —— SFX 用：一次性振荡器 ——
  _osc(type, freq, dur, gain = 0.12, slideTo = null) {
    if (!this.enabled) return;
    const c = this.ctx;
    const t = c.currentTime;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(c.destination);
    osc.start(t);
    osc.stop(t + dur);
  },

  _noise(dur, gain = 0.18, lowpass = 800) {
    if (!this.enabled) return;
    const c = this.ctx;
    const t = c.currentTime;
    const buf = c.createBuffer(1, c.sampleRate * dur, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource();
    src.buffer = buf;
    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const g = c.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter).connect(g).connect(c.destination);
    src.start(t);
  },

  play(name) {
    if (!this.enabled) return;
    switch (name) {
      case 'shoot': this._osc('square', 800, 0.08, 0.06, 200); break;
      case 'explode': this._noise(0.4, 0.25, 500); this._osc('sine', 120, 0.3, 0.12, 40); break;
      case 'bigExplode': this._noise(0.8, 0.35, 400); this._osc('sine', 90, 0.6, 0.2, 30); break;
      case 'pickup': this._osc('triangle', 500, 0.1, 0.12); this._osc('triangle', 750, 0.12, 0.12); break;
      case 'hit': this._noise(0.08, 0.1, 2000); break;
      case 'laser': this._osc('sawtooth', 1400, 0.25, 0.08, 200); break;
      case 'alarm': this._osc('square', 440, 0.18, 0.12); this._osc('square', 330, 0.18, 0.12); break;
      case 'upgrade': this._osc('triangle', 600, 0.12, 0.12); this._osc('triangle', 900, 0.16, 0.12); break;
      case 'shield': this._osc('sine', 300, 0.2, 0.14, 600); break;
      case 'damage': this._noise(0.25, 0.2, 700); this._osc('sawtooth', 200, 0.25, 0.1, 60); break;
    }
  },

  // —— BGM 用：调度到指定时间的振荡器（连接到音乐总线）——
  _tone(type, freq, t, dur, gain, slideTo = null) {
    if (!this.enabled || !this.ctx) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    osc.connect(g).connect(this.musicGain);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  },

  // 短促噪声（鼓点/踩镲）
  _noiseAt(t, dur, gain, highpass = 4000) {
    if (!this.enabled || !this.ctx) return;
    const buf = this.ctx.createBuffer(1, Math.max(1, this.ctx.sampleRate * dur), this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const f = this.ctx.createBiquadFilter();
    f.type = 'highpass';
    f.frequency.value = highpass;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    src.connect(f).connect(g).connect(this.musicGain);
    src.start(t);
  },

  // 调度一个 16 分音符步（主旋律 + 低音 + 鼓点）
  _scheduleStep(s, t) {
    const dur = this._stepDur;
    const lead = this._melody[s];
    if (lead) this._tone('square', lead, t, dur * 0.9, 0.05);
    const bass = this._bass[s];
    if (bass) this._tone('triangle', bass, t, dur * 1.8, 0.11);
    if (s % 8 === 0) this._tone('sine', 150, t, 0.12, 0.15, 40);     // 底鼓
    else if (s % 8 === 4) this._noiseAt(t, 0.04, 0.03, 5000);       // 踩镲
  },

  // 8-bit 风格 BGM，循环播放
  startBgm() {
    if (!this.musicOn) return;                 // 用户已静音
    if (!this.enabled || !this.ctx || this.bgmTimer) return;
    this.resume();

    if (!this.musicGain) {
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.4;         // 适中音量
      this.musicGain.connect(this.ctx.destination);
    }

    this._stepDur = 60 / 150 / 4;              // 150 BPM，16 分音符
    this._bgmStep = 0;
    this._bgmNext = this.ctx.currentTime + 0.06;

    this.bgmTimer = setInterval(() => {
      if (!this.enabled || this.ctx.state !== 'running') return;
      const ahead = this.ctx.currentTime + 0.18;
      while (this._bgmNext < ahead) {
        this._scheduleStep(this._bgmStep, this._bgmNext);
        this._bgmNext += this._stepDur;
        this._bgmStep = (this._bgmStep + 1) % this._melody.length;
      }
    }, 40);
  },

  stopBgm() {
    if (this.bgmTimer) { clearInterval(this.bgmTimer); this.bgmTimer = null; }
  },

  // 开关音乐（按钮调用）
  toggleBgm() {
    if (!this.enabled) return;
    this.musicOn = !this.musicOn;
    if (this.musicOn) this.startBgm();
    else this.stopBgm();
  },
};