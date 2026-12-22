// audio.js — every sound is synthesised: engine hum, drift squeal,
// lunchbox chime, chili whoosh, jam splat and the finish fanfare.
(function () {
  'use strict';
  var PP = window.PP = window.PP || {};
  var ctx = null, engineOsc = null, engineGain = null, muted = false;

  function ensure() {
    if (ctx || muted) return ctx;
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      engineOsc = ctx.createOscillator();
      engineGain = ctx.createGain();
      engineOsc.type = 'sawtooth';
      engineOsc.frequency.value = 55;
      engineGain.gain.value = 0;
      var filter = ctx.createBiquadFilter();
      filter.type = 'lowpass'; filter.frequency.value = 620;
      engineOsc.connect(filter); filter.connect(engineGain);
      engineGain.connect(ctx.destination);
      engineOsc.start();
    } catch (e) { ctx = null; }
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo, delay) {
    if (!ensure()) return;
    var t = ctx.currentTime + (delay || 0);
    var osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    gain.gain.setValueAtTime(vol || 0.12, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain); gain.connect(ctx.destination);
    osc.start(t); osc.stop(t + dur + 0.02);
  }

  function noise(dur, vol, freq) {
    if (!ensure()) return;
    var n = Math.floor(ctx.sampleRate * dur);
    var buffer = ctx.createBuffer(1, n, ctx.sampleRate);
    var data = buffer.getChannelData(0);
    for (var i = 0; i < n; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / n);
    var src = ctx.createBufferSource(); src.buffer = buffer;
    var filter = ctx.createBiquadFilter();
    filter.type = 'bandpass'; filter.frequency.value = freq || 900;
    var gain = ctx.createGain(); gain.gain.value = vol || 0.1;
    src.connect(filter); filter.connect(gain); gain.connect(ctx.destination);
    src.start();
  }

  PP.audio = {
    unlock: function () { ensure(); if (ctx && ctx.state === 'suspended') ctx.resume(); },
    toggleMute: function () {
      muted = !muted;
      if (engineGain) engineGain.gain.value = 0;
      return muted;
    },
    engine: function (speed01, boosting) {
      if (!ctx || !engineOsc) return;
      engineOsc.frequency.value = 52 + speed01 * 165 + (boosting ? 38 : 0);
      engineGain.gain.value = muted ? 0 : 0.018 + speed01 * 0.03;
    },
    count: function (go) { tone(go ? 880 : 440, go ? 0.5 : 0.18, 'square', 0.09); },
    pickup: function () { tone(660, 0.12, 'sine', 0.12); tone(990, 0.18, 'sine', 0.12, null, 0.09); },
    boost: function () { noise(0.5, 0.16, 1400); tone(300, 0.45, 'sawtooth', 0.05, 900); },
    drift: function () { noise(0.22, 0.05, 2400); },
    splat: function () { noise(0.3, 0.18, 420); tone(180, 0.3, 'sine', 0.14, 60); },
    shield: function () { tone(520, 0.25, 'sine', 0.1, 780); },
    bump: function () { tone(120, 0.12, 'square', 0.08, 70); },
    lap: function () { tone(784, 0.14, 'triangle', 0.12); tone(1046, 0.22, 'triangle', 0.12, null, 0.12); },
    fanfare: function () {
      [523, 659, 784, 1046, 784, 1046].forEach(function (f, i) {
        tone(f, 0.34, 'triangle', 0.13, null, i * 0.16);
      });
    }
  };
})();
