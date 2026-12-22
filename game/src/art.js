// art.js — all canvas drawing: mown picnic lawn, kerbed tarmac,
// the melon arch over the start, lunchboxes, basket karts with
// scarfed drivers, jam puddles and boost flames.
(function () {
  'use strict';
  var PP = window.PP = window.PP || {};

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  PP.roundRect = roundRect;

  function trackPath(ctx) {
    var s = PP.samples;
    ctx.beginPath();
    ctx.moveTo(s[0].x, s[0].y);
    for (var i = 1; i < s.length; i++) ctx.lineTo(s[i].x, s[i].y);
    ctx.closePath();
  }

  function drawGround(ctx, view) {
    ctx.fillStyle = '#8fd95e';
    ctx.fillRect(view.x, view.y, view.w, view.h);
    // Mown stripes across the lawn.
    ctx.fillStyle = 'rgba(255,255,255,0.07)';
    var stripe = 180;
    var first = Math.floor(view.x / stripe) * stripe;
    for (var x = first; x < view.x + view.w; x += stripe * 2) {
      ctx.fillRect(x, view.y, stripe, view.h);
    }
  }

  function drawCut(ctx) {
    var cut = PP.CUT;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(cut[0][0], cut[0][1]);
    ctx.lineTo(cut[1][0], cut[1][1]);
    ctx.lineTo(cut[2][0], cut[2][1]);
    ctx.strokeStyle = '#e8cf8f';
    ctx.lineWidth = PP.CUT_HALF * 2;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(190,150,80,0.55)';
    ctx.lineWidth = PP.CUT_HALF * 2 - 26;
    ctx.setLineDash([26, 34]);
    ctx.stroke();
    ctx.setLineDash([]);
    // Signpost where the cut leaves the road.
    ctx.save();
    ctx.translate(cut[0][0] + 30, cut[0][1] - 96);
    ctx.rotate(-0.12);
    ctx.fillStyle = '#8a5a33'; ctx.fillRect(-5, 0, 10, 62);
    ctx.fillStyle = '#fff6dd';
    roundRect(ctx, -92, -46, 184, 50, 10); ctx.fill();
    ctx.strokeStyle = '#2e9e4f'; ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = '#1d5c33';
    ctx.font = '900 27px "Trebuchet MS",sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('🍉 MELON CUT', 0, -20);
    ctx.restore();
  }

  function drawRoad(ctx) {
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    trackPath(ctx);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = PP.ROAD_HALF * 2 + 22;
    ctx.stroke();
    trackPath(ctx);
    ctx.strokeStyle = '#e63b2e';
    ctx.lineWidth = PP.ROAD_HALF * 2 + 22;
    ctx.setLineDash([42, 42]);
    ctx.stroke();
    ctx.setLineDash([]);
    trackPath(ctx);
    ctx.strokeStyle = '#59636e';
    ctx.lineWidth = PP.ROAD_HALF * 2;
    ctx.stroke();
    trackPath(ctx);
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = PP.ROAD_HALF * 2 - 34;
    ctx.stroke();
    trackPath(ctx);
    ctx.strokeStyle = 'rgba(255,246,200,0.85)';
    ctx.lineWidth = 6;
    ctx.setLineDash([34, 40]);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  function drawStartLine(ctx) {
    var s = PP.samples[0];
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(s.angle);
    var cell = 26, rows = 2, cols = Math.floor(PP.ROAD_HALF * 2 / cell);
    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        ctx.fillStyle = (r + c) % 2 ? '#22262b' : '#ffffff';
        ctx.fillRect(-cell / 2 + r * cell - cell / 2, -PP.ROAD_HALF + c * cell, cell, cell);
      }
    }
    ctx.restore();
  }

  function drawMelonArch(ctx) {
    var s = PP.samples[2];
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(s.angle);
    // Posts either side of the road.
    [-1, 1].forEach(function (side) {
      ctx.fillStyle = '#2e7d46';
      roundRect(ctx, -16, side * (PP.ROAD_HALF + 26) - 16, 32, 32, 8);
      ctx.fill();
    });
    // A giant melon slice spanning the track, seen from above as a
    // striped banner: green rind, pink flesh, dark seeds, the name.
    ctx.fillStyle = '#2e9e4f';
    roundRect(ctx, -34, -PP.ROAD_HALF - 44, 68, PP.ROAD_HALF * 2 + 88, 30);
    ctx.fill();
    ctx.fillStyle = '#ff7d9c';
    roundRect(ctx, -24, -PP.ROAD_HALF - 32, 48, PP.ROAD_HALF * 2 + 64, 22);
    ctx.fill();
    ctx.fillStyle = '#33302e';
    for (var i = -4; i <= 4; i++) {
      ctx.beginPath();
      ctx.ellipse((i % 2 ? 9 : -9), i * 52, 5, 8, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.rotate(Math.PI / 2);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 40px "Trebuchet MS",sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(120,20,50,0.55)'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 3;
    ctx.fillText('PICNIC PANIC GP', 0, 1);
    ctx.restore();
  }

  function drawBoostPads(ctx, time) {
    PP.boostPads.forEach(function (pad) {
      ctx.save();
      ctx.translate(pad.x, pad.y);
      ctx.rotate(pad.angle);
      var pulse = 0.75 + Math.sin(time * 6) * 0.25;
      ctx.globalAlpha = pulse;
      for (var i = -1; i <= 1; i++) {
        ctx.fillStyle = i === 0 ? '#ffd23f' : '#f2782e';
        ctx.beginPath();
        ctx.moveTo(i * 30 - 16, -58);
        ctx.lineTo(i * 30 + 22, 0);
        ctx.lineTo(i * 30 - 16, 58);
        ctx.lineTo(i * 30 - 34, 0);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    });
    ctx.globalAlpha = 1;
  }

  function drawItemBoxes(ctx, time) {
    PP.itemBoxes.forEach(function (box, i) {
      if (box.taken > 0) return;
      var bob = Math.sin(time * 3.4 + i * 1.3) * 5;
      ctx.save();
      ctx.translate(box.x, box.y + bob);
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.beginPath(); ctx.ellipse(0, 26 - bob, 30, 10, 0, 0, Math.PI * 2); ctx.fill();
      ctx.rotate(Math.sin(time * 2 + i) * 0.08);
      ctx.fillStyle = '#e63b2e';
      roundRect(ctx, -27, -27, 54, 54, 11); ctx.fill();
      ctx.fillStyle = '#ffffff';
      roundRect(ctx, -27, -9, 54, 18, 6); ctx.fill();
      ctx.strokeStyle = '#8f1d14'; ctx.lineWidth = 3;
      roundRect(ctx, -27, -27, 54, 54, 11); ctx.stroke();
      ctx.fillStyle = '#e63b2e';
      ctx.font = '900 34px "Trebuchet MS",sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('?', 0, 2);
      ctx.restore();
    });
  }

  function drawScenery(ctx, view) {
    PP.scenery.forEach(function (item) {
      if (item.x < view.x - 90 || item.x > view.x + view.w + 90 ||
          item.y < view.y - 90 || item.y > view.y + view.h + 90) return;
      ctx.save();
      ctx.translate(item.x, item.y);
      ctx.scale(item.size, item.size);
      if (item.kind === 'tree' || item.kind === 'pine' || item.kind === 'bush') {
        ctx.fillStyle = 'rgba(0,0,0,0.18)';
        ctx.beginPath(); ctx.ellipse(10, 14, 34, 14, 0, 0, Math.PI * 2); ctx.fill();
        var greens = ['#2e9e4f', '#37b24d', '#1f7a3d', '#57cc5e'];
        ctx.fillStyle = greens[(item.hue * greens.length) | 0];
        [[0, 0, 36], [-24, 12, 25], [24, 10, 27], [0, -24, 26]].forEach(function (blob) {
          ctx.beginPath(); ctx.arc(blob[0], blob[1], blob[2], 0, Math.PI * 2); ctx.fill();
        });
        ctx.fillStyle = 'rgba(255,255,255,0.20)';
        ctx.beginPath(); ctx.arc(-12, -16, 17, 0, Math.PI * 2); ctx.fill();
        if (item.kind === 'tree') {
          ctx.fillStyle = '#e63b2e';
          [[-16, 2], [14, -8], [2, 18], [22, 16]].forEach(function (apple) {
            ctx.beginPath(); ctx.arc(apple[0], apple[1], 5, 0, Math.PI * 2); ctx.fill();
          });
        }
      } else if (item.kind === 'blanket') {
        ctx.rotate(item.hue * 1.2);
        for (var r = 0; r < 4; r++) for (var c = 0; c < 5; c++) {
          ctx.fillStyle = (r + c) % 2 ? '#ffffff' : '#e63b2e';
          ctx.fillRect(-42 + c * 17, -34 + r * 17, 17, 17);
        }
        ctx.fillStyle = '#f2a007';
        ctx.beginPath(); ctx.arc(8, 2, 11, 0, Math.PI * 2); ctx.fill();
      } else {
        var petals = ['#ff7d9c', '#ffd23f', '#ffffff', '#c39bff'];
        ctx.fillStyle = petals[(item.hue * petals.length) | 0];
        for (var p = 0; p < 6; p++) {
          var a = p / 6 * Math.PI * 2;
          ctx.beginPath(); ctx.arc(Math.cos(a) * 9, Math.sin(a) * 9, 7, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = '#f2a007';
        ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    });
  }

  function drawHazards(ctx, race, time) {
    race.hazards.forEach(function (hz) {
      if (hz.kind === 'jam') {
        ctx.save();
        ctx.translate(hz.x, hz.y);
        ctx.fillStyle = 'rgba(214,51,108,0.88)';
        ctx.beginPath();
        for (var i = 0; i < 9; i++) {
          var a = i / 9 * Math.PI * 2;
          var r = 34 + Math.sin(i * 2.7) * 9;
          var px = Math.cos(a) * r, py = Math.sin(a) * r * 0.82;
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        ctx.beginPath(); ctx.ellipse(-11, -9, 13, 6, -0.5, 0, Math.PI * 2); ctx.fill();
        ctx.font = '26px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('🍓', 8, 12);
        ctx.restore();
      } else if (hz.kind === 'melon') {
        ctx.save();
        ctx.translate(hz.x, hz.y);
        ctx.rotate(hz.spin);
        ctx.fillStyle = '#2e9e4f';
        ctx.beginPath(); ctx.arc(0, 0, 24, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#1d5c33'; ctx.lineWidth = 5;
        for (var s = -1; s <= 1; s++) {
          ctx.beginPath(); ctx.ellipse(0, 0, 10 + Math.abs(s) * 8, 23, 0, 0, Math.PI * 2); ctx.stroke();
        }
        ctx.restore();
      }
    });
  }

  function drawKart(ctx, kart, time) {
    var airLift = kart.airTime > 0 ? Math.sin(Math.min(1, kart.airTime / 1.4) * Math.PI) : 0;
    ctx.save();
    ctx.translate(kart.x, kart.y);
    // Ground shadow stays put while a kite lift raises the kart.
    ctx.fillStyle = 'rgba(0,0,0,' + (0.26 - airLift * 0.12) + ')';
    ctx.beginPath();
    ctx.ellipse(6 + airLift * 16, 12 + airLift * 10, 40, 17, kart.angle, 0, Math.PI * 2);
    ctx.fill();
    ctx.translate(0, -airLift * 34);
    var scale = 1 + airLift * 0.22;
    ctx.scale(scale, scale);
    ctx.rotate(kart.angle);

    if (kart.boostTime > 0) {
      var flame = 34 + Math.sin(time * 42 + kart.slot) * 12;
      ctx.fillStyle = '#f2782e';
      ctx.beginPath();
      ctx.moveTo(-38, -13); ctx.lineTo(-38 - flame, 0); ctx.lineTo(-38, 13);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffd23f';
      ctx.beginPath();
      ctx.moveTo(-38, -7); ctx.lineTo(-38 - flame * 0.62, 0); ctx.lineTo(-38, 7);
      ctx.closePath(); ctx.fill();
    }

    // Wheels.
    ctx.fillStyle = '#22262b';
    [[24, -27], [24, 27], [-26, -29], [-26, 29]].forEach(function (w) {
      roundRect(ctx, w[0] - 13, w[1] - 8, 26, 16, 6); ctx.fill();
    });
    ctx.fillStyle = '#cfd6dd';
    [[24, -27], [24, 27], [-26, -29], [-26, 29]].forEach(function (w) {
      ctx.beginPath(); ctx.arc(w[0], w[1], 5, 0, Math.PI * 2); ctx.fill();
    });

    // Woven picnic-basket body with a coloured nose and spoiler.
    ctx.fillStyle = kart.colour;
    roundRect(ctx, -40, -27, 84, 54, 16); ctx.fill();
    ctx.fillStyle = '#d9a45f';
    roundRect(ctx, -34, -21, 52, 42, 11); ctx.fill();
    ctx.strokeStyle = 'rgba(138,90,51,0.65)'; ctx.lineWidth = 3;
    for (var weave = -26; weave <= 12; weave += 11) {
      ctx.beginPath(); ctx.moveTo(weave, -20); ctx.lineTo(weave, 20); ctx.stroke();
    }
    ctx.beginPath(); ctx.moveTo(-33, 0); ctx.lineTo(17, 0); ctx.stroke();
    ctx.fillStyle = kart.colour;
    roundRect(ctx, 18, -20, 28, 40, 13); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(33, 0, 11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#22262b';
    ctx.font = '900 15px "Trebuchet MS",sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(kart.slot + 1), 33, 1);
    ctx.fillStyle = kart.colour;
    roundRect(ctx, -48, -30, 13, 60, 5); ctx.fill();

    // Driver: helmet, face, and a scarf streaming with speed.
    var scarfWave = Math.sin(time * 14 + kart.slot * 2) * 6;
    ctx.strokeStyle = kart.hat; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-4, 0);
    ctx.quadraticCurveTo(-24, 10 + scarfWave, -40 - Math.abs(kart.speed) * 0.025, 14 + scarfWave * 1.6);
    ctx.stroke();
    ctx.fillStyle = '#ffcf9e';
    ctx.beginPath(); ctx.arc(2, 0, 15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = kart.hat;
    ctx.beginPath(); ctx.arc(0, 0, 16, Math.PI * 0.55, Math.PI * 1.65); ctx.fill();
    ctx.fillRect(-16, -16, 10, 32);
    ctx.fillStyle = '#22262b';
    ctx.beginPath(); ctx.arc(10, -5, 2.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(10, 5, 2.6, 0, Math.PI * 2); ctx.fill();

    if (kart.shield || kart.flash > 0) {
      ctx.strokeStyle = 'rgba(90,200,245,0.9)';
      ctx.fillStyle = 'rgba(120,220,255,0.20)';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(0, 0, 56, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.beginPath(); ctx.ellipse(-22, -30, 15, 7, -0.7, 0, Math.PI * 2); ctx.fill();
    }
    if (kart.airTime > 0) {
      ctx.save();
      ctx.rotate(-kart.angle);
      ctx.translate(0, -78);
      ctx.fillStyle = '#f2a007';
      ctx.beginPath();
      ctx.moveTo(0, -30); ctx.lineTo(38, 0); ctx.lineTo(0, 34); ctx.lineTo(-38, 0);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#e63b2e';
      ctx.beginPath();
      ctx.moveTo(0, -30); ctx.lineTo(38, 0); ctx.lineTo(0, 0); ctx.lineTo(-38, 0);
      ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    ctx.restore();

    if (kart.spinTime > 0) {
      ctx.font = '24px sans-serif'; ctx.textAlign = 'center';
      for (var star = 0; star < 3; star++) {
        var sa = time * 7 + star * 2.1;
        ctx.fillText('⭐', kart.x + Math.cos(sa) * 34, kart.y - 44 + Math.sin(sa) * 9);
      }
    }
    if (!kart.isPlayer) {
      ctx.font = '800 17px "Trebuchet MS",sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(20,50,20,0.65)';
      ctx.strokeText(kart.name, kart.x, kart.y - 52 - airLift * 30);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(kart.name, kart.x, kart.y - 52 - airLift * 30);
    } else {
      var bounce = Math.sin(time * 5) * 5;
      ctx.fillStyle = '#ffd23f';
      ctx.strokeStyle = '#8f1d14'; ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(kart.x, kart.y - 62 + bounce);
      ctx.lineTo(kart.x - 15, kart.y - 86 + bounce);
      ctx.lineTo(kart.x + 15, kart.y - 86 + bounce);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }
  }

  function drawParticles(ctx, race) {
    race.particles.forEach(function (p) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife) * 0.75;
      ctx.fillStyle = p.colour;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    });
    ctx.globalAlpha = 1;
  }

  PP.drawWorld = function (ctx, race, view) {
    drawGround(ctx, view);
    drawScenery(ctx, view);
    drawCut(ctx);
    drawRoad(ctx);
    drawBoostPads(ctx, race.time);
    drawStartLine(ctx);
    drawItemBoxes(ctx, race.time);
    drawHazards(ctx, race, race.time);
    var sorted = race.karts.slice().sort(function (a, b) { return a.y - b.y; });
    sorted.forEach(function (kart) { drawKart(ctx, kart, race.time); });
    drawParticles(ctx, race);
    drawMelonArch(ctx);
  };
})();
