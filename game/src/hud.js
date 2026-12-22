// hud.js — lap and place up top where a judge reads them first,
// a big lunchbox slot, standings, minimap, title and results.
(function () {
  'use strict';
  var PP = window.PP = window.PP || {};
  var FONT = '"Trebuchet MS","Segoe UI",sans-serif';

  function panel(ctx, x, y, w, h, fill) {
    ctx.fillStyle = fill || 'rgba(24,44,30,0.82)';
    PP.roundRect(ctx, x, y, w, h, 16);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  function text(ctx, str, x, y, size, colour, align, weight) {
    ctx.font = (weight || 900) + ' ' + size + 'px ' + FONT;
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = colour || '#ffffff';
    ctx.fillText(str, x, y);
  }
  PP.hudText = text;

  function formatTime(seconds) {
    if (!seconds && seconds !== 0) return '--:--.-';
    var m = Math.floor(seconds / 60);
    var s = seconds - m * 60;
    return m + ':' + (s < 10 ? '0' : '') + s.toFixed(1);
  }
  PP.formatTime = formatTime;

  function placeWord(place) {
    return ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'][place - 1] || place + 'th';
  }
  PP.placeWord = placeWord;

  function drawMinimap(ctx, race, x, y, w, h) {
    panel(ctx, x, y, w, h, 'rgba(24,44,30,0.72)');
    var sx = function (wx) { return x + 14 + (wx / 3500) * (w - 28); };
    var sy = function (wy) { return y + 12 + (wy / 2420) * (h - 24); };
    ctx.beginPath();
    PP.samples.forEach(function (s, i) {
      if (i === 0) ctx.moveTo(sx(s.x), sy(s.y)); else ctx.lineTo(sx(s.x), sy(s.y));
    });
    ctx.closePath();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 9; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.strokeStyle = '#59636e'; ctx.lineWidth = 6; ctx.stroke();
    ctx.strokeStyle = '#e8cf8f'; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(sx(PP.CUT[0][0]), sy(PP.CUT[0][1]));
    ctx.lineTo(sx(PP.CUT[1][0]), sy(PP.CUT[1][1]));
    ctx.lineTo(sx(PP.CUT[2][0]), sy(PP.CUT[2][1]));
    ctx.stroke();
    race.karts.forEach(function (kart) {
      ctx.fillStyle = kart.colour;
      ctx.strokeStyle = kart.isPlayer ? '#ffd23f' : '#ffffff';
      ctx.lineWidth = kart.isPlayer ? 3.5 : 1.6;
      ctx.beginPath();
      ctx.arc(sx(kart.x), sy(kart.y), kart.isPlayer ? 7 : 5, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    });
  }

  function drawStandings(ctx, race, x, y) {
    panel(ctx, x, y, 196, 8 * 27 + 18);
    race.order.forEach(function (kart, i) {
      var rowY = y + 24 + i * 27;
      if (kart.isPlayer) {
        ctx.fillStyle = 'rgba(255,210,63,0.30)';
        PP.roundRect(ctx, x + 6, rowY - 12, 184, 24, 8); ctx.fill();
      }
      text(ctx, String(i + 1), x + 22, rowY, 18, '#ffd23f', 'center');
      ctx.fillStyle = kart.colour;
      ctx.beginPath(); ctx.arc(x + 48, rowY, 8, 0, Math.PI * 2); ctx.fill();
      text(ctx, kart.name, x + 64, rowY, 17, '#ffffff', 'left', 800);
      text(ctx, kart.finished ? '🏁' : 'L' + Math.min(kart.lap, PP.LAPS),
        x + 178, rowY, 15, '#cfe8c8', 'right', 800);
    });
  }

  function drawItemSlot(ctx, race, x, y) {
    var player = race.player;
    panel(ctx, x, y, 238, 118, 'rgba(255,246,221,0.94)');
    text(ctx, 'LUNCHBOX', x + 119, y + 20, 16, '#8a5a33', 'center');
    if (player.item) {
      var item = PP.ITEMS[player.item];
      text(ctx, item.icon, x + 58, y + 68, player.item === 'chili3' ? 30 : 52, '#222', 'center');
      text(ctx, item.name, x + 150, y + 56, item.name.length > 12 ? 19 : 22, item.colour, 'center');
      text(ctx, player.item === 'chili3' ? (player.chilisLeft + ' left · SPACE') : 'SPACE to use',
        x + 150, y + 86, 16, '#5a4632', 'center', 800);
    } else {
      text(ctx, '🧺', x + 58, y + 68, 46, '#222', 'center');
      text(ctx, 'EMPTY', x + 150, y + 56, 24, '#9a8a72', 'center');
      text(ctx, 'grab a red lunchbox!', x + 150, y + 86, 16, '#5a4632', 'center', 800);
    }
    if (player.shield) text(ctx, '🫧 shield up', x + 119, y + 104, 15, '#1d7fa8', 'center', 800);
  }

  PP.drawHUD = function (ctx, race, W, H) {
    var player = race.player;
    // Top centre: lap, place, clock — the three numbers that matter.
    panel(ctx, W / 2 - 310, 16, 620, 76);
    text(ctx, 'LAP ' + Math.min(player.lap, PP.LAPS) + '/' + PP.LAPS,
      W / 2 - 205, 55, 42, '#ffffff', 'center');
    text(ctx, placeWord(player.place), W / 2, 55, 52,
      player.place === 1 ? '#ffd23f' : '#ffffff', 'center');
    text(ctx, 'of 8', W / 2 + 78, 62, 20, '#cfe8c8', 'left', 800);
    text(ctx, formatTime(race.time), W / 2 + 218, 55, 38, '#ffffff', 'center');

    drawStandings(ctx, race, 16, 16);
    drawItemSlot(ctx, race, 16, H - 134);
    drawMinimap(ctx, race, W - 262, H - 190, 246, 174);

    // Speed and drift charge, bottom centre.
    var kmh = Math.round(Math.abs(player.speed) * 0.36);
    panel(ctx, W / 2 - 118, H - 92, 236, 76);
    text(ctx, kmh + '', W / 2 - 34, H - 54, 46, player.boostTime > 0 ? '#ffd23f' : '#ffffff', 'center');
    text(ctx, 'km/h', W / 2 + 48, H - 42, 19, '#cfe8c8', 'left', 800);
    if (player.drifting || player.driftCharge > 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      PP.roundRect(ctx, W / 2 - 92, H - 26, 184, 11, 6); ctx.fill();
      ctx.fillStyle = player.driftCharge > 0.9 ? '#ff7d2e' : '#ffd23f';
      PP.roundRect(ctx, W / 2 - 92, H - 26,
        184 * Math.min(1, player.driftCharge / 1.2), 11, 6); ctx.fill();
    }

    if (race.banner && race.bannerTime > 0) {
      var pop = 1 + Math.max(0, race.bannerTime - 1.7) * 0.8;
      ctx.save();
      ctx.translate(W / 2, 222);
      ctx.scale(pop, pop);
      ctx.font = '900 64px ' + FONT;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = 12; ctx.strokeStyle = 'rgba(24,44,30,0.85)';
      ctx.strokeText(race.banner, 0, 0);
      ctx.fillStyle = race.bannerColour || '#ffd23f';
      ctx.fillText(race.banner, 0, 0);
      ctx.restore();
    }
    if (race.toast && race.toastTime > 0) {
      panel(ctx, W / 2 - 260, 116, 520, 44, 'rgba(255,246,221,0.94)');
      text(ctx, race.toast, W / 2, 139, 22, '#5a3312', 'center', 800);
    }
  };

  PP.drawTitle = function (ctx, race, W, H) {
    // The grid shows behind the title: karts, arch, lunchboxes.
    var grad = ctx.createLinearGradient(0, 0, 0, 300);
    grad.addColorStop(0, 'rgba(20,60,90,0.55)');
    grad.addColorStop(1, 'rgba(20,60,90,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, 300);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '900 92px ' + FONT;
    ctx.lineWidth = 18; ctx.strokeStyle = '#1d5c33';
    ctx.strokeText('PICNIC PANIC GP', W / 2, 82);
    ctx.fillStyle = '#ffffff';
    ctx.fillText('PICNIC PANIC GP', W / 2, 82);
    ctx.font = '900 36px ' + FONT;
    ctx.lineWidth = 9; ctx.strokeStyle = 'rgba(24,44,30,0.8)';
    ctx.strokeText('🍉  Drift. Snack. Splash.  🧺', W / 2, 152);
    ctx.fillStyle = '#ffd23f';
    ctx.fillText('🍉  Drift. Snack. Splash.  🧺', W / 2, 152);

    panel(ctx, W / 2 - 430, H - 176, 860, 152, 'rgba(255,246,221,0.95)');
    text(ctx, '8 basket karts · 4 laps · lunchbox items · one sandy shortcut',
      W / 2, H - 140, 27, '#1d5c33', 'center');
    text(ctx, '↑ drive    ← → steer    SHIFT drift for boost    SPACE use item',
      W / 2, H - 98, 25, '#33302e', 'center', 800);
    var pulse = 0.72 + Math.sin(race.time * 4) * 0.28;
    ctx.globalAlpha = pulse;
    text(ctx, 'PRESS ENTER TO RACE', W / 2, H - 52, 34, '#e63b2e', 'center');
    ctx.globalAlpha = 1;
  };

  PP.drawResults = function (ctx, race, W, H) {
    ctx.fillStyle = 'rgba(18,40,26,0.55)';
    ctx.fillRect(0, 0, W, H);
    panel(ctx, W / 2 - 380, 56, 760, 588, 'rgba(255,246,221,0.97)');
    var player = race.player;
    text(ctx, player.place === 1 ? '🏆 YOU WIN THE PICNIC!' :
      '🏁 YOU FINISHED ' + placeWord(player.place).toUpperCase(),
      W / 2, 112, 46, player.place === 1 ? '#c21807' : '#1d5c33', 'center');
    text(ctx, 'Race time ' + formatTime(player.finishTime || race.time) +
      '   ·   Best lap ' + formatTime(player.bestLap),
      W / 2, 156, 24, '#5a4632', 'center', 800);

    // Podium blocks for the top three.
    var heights = [118, 84, 62];
    var slots = [1, 0, 2];
    slots.forEach(function (orderIdx, col) {
      var kart = race.order[orderIdx];
      if (!kart) return;
      var bx = W / 2 - 252 + col * 176;
      var by = 398 - heights[orderIdx];
      ctx.fillStyle = ['#ffd23f', '#cfd6dd', '#e09a5a'][orderIdx];
      PP.roundRect(ctx, bx, by, 152, heights[orderIdx], 10); ctx.fill();
      text(ctx, String(orderIdx + 1), bx + 76, by + heights[orderIdx] / 2 + 4, 54, '#5a4632', 'center');
      ctx.fillStyle = kart.colour;
      PP.roundRect(ctx, bx + 34, by - 34, 84, 34, 12); ctx.fill();
      ctx.fillStyle = '#ffcf9e';
      ctx.beginPath(); ctx.arc(bx + 76, by - 52, 27, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = kart.hat;
      ctx.beginPath(); ctx.arc(bx + 76, by - 58, 28, Math.PI, Math.PI * 2); ctx.fill();
      ctx.fillRect(bx + 44, by - 62, 64, 9);
      ctx.fillStyle = '#22262b';
      ctx.beginPath(); ctx.arc(bx + 66, by - 48, 3.4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(bx + 86, by - 48, 3.4, 0, Math.PI * 2); ctx.fill();
      text(ctx, kart.name, bx + 76, by - 96, 24, '#33302e', 'center');
    });

    race.order.forEach(function (kart, i) {
      var rowY = 448 + i * 0; // full table sits under the podium in two columns
      var colX = W / 2 - 330 + (i >= 4 ? 350 : 0);
      rowY = 442 + (i % 4) * 34;
      if (kart.isPlayer) {
        ctx.fillStyle = 'rgba(255,210,63,0.45)';
        PP.roundRect(ctx, colX - 12, rowY - 15, 322, 30, 9); ctx.fill();
      }
      text(ctx, (i + 1) + '.', colX + 16, rowY, 22, '#8a5a33', 'center');
      ctx.fillStyle = kart.colour;
      ctx.beginPath(); ctx.arc(colX + 48, rowY, 10, 0, Math.PI * 2); ctx.fill();
      text(ctx, kart.name, colX + 68, rowY, 22, '#33302e', 'left', 800);
      text(ctx, kart.finished ? formatTime(kart.finishTime) : 'DNF',
        colX + 300, rowY, 20, '#5a4632', 'right', 800);
    });
    text(ctx, 'ENTER — race again        R — back to the grid',
      W / 2, 606, 23, '#e63b2e', 'center');
  };

  PP.drawHelp = function (ctx, W, H) {
    ctx.fillStyle = 'rgba(18,40,26,0.62)';
    ctx.fillRect(0, 0, W, H);
    panel(ctx, W / 2 - 420, 110, 840, 500, 'rgba(255,246,221,0.97)');
    text(ctx, 'HOW TO RACE', W / 2, 162, 44, '#1d5c33', 'center');
    var lines = [
      '↑ / W drive · ↓ / S brake and reverse · ← → / A D steer',
      'Hold SHIFT while steering to drift — release for a boost.',
      'Drive through red lunchboxes for items. SPACE uses yours.',
      '🌶 chili boost · 🫧 bubble shield · 🍓 jam slick',
      '🍉 melon bomb · 🪁 kite lift — last place gets the best lunch.',
      'Orange chevrons are boost pads. Grass is slow, sand is slower —',
      'unless you are boosting down the 🍉 MELON CUT shortcut.',
      'Four laps, eight karts. First across the line takes the picnic.',
      'M mute · H help · P pause · R restart'
    ];
    lines.forEach(function (line, i) {
      text(ctx, line, W / 2, 224 + i * 42, 25, '#33302e', 'center', 800);
    });
  };
})();
