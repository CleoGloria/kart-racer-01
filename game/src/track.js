// track.js — the Picnic Park circuit: spline centreline, surfaces,
// the sandy Melon Cut shortcut, boost pads, item rows and scenery.
(function () {
  'use strict';
  var PP = window.PP = window.PP || {};

  // Control points are authored small, then scaled up so a lap
  // takes about twenty seconds at full chat.
  var CONTROL = [
    [700, 1450], [1250, 1450], [1780, 1370], [2160, 1140],
    [2260, 790], [2010, 510], [1610, 420], [1460, 650],
    [1160, 770], [910, 560], [960, 290], [660, 170],
    [350, 310], [295, 650], [520, 910], [415, 1210]
  ].map(function (pt) {
    return [1280 + (pt[0] - 1280) * 1.35, 880 + (pt[1] - 880) * 1.35];
  });
  var ROAD_HALF = 105;          // half the tarmac width, world px
  var PER_SEGMENT = 26;

  function catmull(p0, p1, p2, p3, t) {
    var t2 = t * t, t3 = t2 * t;
    function axis(a, b, c, d) {
      return 0.5 * ((2 * b) + (-a + c) * t +
        (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
    }
    return [axis(p0[0], p1[0], p2[0], p3[0]), axis(p0[1], p1[1], p2[1], p3[1])];
  }

  var samples = [];
  (function buildCentreline() {
    var n = CONTROL.length;
    for (var i = 0; i < n; i++) {
      var p0 = CONTROL[(i + n - 1) % n], p1 = CONTROL[i];
      var p2 = CONTROL[(i + 1) % n], p3 = CONTROL[(i + 2) % n];
      for (var j = 0; j < PER_SEGMENT; j++) {
        var pt = catmull(p0, p1, p2, p3, j / PER_SEGMENT);
        samples.push({ x: pt[0], y: pt[1], angle: 0, curve: 0, dist: 0 });
      }
    }
    var m = samples.length, total = 0;
    for (var k = 0; k < m; k++) {
      var a = samples[k], b = samples[(k + 1) % m];
      var dx = b.x - a.x, dy = b.y - a.y;
      a.angle = Math.atan2(dy, dx);
      a.segLen = Math.hypot(dx, dy);
      a.dist = total;
      total += a.segLen;
    }
    for (var q = 0; q < m; q++) {
      var prev = samples[(q + m - 6) % m], next = samples[(q + 6) % m];
      var turn = next.angle - prev.angle;
      while (turn > Math.PI) turn -= Math.PI * 2;
      while (turn < -Math.PI) turn += Math.PI * 2;
      samples[q].curve = Math.abs(turn);
    }
    PP.trackLength = total;
  })();

  // The Melon Cut: a sandy chord across the infield hairpin. Slow on
  // sand unless boosting, so it pays only with a chili or a drift boost.
  var CUT = [[1793, 306], [1456, 482], [1098, 698]];
  var CUT_HALF = 62;

  function distToSegment(px, py, ax, ay, bx, by) {
    var vx = bx - ax, vy = by - ay;
    var len2 = vx * vx + vy * vy || 1;
    var t = Math.max(0, Math.min(1, ((px - ax) * vx + (py - ay) * vy) / len2));
    var cx = ax + vx * t, cy = ay + vy * t;
    return Math.hypot(px - cx, py - cy);
  }

  function nearestSample(x, y, hint) {
    var m = samples.length, best = hint || 0, bestD = Infinity;
    var windowSize = hint == null ? m : 90;
    for (var i = -windowSize; i <= windowSize; i++) {
      var idx = hint == null ? i : ((hint + i) % m + m) % m;
      if (idx < 0 || idx >= m) continue;
      var s = samples[idx];
      var d = (s.x - x) * (s.x - x) + (s.y - y) * (s.y - y);
      if (d < bestD) { bestD = d; best = idx; }
    }
    return { index: best, dist: Math.sqrt(bestD) };
  }

  // Boost pads sit on the racing line out of three corners.
  var BOOST_PADS = [52, 168, 318].map(function (idx) {
    var s = samples[idx % samples.length];
    return { x: s.x, y: s.y, angle: s.angle, r: 52 };
  });

  // Lunchbox item rows: four boxes across the road, three rows a lap.
  var ITEM_ROWS = [34, 150, 262, 372].map(function (idx) {
    var s = samples[idx % samples.length];
    var nx = Math.cos(s.angle + Math.PI / 2), ny = Math.sin(s.angle + Math.PI / 2);
    return [-72, -24, 24, 72].map(function (off) {
      return { x: s.x + nx * off, y: s.y + ny * off, taken: 0 };
    });
  });
  var itemBoxes = [];
  ITEM_ROWS.forEach(function (row) { row.forEach(function (b) { itemBoxes.push(b); }); });

  function surfaceAt(x, y, hint) {
    for (var i = 0; i < BOOST_PADS.length; i++) {
      var p = BOOST_PADS[i];
      if (Math.hypot(x - p.x, y - p.y) < p.r) return 'boost';
    }
    var near = nearestSample(x, y, hint);
    if (near.dist <= ROAD_HALF) return 'road';
    for (var c = 0; c < CUT.length - 1; c++) {
      if (distToSegment(x, y, CUT[c][0], CUT[c][1], CUT[c + 1][0], CUT[c + 1][1]) <= CUT_HALF) {
        return 'sand';
      }
    }
    return 'grass';
  }

  // Deterministic scenery: seeded scatter kept clear of the tarmac.
  function seededRandom(seed) {
    var s = seed >>> 0;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }
  var scenery = [];
  (function scatter() {
    var rnd = seededRandom(20261222);
    var kinds = ['tree', 'tree', 'pine', 'flower', 'blanket', 'bush', 'flower'];
    var tries = 0;
    while (scenery.length < 340 && tries < 4000) {
      tries++;
      var x = 40 + rnd() * 3380, y = 30 + rnd() * 2320;
      if (nearestSample(x, y, null).dist < ROAD_HALF + 55) continue;
      var onCut = false;
      for (var c = 0; c < CUT.length - 1; c++) {
        if (distToSegment(x, y, CUT[c][0], CUT[c][1], CUT[c + 1][0], CUT[c + 1][1]) < CUT_HALF + 40) onCut = true;
      }
      if (onCut) continue;
      scenery.push({ x: x, y: y, kind: kinds[(rnd() * kinds.length) | 0],
        size: 0.75 + rnd() * 0.7, hue: rnd() });
    }
  })();

  PP.samples = samples;
  PP.ROAD_HALF = ROAD_HALF;
  PP.CUT = CUT;
  PP.CUT_HALF = CUT_HALF;
  PP.boostPads = BOOST_PADS;
  PP.itemBoxes = itemBoxes;
  PP.scenery = scenery;
  PP.nearestSample = nearestSample;
  PP.surfaceAt = surfaceAt;
  PP.startSample = 0;
})();
