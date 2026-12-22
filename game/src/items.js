// items.js — lunchbox items. The further back you run, the hotter
// the lunchbox: leaders get jam to defend with, tail-enders get
// triple chili and the kite lift, so races stay alive to the line.
(function () {
  'use strict';
  var PP = window.PP = window.PP || {};

  var ITEMS = {
    chili:  { name: 'CHILI BOOST', icon: '🌶', colour: '#e63b2e',
              blurb: 'A mouthful of fire. Hold on!' },
    chili3: { name: 'TRIPLE CHILI', icon: '🌶🌶🌶', colour: '#c21807',
              blurb: 'Three boosts. Spend them well.' },
    bubble: { name: 'BUBBLE SHIELD', icon: '🫧', colour: '#39b6e8',
              blurb: 'One hit bounces right off.' },
    jam:    { name: 'JAM SLICK', icon: '🍓', colour: '#d6336c',
              blurb: 'Drop it behind you. Sticky!' },
    kite:   { name: 'KITE LIFT', icon: '🪁', colour: '#f2a007',
              blurb: 'The wind picks you up and throws you forward.' },
    melon:  { name: 'MELON BOMB', icon: '🍉', colour: '#2e9e4f',
              blurb: 'Rolls ahead and bursts. Mind the seeds!' }
  };

  // Position-weighted table, 1st place first. Comebacks are baked in.
  var TABLE = [
    ['jam', 'jam', 'bubble', 'chili'],
    ['jam', 'bubble', 'chili', 'chili', 'melon'],
    ['bubble', 'chili', 'chili', 'melon', 'jam'],
    ['chili', 'chili', 'melon', 'bubble', 'kite'],
    ['chili', 'melon', 'kite', 'chili3', 'bubble'],
    ['chili3', 'kite', 'melon', 'chili', 'chili3'],
    ['chili3', 'kite', 'chili3', 'melon', 'kite'],
    ['kite', 'chili3', 'kite', 'chili3', 'melon']
  ];

  function rollItem(place, rnd) {
    var row = TABLE[Math.max(0, Math.min(TABLE.length - 1, place - 1))];
    return row[((rnd || Math.random)() * row.length) | 0];
  }

  // Apply an item to its holder. World effects (jam puddles, melon
  // bombs) are pushed onto race.hazards by the caller via the hooks.
  function useItem(kart, race, hooks) {
    var id = kart.item;
    if (!id) return null;
    if (id === 'chili3') {
      kart.boostTime = Math.max(kart.boostTime, 1.15);
      kart.chilisLeft = (kart.chilisLeft || 3) - 1;
      if (kart.chilisLeft <= 0) kart.item = null;
      return 'boost';
    }
    kart.item = null;
    if (id === 'chili') { kart.boostTime = Math.max(kart.boostTime, 1.25); return 'boost'; }
    if (id === 'kite') {
      kart.boostTime = Math.max(kart.boostTime, 2.1);
      kart.airTime = 1.4;
      return 'kite';
    }
    if (id === 'bubble') { kart.shield = true; return 'shield'; }
    if (id === 'jam') {
      hooks.dropJam(kart.x - Math.cos(kart.angle) * 46,
                    kart.y - Math.sin(kart.angle) * 46, kart);
      return 'jam';
    }
    if (id === 'melon') {
      hooks.launchMelon(kart);
      return 'melon';
    }
    return null;
  }

  // One clean spin, exactly once: a shield eats the hit instead.
  function hitKart(kart, cause) {
    if (kart.spinTime > 0 || kart.finished) return 'already';
    if (kart.airTime > 0) return 'airborne';
    if (kart.shield) {
      kart.shield = false;
      kart.flash = 0.5;
      return 'shielded';
    }
    kart.spinTime = 1.15;
    kart.boostTime = 0;
    kart.lastHitBy = cause || null;
    return 'spun';
  }

  PP.ITEMS = ITEMS;
  PP.rollItem = rollItem;
  PP.useItem = useItem;
  PP.hitKart = hitKart;
})();
