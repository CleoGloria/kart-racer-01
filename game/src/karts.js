// karts.js — the eight picnic-basket racers: arcade drift physics,
// rival drivers who chase the racing line, laps, places and finishes.
(function () {
  'use strict';
  var PP = window.PP = window.PP || {};

  var RACERS = [
    { name: 'YOU',    colour: '#e63b2e', hat: '#ffd23f', skill: 1.00 },
    { name: 'MIMI',   colour: '#39b6e8', hat: '#ffffff', skill: 0.985 },
    { name: 'BRUNO',  colour: '#2e9e4f', hat: '#ffe9a8', skill: 0.975 },
    { name: 'PIPPA',  colour: '#f278c8', hat: '#7a2ea0', skill: 0.99 },
    { name: 'OTTO',   colour: '#f2a007', hat: '#274156', skill: 0.965 },
    { name: 'LUNA',   colour: '#7a5fd0', hat: '#ffd23f', skill: 0.98 },
    { name: 'FELIX',  colour: '#20b2a6', hat: '#e63b2e', skill: 0.955 },
    { name: 'GRETA',  colour: '#8a5a33', hat: '#2e9e4f', skill: 0.97 }
  ];
  var LAPS = 4;

  function makeKart(def, slot) {
    var samples = PP.samples, m = samples.length;
    var row = (slot / 2) | 0, side = slot % 2 === 0 ? -46 : 46;
    var back = 8 + row * 9;
    var s = samples[((m - back) % m + m) % m];
    var nx = Math.cos(s.angle + Math.PI / 2), ny = Math.sin(s.angle + Math.PI / 2);
    return {
      name: def.name, colour: def.colour, hat: def.hat, skill: def.skill,
      isPlayer: slot === 0, slot: slot,
      x: s.x + nx * side, y: s.y + ny * side, angle: s.angle,
      vx: 0, vy: 0, sampleIdx: (m - back) % m, progress: -back,
      lap: 1, place: slot + 1, item: null, chilisLeft: 0,
      boostTime: 0, spinTime: 0, airTime: 0, shield: false, flash: 0,
      driftCharge: 0, drifting: false, finished: false, finishTime: 0,
      bestLap: 0, lapStart: 0, lane: (slot % 3 - 1) * 34,
      itemTimer: 0, wobble: slot * 1.7, surface: 'road', speed: 0
    };
  }

  function angleDiff(a, b) {
    var d = a - b;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return d;
  }

  // Arcade handling: velocity splits into forward and sideways parts;
  // grip kills the sideways part, drifting loosens it on purpose and
  // banks charge that pays out as boost when you let go.
  function driveKart(kart, input, dt, race) {
    var surface = PP.surfaceAt(kart.x, kart.y, kart.sampleIdx);
    kart.surface = surface;
    var fx = Math.cos(kart.angle), fy = Math.sin(kart.angle);
    var fwd = kart.vx * fx + kart.vy * fy;
    var lat = -kart.vx * fy + kart.vy * fx;
    kart.speed = fwd;

    if (kart.spinTime > 0) {
      kart.spinTime -= dt;
      kart.angle += dt * 9;
      fwd *= Math.max(0, 1 - dt * 2.6);
      lat *= Math.max(0, 1 - dt * 3);
    } else {
      var boosting = kart.boostTime > 0;
      var top = surface === 'grass' ? 215 : surface === 'sand' ? 255 : 445;
      if (boosting || kart.airTime > 0) top = 640;
      top *= kart.isPlayer ? 1 : kart.skill * race.rubberBand(kart);

      var steerPower = 2.55 * Math.min(1, Math.abs(fwd) / 190 + 0.12);
      var wantDrift = input.drift && Math.abs(input.steer) > 0.2 && fwd > 235;
      if (wantDrift && !kart.drifting) { kart.drifting = true; kart.driftCharge = 0; }
      if (kart.drifting) {
        if (input.drift && fwd > 170) {
          kart.angle += input.steer * steerPower * 1.45 * dt;
          kart.driftCharge = Math.min(1.6, kart.driftCharge + dt);
        } else {
          kart.drifting = false;
          if (kart.driftCharge > 0.45) {
            kart.boostTime = Math.max(kart.boostTime, kart.driftCharge * 0.85);
            race.event('driftboost', kart);
          }
          kart.driftCharge = 0;
        }
      } else {
        kart.angle += input.steer * steerPower * dt * (fwd < 0 ? -1 : 1);
      }

      if (input.throttle || boosting) {
        var accel = boosting ? 560 : 355;
        if (fwd < top) fwd += accel * dt * (1 - Math.max(0, fwd) / (top * 1.55));
      }
      if (input.brake) fwd -= (fwd > 12 ? 520 : 190) * dt;
      if (!input.throttle && !boosting) fwd -= fwd * 0.55 * dt;
      if (fwd > top) fwd -= (fwd - top) * 1.9 * dt;
      fwd = Math.max(-130, fwd);
      var grip = kart.drifting ? 2.1 : surface === 'grass' ? 5.2 : 8.5;
      lat *= Math.exp(-grip * dt);
    }

    kart.boostTime = Math.max(0, kart.boostTime - dt);
    kart.airTime = Math.max(0, kart.airTime - dt);
    kart.flash = Math.max(0, kart.flash - dt);
    fx = Math.cos(kart.angle); fy = Math.sin(kart.angle);
    kart.vx = fx * fwd - fy * lat;
    kart.vy = fy * fwd + fx * lat;
    kart.x += kart.vx * dt;
    kart.y += kart.vy * dt;
    kart.x = Math.max(30, Math.min(3460, kart.x));
    kart.y = Math.max(30, Math.min(2380, kart.y));

    // Unwrapped progress around the lap drives places and lap count.
    var near = PP.nearestSample(kart.x, kart.y, kart.sampleIdx);
    var m = PP.samples.length;
    var delta = near.index - kart.sampleIdx;
    if (delta > m / 2) delta -= m;
    if (delta < -m / 2) delta += m;
    if (Math.abs(delta) < 46) kart.progress += delta;
    kart.sampleIdx = near.index;
    var lapNow = Math.floor(kart.progress / m) + 1;
    if (lapNow > kart.lap && !kart.finished) {
      var lapTime = race.time - kart.lapStart;
      if (kart.lap >= 1 && lapTime > 8 && (!kart.bestLap || lapTime < kart.bestLap)) {
        kart.bestLap = lapTime;
      }
      kart.lapStart = race.time;
      kart.lap = lapNow;
      race.event('lap', kart);
      if (kart.lap > LAPS) {
        kart.finished = true;
        kart.finishTime = race.time;
        race.event('finish', kart);
      }
    }
  }

  // Rival drivers: aim at a point up the road in their own lane,
  // brake for the sharp stuff, drift the hairpins, spend items,
  // and dive down the Melon Cut when they are already boosting.
  function aiInput(kart, race, dt) {
    var samples = PP.samples, m = samples.length;
    var look = 14 + Math.abs(kart.speed) * 0.055;
    var targetIdx = (kart.sampleIdx + Math.round(look)) % m;
    var s = samples[targetIdx];
    var lane = kart.lane + Math.sin(race.time * 0.35 + kart.wobble) * 26;
    var tx = s.x + Math.cos(s.angle + Math.PI / 2) * lane;
    var ty = s.y + Math.sin(s.angle + Math.PI / 2) * lane;

    var onCut = kart.sampleIdx > 148 && kart.sampleIdx < 196 &&
      (kart.boostTime > 0.4 || kart.item === 'chili' || kart.item === 'kite');
    if (onCut) {
      var cut = PP.CUT;
      var wp = kart.x > 1400 ? cut[1] : cut[2];
      tx = wp[0]; ty = wp[1];
      if (kart.item && kart.boostTime <= 0) race.useItemFor(kart);
    }

    var want = Math.atan2(ty - kart.y, tx - kart.x);
    var diff = angleDiff(want, kart.angle);
    var curveAhead = 0;
    for (var i = 6; i < 34; i += 6) {
      curveAhead = Math.max(curveAhead, samples[(kart.sampleIdx + i) % m].curve);
    }
    var sharp = curveAhead > 0.85;
    var input = {
      steer: Math.max(-1, Math.min(1, diff * 2.4)),
      throttle: !(sharp && kart.speed > 330 && Math.abs(diff) > 0.5),
      brake: sharp && kart.speed > 395 && Math.abs(diff) > 0.75,
      drift: sharp && kart.speed > 300 && Math.abs(diff) > 0.42
    };

    kart.itemTimer -= dt;
    if (kart.item && kart.itemTimer <= 0) {
      var ahead = race.karts.some(function (o) {
        return o !== kart && o.progress > kart.progress &&
          o.progress - kart.progress < 26;
      });
      var behind = race.karts.some(function (o) {
        return o !== kart && kart.progress - o.progress > 0 &&
          kart.progress - o.progress < 18;
      });
      var id = kart.item;
      if (id === 'bubble' || id === 'chili' || id === 'chili3' || id === 'kite' ||
          (id === 'melon' && ahead) || (id === 'jam' && behind)) {
        race.useItemFor(kart);
        kart.itemTimer = 1.6;
      } else {
        kart.itemTimer = 0.7;
      }
    }
    return input;
  }

  function rankKarts(race) {
    var order = race.karts.slice().sort(function (a, b) {
      if (a.finished && b.finished) return a.finishTime - b.finishTime;
      if (a.finished) return -1;
      if (b.finished) return 1;
      return b.progress - a.progress;
    });
    order.forEach(function (kart, i) { kart.place = i + 1; });
    race.order = order;
    return order;
  }

  PP.RACERS = RACERS;
  PP.LAPS = LAPS;
  PP.makeKart = makeKart;
  PP.driveKart = driveKart;
  PP.aiInput = aiInput;
  PP.rankKarts = rankKarts;
  PP.angleDiff = angleDiff;
})();
