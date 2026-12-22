// main.js — race state, input, camera, hazards, particles and the
// screenshot staging used to photograph the game at its best.
(function () {
  'use strict';
  var PP = window.PP;
  var canvas = document.getElementById('game');
  var ctx = canvas.getContext('2d');
  var W = canvas.width, H = canvas.height;
  var keys = {};
  var params = new URLSearchParams(location.search);

  function fitCanvas() {
    var scale = Math.min(window.innerWidth / W, window.innerHeight / H);
    canvas.style.width = Math.floor(W * scale) + 'px';
    canvas.style.height = Math.floor(H * scale) + 'px';
  }
  window.addEventListener('resize', fitCanvas);
  fitCanvas();

  var race = null;

  function newRace() {
    var karts = PP.RACERS.map(function (def, slot) { return PP.makeKart(def, slot); });
    race = {
      karts: karts, player: karts[0], order: karts.slice(),
      state: 'menu', time: 0, countdown: 0, finishTimer: 0,
      hazards: [], particles: [], banner: '', bannerTime: 0,
      bannerColour: '#ffd23f', toast: '', toastTime: 0,
      paused: false, help: false, camera: { x: 820, y: 1580, zoom: 0.58 },
      shake: 0, startedAt: 0
    };
    PP.itemBoxes.forEach(function (box) { box.taken = 0; });
    PP.rankKarts(race);
    race.event = onEvent;
    race.rubberBand = rubberBand;
    race.useItemFor = useItemFor;
    return race;
  }

  function rubberBand(kart) {
    var gap = race.player.progress - kart.progress;
    return Math.max(0.93, Math.min(1.07, 1 + gap * 0.00045));
  }

  function banner(textValue, colour) {
    race.banner = textValue;
    race.bannerColour = colour || '#ffd23f';
    race.bannerTime = 2.0;
  }
  function toast(textValue) {
    race.toast = textValue;
    race.toastTime = 2.6;
  }

  function burst(x, y, colour, count, speed, life, radius) {
    for (var i = 0; i < count; i++) {
      var a = Math.random() * Math.PI * 2;
      var v = (0.3 + Math.random() * 0.7) * speed;
      race.particles.push({
        x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30,
        life: life * (0.6 + Math.random() * 0.7), maxLife: life,
        r: radius * (0.6 + Math.random() * 0.8), colour: colour
      });
    }
  }

  function onEvent(type, kart) {
    if (type === 'driftboost') {
      if (kart.isPlayer) { PP.audio.boost(); toast('💨 Drift boost!'); }
      burst(kart.x, kart.y, '#ffd23f', 10, 130, 0.5, 6);
    } else if (type === 'lap') {
      if (kart.isPlayer && race.state === 'racing') {
        if (kart.lap === PP.LAPS) { banner('FINAL LAP!', '#ff7d2e'); PP.audio.lap(); }
        else if (kart.lap > 1) { banner('LAP ' + kart.lap, '#ffffff'); PP.audio.lap(); }
        toast('Lap ' + Math.min(kart.lap, PP.LAPS) + ' — best ' +
          PP.formatTime(kart.bestLap || null));
      }
    } else if (type === 'finish') {
      burst(kart.x, kart.y, kart.colour, 26, 240, 1.1, 7);
      burst(kart.x, kart.y, '#ffd23f', 18, 200, 1.2, 6);
      if (kart.isPlayer) {
        banner(kart.place === 1 ? '🏆 YOU WIN!' : '🏁 FINISH ' +
          PP.placeWord(kart.place).toUpperCase(), '#ffd23f');
        PP.audio.fanfare();
        race.finishTimer = 3.2;
        try {
          var best = Number(localStorage.getItem('picnic-panic-best') || 0);
          if (!best || kart.finishTime < best) {
            localStorage.setItem('picnic-panic-best', String(kart.finishTime));
          }
        } catch (e) { /* private mode: no best time, no problem */ }
      }
    }
  }

  function useItemFor(kart) {
    var used = PP.useItem(kart, race, {
      dropJam: function (x, y, owner) {
        race.hazards.push({ kind: 'jam', x: x, y: y, owner: owner, age: 0, life: 16 });
      },
      launchMelon: function (owner) {
        race.hazards.push({
          kind: 'melon', x: owner.x, y: owner.y, owner: owner, age: 0, life: 7,
          sampleFloat: owner.sampleIdx + 4, lane: 0, spin: 0
        });
      }
    });
    if (!used) return;
    if (kart.isPlayer) {
      if (used === 'boost' || used === 'kite') PP.audio.boost();
      else if (used === 'shield') PP.audio.shield();
      else if (used === 'jam') PP.audio.splat();
      toast(used === 'kite' ? '🪁 Kite lift — up and away!' :
        used === 'boost' ? '🌶 Chili boost!' :
        used === 'shield' ? '🫧 Bubble shield up!' :
        used === 'jam' ? '🍓 Jam slick dropped!' : '🍉 Melon away!');
    }
    if (used === 'boost' || used === 'kite') {
      burst(kart.x, kart.y, '#ff7d2e', 14, 170, 0.6, 7);
    }
  }

  function playerInput() {
    var steer = 0;
    if (keys.ArrowLeft || keys.KeyA) steer -= 1;
    if (keys.ArrowRight || keys.KeyD) steer += 1;
    return {
      steer: steer,
      throttle: !!(keys.ArrowUp || keys.KeyW),
      brake: !!(keys.ArrowDown || keys.KeyS),
      drift: !!(keys.ShiftLeft || keys.ShiftRight)
    };
  }

  function updateHazards(dt) {
    race.hazards = race.hazards.filter(function (hz) {
      hz.age += dt;
      if (hz.age > hz.life) return false;
      if (hz.kind === 'melon') {
        hz.sampleFloat += dt * 34;
        hz.spin += dt * 9;
        var s = PP.samples[Math.floor(hz.sampleFloat) % PP.samples.length];
        hz.x = s.x; hz.y = s.y;
      }
      for (var i = 0; i < race.karts.length; i++) {
        var kart = race.karts[i];
        if (kart.finished) continue;
        if (hz.kind === 'jam' && kart === hz.owner && hz.age < 2.2) continue;
        if (hz.kind === 'melon' && kart === hz.owner && hz.age < 1.2) continue;
        var reach = hz.kind === 'jam' ? 44 : 50;
        if (Math.hypot(kart.x - hz.x, kart.y - hz.y) < reach) {
          var result = PP.hitKart(kart, hz.owner.name);
          if (result === 'spun' || result === 'shielded') {
            burst(hz.x, hz.y, hz.kind === 'jam' ? '#d6336c' : '#ff7d9c', 22, 220, 0.8, 8);
            if (kart.isPlayer) {
              PP.audio.splat();
              race.shake = result === 'spun' ? 0.45 : 0.18;
              toast(result === 'spun'
                ? (hz.kind === 'jam' ? '🍓 Jam! You spun out!' : '🍉 Melon burst! You spun!')
                : '🫧 Your bubble ate the hit!');
            } else if (hz.owner.isPlayer && result === 'spun') {
              toast('💥 ' + kart.name + ' spun on your ' +
                (hz.kind === 'jam' ? 'jam!' : 'melon!'));
              PP.audio.splat();
            }
            return false;
          }
          if (result === 'airborne') return hz.kind === 'jam';
        }
      }
      return true;
    });
  }

  function updatePickups(dt) {
    PP.itemBoxes.forEach(function (box) {
      if (box.taken > 0) { box.taken -= dt; return; }
      for (var i = 0; i < race.karts.length; i++) {
        var kart = race.karts[i];
        if (kart.item || kart.finished) continue;
        if (Math.hypot(kart.x - box.x, kart.y - box.y) < 46) {
          kart.item = PP.rollItem(kart.place);
          if (kart.item === 'chili3') kart.chilisLeft = 3;
          kart.itemTimer = 0.8 + Math.random() * 1.6;
          box.taken = 6;
          burst(box.x, box.y, '#ffd23f', 12, 150, 0.6, 6);
          if (kart.isPlayer) {
            PP.audio.pickup();
            var item = PP.ITEMS[kart.item];
            toast(item.icon + ' ' + item.name + ' — ' + item.blurb);
          }
          break;
        }
      }
    });
  }

  function updateCollisions() {
    for (var i = 0; i < race.karts.length; i++) {
      for (var j = i + 1; j < race.karts.length; j++) {
        var a = race.karts[i], b = race.karts[j];
        var dx = b.x - a.x, dy = b.y - a.y;
        var dist = Math.hypot(dx, dy);
        if (dist > 0.01 && dist < 60 && a.airTime <= 0 && b.airTime <= 0) {
          var push = (60 - dist) / 2;
          var nx = dx / dist, ny = dy / dist;
          a.x -= nx * push; a.y -= ny * push;
          b.x += nx * push; b.y += ny * push;
          var rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
          if (rel < 0) {
            a.vx += nx * rel * 0.55; a.vy += ny * rel * 0.55;
            b.vx -= nx * rel * 0.55; b.vy -= ny * rel * 0.55;
            if ((a.isPlayer || b.isPlayer) && rel < -70) {
              PP.audio.bump();
              race.shake = Math.max(race.shake, 0.22);
            }
          }
        }
      }
    }
  }

  function spawnTrailParticles(dt) {
    race.karts.forEach(function (kart) {
      if (kart.drifting && Math.random() < dt * 42) {
        race.particles.push({
          x: kart.x - Math.cos(kart.angle) * 30, y: kart.y - Math.sin(kart.angle) * 30,
          vx: -kart.vx * 0.18, vy: -kart.vy * 0.18 - 24,
          life: 0.65, maxLife: 0.65, r: 9 + kart.driftCharge * 7,
          colour: kart.driftCharge > 0.9 ? '#ffb35c' : '#ffffff'
        });
      }
      if (kart.boostTime > 0 && Math.random() < dt * 55) {
        race.particles.push({
          x: kart.x - Math.cos(kart.angle) * 46, y: kart.y - Math.sin(kart.angle) * 46,
          vx: -kart.vx * 0.3, vy: -kart.vy * 0.3,
          life: 0.4, maxLife: 0.4, r: 8, colour: '#ff7d2e'
        });
      }
      if (kart.surface === 'grass' && Math.abs(kart.speed) > 160 && Math.random() < dt * 26) {
        race.particles.push({
          x: kart.x, y: kart.y + 16, vx: -kart.vx * 0.2, vy: -40,
          life: 0.55, maxLife: 0.55, r: 6, colour: '#5da83e'
        });
      }
    });
    race.particles = race.particles.filter(function (p) {
      p.life -= dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.vy -= 55 * dt;
      return p.life > 0;
    });
  }

  function update(dt) {
    race.bannerTime = Math.max(0, race.bannerTime - dt);
    race.toastTime = Math.max(0, race.toastTime - dt);
    race.shake = Math.max(0, race.shake - dt);
    if (race.paused || race.help) return;

    if (race.state === 'menu' || race.state === 'results') {
      race.time += dt;
      spawnTrailParticles(dt);
      return;
    }
    if (race.state === 'countdown') {
      var before = Math.ceil(race.countdown);
      race.countdown -= dt;
      var after = Math.ceil(race.countdown);
      if (after !== before && after >= 1) PP.audio.count(false);
      if (race.countdown <= 0) {
        race.state = 'racing';
        race.time = 0;
        race.karts.forEach(function (kart) { kart.lapStart = 0; });
        banner('GO!', '#7be382');
        PP.audio.count(true);
      }
      return;
    }

    race.time += dt;
    var input = playerInput();
    race.karts.forEach(function (kart) {
      if (kart.finished) {
        PP.driveKart(kart, { steer: 0, throttle: false, brake: true, drift: false }, dt, race);
        return;
      }
      var kartInput = kart.isPlayer ? input : PP.aiInput(kart, race, dt);
      PP.driveKart(kart, kartInput, dt, race);
      if (kart.surface === 'boost' && kart.boostTime < 0.45 && kart.spinTime <= 0) {
        kart.boostTime = 0.6;
        if (kart.isPlayer) { PP.audio.boost(); toast('⚡ Boost pad!'); }
      }
      if (kart.isPlayer && kart.drifting && Math.random() < dt * 7) PP.audio.drift();
    });
    updateCollisions();
    updateHazards(dt);
    updatePickups(dt);
    spawnTrailParticles(dt);
    PP.rankKarts(race);
    PP.audio.engine(Math.min(1, Math.abs(race.player.speed) / 620),
      race.player.boostTime > 0);

    if (race.player.finished) {
      race.finishTimer -= dt;
      if (race.finishTimer <= 0) race.state = 'results';
    }
  }

  function updateCamera(dt) {
    var cam = race.camera;
    var tx, ty, tz;
    if (race.state === 'menu') {
      tx = 820; ty = 1580; tz = 0.58;
    } else if (race.state === 'results') {
      tx = race.player.x; ty = race.player.y; tz = 0.72;
    } else {
      var p = race.player;
      tx = p.x + p.vx * 0.34;
      ty = p.y + p.vy * 0.34;
      tz = race.state === 'countdown' ? 0.78 : 0.94 - Math.min(0.1, Math.abs(p.speed) / 7000);
    }
    var ease = Math.min(1, dt * (race.state === 'menu' ? 2.2 : 4.6));
    cam.x += (tx - cam.x) * ease;
    cam.y += (ty - cam.y) * ease;
    cam.zoom += (tz - cam.zoom) * Math.min(1, dt * 3);
  }

  function draw() {
    var cam = race.camera;
    var shakeX = race.shake > 0 ? (Math.random() - 0.5) * race.shake * 26 : 0;
    var shakeY = race.shake > 0 ? (Math.random() - 0.5) * race.shake * 26 : 0;
    ctx.save();
    ctx.translate(W / 2 + shakeX, H / 2 + shakeY);
    ctx.scale(cam.zoom, cam.zoom);
    ctx.translate(-cam.x, -cam.y);
    var view = {
      x: cam.x - W / 2 / cam.zoom - 60, y: cam.y - H / 2 / cam.zoom - 60,
      w: W / cam.zoom + 120, h: H / cam.zoom + 120
    };
    PP.drawWorld(ctx, race, view);
    ctx.restore();

    if (race.state === 'menu') {
      PP.drawTitle(ctx, race, W, H);
    } else if (race.state === 'results') {
      PP.drawResults(ctx, race, W, H);
    } else {
      PP.drawHUD(ctx, race, W, H);
      if (race.state === 'countdown') {
        var n = Math.max(1, Math.ceil(race.countdown));
        ctx.font = '900 190px "Trebuchet MS",sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.lineWidth = 24; ctx.strokeStyle = 'rgba(24,44,30,0.85)';
        ctx.strokeText(String(n), W / 2, H / 2 - 40);
        ctx.fillStyle = '#ffd23f';
        ctx.fillText(String(n), W / 2, H / 2 - 40);
        PP.hudText(ctx, 'Hold ↑ — release drift for boost, SPACE for items',
          W / 2, H - 168, 26, '#ffffff', 'center');
      }
    }
    if (race.help) PP.drawHelp(ctx, W, H);
    if (race.paused && !race.help) {
      ctx.fillStyle = 'rgba(18,40,26,0.55)';
      ctx.fillRect(0, 0, W, H);
      PP.hudText(ctx, '⏸ PAUSED — P to resume', W / 2, H / 2, 54, '#ffffff', 'center');
    }
  }

  function startRace() {
    var keepCamera = race.camera;
    newRace();
    race.camera = keepCamera;
    race.state = 'countdown';
    race.countdown = 3.4;
    PP.audio.unlock();
    PP.audio.count(false);
  }

  window.addEventListener('keydown', function (event) {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].indexOf(event.code) >= 0) {
      event.preventDefault();
    }
    if (event.repeat) { keys[event.code] = true; return; }
    keys[event.code] = true;
    PP.audio.unlock();
    if (event.code === 'Enter') {
      if (race.state === 'menu' || race.state === 'results') startRace();
    } else if (event.code === 'Space') {
      if (race.state === 'racing' && !race.player.finished) useItemFor(race.player);
    } else if (event.code === 'KeyM') {
      toast(PP.audio.toggleMute() ? '🔇 Sound off' : '🔊 Sound on');
    } else if (event.code === 'KeyH') {
      race.help = !race.help;
    } else if (event.code === 'KeyP' || event.code === 'Escape') {
      if (race.help) race.help = false;
      else race.paused = !race.paused;
    } else if (event.code === 'KeyR') {
      newRace();
    }
  });
  window.addEventListener('keyup', function (event) { keys[event.code] = false; });
  canvas.addEventListener('pointerdown', function () {
    PP.audio.unlock();
    if (race.state === 'menu' || race.state === 'results') startRace();
    else if (race.state === 'racing') useItemFor(race.player);
  });

  // ---- Screenshot staging: ?shot=cover|race|item|finish ----------
  function placeKart(kart, sampleIdx, lateral, lap, speed) {
    var m = PP.samples.length;
    var idx = ((sampleIdx % m) + m) % m;
    var s = PP.samples[idx];
    kart.x = s.x + Math.cos(s.angle + Math.PI / 2) * lateral;
    kart.y = s.y + Math.sin(s.angle + Math.PI / 2) * lateral;
    kart.angle = s.angle;
    kart.sampleIdx = idx;
    kart.progress = (lap - 1) * m + idx;
    kart.lap = lap;
    kart.vx = Math.cos(s.angle) * speed;
    kart.vy = Math.sin(s.angle) * speed;
    kart.speed = speed;
  }

  function stageShot(name) {
    newRace();
    race.time = 42.6;
    if (name === 'cover') {
      race.state = 'menu';
      race.time = 1.1;
      race.camera = { x: 780, y: 1500, zoom: 0.54 };
      race.karts[1].item = 'chili';
    } else if (name === 'race') {
      race.state = 'racing';
      // Mid-pack on lap 2, player drifting with a chili in hand.
      placeKart(race.karts[1], 104, -38, 2, 390);
      placeKart(race.karts[3], 100, 42, 2, 385);
      placeKart(race.player, 94, -6, 2, 405);
      placeKart(race.karts[2], 88, -52, 2, 375);
      placeKart(race.karts[5], 84, 48, 2, 370);
      placeKart(race.karts[4], 78, -20, 2, 360);
      placeKart(race.karts[6], 72, 30, 2, 350);
      placeKart(race.karts[7], 66, -44, 2, 345);
      race.player.item = 'chili';
      race.player.drifting = true;
      race.player.driftCharge = 1.05;
      race.player.angle += 0.38;
      race.karts[3].shield = true;
      banner('LAP 2', '#ffffff');
      race.bannerTime = 1.4;
      toast('🌶 CHILI BOOST — SPACE to fire it!');
      race.camera = { x: race.player.x + 90, y: race.player.y, zoom: 0.94 };
      for (var i = 0; i < 26; i++) {
        race.particles.push({
          x: race.player.x - 40 - Math.random() * 70,
          y: race.player.y + (Math.random() - 0.5) * 44,
          vx: -60, vy: -30, life: 0.6, maxLife: 0.6,
          r: 8 + Math.random() * 9, colour: i % 3 ? '#ffffff' : '#ffb35c'
        });
      }
    } else if (name === 'item') {
      race.state = 'racing';
      race.time = 78.4;
      // Final lap chaos: kite lift over a jam slick, melon rolling.
      placeKart(race.karts[3], 168, -30, 4, 400);
      placeKart(race.player, 160, 14, 4, 560);
      placeKart(race.karts[1], 154, -48, 4, 390);
      placeKart(race.karts[5], 148, 44, 4, 380);
      placeKart(race.karts[2], 142, -14, 4, 372);
      placeKart(race.karts[7], 136, 36, 4, 360);
      placeKart(race.karts[4], 130, -40, 4, 352);
      placeKart(race.karts[6], 124, 22, 4, 344);
      race.player.boostTime = 1.5;
      race.player.airTime = 0.95;
      race.player.item = 'chili3';
      race.player.chilisLeft = 2;
      race.karts[1].spinTime = 0.8;
      race.hazards.push({ kind: 'jam', x: race.player.x - 120, y: race.player.y + 58,
        owner: race.karts[3], age: 3, life: 16 });
      race.hazards.push({ kind: 'melon', x: race.karts[3].x + 70, y: race.karts[3].y - 30,
        owner: race.player, age: 2, life: 7, sampleFloat: 172, lane: 0, spin: 2 });
      banner('FINAL LAP!', '#ff7d2e');
      race.bannerTime = 1.5;
      toast('🪁 Kite lift over the jam — 2nd place!');
      race.camera = { x: race.player.x + 70, y: race.player.y - 30, zoom: 0.94 };
    } else if (name === 'finish') {
      race.state = 'results';
      race.time = 99.8;
      var times = [96.4, 98.1, 99.6, 101.2, 102.8, 104.5, 106.1, 108.3];
      var orderSlots = [0, 3, 1, 5, 2, 7, 4, 6];
      orderSlots.forEach(function (slot, i) {
        var kart = race.karts[slot];
        kart.finished = true;
        kart.finishTime = times[i];
        kart.lap = PP.LAPS + 1;
        kart.progress = PP.LAPS * PP.samples.length - i * 12;
        placeKart(kart, 18 - i * 5, (i % 2 ? 44 : -44), PP.LAPS, 0);
        kart.progress = PP.LAPS * PP.samples.length - i * 12;
        kart.finished = true;
        kart.finishTime = times[i];
      });
      race.player.bestLap = 22.4;
      race.camera = { x: 820, y: 1600, zoom: 0.66 };
      for (var c = 0; c < 70; c++) {
        race.particles.push({
          x: 480 + Math.random() * 640, y: 1460 + Math.random() * 300,
          vx: (Math.random() - 0.5) * 90, vy: -40 - Math.random() * 70,
          life: 1.4, maxLife: 1.4, r: 5 + Math.random() * 6,
          colour: ['#e63b2e', '#ffd23f', '#39b6e8', '#2e9e4f', '#f278c8'][c % 5]
        });
      }
    }
    PP.rankKarts(race);
    if (name === 'finish') {
      // Results order is by finish time, already ranked above.
      race.player.place = 1;
    }
    draw();
    document.title = 'shot-' + name + '-ready';
  }

  function selfTest() {
    var checks = [];
    function check(name, ok) { checks.push((ok ? 'PASS ' : 'FAIL ') + name); }
    newRace();
    check('eight karts on the grid', race.karts.length === 8);
    check('player on pole', race.player.place === 1);
    check('item table favours last place',
      PP.rollItem(8, function () { return 0; }) === 'kite' &&
      PP.rollItem(1, function () { return 0; }) === 'jam');
    var shielded = race.karts[1];
    shielded.shield = true;
    check('shield eats one hit', PP.hitKart(shielded, 'test') === 'shielded' &&
      shielded.spinTime === 0);
    check('second hit spins once', PP.hitKart(shielded, 'test') === 'spun' &&
      PP.hitKart(shielded, 'test') === 'already');
    check('start line is road', PP.surfaceAt(PP.samples[0].x, PP.samples[0].y, 0) === 'road');
    check('melon cut is sand', PP.surfaceAt(1456, 482, 170) === 'sand');
    check('far infield is grass', PP.surfaceAt(1750, 1050, null) === 'grass');
    // Simulate a full AI race headlessly: someone must finish 3 laps.
    race.state = 'racing';
    var steps = 0;
    while (!race.karts.some(function (k) { return k.finished; }) && steps < 60 * 240) {
      race.time += 1 / 60;
      race.karts.forEach(function (kart) {
        var input = kart.isPlayer
          ? PP.aiInput(kart, race, 1 / 60)
          : PP.aiInput(kart, race, 1 / 60);
        PP.driveKart(kart, input, 1 / 60, race);
      });
      updateHazards(1 / 60);
      updatePickups(1 / 60);
      updateCollisions();
      PP.rankKarts(race);
      steps++;
    }
    check('a kart finishes 4 laps in simulation (' +
      Math.round(steps / 60) + 's)', race.karts.some(function (k) { return k.finished; }));
    check('places are 1..8', race.order.every(function (k, i) { return k.place === i + 1; }));
    document.title = 'selftest: ' + checks.join(' | ');
    if (window.console) console.log(document.title);
    return checks;
  }

  newRace();
  if (params.get('shot')) {
    stageShot(params.get('shot'));
  } else if (params.get('selftest')) {
    selfTest();
    draw();
  } else {
    var last = performance.now();
    function frame(now) {
      var dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      update(dt);
      updateCamera(dt);
      draw();
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }
  window.PP.race = function () { return race; };
  window.PP.selfTest = selfTest;
})();
