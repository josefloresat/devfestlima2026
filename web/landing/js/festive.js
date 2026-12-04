/* DevFest Open Lima 2026 — festive layer (hand-authored, loaded after site.js).
   A. Carol player: public-domain melodies synthesized with Web Audio, opt-in.
   B. Section entrance motion (all browsers) + garlands of lights per section.
   C. Hero: pointer parallax on decorations and the occasional shooting star.
   Styles live in css/festive.css. Everything honors prefers-reduced-motion. */
(function () {
  'use strict';

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  var root = document.documentElement;
  var reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var hasIO = 'IntersectionObserver' in window;

  /* ------------------------------------------------------------------ */
  /* A. Carol player                                                     */
  /* ------------------------------------------------------------------ */

  // Scores as "note beats" pairs; 'R' is a rest. shift transposes in semitones.
  // bar/pickup (in the song's beat unit) place a soft low note on each downbeat.
  var SONGS = [
    {
      title: 'Les deseamos feliz Navidad', bpm: 160, shift: 12, bar: 3, pickup: 1,
      score: 'D4 1, G4 1, G4 .5, A4 .5, G4 .5, F#4 .5, E4 1, E4 1, E4 1, A4 1, A4 .5, B4 .5, A4 .5, G4 .5, F#4 1, D4 1, D4 1,' +
        'B4 1, B4 .5, C5 .5, B4 .5, A4 .5, G4 1, E4 1, D4 .5, D4 .5, E4 1, A4 1, F#4 1, G4 3'
    },
    {
      title: 'Deck the Halls', bpm: 150, shift: 12, bar: 4, pickup: 0,
      score: 'G4 1.5, F4 .5, E4 1, D4 1, C4 1, D4 1, E4 1, C4 1, D4 .5, E4 .5, F4 .5, D4 .5, E4 1.5, D4 .5, C4 1, B3 1, C4 2,' +
        'G4 1.5, F4 .5, E4 1, D4 1, C4 1, D4 1, E4 1, C4 1, D4 .5, E4 .5, F4 .5, D4 .5, E4 1.5, D4 .5, C4 1, B3 1, C4 2,' +
        'D4 1.5, E4 .5, F4 1, D4 1, E4 1.5, F4 .5, G4 1, D4 1, E4 .5, F#4 .5, G4 1, A4 .5, B4 .5, C5 1, B4 1, A4 1, G4 2,' +
        'G4 1.5, F4 .5, E4 1, D4 1, C4 1, D4 1, E4 1, C4 1, A4 .5, A4 .5, A4 .5, A4 .5, G4 1.5, F4 .5, E4 1, D4 1, C4 2'
    },
    {
      title: 'Cascabel (Jingle Bells)', bpm: 168, shift: 12, bar: 4, pickup: 0,
      score: 'E4 1, E4 1, E4 2, E4 1, E4 1, E4 2, E4 1, G4 1, C4 1.5, D4 .5, E4 4,' +
        'F4 1, F4 1, F4 1.5, F4 .5, F4 1, E4 1, E4 1, E4 .5, E4 .5, E4 1, D4 1, D4 1, E4 1, D4 2, G4 2,' +
        'E4 1, E4 1, E4 2, E4 1, E4 1, E4 2, E4 1, G4 1, C4 1.5, D4 .5, E4 4,' +
        'F4 1, F4 1, F4 1, F4 1, F4 1, E4 1, E4 1, E4 .5, E4 .5, G4 1, G4 1, F4 1, D4 1, C4 4'
    },
    {
      // Durations in eighth notes; bpm counts eighths per minute.
      title: 'Noche de paz', bpm: 190, shift: 0, bar: 6, pickup: 0,
      score: 'G4 3, A4 1, G4 2, E4 6, G4 3, A4 1, G4 2, E4 6, D5 4, D5 2, B4 6, C5 4, C5 2, G4 6,' +
        'A4 4, A4 2, C5 3, B4 1, A4 2, G4 3, A4 1, G4 2, E4 6, A4 4, A4 2, C5 3, B4 1, A4 2, G4 3, A4 1, G4 2, E4 6,' +
        'D5 4, D5 2, F5 3, D5 1, B4 2, C5 6, E5 6, C5 2, G4 2, E4 2, G4 3, F4 1, D4 2, C4 12'
    }
  ];

  var NOTE_SEMITONE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

  // Equal temperament, A4 = 440 Hz.
  function noteFreq(name, shift) {
    var m = /^([A-G])(#|b)?(\d)$/.exec(name);
    if (!m) return 0;
    var midi = (parseInt(m[3], 10) + 1) * 12 + NOTE_SEMITONE[m[1]] +
      (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + shift;
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  function parseScore(score, shift) {
    return score.split(',').map(function (token) {
      var parts = token.trim().split(/\s+/);
      return { freq: parts[0] === 'R' ? 0 : noteFreq(parts[0], shift), beats: parseFloat(parts[1]) };
    });
  }

  // Music-box timbre: fundamental plus quieter 2nd and 3rd partials.
  var BELL = [[1, 1], [2, 0.35], [3, 0.12]];
  var WARM = [[1, 1]];
  var LOOKAHEAD = 0.15; // seconds scheduled ahead of ctx.currentTime
  var SONG_GAP = 1.5;   // seconds of silence between songs

  var ICON_PLAY = '<svg class="ic-play" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M4 2.5v11l9-5.5z"/></svg>';
  var ICON_PAUSE = '<svg class="ic-pause" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M3.5 2.5h3v11h-3zM9.5 2.5h3v11h-3z"/></svg>';
  var ICON_NEXT = '<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M2.5 2.5v11l7-5.5zM10.5 2.5h3v11h-3z"/></svg>';

  function initCarols() {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return; // no Web Audio: no player at all

    SONGS.forEach(function (s) { s.notes = parseScore(s.score, s.shift); });

    var ctx = null, master = null, timer = 0, beatOff = 0;
    var playing = false, song = 0, idx = 0, beat = 0, nextTime = 0;

    var el = document.createElement('div');
    el.className = 'carol';
    el.setAttribute('role', 'group');
    el.setAttribute('aria-label', 'Reproductor de villancicos');
    el.innerHTML =
      '<button type="button" class="carol-play" aria-pressed="false" aria-label="Reproducir villancicos">' + ICON_PLAY + ICON_PAUSE + '</button>' +
      '<span class="carol-text"><span class="carol-label">Villancicos</span>' +
      '<span class="carol-song" aria-live="polite"></span></span>' +
      '<span class="carol-eq" aria-hidden="true"><i></i><i></i><i></i><i></i></span>' +
      '<button type="button" class="carol-next" aria-label="Siguiente villancico">' + ICON_NEXT + '</button>';
    document.body.appendChild(el);

    // Mobile: the player moves into the navbar, next to the menu button
    // (same 640px breakpoint where the navbar hides its CTA).
    var menuBtn = $('nav .toggle');
    var narrow = window.matchMedia('(max-width: 640px)');
    function placePlayer() {
      var inNav = Boolean(menuBtn && narrow.matches);
      if (inNav) menuBtn.parentNode.insertBefore(el, menuBtn);
      else document.body.appendChild(el);
      el.classList.toggle('carol--nav', inNav);
    }
    placePlayer();
    if (narrow.addEventListener) narrow.addEventListener('change', placePlayer);
    else if (narrow.addListener) narrow.addListener(placePlayer);

    var playBtn = $('.carol-play', el);
    var nextBtn = $('.carol-next', el);
    var titleEl = $('.carol-song', el);

    // Each visit starts with the song after the last one actually heard, in a cycle.
    var LAST_SONG_KEY = 'devfest-carols-last';
    function lastHeard() {
      try {
        var n = parseInt(localStorage.getItem(LAST_SONG_KEY), 10);
        return n >= 0 && n < SONGS.length ? n : -1;
      } catch (e) { return -1; }
    }
    function rememberHeard() {
      if (!sounding()) return; // only songs that really played count
      try { localStorage.setItem(LAST_SONG_KEY, String(song)); } catch (e) {}
    }
    song = (lastHeard() + 1) % SONGS.length;
    titleEl.textContent = SONGS[song].title;

    // iOS Safari mutes Web Audio with the ringer switch unless the page asks
    // for the media "playback" session (Safari 16.4+).
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}

    // iOS only unlocks audio output when a sound starts inside the user
    // gesture itself; a one-sample silent buffer is enough.
    function unlockOutput() {
      if (!ctx) return;
      try {
        var src = ctx.createBufferSource();
        src.buffer = ctx.createBuffer(1, 1, 22050);
        src.connect(ctx.destination);
        src.start(0);
      } catch (e) {}
      var resumed = ctx.resume();
      if (resumed && resumed.then) resumed.then(syncUi, function () {});
    }

    function setupAudio() {
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.16;
      // Soft feedback delay for a little sparkle.
      var delay = ctx.createDelay(1);
      var feedback = ctx.createGain();
      var wet = ctx.createGain();
      delay.delayTime.value = 0.28;
      feedback.gain.value = 0.25;
      wet.gain.value = 0.25;
      master.connect(ctx.destination);
      master.connect(delay);
      delay.connect(feedback);
      feedback.connect(delay);
      delay.connect(wet);
      wet.connect(ctx.destination);
      nextTime = ctx.currentTime + 0.1;
    }

    // One struck note: fast attack, exponential decay (shorter for short notes).
    function ring(freq, t, dur, level, partials) {
      var decay = Math.max(0.6, Math.min(1.6, 0.9 + dur));
      var env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.exponentialRampToValueAtTime(level, t + 0.005);
      env.gain.exponentialRampToValueAtTime(0.0001, t + decay);
      env.connect(master);
      partials.forEach(function (p, i) {
        var osc = ctx.createOscillator();
        var gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq * p[0];
        gain.gain.value = p[1];
        osc.connect(gain);
        gain.connect(env);
        osc.start(t);
        osc.stop(t + decay + 0.05);
        if (i === 0) osc.onended = function () { env.disconnect(); };
      });
    }

    function lowOf(freq) {
      var f = freq;
      while (f > 220) f /= 2;
      return f;
    }

    function isDownbeat(s, pos) {
      var m = ((pos - s.pickup) % s.bar + s.bar) % s.bar;
      return m < 1e-6 || s.bar - m < 1e-6;
    }

    // Flash the garland bulbs (html.is-beat) when the note actually sounds.
    function flashAt(t) {
      if (reduceMotion || document.hidden) return;
      setTimeout(function () {
        if (!playing) return;
        root.classList.add('is-beat');
        clearTimeout(beatOff);
        beatOff = setTimeout(function () { root.classList.remove('is-beat'); }, 140);
      }, Math.max(0, (t - ctx.currentTime) * 1000));
    }

    function selectSong(i) {
      song = (i + SONGS.length) % SONGS.length;
      idx = 0;
      beat = 0;
      titleEl.textContent = SONGS[song].title;
      rememberHeard();
    }

    // Lookahead scheduler: queue every note that starts within the window.
    function tick() {
      // Background tabs throttle timers; schedule further ahead there.
      var ahead = document.hidden ? 1.5 : LOOKAHEAD;
      if (nextTime < ctx.currentTime - 0.05) nextTime = ctx.currentTime + 0.05; // resync after a stall
      while (nextTime < ctx.currentTime + ahead) {
        var s = SONGS[song];
        if (idx >= s.notes.length) {
          selectSong(song + 1);
          nextTime += SONG_GAP;
          continue;
        }
        var note = s.notes[idx++];
        var dur = note.beats * 60 / s.bpm;
        if (note.freq) {
          ring(note.freq, nextTime, dur, 0.8, BELL);
          if (isDownbeat(s, beat)) ring(lowOf(note.freq), nextTime, dur, 0.45, WARM);
          flashAt(nextTime);
        }
        nextTime += dur;
        beat += note.beats;
      }
    }

    // A visitor who paused the music is not autoplayed again on later visits.
    var OFF_KEY = 'devfest-carols-off';
    function rememberOff(off) {
      try { if (off) localStorage.setItem(OFF_KEY, '1'); else localStorage.removeItem(OFF_KEY); } catch (e) {}
    }
    function wasTurnedOff() {
      try { return localStorage.getItem(OFF_KEY) === '1'; } catch (e) { return false; }
    }

    // The browser keeps the context suspended until a user gesture, so the
    // UI shows what is actually sounding, not just what was requested.
    function sounding() { return playing && ctx && ctx.state === 'running'; }
    function syncUi() {
      var on = Boolean(sounding());
      playBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
      playBtn.setAttribute('aria-label', on ? 'Pausar villancicos' : 'Reproducir villancicos');
      el.classList.toggle('is-playing', on);
      root.classList.toggle('is-caroling', on);
      rememberHeard();
      if (!on) {
        clearTimeout(beatOff);
        root.classList.remove('is-beat');
      }
    }

    function setPlaying(on) {
      playing = on;
      clearInterval(timer);
      timer = 0;
      if (on) {
        tick();
        timer = setInterval(tick, 25);
      }
      syncUi();
    }

    function start() {
      if (!ctx) {
        setupAudio();
        ctx.onstatechange = syncUi;
      }
      unlockOutput(); // inside a click this also unlocks iOS output
      setPlaying(true);
    }

    function stop() {
      setPlaying(false);
      if (ctx) ctx.suspend();
    }

    playBtn.addEventListener('click', function () {
      if (sounding()) {
        stop();
        rememberOff(true);
      } else {
        start();
        rememberOff(false);
      }
    });

    // Autoplay: try to start right away; if the browser blocks it, start on
    // the first click, tap or key press anywhere on the page.
    if (!wasTurnedOff()) {
      var UNLOCK = ['pointerdown', 'pointerup', 'click', 'keydown', 'touchend'];
      var unlock = function (e) {
        if (el.contains(e.target)) return; // the player's own buttons handle themselves
        if (!playing || ctx.state === 'running') {
          UNLOCK.forEach(function (t) { document.removeEventListener(t, unlock, true); });
          return;
        }
        unlockOutput();
      };
      start();
      UNLOCK.forEach(function (t) { document.addEventListener(t, unlock, true); });
    }

    // Jump to the next song; notes already queued may ring out.
    nextBtn.addEventListener('click', function () {
      selectSong(song + 1);
      if (ctx) nextTime = ctx.currentTime + 0.1;
    });
  }

  /* ------------------------------------------------------------------ */
  /* B. Section entrance motion                                          */
  /* ------------------------------------------------------------------ */

  var MO_STAGGER = 90;
  var MO_STAGGER_MAX = 450;

  function isBelowFold(el, vh) {
    return el.getBoundingClientRect().top > vh;
  }

  // Element is done entering: drop the motion classes so its own hover
  // transitions apply again. .reveal keeps its view-timeline animation off.
  function settle(el) {
    el.style.transitionDelay = '';
    el.classList.remove('mo', 'mo-in');
    el.removeAttribute('data-mo');
    if (el.classList.contains('reveal')) el.classList.add('mo-still');
  }

  function enter(el, delay) {
    var done = false;
    function finish(e) {
      if (done || (e && (e.target !== el || e.propertyName !== 'opacity'))) return;
      done = true;
      el.removeEventListener('transitionend', finish);
      settle(el);
    }
    if (delay) el.style.transitionDelay = delay + 'ms';
    void el.offsetWidth; // make sure the hidden state was rendered first
    el.addEventListener('transitionend', finish);
    el.classList.add('mo-in');
    setTimeout(finish, delay + 1000);
  }

  function initMotion() {
    if (reduceMotion || !hasIO) return; // content simply stays visible

    var vh = window.innerHeight || root.clientHeight;
    var targets = [];
    function add(el) {
      if (targets.indexOf(el) < 0 && !el.classList.contains('postcard') && isBelowFold(el, vh)) targets.push(el);
    }

    $$('.reveal').forEach(function (el) {
      if (el.classList.contains('lights')) {
        // Animate the light cards instead of their list.
        if (isBelowFold(el, vh)) el.classList.add('mo-still');
        return;
      }
      add(el);
    });
    $$('#tracks .light').forEach(add);
    $$('footer > div').forEach(add);

    targets.forEach(function (el) {
      var effect = 'up';
      if (el.classList.contains('light')) effect = 'drop';
      else if (el.classList.contains('display') && el.classList.contains('h2')) effect = 'heading';
      el.setAttribute('data-mo', effect);
      el.classList.add('mo');
    });

    var io = new IntersectionObserver(function (entries) {
      // Stagger siblings that enter together, in document order.
      var parents = [], counts = [];
      entries.forEach(function (entry) {
        var el = entry.target;
        var tallEnough = entry.intersectionRect.height > vh * 0.2; // very tall blocks never reach the ratio
        if (!entry.isIntersecting || (entry.intersectionRatio < 0.15 && !tallEnough)) return;
        io.unobserve(el);
        var k = parents.indexOf(el.parentNode);
        if (k < 0) {
          k = parents.push(el.parentNode) - 1;
          counts.push(0);
        }
        enter(el, Math.min(counts[k]++ * MO_STAGGER, MO_STAGGER_MAX));
      });
    }, { threshold: [0, 0.15], rootMargin: '0px 0px -8% 0px' });

    targets.forEach(function (el) { io.observe(el); });
  }

  /* Garlands of lights */

  var GARLAND_SECTIONS = '#agenda, #speakers, #ubicacion, #faq';
  var BULB_COLORS = ['#EA4335', '#FBBC04', '#34A853', '#4285F4'];
  var SCALLOP = 120; // target scallop width, px
  var WIRE_TOP = 2;
  var SAG = 14;

  function px(n) { return Math.round(n * 10) / 10; }

  function garlandMarkup(width) {
    var count = Math.max(1, Math.round(width / SCALLOP));
    var step = width / count;
    var low = WIRE_TOP + SAG; // lowest point of each quadratic scallop
    var d = 'M0 ' + WIRE_TOP;
    var bulbs = '';
    for (var i = 0; i < count; i++) {
      var x0 = i * step;
      var cx = px(x0 + step / 2);
      d += ' Q' + cx + ' ' + (WIRE_TOP + SAG * 2) + ' ' + px(x0 + step) + ' ' + WIRE_TOP;
      bulbs +=
        '<g class="gl-bulb" style="--i:' + i + ';--bc:' + BULB_COLORS[i % BULB_COLORS.length] +
        ';--tw:-' + ((i * 0.73) % 2.4).toFixed(2) + 's;transform-origin:' + cx + 'px ' + low + 'px">' +
        '<circle class="gl-halo" cx="' + cx + '" cy="' + (low + 10) + '" r="10"/>' +
        '<rect class="gl-cap" x="' + px(cx - 3) + '" y="' + (low - 1) + '" width="6" height="5" rx="1"/>' +
        '<ellipse class="gl-glass" cx="' + cx + '" cy="' + (low + 10) + '" rx="5" ry="7"/>' +
        '</g>';
    }
    return { count: count, html: '<path class="gl-wire" pathLength="1" d="' + d + '"/>' + bulbs };
  }

  function initGarlands() {
    var items = $$(GARLAND_SECTIONS).map(function (section) {
      section.classList.add('has-garland');
      var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('class', 'garland');
      svg.setAttribute('aria-hidden', 'true');
      svg.setAttribute('focusable', 'false');
      section.insertBefore(svg, section.firstChild);
      return { section: section, svg: svg, width: 0, count: 0 };
    });

    function draw(item) {
      var w = item.section.clientWidth;
      if (!w || w === item.width) return;
      var g = garlandMarkup(w);
      item.width = w;
      item.count = g.count;
      item.svg.innerHTML = g.html;
    }

    function light(item) {
      item.svg.classList.add('is-lit');
      setTimeout(function () { item.svg.classList.add('is-settled'); }, 1200 + item.count * 70);
    }

    items.forEach(draw);

    if (reduceMotion || !hasIO) {
      items.forEach(function (item) { item.svg.classList.add('is-lit', 'is-settled'); });
    } else {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          io.unobserve(entry.target);
          items.forEach(function (item) { if (item.section === entry.target) light(item); });
        });
      }, { threshold: 0.1 });
      items.forEach(function (item) { io.observe(item.section); });
    }

    var resizeTimer = 0;
    window.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () { items.forEach(draw); }, 150);
    });
  }

  /* ------------------------------------------------------------------ */
  /* C. Hero                                                             */
  /* ------------------------------------------------------------------ */

  function initParallax(hero, isVisible) {
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    // The bob animation owns `transform`, so parallax uses `translate`.
    var layers = $$('#inicio .deco-wide.float, #inicio .stats .float').map(function (el, i) {
      return { el: el, depth: 6 + (i * 7) % 17, x: 0, y: 0 }; // 6–22px max offset
    });
    if (!layers.length) return;

    var px0 = 0, py0 = 0, raf = 0;

    function step() {
      raf = 0;
      var moving = false;
      layers.forEach(function (l) {
        var gx = px0 * 2 * l.depth, gy = py0 * 2 * l.depth;
        l.x += (gx - l.x) * 0.08;
        l.y += (gy - l.y) * 0.08;
        if (Math.abs(gx - l.x) < 0.05 && Math.abs(gy - l.y) < 0.05) {
          l.x = gx;
          l.y = gy;
        } else {
          moving = true;
        }
        l.el.style.translate = l.x.toFixed(2) + 'px ' + l.y.toFixed(2) + 'px';
      });
      if (moving) start();
    }

    function start() {
      if (!raf && isVisible()) raf = requestAnimationFrame(step);
    }

    hero.addEventListener('mousemove', function (e) {
      var r = hero.getBoundingClientRect();
      px0 = (e.clientX - r.left) / r.width - 0.5;
      py0 = (e.clientY - r.top) / r.height - 0.5;
      start();
    });
    hero.addEventListener('mouseleave', function () {
      px0 = 0;
      py0 = 0;
      start();
    });
  }

  function initShootingStars(hero, isVisible) {
    // Insert stars before the content wrapper so the content paints above them.
    var anchor = null;
    for (var i = 0; i < hero.children.length; i++) {
      if (hero.children[i].classList.contains('wrap')) { anchor = hero.children[i]; break; }
    }

    function spawn() {
      var star = document.createElement('span');
      star.className = 'shooting-star';
      star.setAttribute('aria-hidden', 'true');
      star.style.left = (30 + Math.random() * 65).toFixed(1) + '%';
      star.style.top = (4 + Math.random() * 36).toFixed(1) + '%';
      hero.insertBefore(star, anchor);
      function remove() { if (star.parentNode) star.parentNode.removeChild(star); }
      star.addEventListener('animationend', remove);
      setTimeout(remove, 1600);
    }

    (function schedule() {
      setTimeout(function () {
        if (isVisible() && !document.hidden) spawn();
        schedule();
      }, 6000 + Math.random() * 5000);
    })();
  }

  function initHero() {
    var hero = $('#inicio');
    if (!hero || reduceMotion) return;
    var visible = true;
    if (hasIO) {
      new IntersectionObserver(function (entries) {
        visible = entries[entries.length - 1].isIntersecting;
      }).observe(hero);
    }
    function isVisible() { return visible; }
    initParallax(hero, isVisible);
    initShootingStars(hero, isVisible);
  }

  initMotion();
  initGarlands();
  initHero();
  initCarols();
})();
