/* Eminence landing page: scroll choreography for everything after the intro.
   Site.init() runs once, either straight away (no intro) or at the moment the intro's flash peaks. */
(function () {
  'use strict';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var clamp01 = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var started = false;

  function splitWords(el) {
    // Wrap each word in a span, keeping element children (like <em>) intact.
    var out = [];
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            var s = document.createElement('span'); s.className = 'w'; s.textContent = part;
            frag.appendChild(s); out.push(s);
          });
          node.replaceChild(frag, n);
        } else if (n.nodeType === 1 && !n.classList.contains('cite')) {
          walk(n);
        } else if (n.nodeType === 1) {
          out.push(n);
        }
      });
    })(el);
    return out;
  }

  /* ---------------- app window tilts upright ---------------- */
  function initShowcase() {
    gsap.fromTo('#appWin',
      { rotateX: 32, scale: .8, y: 80, opacity: .35 },
      { rotateX: 0, scale: 1, y: 0, opacity: 1, ease: 'none',
        scrollTrigger: { trigger: '#showcase', start: 'top 95%', end: 'center 55%', scrub: 1 } });
    gsap.fromTo('.win-glow', { opacity: 0, scale: .7 },
      { opacity: .42, scale: 1, ease: 'none',
        scrollTrigger: { trigger: '#showcase', start: 'top 80%', end: 'center center', scrub: 1 } });
  }

  /* ---------------- lens close-up → zoom out ---------------- */
  function initLens() {
    var tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: '#private', start: 'top top', end: 'bottom bottom', scrub: 1 }
    });
    tl.fromTo('.lens-rig', { scale: 3.1 }, { scale: 2.35, duration: 4.2 }, 0)
      .fromTo('.lens-eyebrow', { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: .9 }, .25)
      .fromTo('.lens-head', { opacity: 0, y: 46, scale: 1.06, filter: 'blur(16px)' },
        { opacity: 1, y: 0, scale: 1, filter: 'blur(0px)', duration: 1.4 }, .7)
      .to('.lens-text', { opacity: 0, y: -70, filter: 'blur(10px)', duration: 1.2 }, 4.1)
      .to('.lens-rig', { scale: .58, y: '-12vh', duration: 3, ease: 'power2.inOut' }, 4.2)
      .fromTo('.l-star', { opacity: .5 }, { opacity: 1, duration: 2.4 }, 4.4)
      .to('.l-spark', { opacity: 1, stagger: .2, duration: .8 }, 6)
      .fromTo('.lens-copy', { opacity: 0, y: 50 }, { opacity: 1, y: 0, duration: 1.3 }, 6.1)
      .fromTo('.lens-pills li', { opacity: 0, y: 18, scale: .9 }, { opacity: 1, y: 0, scale: 1, stagger: .18, duration: .7 }, 6.6)
      .to({}, { duration: 1.2 });
  }

  /* ---------------- Ask Eminence scrollytelling ---------------- */
  function typeInto(el, done) {
    if (el.dataset.typed) { if (done) done(); return; }
    el.dataset.typed = '1';
    var t = el.getAttribute('data-text'), i = 0;
    if (reduce) { el.textContent = t; el.classList.add('done'); if (done) done(); return; }
    (function tick() {
      el.textContent = t.slice(0, ++i);
      if (i < t.length) setTimeout(tick, 26 + Math.random() * 30);
      else { el.classList.add('done'); if (done) setTimeout(done, 220); }
    })();
  }
  function initAsk() {
    var chat = $('#chat'), msgs = $$('.m', chat), stream = $('#stream');
    var words = splitWords(stream), streamed = false, step = 0;

    function streamAnswer() {
      if (streamed) return; streamed = true;
      var i = 0;
      if (reduce) { words.forEach(function (w) { w.classList.add('v'); }); return; }
      (function tick() {
        if (i >= words.length) return;
        words[i++].classList.add('v');
        setTimeout(tick, words[i - 1].classList.contains('cite') ? 220 : 34);
      })();
    }
    function setStep(n) {
      if (n === step) return; step = n;
      msgs.forEach(function (m) { m.classList.toggle('show', +m.getAttribute('data-at') <= n); });
      var userMsgs = msgs.filter(function (m) { return m.classList.contains('user') && m.classList.contains('show'); });
      userMsgs.forEach(function (m, idx) {
        var t = $('.typed', m);
        typeInto(t, idx === 0 && n >= 2 ? streamAnswer : null);
      });
      if (n >= 2 && $('.typed', msgs[0]).classList.contains('done')) streamAnswer();
    }

    $$('.step').forEach(function (s) {
      var n = +s.getAttribute('data-step');
      ScrollTrigger.create({
        trigger: s, start: 'top 60%', end: 'bottom 40%',
        onToggle: function (self) { s.classList.toggle('on', self.isActive); if (self.isActive) setStep(n); }
      });
    });
    // first message appears as soon as the chapter arrives
    ScrollTrigger.create({ trigger: '#ask', start: 'top 70%', once: true, onEnter: function () { setStep(Math.max(step, 1)); } });
  }

  /* ---------------- Lecture Radar ---------------- */
  var TRANSCRIPT = [
    ['So the Krebs cycle runs in the mitochondrial matrix.'],
    ['Write this down:', 'exam1'],
    ['each turn gives you three NADH, one FADH₂ and one ATP.'],
    ['This will be on the midterm.', 'exam2'],
    ['Quick note: your lab report is'],
    ['now due Friday, not Thursday.', 'ann'],
    ['Okay, so'],
    ['why does oxygen matter here?', 'q'],
    ['Because it sits at the end of the chain and takes the electrons.']
  ];
  function initRadar() {
    var box = $('#transcript'), words = [], cueAt = {};
    TRANSCRIPT.forEach(function (seg) {
      var cls = seg[1] ? (seg[1].indexOf('exam') === 0 ? 'cue-exam' : seg[1] === 'ann' ? 'cue-ann' : 'cue-q') : '';
      seg[0].split(' ').forEach(function (word) {
        if (!word) return;
        var s = document.createElement('span'); s.className = 'w' + (cls ? ' ' + cls : ''); s.textContent = word;
        box.appendChild(s); box.appendChild(document.createTextNode(' '));
        words.push(s);
      });
      if (seg[1]) cueAt[seg[1]] = words.length; // flag fires once its phrase is fully spoken
    });
    var flags = $$('.flag'), timeEl = $('#recTime'), last = -1;
    ScrollTrigger.create({
      trigger: '#radar', start: 'top top', end: 'bottom bottom',
      onUpdate: function (self) {
        var p = clamp01((self.progress - .08) / .82);
        var idx = Math.round(p * words.length);
        if (idx === last) return; last = idx;
        for (var i = 0; i < words.length; i++) {
          words[i].classList.toggle('on', i < idx);
          words[i].classList.toggle('now', i === idx - 1);
        }
        flags.forEach(function (f) { f.classList.toggle('show', idx >= cueAt[f.getAttribute('data-at')]); });
        var secs = 42 * 60 + 17 + Math.round(p * 96);
        timeEl.textContent = '00:' + String(Math.floor(secs / 60)).padStart(2, '0') + ':' + String(secs % 60).padStart(2, '0');
        Radar.energy = 1;
      }
    });
    gsap.from('.radar-head > *', { opacity: 0, y: 40, stagger: .12, duration: 1, ease: 'power3.out',
      scrollTrigger: { trigger: '#radar', start: 'top 70%' } });
    gsap.from('.rec', { opacity: 0, y: 60, scale: .96, duration: 1.1, ease: 'power3.out',
      scrollTrigger: { trigger: '#radar', start: 'top 55%' } });
    Radar.start();
  }
  var Radar = {
    energy: 0, on: false,
    start: function () {
      var c = $('#wave'), g = c.getContext('2d'), self = this, visible = false, raf = 0;
      function size() { var r = c.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2); c.width = r.width * d; c.height = r.height * d; }
      size(); addEventListener('resize', size);
      var grad;
      function draw(t) {
        raf = visible ? requestAnimationFrame(draw) : 0;
        var w = c.width, h = c.height, n = Math.max(40, Math.floor(w / 9)), bw = w / n;
        if (!grad || grad._w !== w) { grad = g.createLinearGradient(0, 0, w, 0); grad.addColorStop(0, '#2DD4BF'); grad.addColorStop(.5, '#60A5FA'); grad.addColorStop(1, '#A78BFA'); grad._w = w; }
        self.energy *= .96;
        g.clearRect(0, 0, w, h); g.fillStyle = grad;
        var ts = t / 1000, e = .35 + self.energy * .65;
        for (var i = 0; i < n; i++) {
          var x = i / n;
          var a = Math.abs(Math.sin(i * .37 + ts * 3.1) * .5 + Math.sin(i * .11 - ts * 1.7) * .35 + Math.sin(i * .9 + ts * 5.3) * .15);
          var env = Math.sin(Math.PI * x) * .7 + .3;
          var bh = Math.max(3, a * env * e * h * .95);
          var r = Math.min(bw * .3, 3);
          g.beginPath();
          if (g.roundRect) g.roundRect(i * bw + bw * .2, (h - bh) / 2, bw * .6, bh, r); else g.rect(i * bw + bw * .2, (h - bh) / 2, bw * .6, bh);
          g.fill();
        }
      }
      new IntersectionObserver(function (es) {
        visible = es[0].isIntersecting;
        if (visible && !raf) raf = requestAnimationFrame(draw);
      }).observe(c);
    }
  };

  /* ---------------- statement word reveal ---------------- */
  function initStatement() {
    var words = splitWords($('#statement'));
    gsap.to(words, { opacity: 1, ease: 'none', stagger: .1,
      scrollTrigger: { trigger: '.statement', start: 'top 75%', end: 'bottom 55%', scrub: 1 } });
  }

  /* ---------------- study tools: horizontal gallery ---------------- */
  function initTools() {
    var track = $('#toolsTrack');
    var dist = function () { return Math.max(0, track.scrollWidth - innerWidth); };
    gsap.to(track, {
      x: function () { return -dist(); }, ease: 'none',
      scrollTrigger: { trigger: '#tools', start: 'top top', end: function () { return '+=' + dist(); },
        pin: true, scrub: 1, invalidateOnRefresh: true, anticipatePin: 1 }
    });
    gsap.from('.tcard', { opacity: 0, y: 80, rotate: 3, stagger: .08, duration: 1, ease: 'power3.out',
      scrollTrigger: { trigger: '#tools', start: 'top 75%' } });
    // planner calendar
    var grid = $('#calGrid'), ev = { 3: ['Chem exam', '#FCA5A5'], 9: ['Office hrs', '#86EFAC'], 12: ['Essay due', '#FDE68A'], 18: ['Lab report', '#93C5FD'], 24: ['Quiz', '#F9A8D4'] };
    for (var i = 1; i <= 28; i++) {
      var s = document.createElement('span'); s.textContent = i;
      if (ev[i]) { s.className = 'ev'; s.setAttribute('data-e', ev[i][0]); s.style.setProperty('--ec', ev[i][1]); }
      grid.appendChild(s);
    }
  }

  /* ---------------- equation graph ---------------- */
  function initGraph() {
    var svg = $('#plot'), NS = 'http://www.w3.org/2000/svg', S = 52, O = 300;
    var X = function (x) { return O + x * S; }, Y = function (y) { return O - y * S; };
    function el(tag, attrs, parent) { var e = document.createElementNS(NS, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); (parent || svg).appendChild(e); return e; }
    var grid = el('g', { 'class': 'grid' }), axis = el('g', { 'class': 'axis' }), ticks = el('g', { 'class': 'ticks' });
    for (var i = -6; i <= 6; i++) {
      el('line', { x1: X(i), y1: 0, x2: X(i), y2: 600 }, grid);
      el('line', { x1: 0, y1: Y(i), x2: 600, y2: Y(i) }, grid);
      if (i && i % 2 === 0) { el('text', { x: X(i), y: O + 20 }, ticks).textContent = i; el('text', { x: O - 14, y: Y(i) + 4 }, ticks).textContent = i; }
    }
    el('line', { x1: 0, y1: O, x2: 600, y2: O }, axis); el('line', { x1: O, y1: 0, x2: O, y2: 600 }, axis);
    function fnPath(f, a, b) { var d = '', st = .04; for (var x = a; x <= b + 1e-9; x += st) d += (d ? 'L' : 'M') + X(x).toFixed(1) + ' ' + Y(f(x)).toFixed(1); return d; }
    var circle = ''; for (var t = 0; t <= Math.PI * 2 + .01; t += .04) circle += (circle ? 'L' : 'M') + X(2 * Math.cos(t)).toFixed(1) + ' ' + Y(2 * Math.sin(t)).toFixed(1);
    var curves = [
      el('path', { 'class': 'curve', d: fnPath(Math.sin, -5.8, 5.8), stroke: '#FF5FC0', pathLength: 1 }),
      el('path', { 'class': 'curve', d: fnPath(function (x) { return x * x / 4 - 1; }, -4.6, 4.6), stroke: '#FF8A4C', pathLength: 1 }),
      el('path', { 'class': 'curve', d: circle, stroke: '#FFCB2E', pathLength: 1 })
    ];
    curves.forEach(function (c, i) { c.style.filter = 'drop-shadow(0 0 6px ' + ['#FF5FC0', '#FF8A4C', '#FFCB2E'][i] + ')'; });
    function point(x, y, label, color, dx, dy) {
      var g = el('g', { 'class': 'pt' });
      el('circle', { cx: X(x), cy: Y(y), r: 7, fill: color }, g);
      if (label) el('text', { x: X(x) + (dx || 0), y: Y(y) + (dy || -14), 'text-anchor': 'middle' }, g).textContent = label;
      return g;
    }
    var pts = [
      [point(-Math.PI, 0, '−π', '#FF5FC0', 0, -14), point(0, 0, '', '#FF5FC0'), point(Math.PI, 0, 'π', '#FF5FC0', 0, -14)],
      [point(-2, 0, '−2', '#FF8A4C', -16, 22), point(2, 0, '2', '#FF8A4C', 14, 22), point(0, -1, '(0, −1)', '#FF8A4C', 36, 18)],
      [point(0, 2, '(0, 2)', '#FFCB2E', 32, -10), point(0, -2, '(0, −2)', '#FFCB2E', 36, 16)]
    ];
    var eqs = ['y = \\sin x', 'y = \\frac{x^2}{4} - 1', 'x^2 + y^2 = 4'], items = $$('.eq-list li'), eqText = $('#eqText');
    var ranges = [[.06, .32], [.36, .62], [.66, .92]], lastTyped = '';
    ScrollTrigger.create({
      trigger: '#graph', start: 'top top', end: 'bottom bottom', scrub: true,
      onUpdate: function (self) {
        var p = self.progress, active = 0;
        ranges.forEach(function (r, i) {
          var k = clamp01((p - r[0]) / (r[1] - r[0]));
          curves[i].style.strokeDashoffset = 1 - k;
          pts[i].forEach(function (g) { g.classList.toggle('on', k > .98); });
          items[i].classList.toggle('on', k > 0);
          if (p >= r[0] - .04) active = i;
        });
        // type the active equation, character by character, across the first part of its range
        var r = ranges[active], txt = eqs[active], k2 = clamp01((p - (r[0] - .04)) / ((r[1] - r[0]) * .45));
        var s = txt.slice(0, Math.max(1, Math.round(k2 * txt.length)));
        if (s !== lastTyped) { eqText.textContent = s; lastTyped = s; }
      }
    });
    gsap.from('.graph-plot', { opacity: 0, scale: .9, duration: 1.2, ease: 'power3.out', scrollTrigger: { trigger: '#graph', start: 'top 60%' } });
    gsap.from('.graph-copy > *', { opacity: 0, y: 40, stagger: .1, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: '#graph', start: 'top 60%' } });
  }

  /* ---------------- Gradient Studio ---------------- */
  var PRESETS = [
    { name: 'Sunrise', c: ['#FF5FC0', '#FF8A4C', '#FFCB2E', '#7C3AED'] },
    { name: 'Lagoon', c: ['#22D3EE', '#3B82F6', '#10B981', '#A78BFA'] },
    { name: 'Nebula', c: ['#8B5CF6', '#EC4899', '#1E3A8A', '#F472B6'] },
    { name: 'Citrus', c: ['#FACC15', '#84CC16', '#F97316', '#22C55E'] },
    { name: 'Ember', c: ['#EF4444', '#F97316', '#7F1D1D', '#FBBF24'] }
  ];
  function hexToRgb(h) { h = h.replace('#', ''); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; }
  function initStudio() {
    var sec = $('#studio'), canvas = $('#studioCanvas'), win = $('#glassWin');
    var src = innerWidth < 820
      ? [{ x: 90, y: 16 }, { x: 93, y: 46 }, { x: 7, y: 60 }, { x: 88, y: 97 }]
      : [{ x: 18, y: 28 }, { x: 78, y: 18 }, { x: 62, y: 82 }, { x: 22, y: 84 }];
    src.forEach(function (s, i) { s.rgb = hexToRgb(PRESETS[0].c[i]); s.to = s.rgb.slice(); });
    var dots = src.map(function (s, i) {
      var d = document.createElement('button'); d.type = 'button'; d.className = 'src-dot'; d.setAttribute('aria-label', 'Colour source ' + (i + 1) + ', drag to move');
      sec.appendChild(d); s.el = d;
      d.addEventListener('pointerdown', function (e) {
        e.preventDefault(); d.setPointerCapture(e.pointerId); d.classList.add('drag');
        function mv(ev) { var r = sec.getBoundingClientRect(); s.x = clamp01((ev.clientX - r.left) / r.width) * 100; s.y = clamp01((ev.clientY - r.top) / r.height) * 100; render(); }
        function up() { d.classList.remove('drag'); d.removeEventListener('pointermove', mv); d.removeEventListener('pointerup', up); d.removeEventListener('pointercancel', up); }
        d.addEventListener('pointermove', mv); d.addEventListener('pointerup', up); d.addEventListener('pointercancel', up);
      });
      d.addEventListener('keydown', function (e) {
        var k = { ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -2], ArrowDown: [0, 2] }[e.key];
        if (k) { e.preventDefault(); s.x = Math.min(100, Math.max(0, s.x + k[0])); s.y = Math.min(100, Math.max(0, s.y + k[1])); render(); }
      });
      return d;
    });
    function rgb(a, al) { return 'rgba(' + a.map(Math.round).join(',') + ',' + al + ')'; }
    function render() {
      canvas.style.background = src.map(function (s) {
        return 'radial-gradient(circle at ' + s.x + '% ' + s.y + '%, ' + rgb(s.rgb, 1) + ' 0%, ' + rgb(s.rgb, .55) + ' 22%, ' + rgb(s.rgb, 0) + ' 58%)';
      }).join(',') + ',' + rgb(src.map(function (s) { return s.rgb; }).reduce(function (a, b) { return [a[0] + b[0] / 4, a[1] + b[1] / 4, a[2] + b[2] / 4]; }, [0, 0, 0]).map(function (v) { return v * .45; }), 1);
      src.forEach(function (s) { s.el.style.left = s.x + '%'; s.el.style.top = s.y + '%'; s.el.style.setProperty('--c', rgb(s.rgb, 1)); });
      var avg = src.reduce(function (a, s) { return [a[0] + s.rgb[0] / 4, a[1] + s.rgb[1] / 4, a[2] + s.rgb[2] / 4]; }, [0, 0, 0]);
      win.style.setProperty('--raw', rgb(avg, 1));
    }
    var anim = 0;
    function applyPreset(i) {
      src.forEach(function (s, j) { s.from = s.rgb.slice(); s.to = hexToRgb(PRESETS[i].c[j]); });
      var t0 = performance.now(); cancelAnimationFrame(anim);
      (function step(t) {
        var k = Math.min(1, (t - t0) / 700), e = 1 - Math.pow(1 - k, 3);
        src.forEach(function (s) { s.rgb = s.from.map(function (v, n) { return v + (s.to[n] - v) * e; }); });
        render(); if (k < 1) anim = requestAnimationFrame(step);
      })(t0);
      $$('#presets button').forEach(function (b, n) { b.classList.toggle('on', n === i); });
    }
    var pc = $('#presets');
    PRESETS.forEach(function (p, i) {
      var b = document.createElement('button'); b.type = 'button';
      b.innerHTML = '<i style="--sw:linear-gradient(135deg,' + p.c.join(',') + ')"></i>' + p.name;
      b.addEventListener('click', function () { applyPreset(i); });
      pc.appendChild(b);
    });
    $$('#presets button')[0].classList.add('on');
    render();

    // theme segmented control and translucency slider in the glass window
    var segs = $$('#themeSeg button');
    win.classList.add('dark');
    segs.forEach(function (b) {
      b.addEventListener('click', function () {
        segs.forEach(function (x) { x.classList.toggle('on', x === b); });
        var t = b.textContent.toLowerCase();
        win.classList.remove('light', 'dark', 'raw');
        win.classList.add(t === 'system' ? (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark') : t);
      });
    });
    $('#transl').addEventListener('input', function (e) { win.style.setProperty('--gt', (1 - e.target.value / 100) * .7); });

    // the sources drift in when the section arrives
    dots.forEach(function (d, i) { d.style.animationDelay = (.15 + i * .12) + 's'; });
    new IntersectionObserver(function (es, io) {
      if (es[0].isIntersecting) { sec.classList.add('in'); io.disconnect(); }
    }, { threshold: .35 }).observe(sec);
    gsap.from('.studio-copy > *', { opacity: 0, y: 40, stagger: .1, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: '#studio', start: 'top 60%' } });
    gsap.from('#glassWin', { opacity: 0, y: 60, rotateY: -12, duration: 1.2, ease: 'power3.out', scrollTrigger: { trigger: '#studio', start: 'top 55%' } });
  }

  /* ---------------- bento + chess board ---------------- */
  function initBento() {
    var board = $('#board'), pieces = { 1: '♚', 4: '♜', 8: '♟', 15: '♞', 20: '♙', 27: '♗', 31: '♕', 34: '♔' };
    var white = { 20: 1, 27: 1, 31: 1, 34: 1 };
    for (var i = 0; i < 36; i++) {
      var s = document.createElement('span'), r = Math.floor(i / 6), c = i % 6;
      s.className = (r + c) % 2 ? 'd' : 'l';
      if (pieces[i]) {
        var p = document.createElement('b'); p.textContent = pieces[i]; p.className = white[i] ? 'pw' : 'pb';
        if (i === 31) { p.classList.add('mv'); p.style.setProperty('--dx', '0'); p.style.setProperty('--dy', '-200%'); }
        s.appendChild(p);
      }
      board.appendChild(s);
    }
    ScrollTrigger.batch('.b', {
      start: 'top 88%',
      onEnter: function (els) { gsap.fromTo(els, { opacity: 0, y: 70, scale: .96 }, { opacity: 1, y: 0, scale: 1, stagger: .09, duration: 1, ease: 'power3.out', overwrite: true }); }
    });
    gsap.from('.bento-sec .sec-head > *', { opacity: 0, y: 40, stagger: .1, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: '.bento-sec', start: 'top 75%' } });
  }

  /* ---------------- engines marquee ---------------- */
  function initEngines() {
    var list = [
      ['Apple Intelligence', '', '#F5F5F7', 1], ['Llama 3.2 1B', 'L', '#FF8A4C', 1], ['Llama 3 8B', 'L', '#FF5FC0', 1],
      ['Mistral 7B', 'M', '#FFCB2E', 1], ['Phi-3 Mini', 'φ', '#2DD4BF', 1], ['Any GGUF from Hugging Face', 'G', '#A78BFA', 1],
      ['Anthropic', 'A', '#F4C9A8', 0], ['OpenAI', 'O', '#86EFAC', 0], ['Gemini', 'G', '#93C5FD', 0]
    ];
    function pill(e) {
      var ic = e[1] || '<svg viewBox="0 0 100 100" width="22" height="22"><use href="#star"/></svg>';
      return '<span class="eng"><i style="--ec:' + e[2] + '">' + ic + '</i><b>' + e[0] + '</b><em class="' + (e[3] ? '' : 'cloud') + '">' + (e[3] ? 'On your Mac' : 'Cloud · your key') + '</em></span>';
    }
    var a = list.map(pill).join(''), b = list.slice(4).concat(list.slice(0, 4)).map(pill).join('');
    $('#mq1').innerHTML = a + a; $('#mq2').innerHTML = b + b;
    gsap.from('.engines .sec-head > *', { opacity: 0, y: 40, stagger: .1, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: '.engines', start: 'top 75%' } });
  }

  /* ---------------- download ---------------- */
  function initDownload() {
    gsap.fromTo('.dl-star', { scale: .4, rotate: -90, opacity: 0 }, { scale: 1, rotate: 0, opacity: 1, ease: 'none',
      scrollTrigger: { trigger: '#download', start: 'top 90%', end: 'center 60%', scrub: 1 } });
    gsap.from(['.dl-h', '#download .cta-row', '#download .fine', '#download .note'], { opacity: 0, y: 40, stagger: .12, duration: 1, ease: 'power3.out',
      scrollTrigger: { trigger: '#download', start: 'top 45%' } });
  }

  function initNavLinks() {
    $$('a[href^="#"]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        var id = a.getAttribute('href'); if (id.length < 2) return;
        var t = $(id); if (!t) return;
        e.preventDefault();
        window.scrollTo({ top: t.getBoundingClientRect().top + scrollY - (id === '#top' ? 0 : 0), behavior: reduce ? 'auto' : 'smooth' });
      });
    });
    var replay = $('#replay');
    if (replay) replay.addEventListener('click', function (e) { e.preventDefault(); location.href = location.pathname + '?replay'; });
  }

  function init() {
    if (started) return; started = true;
    if (!window.gsap || !window.ScrollTrigger) { document.documentElement.classList.add('no-gsap'); return; }
    gsap.registerPlugin(ScrollTrigger);
    initNavLinks();
    initShowcase();
    initLens();
    initAsk();
    initRadar();
    initStatement();
    initTools();
    initGraph();
    initStudio();
    initBento();
    initEngines();
    initDownload();
    if (window.Extras) Extras.init();
    // fonts and images can shift layout; re-measure once they settle
    ScrollTrigger.refresh();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { ScrollTrigger.refresh(); });
    addEventListener('load', function () { ScrollTrigger.refresh(); });
  }

  window.Site = { init: init };

  // When the intro is skipped (reduced motion, deep link), start immediately.
  if (document.documentElement.classList.contains('no-intro')) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  }
})();
