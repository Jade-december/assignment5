(function () {
  'use strict';

  // 场景 → 环境音层。三条合成音：风过檐角 / 水声 / 远处铃。
  const SCENE_SOUND = {
    entry: 'wind',
    corridor: 'wind',
    lantern: 'bell',
    pond: 'water',
    gallery: 'wind'
  };
  const LAYER_NAMES = ['wind', 'water', 'bell'];
  const FADE = 0.4; // 淡入 / 切换淡出时长（秒）

  let ctx = null;
  let master = null;
  let whiteBuffer = null;
  let enabled = false;
  let sceneKey = null;
  const layers = {};

  function makeNoiseBuffer(seconds) {
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
    return buf;
  }

  function ramp(param, to, dur) {
    const t = ctx.currentTime;
    param.cancelScheduledValues(t);
    param.setValueAtTime(param.value, t);
    param.linearRampToValueAtTime(to, t + dur);
  }

  // 风过檐角：低通白噪做风身，低通 + 高带通两条分支，双 LFO 调制起伏与截止频率。
  function buildWind(dest) {
    const src = ctx.createBufferSource();
    src.buffer = whiteBuffer;
    src.loop = true;

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 420;
    lp.Q.value = 0.5;
    const gLow = ctx.createGain();
    gLow.gain.value = 0.45;
    src.connect(lp);
    lp.connect(gLow);
    gLow.connect(dest);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1250;
    bp.Q.value = 1.6;
    const gHigh = ctx.createGain();
    gHigh.gain.value = 0.1;
    src.connect(bp);
    bp.connect(gHigh);
    gHigh.connect(dest);

    const lfoA = ctx.createOscillator();
    lfoA.frequency.value = 0.07;
    const lfoAG = ctx.createGain();
    lfoAG.gain.value = 200;
    lfoA.connect(lfoAG);
    lfoAG.connect(lp.frequency);

    const lfoB = ctx.createOscillator();
    lfoB.frequency.value = 0.13;
    const lfoBG = ctx.createGain();
    lfoBG.gain.value = 0.2;
    lfoB.connect(lfoBG);
    lfoBG.connect(gLow.gain);

    src.start();
    lfoA.start();
    lfoB.start();
  }

  // 水声：带通白噪做水底流动，随机短促"气泡"正弦点缀。
  function buildWater(dest) {
    const src = ctx.createBufferSource();
    src.buffer = whiteBuffer;
    src.loop = true;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 760;
    bp.Q.value = 0.7;
    const g = ctx.createGain();
    g.gain.value = 0.34;
    src.connect(bp);
    bp.connect(g);
    g.connect(dest);

    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.26;
    const lg = ctx.createGain();
    lg.gain.value = 0.1;
    lfo.connect(lg);
    lg.connect(g.gain);

    src.start();
    lfo.start();

    function bubble() {
      if (!ctx) return;
      const t = ctx.currentTime;
      const o = ctx.createOscillator();
      o.type = 'sine';
      const f = 380 + Math.random() * 520;
      o.frequency.setValueAtTime(f, t);
      o.frequency.exponentialRampToValueAtTime(f * 1.8, t + 0.09);
      const bg = ctx.createGain();
      bg.gain.setValueAtTime(0.0001, t);
      bg.gain.exponentialRampToValueAtTime(0.1, t + 0.012);
      bg.gain.exponentialRampToValueAtTime(0.0001, t + 0.13);
      o.connect(bg);
      bg.connect(dest);
      o.start(t);
      o.stop(t + 0.15);
      layers._waterTimer = window.setTimeout(bubble, 320 + Math.random() * 880);
    }
    layers._waterTimer = window.setTimeout(bubble, 600);
  }

  // 远处铃：每隔数秒一次的多泛音衰减敲击，音量轻、距离感远。
  function buildBell(dest) {
    function chime() {
      if (!ctx) return;
      const t = ctx.currentTime;
      const base = 860 + Math.random() * 240;
      const partials = [1, 2.01, 2.98, 4.16];
      const amps = [0.14, 0.07, 0.04, 0.025];
      partials.forEach((p, i) => {
        const o = ctx.createOscillator();
        o.type = 'sine';
        o.frequency.value = base * p;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(amps[i], t + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 2.4 - i * 0.3);
        o.connect(g);
        g.connect(dest);
        o.start(t);
        o.stop(t + 2.7);
      });
      layers._bellTimer = window.setTimeout(chime, 5200 + Math.random() * 5200);
    }
    layers._bellTimer = window.setTimeout(chime, 1600);
  }

  function ensureContext() {
    if (ctx) return true;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;
    try {
      ctx = new AudioCtx();
    } catch (_) {
      ctx = null;
      return false;
    }
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
    whiteBuffer = makeNoiseBuffer(2);

    LAYER_NAMES.forEach((name) => {
      const g = ctx.createGain();
      g.gain.value = 0;
      g.connect(master);
      layers[name] = { gain: g };
    });
    buildWind(layers.wind.gain);
    buildWater(layers.water.gain);
    buildBell(layers.bell.gain);
    return true;
  }

  function applyScene(dur) {
    if (!ctx) return;
    const target = SCENE_SOUND[sceneKey] || 'wind';
    LAYER_NAMES.forEach((name) => {
      ramp(layers[name].gain.gain, enabled && name === target ? 1 : 0, dur);
    });
  }

  function setEnabled(on) {
    enabled = !!on;
    if (enabled) {
      if (!ensureContext()) {
        enabled = false;
        return false;
      }
      if (ctx.state === 'suspended') ctx.resume();
      ramp(master.gain, 0.5, FADE);
      applyScene(FADE);
    } else if (ctx) {
      ramp(master.gain, 0, FADE);
    }
    return enabled;
  }

  function toggle() {
    return setEnabled(!enabled);
  }

  function setScene(key) {
    if (key === sceneKey) return;
    sceneKey = key;
    if (enabled && ctx) applyScene(FADE); // 切场景：旧层淡出、新层淡入
  }

  window.GardenAudio = {
    toggle: toggle,
    setEnabled: setEnabled,
    setScene: setScene,
    isEnabled: function () { return enabled; }
  };
})();
