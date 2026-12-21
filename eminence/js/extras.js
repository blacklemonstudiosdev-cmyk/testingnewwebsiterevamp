/* Eminence landing page, v2 refinements: chapter rail, scroll progress, cursor light, magnetic
   buttons, sparkles, hero star field, masked headings, scrambled eyebrows, card light and tilt,
   and the new chapters (library, a day, Zen Mode, numbers, FAQ).
   Extras.init() is called from Site.init(), after GSAP and ScrollTrigger are registered. */
(function () {
  'use strict';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var clamp01 = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };
  var mm = function (q) { return !!(window.matchMedia && matchMedia(q).matches); };
  var reduce = mm('(prefers-reduced-motion: reduce)');
  var fine = mm('(hover: hover) and (pointer: fine)');
  var PALETTE = ['#FF5FC0', '#FF8A4C', '#FFCB2E', '#FFFFFF', '#FFB27A'];

  function hexToRgb(h) { h = h.replace('#', ''); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; }
  function mix(a, b, t) { var x = hexToRgb(a), y = hexToRgb(b); return 'rgb(' + x.map(function (v, i) { return Math.round(v + (y[i] - v) * t); }).join(',') + ')'; }

  /* ---------------- scroll progress + chapter rail ---------------- */
  function initProgress() {
    var bar = $('#progress');
    if (bar) ScrollTrigger.create({ start: 0, end: 'max', onUpdate: function (self) { bar.style.transform = 'scaleX(' + self.progress.toFixed(4) + ')'; } });
  }
  function initRail() {
    $$('#rail a').forEach(function (a) {
      var t = $(a.getAttribute('href')); if (!t) return;
      ScrollTrigger.create({
        trigger: t, start: 'top 55%', end: 'bottom 55%',
        onToggle: function (self) { if (self.isActive) { $$('#rail a.on').forEach(function (x) { x.classList.remove('on'); }); a.classList.add('on'); } }
      });
    });
  }

  /* ---------------- cursor light ---------------- */
  function initCursor() {
    var g = $('#cursorGlow'); if (!g || !fine || reduce) return;
    var x = innerWidth / 2, y = innerHeight / 2, tx = x, ty = y, raf = 0;
    function tick() {
      x += (tx - x) * .12; y += (ty - y) * .12;
      g.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0)';
      raf = (Math.abs(tx - x) + Math.abs(ty - y) > .3) ? requestAnimationFrame(tick) : 0;
    }
    addEventListener('pointermove', function (e) {
      tx = e.clientX; ty = e.clientY; g.classList.add('on');
      if (!raf) raf = requestAnimationFrame(tick);
    }, { passive: true });
    document.addEventListener('pointerleave', function () { g.classList.remove('on'); });
  }

  /* ---------------- magnetic buttons + sparkles ---------------- */
  function burst(cx, cy, n) {
    if (reduce) return;
    for (var i = 0; i < n; i++) {
      var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      s.setAttribute('class', 'spark'); s.setAttribute('viewBox', '0 0 100 100');
      var u = document.createElementNS('http://www.w3.org/2000/svg', 'use'); u.setAttribute('href', '#star'); s.appendChild(u);
      var size = 7 + Math.random() * 11; s.style.width = s.style.height = size + 'px';
      document.body.appendChild(s);
      var a = Math.random() * Math.PI * 2, d = 40 + Math.random() * 90, dx = Math.cos(a) * d, dy = Math.sin(a) * d - 20, r = (Math.random() - .5) * 360;
      var base = 'translate(' + (cx - size / 2) + 'px,' + (cy - size / 2) + 'px)';
      var anim = s.animate([
        { transform: base + ' scale(0) rotate(0deg)', opacity: 1 },
        { transform: base + ' translate(' + dx * .8 + 'px,' + dy * .8 + 'px) scale(1) rotate(' + r * .6 + 'deg)', opacity: 1, offset: .55 },
        { transform: base + ' translate(' + dx + 'px,' + (dy + 30) + 'px) scale(0) rotate(' + r + 'deg)', opacity: 0 }
      ], { duration: 800 + Math.random() * 500, easing: 'cubic-bezier(.2,.7,.2,1)' });
      anim.onfinish = (function (el) { return function () { el.remove(); }; })(s);
    }
  }
  function initMagnetic() {
    $$('.btn, .pill').forEach(function (b) {
      if (fine && !reduce) {
        b.addEventListener('pointermove', function (e) {
          var r = b.getBoundingClientRect();
          b.style.translate = ((e.clientX - r.left - r.width / 2) * .22).toFixed(1) + 'px ' + ((e.clientY - r.top - r.height / 2) * .3).toFixed(1) + 'px';
        });
        b.addEventListener('pointerleave', function () { b.style.translate = '0px 0px'; });
      }
      if (b.classList.contains('primary')) {
        var last = 0;
        b.addEventListener('pointerenter', function (e) { var now = Date.now(); if (now - last > 900) { last = now; burst(e.clientX, e.clientY, 8); } });
        b.addEventListener('click', function (e) { burst(e.clientX, e.clientY, 16); });
      }
    });
  }

  /* ---------------- hero star field ---------------- */
  function initStars() {
    var c = $('#heroStars'); if (!c || reduce) return;
    var g = c.getContext('2d'), hero = $('.hero'), dpr = Math.min(devicePixelRatio || 1, 2), W = 0, H = 0;
    var n = innerWidth < 700 ? 38 : 85, ps = [], mx = 0, my = 0, smx = 0, smy = 0, visible = true, raf = 0;
    for (var i = 0; i < n; i++) {
      var z = .25 + Math.random() * .75;
      ps.push({ x: Math.random(), y: Math.random(), z: z, s: (Math.random() < .22 ? 3.5 + Math.random() * 4 : .8 + Math.random() * 1.4) * z,
        c: PALETTE[Math.floor(Math.random() * PALETTE.length)], ph: Math.random() * 6.28, sp: .004 + Math.random() * .012 });
    }
    function size() { var r = c.getBoundingClientRect(); W = r.width; H = r.height; c.width = W * dpr; c.height = H * dpr; }
    function star(x, y, r) {
      g.beginPath();
      g.moveTo(x, y - r); g.quadraticCurveTo(x, y, x + r, y); g.quadraticCurveTo(x, y, x, y + r);
      g.quadraticCurveTo(x, y, x - r, y); g.quadraticCurveTo(x, y, x, y - r); g.fill();
    }
    function draw(t) {
      raf = visible ? requestAnimationFrame(draw) : 0;
      smx += (mx - smx) * .05; smy += (my - smy) * .05;
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
      var ts = t / 1000;
      for (var i = 0; i < ps.length; i++) {
        var p = ps[i];
        p.y -= p.sp * p.z * .06; if (p.y < -.05) { p.y = 1.05; p.x = Math.random(); }
        var x = p.x * W + smx * 40 * p.z, y = p.y * H + smy * 30 * p.z;
        var tw = .45 + .55 * Math.sin(ts * (1.2 + p.z) + p.ph);
        g.globalAlpha = tw * (.35 + p.z * .6); g.fillStyle = p.c;
        if (p.s > 3) { g.shadowColor = p.c; g.shadowBlur = 12; star(x, y, p.s * (.8 + tw * .3)); g.shadowBlur = 0; }
        else { g.beginPath(); g.arc(x, y, p.s, 0, 6.283); g.fill(); }
      }
      g.globalAlpha = 1;
    }
    size(); addEventListener('resize', size);
    if (fine) hero.addEventListener('pointermove', function (e) { var r = hero.getBoundingClientRect(); mx = (e.clientX - r.left) / r.width - .5; my = (e.clientY - r.top) / r.height - .5; });
    new IntersectionObserver(function (es) { visible = es[0].isIntersecting; if (visible && !raf) raf = requestAnimationFrame(draw); }).observe(hero);
  }

  /* ---------------- masked word reveal ---------------- */
  function splitReveal(el) {
    var inners = [];
    function wrap(node) { var o = document.createElement('span'); o.className = 'rw'; node.parentNode.insertBefore(o, node); o.appendChild(node); }
    Array.prototype.slice.call(el.childNodes).forEach(function (n) {
      if (n.nodeType === 3) {
        var frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(function (part) {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
          var o = document.createElement('span'); o.className = 'rw';
          var i = document.createElement('span'); i.className = 'rw-i'; i.textContent = part;
          o.appendChild(i); frag.appendChild(o); inners.push(i);
        });
        el.replaceChild(frag, n);
      } else if (n.nodeType === 1 && n.tagName !== 'BR') {
        n.classList.add('rw-i'); wrap(n); inners.push(n);   // keep gradient spans whole
      }
    });
    return inners;
  }
  function initReveals() {
    $$('.reveal-words').forEach(function (h) {
      var inners = splitReveal(h);
      gsap.from(inners, { yPercent: 115, rotate: 5, duration: 1.15, stagger: .07, ease: 'power4.out',
        scrollTrigger: { trigger: h, start: 'top 85%' } });
    });
  }

  /* ---------------- scrambled eyebrows ---------------- */
  var GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ✦+·*';
  function scramble(el) {
    var final = el.textContent, q = [], frame = 0;
    for (var i = 0; i < final.length; i++) { var st = Math.floor(Math.random() * 14), en = st + 8 + Math.floor(Math.random() * 16); q.push([final[i], st, en]); }
    (function tick() {
      var out = '', done = 0;
      for (var i = 0; i < q.length; i++) {
        var ch = q[i][0];
        if (frame >= q[i][2] || ch === ' ') { out += ch; done++; }
        else if (frame >= q[i][1]) out += GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
        else out += ' ';
      }
      el.textContent = out; frame++;
      if (done < q.length) requestAnimationFrame(tick); else el.textContent = final;
    })();
  }
  function initScramble() {
    if (reduce) return;
    $$('main .eyebrow').forEach(function (el) {
      if (el.closest('.hero')) return;
      ScrollTrigger.create({ trigger: el, start: 'top 88%', once: true, onEnter: function () { scramble(el); } });
    });
  }

  /* ---------------- card light + tilt ---------------- */
  function initCards() {
    if (!fine) return;
    $$('.b, .tcard, .num, .faq-item, .moment, .lib-result').forEach(function (c) {
      var gl = document.createElement('i'); gl.className = 'glare'; c.appendChild(gl); c.classList.add('has-glare');
      var tilt = !reduce && (c.classList.contains('b') || c.classList.contains('tcard'));
      c.addEventListener('pointermove', function (e) {
        var r = c.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        c.style.setProperty('--mx', (px * 100).toFixed(1) + '%'); c.style.setProperty('--my', (py * 100).toFixed(1) + '%');
        if (tilt) {
          var ax = -(py - .5), ay = px - .5, m = Math.hypot(ax, ay);
          c.classList.add('tilting');
          c.style.rotate = m < .01 ? 'none' : (ax / m).toFixed(3) + ' ' + (ay / m).toFixed(3) + ' 0 ' + (m * 10).toFixed(2) + 'deg';
        }
      });
      c.addEventListener('pointerleave', function () { c.classList.remove('tilting'); if (tilt) c.style.rotate = 'none'; });
    });
  }

  /* ---------------- YOUR LIBRARY: files pour into the star ---------------- */
  var FILES = [
    ['PDF', 'Cells & Transport.pdf', '#FF7A7A'], ['KEY', 'Lecture 4 slides.key', '#60A5FA'], ['DOCX', 'Lab report draft.docx', '#93C5FD'],
    ['MD', 'Biology notes.md', '#A78BFA'], ['JPG', 'Scanned page 3.jpg', '#34D399'], ['TXT', 'Lecture 6 transcript', '#2DD4BF'],
    ['PDF', 'Respiration.pdf', '#FF7A7A'], ['PPTX', 'Organic chemistry.pptx', '#FB923C'], ['PDF', 'Past paper 2025.pdf', '#FF7A7A'],
    ['MD', 'Calculus notes.md', '#A78BFA'], ['DOCX', 'Essay outline.docx', '#93C5FD'], ['JPG', 'Whiteboard photo.jpg', '#34D399'],
    ['TXT', 'Lecture 2 transcript', '#2DD4BF'], ['PDF', 'Syllabus.pdf', '#FF7A7A']
  ];
  function initLibrary() {
    var stage = $('#libStage'); if (!stage) return;
    var files = FILES.map(function (f) {
      var el = document.createElement('div'); el.className = 'file';
      el.innerHTML = '<b class="ft" style="--fc:' + f[2] + '">' + f[0] + '</b><span></span>';
      el.lastChild.textContent = f[1]; stage.appendChild(el); return el;
    });
    $('#libTotal').textContent = files.length;
    // scatter on an ellipse around the star, a little jittered
    var seeds = files.map(function (_, i) { return { a: i / files.length * Math.PI * 2 + (Math.random() - .5) * .35, r: .78 + Math.random() * .3, rot: (Math.random() - .5) * 26 }; });
    function rx() { return Math.min(innerWidth * .4, 600); }
    function ry() { return Math.min(innerHeight * .25, 260); }
    gsap.set(files, { xPercent: -50, yPercent: -50, scale: 0, opacity: 0,
      x: function (i) { return Math.cos(seeds[i].a) * rx() * seeds[i].r; },
      y: function (i) { var y = Math.sin(seeds[i].a) * ry() * seeds[i].r; return y < 0 ? y * .7 : y; },
      rotate: function (i) { return seeds[i].rot; } });

    var count = $('#libCount'), lastCount = -1, FLY = 1.6;
    var tl = gsap.timeline({ defaults: { ease: 'none' },
      scrollTrigger: { trigger: '#library', start: 'top top', end: 'bottom bottom', scrub: 1, invalidateOnRefresh: true },
      // runs as the scrub catches up, so the counter tracks what's on screen
      onUpdate: function () {
        var n = tl.time() < FLY ? 0 : files.filter(function (f) { return +gsap.getProperty(f, 'opacity') < .05; }).length;
        if (n !== lastCount) { lastCount = n; count.textContent = n; }
      } });
    tl.to(files, { scale: 1, opacity: 1, duration: .6, stagger: .05, ease: 'back.out(1.7)' }, 0)
      .to(files, { x: 0, y: 0, rotate: 0, scale: .12, opacity: 0, duration: 1, stagger: .12, ease: 'power2.in' }, FLY)
      .fromTo('.lib-core', { scale: .75 }, { scale: 1.35, duration: 2.6 }, FLY)
      .to('.lib-rings', { opacity: 1, duration: .5 }, FLY + .2)
      .to('.lib-head', { opacity: 0, y: -50, filter: 'blur(8px)', duration: .8 }, 4.2)
      .to('.lib-rings', { opacity: 0, duration: .6 }, 4.4)
      .to('.lib-core', { scale: .5, y: function () { return -innerHeight * .3; }, duration: 1, ease: 'power2.inOut' }, 4.3)
      .fromTo('#libResult', { opacity: 0, y: 70, scale: .94 }, { opacity: 1, y: 0, scale: 1, duration: 1, ease: 'power2.out' }, 4.7)
      .fromTo('.lr-row', { opacity: 0, x: -24 }, { opacity: 1, x: 0, stagger: .22, duration: .6 }, 5.2)
      .to({}, { duration: .9 });
  }

  /* ---------------- A DAY: the sun crosses the sky ---------------- */
  var SKY = [
    [0, '#0a0a1c', '#3d1a3c', '#FF8A4C'],
    [.34, '#0b1d3f', '#b5703a', '#FFCB2E'],
    [.66, '#1c0f34', '#c2456e', '#FF5FC0'],
    [1, '#020208', '#0b1232', '#C7D2FE']
  ];
  var MOMENTS = [9, 13, 17.5, 22];
  function initDay() {
    var sec = $('#day'); if (!sec) return;
    var sky = $('#daySky'), stars = $('#dayStars'), sun = $('#sun'), lit = $('#arcLit'), glow = $('#sunGlowStop'), clock = $('#dayClock');
    var moments = $$('.moment', sec), dots = $$('.m-dots i', sec), START = 7.5, END = 23, lastMin = -1, lastM = -1;
    function fmt(h) {
      var hh = Math.floor(h), m = Math.floor((h - hh) * 60 / 5) * 5, ap = hh >= 12 ? 'pm' : 'am', h12 = hh % 12 || 12;
      return h12 + ':' + String(m).padStart(2, '0') + '<small>' + ap + '</small>';
    }
    function update(p) {
      var i = 0; while (i < SKY.length - 2 && p > SKY[i + 1][0]) i++;
      var a = SKY[i], b = SKY[i + 1], k = clamp01((p - a[0]) / (b[0] - a[0]));
      sky.style.background = 'linear-gradient(' + mix(a[1], b[1], k) + ' 0%,' + mix(a[1], b[1], k) + ' 30%,' + mix(a[2], b[2], k) + ' 100%)';
      glow.setAttribute('stop-color', mix(a[3], b[3], k));
      var th = Math.PI * (1 - p), x = 500 + Math.cos(th) * 420, y = 520 - Math.sin(th) * 420;
      sun.setAttribute('transform', 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ')');
      lit.style.strokeDashoffset = (1 - p).toFixed(4);
      stars.style.opacity = clamp01((p - .7) / .22).toFixed(3);
      var hour = START + p * (END - START), minKey = Math.floor(hour * 12);
      if (minKey !== lastMin) { lastMin = minKey; clock.innerHTML = fmt(hour); }
      var m = 0; MOMENTS.forEach(function (h, j) { if (hour >= h - .35) m = j; });
      if (m !== lastM) {
        lastM = m;
        moments.forEach(function (el, j) { el.classList.toggle('on', j === m); el.classList.toggle('past', j < m); });
        dots.forEach(function (d, j) { d.classList.toggle('on', j === m); });
      }
    }
    update(0);
    ScrollTrigger.create({ trigger: sec, start: 'top top', end: 'bottom bottom', scrub: true,
      onUpdate: function (self) { update(clamp01((self.progress - .04) / .9)); } });
    gsap.from('.day-clock', { opacity: 0, y: 30, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: sec, start: 'top 40%' } });
  }

  /* ---------------- ZEN MODE: the noise drifts away ---------------- */
  function initZen() {
    var sec = $('#zen'); if (!sec) return;
    var chips = $$('.zn', sec);
    function vec(el) { return [(parseFloat(el.style.getPropertyValue('--x')) - 50) / 50, (parseFloat(el.style.getPropertyValue('--y')) - 50) / 50]; }
    var tl = gsap.timeline({ defaults: { ease: 'none' },
      scrollTrigger: { trigger: sec, start: 'top top', end: 'bottom bottom', scrub: 1, invalidateOnRefresh: true } });
    tl.to(chips, {
        x: function (i, el) { return vec(el)[0] * innerWidth * .45; },
        y: function (i, el) { return vec(el)[1] * innerHeight * .45; },
        scale: .85, opacity: 0, filter: 'blur(12px)', duration: 1.3, stagger: .06, ease: 'power1.in' }, .15)
      .fromTo('.zen-veil', { opacity: 0 }, { opacity: 1, duration: 1.2 }, .2)
      .fromTo('.zen-core', { opacity: 0, scale: .9, filter: 'blur(14px)' }, { opacity: 1, scale: 1, filter: 'blur(0px)', duration: 1.1, ease: 'power2.out' }, 1)
      .to({}, { duration: 1 });
  }

  /* ---------------- NUMBERS: odometers ---------------- */
  function initNumbers() {
    $$('.odo').forEach(function (o) {
      var to = String(o.getAttribute('data-to')), cols = [];
      to.split('').forEach(function (d) {
        var col = document.createElement('span'); col.className = 'col';
        for (var r = 0; r < 2; r++) for (var n = 0; n < 10; n++) { var s = document.createElement('span'); s.textContent = n; col.appendChild(s); }
        col.dataset.d = d; o.appendChild(col); cols.push(col);
      });
      if (o.getAttribute('data-suffix')) { var suf = document.createElement('span'); suf.className = 'suf grad'; suf.textContent = o.getAttribute('data-suffix'); o.appendChild(suf); }
      o.setAttribute('aria-label', to + (o.getAttribute('data-suffix') || ''));
      ScrollTrigger.create({ trigger: o, start: 'top 85%', once: true, onEnter: function () {
        cols.forEach(function (c, i) {
          gsap.to(c, { yPercent: -(10 + +c.dataset.d) / 20 * 100, duration: reduce ? 0 : 2.2 + i * .25, ease: 'power4.out', delay: i * .08 });
        });
      } });
    });
    ScrollTrigger.batch('.num', { start: 'top 88%', once: true,
      onEnter: function (els) { gsap.fromTo(els, { opacity: 0, y: 50 }, { opacity: 1, y: 0, stagger: .1, duration: 1, ease: 'power3.out' }); } });
  }

  /* ---------------- FAQ ---------------- */
  function initFaq() {
    $$('.faq-item').forEach(function (it) {
      var b = $('.faq-q', it);
      b.addEventListener('click', function () {
        var open = !it.classList.contains('open');
        it.classList.toggle('open', open); b.setAttribute('aria-expanded', open);
      });
    });
    ScrollTrigger.batch('.faq-item', { start: 'top 92%', once: true,
      onEnter: function (els) { gsap.fromTo(els, { opacity: 0, y: 30 }, { opacity: 1, y: 0, stagger: .08, duration: .9, ease: 'power3.out' }); } });
  }

  /* ---------------- download: porthole reveal ---------------- */
  function initPorthole() {
    if (reduce) return;
    gsap.fromTo('#download', { clipPath: 'circle(16% at 50% 55%)' }, { clipPath: 'circle(75% at 50% 50%)', ease: 'none',
      scrollTrigger: { trigger: '#download', start: 'top bottom', end: 'top 10%', scrub: 1 } });
  }

  function init() {
    [initProgress, initRail, initCursor, initMagnetic, initStars, initReveals, initScramble, initCards,
     initLibrary, initDay, initZen, initNumbers, initFaq, initPorthole].forEach(function (fn) {
      try { fn(); } catch (e) { if (window.console) console.error('[extras] ' + fn.name, e); }
    });
  }

  window.Extras = { init: init };
})();
