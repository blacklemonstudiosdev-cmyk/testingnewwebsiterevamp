/* soundly: bespoke product page. Registered as window.BLApps['soundly']. See assets/apps/README.md.
   Concept: "the dial is the page". One big dial stays on screen and turns as you scroll while the
   features (comfort range, dynamic management, per-app volume, booster, the dial itself) gather around it.
   The CTA is api.dlPill(p) / api.dlControls(p): "Coming soon" until text.json says "Available Now", then the
   split download button (plus the download counter from download.json) takes over, same as Nexus. */
(function () {
  'use strict';
  window.BLApps = window.BLApps || {};

  var TAU = Math.PI * 2, N = 48, A0 = 135, SW = 270, BS = 56, NB = 10, HOT = '#ff8f7a';
  function ss(a, b, x) { var t = (x - a) / (b - a); t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function rad(d) { return d * Math.PI / 180; }
  function fitSq(c, max) {
    var r = c.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, max || 2);
    var w = Math.max(2, Math.round(r.width * d)), h = Math.max(2, Math.round(r.height * d));
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    return { w: w, h: h, d: d };
  }
  function palette(el) {
    var cs = getComputedStyle(el);
    return { c1: cs.getPropertyValue('--c1').trim() || '#2f8de4', c2: cs.getPropertyValue('--c2').trim() || '#6cb6f5', c3: cs.getPropertyValue('--c3').trim() || '#bfe0fb' };
  }
  /* canvases can be measured before the page is visible (0 x 0): refit whenever their box changes */
  function watch(ctx, el, fn) {
    if (!window.ResizeObserver) return;
    var ro = new ResizeObserver(function () { fn(); }); ro.observe(el); ctx.cleanup(function () { ro.disconnect(); });
  }
  function homeBtn() { return '<button class="cta cta-ghost" data-nav="home"><svg viewBox="0 0 24 24" style="transform:scaleX(-1)"><use href="#i-arr"/></svg><span>Return home</span></button>'; }

  /* ------------------------------------------------------------------ the dial, drawn on a canvas
     st: { val 0..1, boost 0..1, boostShow, band, waves, loud, man, segs [levels], segA, glow, t, rk (dial radius / canvas width), hl (flash notch) } */
  function drawDial(g, W, H, st, C) {
    var cx = W / 2, cy = H / 2, S = Math.min(W, H), R = S * (st.rk || .3), t = st.t || 0, i;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H);
    var vAng = A0 + SW * clamp(st.val, 0, 1) + BS * (st.boost || 0);

    // ambient glow
    var gl = g.createRadialGradient(cx, cy, R * .4, cx, cy, R * 2);
    gl.addColorStop(0, C.c2); gl.addColorStop(1, 'rgba(0,0,0,0)');
    g.globalAlpha = .16 * (st.glow == null ? 1 : st.glow); g.fillStyle = gl; g.fillRect(0, 0, W, H); g.globalAlpha = 1;

    // comfort band
    var b1 = R * 1.12, b2 = R * 1.42;
    if (st.band > .001) {
      var bg = g.createRadialGradient(cx, cy, b1, cx, cy, b2);
      bg.addColorStop(0, 'rgba(0,0,0,0)'); bg.addColorStop(.5, C.c2); bg.addColorStop(1, 'rgba(0,0,0,0)');
      g.globalAlpha = .3 * st.band; g.fillStyle = bg; g.beginPath(); g.arc(cx, cy, b2, 0, TAU); g.arc(cx, cy, b1, 0, TAU, true); g.fill();
      g.globalAlpha = .75 * st.band; g.strokeStyle = C.c3; g.lineWidth = Math.max(1, S * .0022);
      g.setLineDash([S * .006, S * .011]); g.lineDashOffset = -t / 60;
      g.beginPath(); g.arc(cx, cy, b1, 0, TAU); g.stroke(); g.beginPath(); g.arc(cx, cy, b2, 0, TAU); g.stroke();
      g.setLineDash([]); g.globalAlpha = 1;
    }

    // sound waves: ripple outward; too loud they spill past the band (hot), managed they stay inside it
    if (st.waves > .001) {
      var n = 7, ex = (st.loud || 0) * (1 - (st.man == null ? 1 : st.man)), r0 = R * .98;
      var rmax = lerp(R * 1.38, Math.max(R * 1.5, S * .5 - 4), ex);
      for (i = 0; i < n; i++) {
        var u = ((t / 1000) * .42 + i / n) % 1, r = r0 + u * (rmax - r0), amp = R * (.012 + .055 * ex) * (1 - u * .3);
        g.beginPath();
        for (var k = 0; k <= 120; k++) {
          var th = k / 120 * TAU, rr = r + amp * Math.sin(th * 7 + t / 300 + i * 1.7) + amp * .55 * Math.sin(th * 13 - t / 210 + i);
          var x = cx + Math.cos(th) * rr, y = cy + Math.sin(th) * rr;
          if (k) g.lineTo(x, y); else g.moveTo(x, y);
        }
        var hot = ex > .15 && r > b2;
        g.strokeStyle = hot ? HOT : C.c3; g.globalAlpha = st.waves * (1 - u) * (hot ? .95 : .5); g.lineWidth = Math.max(1, S * (.0024 + .003 * ex)); g.stroke();
      }
      g.globalAlpha = 1;
    }

    // per-app ring: each app owns a quarter of the arc and fills by its level
    if (st.segs && st.segA > .001) {
      var segs = st.segs, gap = 6, span = (SW - gap * (segs.length - 1)) / segs.length, rr2 = R * 1.08, cs = [C.c3, C.c2, '#ffffff', C.c1];
      g.lineCap = 'round'; g.lineWidth = Math.max(2, S * .012);
      for (i = 0; i < segs.length; i++) {
        var s0 = A0 + i * (span + gap);
        g.globalAlpha = .14 * st.segA; g.strokeStyle = '#ffffff'; g.beginPath(); g.arc(cx, cy, rr2, rad(s0), rad(s0 + span)); g.stroke();
        g.globalAlpha = st.segA; g.strokeStyle = cs[i % cs.length]; g.beginPath(); g.arc(cx, cy, rr2, rad(s0), rad(s0 + Math.max(.5, span * segs[i]))); g.stroke();
      }
      g.globalAlpha = 1; g.lineCap = 'butt';
    }

    // notches (0 -> 100%)
    g.lineCap = 'round';
    for (i = 0; i < N; i++) {
      var f = i / (N - 1), ang = A0 + SW * f, a = rad(ang), major = i % 6 === 0, lit = f <= st.val + 1e-4;
      var r1 = R * (major ? .83 : .87), r2 = R * .97, near = Math.max(0, 1 - Math.abs(ang - vAng) / 24);
      var x1 = cx + Math.cos(a) * r1, y1 = cy + Math.sin(a) * r1, x2 = cx + Math.cos(a) * r2, y2 = cy + Math.sin(a) * r2;
      var flash = st.hl === i ? 1 : 0;
      if (lit) {
        var col = f < .34 ? C.c1 : f < .67 ? C.c2 : C.c3;
        g.strokeStyle = col; g.globalAlpha = .22 + .3 * near + .4 * flash; g.lineWidth = S * (major ? .022 : .016);
        g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
        g.globalAlpha = 1; g.strokeStyle = flash ? '#ffffff' : col; g.lineWidth = S * (major ? .0075 : .0055);
      } else { g.strokeStyle = '#ffffff'; g.globalAlpha = .12 + .3 * near; g.lineWidth = S * (major ? .006 : .0045); }
      g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
    }
    // booster notches beyond 100%
    if (st.boostShow > .001) {
      for (i = 0; i < NB; i++) {
        var fb = (i + 1) / NB, ab = rad(A0 + SW + BS * fb), litB = fb <= (st.boost || 0) + 1e-4;
        var bx1 = cx + Math.cos(ab) * R * .85, by1 = cy + Math.sin(ab) * R * .85, bx2 = cx + Math.cos(ab) * R * .99, by2 = cy + Math.sin(ab) * R * .99;
        if (litB) { g.strokeStyle = C.c3; g.globalAlpha = .45 * st.boostShow; g.lineWidth = S * .026; g.beginPath(); g.moveTo(bx1, by1); g.lineTo(bx2, by2); g.stroke(); g.strokeStyle = '#ffffff'; g.globalAlpha = st.boostShow; g.lineWidth = S * .008; }
        else { g.strokeStyle = '#ffffff'; g.globalAlpha = .1 * st.boostShow; g.lineWidth = S * .005; g.setLineDash([S * .004, S * .006]); }
        g.beginPath(); g.moveTo(bx1, by1); g.lineTo(bx2, by2); g.stroke(); g.setLineDash([]);
      }
      g.globalAlpha = 1;
    }
    g.lineCap = 'butt'; g.globalAlpha = 1;

    // the knob
    var kr = R * .74;
    g.save(); g.shadowColor = 'rgba(0,0,0,.7)'; g.shadowBlur = S * .05; g.shadowOffsetY = S * .015;
    var kg = g.createRadialGradient(cx - kr * .35, cy - kr * .45, kr * .1, cx, cy, kr);
    kg.addColorStop(0, '#26303d'); kg.addColorStop(.6, '#121821'); kg.addColorStop(1, '#07090d');
    g.fillStyle = kg; g.beginPath(); g.arc(cx, cy, kr, 0, TAU); g.fill(); g.restore();
    if (g.createConicGradient) {
      var cg = g.createConicGradient(rad(vAng), cx, cy);
      cg.addColorStop(0, 'rgba(255,255,255,.13)'); cg.addColorStop(.12, 'rgba(255,255,255,0)'); cg.addColorStop(.38, 'rgba(255,255,255,.05)'); cg.addColorStop(.5, 'rgba(255,255,255,.11)');
      cg.addColorStop(.62, 'rgba(255,255,255,0)'); cg.addColorStop(.88, 'rgba(255,255,255,.05)'); cg.addColorStop(1, 'rgba(255,255,255,.13)');
      g.fillStyle = cg; g.beginPath(); g.arc(cx, cy, kr * .97, 0, TAU); g.fill();
    }
    var rim = g.createLinearGradient(cx, cy - kr, cx, cy + kr); rim.addColorStop(0, 'rgba(255,255,255,.35)'); rim.addColorStop(1, 'rgba(255,255,255,.03)');
    g.strokeStyle = rim; g.lineWidth = Math.max(1, S * .004); g.beginPath(); g.arc(cx, cy, kr, 0, TAU); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.06)'; g.beginPath(); g.arc(cx, cy, kr * .76, 0, TAU); g.stroke();
    // grip
    var ga = rad(vAng), gx = cx + Math.cos(ga) * kr * .82, gy = cy + Math.sin(ga) * kr * .82;
    g.save(); g.shadowColor = C.c3; g.shadowBlur = S * .03; g.fillStyle = (st.boost || 0) > .02 ? '#ffffff' : C.c3;
    g.beginPath(); g.arc(gx, gy, R * .05, 0, TAU); g.fill(); g.restore();
  }
  function readout(el, st) {
    if (!el) return;
    var b = el.querySelector('b'), s = el.querySelector('span'), boosting = (st.boost || 0) > .02;
    var v = boosting ? '100+' : String(Math.round(clamp(st.val, 0, 1) * 100)), lab = boosting ? 'Boost' : 'Volume';
    if (b.textContent !== v) b.textContent = v;
    if (s.textContent !== lab) { s.textContent = lab; el.classList.toggle('boost', boosting); }
  }

  /* the owner's feature list, expanded (see report) */
  var FEATS = [
    ['Comfort', 'Detected comfort range', 'Soundly detects the range of volume you are comfortable with.'],
    ['Comfort', 'Dynamic sound management', 'Sound is managed on the fly to stay within your comfort range, and brought back when it strays.'],
    ['Control', 'Per-app volume control', 'Give each app its own volume level, set individually.'],
    ['Control', 'Volume booster', 'Boost the volume past 100% when the usual maximum is not enough.'],
    ['Feel', 'A satisfying volume dial', 'Change the volume with a dial that is genuinely enjoyable to turn.']
  ];
  var APPS = [['Music', .72], ['Video', .5], ['Calls', .86], ['Games', .38]];

  window.BLApps['soundly'] = {

    /* opening: a dial on black turns as you scroll; waves ripple out, get too loud, are pulled back inside the comfort band; the dial settles */
    intro: function (host, onReveal, kit, p, api) {
      return kit.scrollIntro(host, { vh: 680, flash: '#dff0ff', className: 'intro-soundly', build: function (stage) {
        var wrap = document.createElement('div');
        wrap.className = 'app-soundly sdi';
        wrap.setAttribute('style', kit.stageVars(api.stopsFor(p)));
        wrap.innerHTML = '<canvas></canvas><div class="sd-read sdi-read"><b>0</b><span>Volume</span></div>'
          + '<p class="sdi-tag t1">Louder</p><p class="sdi-tag t2 hot">Too loud</p><p class="sdi-tag t3">Back inside your comfort range</p>'
          + '<p class="sdi-title" style="' + api.nstyle(p) + '">Soundly<span>.</span></p>';
        stage.appendChild(wrap);
        var cv = wrap.querySelector('canvas'), g = cv.getContext('2d'), rd = wrap.querySelector('.sdi-read'), tags = [].slice.call(wrap.querySelectorAll('.sdi-tag')),
          title = wrap.querySelector('.sdi-title'), C = palette(wrap), sz = fitSq(cv, 2);
        return {
          resize: function () { sz = fitSq(cv, 2); },
          update: function (pr, t) {
            var appear = ss(0, .08, pr), waves = ss(.1, .2, pr), loud = ss(.22, .4, pr), band = ss(.42, .52, pr), man = ss(.5, .66, pr), settle = ss(.7, .9, pr);
            var v = lerp(.1, .9, ss(.03, .4, pr)); v = lerp(v, .55, man); v = lerp(v, .5, settle);
            v += .07 * Math.sin((pr - .66) * 70) * ss(.66, .7, pr) * (1 - ss(.7, .84, pr));
            var shake = loud * (1 - man) * 3;
            var st = { val: clamp(v, 0, 1), band: band, waves: waves * (1 - settle * .55), loud: loud, man: man, glow: .6 + band * .6, t: t, rk: .19 };
            wrap.style.setProperty('--ap', appear.toFixed(3));
            cv.style.transform = 'translate(' + (Math.sin(t / 37) * shake).toFixed(2) + 'px,' + (Math.cos(t / 41) * shake).toFixed(2) + 'px) scale(' + (.86 + .14 * appear).toFixed(3) + ')';
            drawDial(g, sz.w, sz.h, st, C); readout(rd, st);
            tags[0].style.opacity = (ss(.06, .14, pr) * (1 - ss(.24, .3, pr))).toFixed(3);
            tags[1].style.opacity = (ss(.28, .36, pr) * (1 - ss(.48, .54, pr))).toFixed(3);
            tags[2].style.opacity = (ss(.58, .66, pr) * (1 - ss(.82, .88, pr))).toFixed(3);
            var ti = ss(.84, .93, pr);
            title.style.opacity = ti.toFixed(3); title.style.transform = 'translate(-50%,' + ((1 - ti) * 26).toFixed(1) + 'px)';
          }
        };
      } }, onReveal);
    },

    render: function (body, p, api, kit, ctx) {
      var R = kit.reduce, esc = kit.esc, ns = api.nstyle(p), alive = true;
      var plat = [];   // platform line under the CTA, built from whatever text.json links
      if (p.available === 'yes') { if (p.mac && p.mac.silicon) plat.push('Apple Silicon'); if (p.mac && p.mac.intel) plat.push('Apple Intel'); if (p.windows) plat.push('Windows'); if (p.android) plat.push('Android'); }
      ctx.cleanup(function () { alive = false; });
      function visible(el, fn) {
        if (!('IntersectionObserver' in window)) { fn(true); return; }
        var io = new IntersectionObserver(function (es) { fn(es[0].isIntersecting); }, { rootMargin: '100px 0px' });
        io.observe(el); ctx.cleanup(function () { io.disconnect(); });
      }
      var CH = [
        ['01', 'Comfort range', 'Your range, <span class="gradx">detected.</span>', 'Soundly detects the range of volume you are comfortable with. That band becomes the place your sound lives.'],
        ['02', 'Managed for you', 'Kept inside <span class="gradx">the band.</span>', 'Sound is managed dynamically. When it drifts out of your comfort range, Soundly brings it back inside.'],
        ['03', 'Per-app volume', 'Every app, <span class="gradx">its own level.</span>', 'Set the volume of each app individually. Try it: move a slider and watch its arc on the dial.'],
        ['04', 'Volume booster', 'Past <span class="gradx">100%.</span>', 'When the maximum is not enough, the volume booster takes it further.'],
        ['05', 'The dial', 'A dial worth <span class="gradx">turning.</span>', 'Volume control, reimagined as a dial you will enjoy turning. ' + (kit.fine ? 'Grab it and give it a turn.' : 'There is a bigger one to spin further down.')]
      ];
      var widgets = [
        '<div class="sd-w sd-w-range"><div class="sd-w-h"><span>Loudness</span><em><i></i>Detected</em></div><div class="sd-scale"><i class="band"><b>Your comfort range</b></i><i class="dot"></i></div><div class="sd-ticks"><span>Quiet</span><span>Loud</span></div></div>',
        '<div class="sd-w sd-w-mgr"><div class="sd-w-h"><span>Level</span><em>Comfort range</em></div>'
          + '<div class="sd-mrow"><span>Incoming</span><div class="sd-mbar raw"><i></i></div></div>'
          + '<div class="sd-mrow"><span>What you hear</span><div class="sd-mbar out"><i></i></div></div><div class="sd-mband" aria-hidden="true"></div></div>',
        '<div class="sd-w sd-w-apps">' + APPS.map(function (a, i) { return '<label class="sd-app" style="--k:' + ['var(--c3)', 'var(--c2)', '#fff', 'var(--c1)'][i] + '"><i></i><span>' + a[0] + '</span><input type="range" min="0" max="100" value="' + Math.round(a[1] * 100) + '" data-i="' + i + '" aria-label="' + a[0] + ' volume"><b>' + Math.round(a[1] * 100) + '</b></label>'; }).join('') + '</div>',
        '<div class="sd-w sd-w-boost"><div class="sd-w-h"><span>Output</span><em class="sd-bst">Boost</em></div><div class="sd-btrack"><i class="fill"></i><i class="mark"><b>100%</b></i></div><div class="sd-ticks"><span>0</span><span>Booster</span></div></div>',
        '<div class="sd-w sd-w-turn"><div class="sd-hand" aria-hidden="true"><i></i></div><p>' + (kit.fine ? 'Drag the dial. Every notch lights as it passes.' : 'Keep scrolling to spin the big dial.') + '</p></div>'
      ];

      body.innerHTML =
        /* ---------- hero ---------- */
        '<section class="sd-hero"><div class="sd-rings" aria-hidden="true"><i></i><i></i><i></i><i></i></div>'
      + '<div class="sd-hero-in">' + api.iconSlot(p, 'px-badge sd-badge')
      + '<p class="p2-status p2-rise" style="--d:.1s"><span class="dot' + (p.available === 'yes' ? '' : ' soon') + '"></span>' + esc(p.status || 'Coming soon') + '</p>'
      + '<h1 class="sd-title p2-rise" style="--d:.2s;' + ns + '"><span class="gradx shine">Soundly</span>.</h1>'
      + '<p class="p2-lede">' + kit.animWords(p.tagline || '') + '</p>'
      + '<div class="p2-cta p2-rise" style="--d:.55s">' + api.dlControls(p) + '</div></div>'
      + '<div class="p2-cue" aria-hidden="true"><i></i></div></section>'

        /* ---------- the dial stage: one dial, five chapters around it ---------- */
      + '<section class="sd-stage"><div class="sd-pin">'
      + '<div class="sd-dialwrap"><canvas class="sd-dial" aria-hidden="true"></canvas><div class="sd-read"><b>0</b><span>Volume</span></div></div>'
      + '<div class="sd-chaps">' + CH.map(function (c, i) {
          return '<article class="sd-chap' + (i === 0 ? ' on' : '') + '" data-i="' + i + '"><div class="sd-copy"><p class="sd-num"><b>' + c[0] + '</b> / 05 · ' + c[1] + '</p><h2>' + c[2] + '</h2><p class="p2-sub">' + c[3] + '</p></div>'
            + '<div class="sd-wcol">' + widgets[i] + '</div></article>';
        }).join('') + '</div>'
      + '<div class="sd-dots" aria-hidden="true">' + CH.map(function (c, i) { return '<i' + (i === 0 ? ' class="on"' : '') + '></i>'; }).join('') + '</div>'
      + '</div></section>'

        /* ---------- comfort-range visualiser ---------- */
      + '<section class="sd-viz"><div class="sd-in">'
      + '<header class="sd-hd"><p class="p2-eyebrow">Comfort range, live</p><h2 class="sd-h">Loud moments, <span class="gradx">brought back.</span></h2>'
      + '<p class="p2-sub">Flip Soundly off and on. The bright line is what reaches your ears; the band is your comfort range.</p></header>'
      + '<div class="sd-vizbox"><div class="sd-viz-top"><button type="button" class="sd-switch on" role="switch" aria-checked="true"><i></i><span>Soundly on</span></button>'
      + '<span class="sd-legend"><i class="l1"></i>Incoming<i class="l2"></i>What you hear</span></div>'
      + '<canvas class="sd-vizcv" aria-label="Illustration of loudness kept inside a comfort band"></canvas><p class="sd-viz-note">Illustration, not a recording.</p></div>'
      + '</div></section>'

        /* ---------- statement ---------- */
      + '<section class="sd-stmt"><p class="sd-stmt-t">' + kit.stmtHTML('Not too loud. Not too quiet. *Right inside your comfort range,* app by app, with a dial *you will enjoy turning.*') + '</p></section>'

        /* ---------- the satisfying dial ---------- */
      + '<section class="sd-turn"><div class="sd-in sd-turn-in">'
      + '<header class="sd-hd"><p class="p2-eyebrow">The satisfying dial</p><h2 class="sd-h">Go on, <span class="gradx">give it a spin.</span></h2>'
      + '<p class="p2-sub">Drag it, flick it, or use the arrow keys. Every notch lights as it passes.</p>'
      + '<button type="button" class="sd-snd" aria-pressed="false"><i></i><span>Notch sound off</span></button></header>'
      + '<div class="sd-big" role="slider" tabindex="0" aria-label="Volume dial" aria-valuemin="0" aria-valuemax="100" aria-valuenow="40"><canvas aria-hidden="true"></canvas><div class="sd-read big"><b>40</b><span>Volume</span></div></div>'
      + '</div></section>'

        /* ---------- features around the dial ---------- */
      + '<section class="sd-feats"><div class="sd-in">'
      + '<header class="sd-hd center"><p class="p2-eyebrow">Everything in Soundly</p><h2 class="sd-h">Five ideas, <span class="gradx">one dial.</span></h2></header>'
      + '<div class="sd-orbit"><div class="sd-ring" aria-hidden="true"><i></i><span class="sd-ring-c">' + api.iconSlot(p, 'pcta-badge sd-ring-badge') + '</span></div>'
      + FEATS.map(function (f, i) { return '<article class="sd-feat f' + i + '"><span class="sd-feat-g">' + f[0] + '</span><h3>' + esc(f[1]) + '</h3><p>' + esc(f[2]) + '</p></article>'; }).join('')
      + '</div></div></section>'

        /* ---------- CTA ---------- */
      + '<section class="sd-cta"><div class="sd-cta-ring" aria-hidden="true"></div>'
      + '<p class="p2-status"><span class="dot' + (p.available === 'yes' ? '' : ' soon') + '"></span>' + esc(p.status || 'Coming soon') + '</p>'
      + '<h2 class="sd-cta-h" style="' + ns + '">Turn it <span class="gradx">your way.</span></h2>'
      + '<p class="p2-sub">' + (p.available === 'yes' ? 'Soundly is ready when you are.' : 'Soundly is on its way.') + '</p>'
      + '<div class="p2-cta-row">' + api.dlPill(p) + homeBtn() + '</div>'
      + (plat.length ? '<p class="p2-plat">' + plat.map(esc).join('<i>·</i>') + '</p>' : '')
      + (p.counter ? '<div class="p2-count"><div class="odo" data-to="' + esc(p.counter.downloads) + '"></div><p>downloads and counting</p></div>' : '')
      + (p.available === 'yes' && p.disclaimer ? '<p class="p2-note">' + esc(p.disclaimer) + '</p>' : '')
      + '</section>';

      var root = body.closest('.p2') || body, C = palette(root);

      /* ---------- the dial stage ---------- */
      var stage = body.querySelector('.sd-stage'), dcv = body.querySelector('.sd-dial'), dg = dcv.getContext('2d'), dread = body.querySelector('.sd-dialwrap .sd-read'),
        chaps = [].slice.call(body.querySelectorAll('.sd-chap')), dots = [].slice.call(body.querySelectorAll('.sd-dots i')),
        levels = APPS.map(function (a) { return a[1]; }), bfill = body.querySelector('.sd-btrack .fill'), bst = body.querySelector('.sd-bst'),
        dsz = fitSq(dcv, 2), target = R ? .1 : 0, cur = target, user = 0, curCh = -1, vis = !!R, lastT = 0;
      ctx.on(window, 'resize', function () { dsz = fitSq(dcv, 2); }); watch(ctx, dcv, function () { dsz = fitSq(dcv, 2); if (R) drawStage(0); });
      [].forEach.call(body.querySelectorAll('.sd-app input'), function (inp) {
        inp.addEventListener('input', function () { levels[+inp.getAttribute('data-i')] = inp.value / 100; inp.parentNode.querySelector('b').textContent = inp.value; inp.style.setProperty('--v', inp.value + '%'); if (R) drawStage(0); });
        inp.style.setProperty('--v', inp.value + '%');
      });
      function stageState(pr, t) {
        var ch = pr * 5;
        var v = .42 + .1 * ss(0, 1, ch);
        v = lerp(v, .88, ss(1, 1.3, ch)); v = lerp(v, .56, ss(1.4, 1.75, ch)); v = lerp(v, 1, ss(3.05, 3.45, ch)); v = lerp(v, .5, ss(4, 4.5, ch));
        return {
          val: clamp(v + user, 0, 1), t: t, rk: .3,
          band: ss(.05, .5, ch) * (1 - .55 * ss(2, 2.4, ch)) * (1 - ss(2.9, 3.1, ch)) + .5 * ss(4.2, 4.6, ch),
          waves: (.55 + .45 * ss(.9, 1.1, ch)) * (1 - ss(1.9, 2.2, ch)) + .3 * ss(4.3, 4.7, ch),
          loud: ss(1, 1.25, ch) * (1 - ss(1.85, 2, ch)),
          man: clamp(1 - ss(1, 1.12, ch) + ss(1.4, 1.75, ch), 0, 1),
          segs: levels, segA: ss(2, 2.25, ch) * (1 - ss(2.85, 3, ch)),
          boostShow: ss(2.95, 3.15, ch) * (1 - ss(4.1, 4.3, ch)), boost: ss(3.45, 3.85, ch) * (1 - ss(4, 4.25, ch)),
          glow: .7 + .5 * ss(4.3, 4.8, ch), ch: ch
        };
      }
      function drawStage(t) {
        var st = stageState(cur, t), ci = clamp(Math.floor(st.ch + .0001), 0, 4);
        if (ci !== curCh) { curCh = ci; user = 0; chaps.forEach(function (c, i) { c.classList.toggle('on', i === ci); }); dots.forEach(function (d, i) { d.classList.toggle('on', i <= ci); }); }
        drawDial(dg, dsz.w, dsz.h, st, C); readout(dread, st);
        if (bfill) { var bw = clamp(st.val, 0, 1) * 70 + (st.boost || 0) * 30; bfill.style.width = bw.toFixed(2) + '%'; bfill.classList.toggle('hot', (st.boost || 0) > .02); bst.classList.toggle('on', (st.boost || 0) > .02); }
      }
      // mouse users can grab the stage dial; touch keeps scrolling the page
      (function () {
        var wrap = body.querySelector('.sd-dialwrap'), on = false, last = 0;
        function ang(e) { var r = wrap.getBoundingClientRect(); return Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180 / Math.PI; }
        wrap.addEventListener('pointerdown', function (e) { if (e.pointerType === 'touch') return; on = true; last = ang(e); wrap.setPointerCapture(e.pointerId); wrap.classList.add('grab'); e.preventDefault(); });
        wrap.addEventListener('pointermove', function (e) { if (!on) return; var a = ang(e), d = a - last; if (d > 180) d -= 360; if (d < -180) d += 360; last = a; user = clamp(user + d / SW, -1, 1); if (R) drawStage(0); });
        function end() { on = false; wrap.classList.remove('grab'); }
        wrap.addEventListener('pointerup', end); wrap.addEventListener('pointercancel', end);
      })();
      visible(stage, function (v) { vis = v; });
      if (R) drawStage(0);
      else ctx.raf(function (t) {
        if (!vis) return;
        cur += (target - cur) * .12; if (Math.abs(target - cur) < .0002) cur = target;
        drawStage(t); lastT = t;
      });

      /* ---------- comfort visualiser ---------- */
      (function () {
        var cv = body.querySelector('.sd-vizcv'), g = cv.getContext('2d'), sw = body.querySelector('.sd-switch'), on = true, k = 1, sz = fitSq(cv, 2), v = !!R;
        ctx.on(window, 'resize', function () { sz = fitSq(cv, 2); if (R) draw(0); }); watch(ctx, cv, function () { sz = fitSq(cv, 2); if (R) draw(0); });
        sw.addEventListener('click', function () { on = !on; sw.classList.toggle('on', on); sw.setAttribute('aria-checked', on); sw.querySelector('span').textContent = on ? 'Soundly on' : 'Soundly off'; if (R) { k = on ? 1 : 0; draw(0); } });
        var LO = .36, HI = .64;
        function raw(x) { // loudness over "time" x, with loud spikes and quiet dips
          var s = .5 + .07 * Math.sin(x * 9.1) + .05 * Math.sin(x * 23.7 + 1.3) + .03 * Math.sin(x * 51 + .4);
          s += .38 * Math.exp(-Math.pow((((x * .9) % 1.7) - .55) / .05, 2)) + .26 * Math.exp(-Math.pow((((x * 1.3 + .4) % 2.3) - 1.2) / .07, 2));
          s -= .3 * Math.exp(-Math.pow((((x * .7 + .9) % 1.9) - .9) / .09, 2));
          return clamp(s, .03, .98);
        }
        function managed(r) { var m = (LO + HI) / 2, h = (HI - LO) / 2 * .9; return m + h * Math.tanh((r - m) / h); }
        function draw(t) {
          var W = sz.w, H = sz.h, pad = H * .08, y = function (val) { return pad + (1 - val) * (H - pad * 2); }, off = t / 4000, d = sz.d, span = clamp(W / d / 400, 1.1, 3);
          g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H);
          // band
          var bg = g.createLinearGradient(0, y(HI), 0, y(LO)); bg.addColorStop(0, 'rgba(127,196,255,.10)'); bg.addColorStop(.5, 'rgba(127,196,255,.22)'); bg.addColorStop(1, 'rgba(127,196,255,.10)');
          g.fillStyle = bg; g.fillRect(0, y(HI), W, y(LO) - y(HI));
          g.strokeStyle = C.c3; g.globalAlpha = .55; g.lineWidth = d; g.setLineDash([6 * d, 6 * d]);
          g.beginPath(); g.moveTo(0, y(HI)); g.lineTo(W, y(HI)); g.moveTo(0, y(LO)); g.lineTo(W, y(LO)); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
          g.font = '600 ' + Math.round(11 * d) + 'px "Space Grotesk", sans-serif'; g.textBaseline = 'middle';
          var n = Math.max(80, Math.floor(W / (3 * d))), i, x, r;
          // incoming (raw)
          g.beginPath(); for (i = 0; i <= n; i++) { x = i / n; r = raw(x * span + off); if (i) g.lineTo(x * W, y(r)); else g.moveTo(0, y(r)); }
          g.strokeStyle = 'rgba(255,255,255,' + (.18 + .1 * (1 - k)) + ')'; g.lineWidth = 1.5 * d; g.setLineDash(k > .5 ? [4 * d, 4 * d] : []); g.stroke(); g.setLineDash([]);
          // what you hear
          var pts = []; for (i = 0; i <= n; i++) { x = i / n; r = raw(x * span + off); pts.push([x * W, y(lerp(r, managed(r), k)), r]); }
          g.lineWidth = 3 * d; g.lineJoin = 'round';
          for (i = 1; i < pts.length; i++) {
            var outside = (1 - k) * ((pts[i][2] > HI || pts[i][2] < LO) ? 1 : 0);
            g.strokeStyle = outside ? (pts[i][2] > HI ? HOT : 'rgba(255,255,255,.4)') : C.c3;
            g.beginPath(); g.moveTo(pts[i - 1][0], pts[i - 1][1]); g.lineTo(pts[i][0], pts[i][1]); g.stroke();
          }
          // labels on small dark plates so the lines never cover them
          [['TOO LOUD', y(HI) - 16 * d, 'rgba(255,255,255,.6)'], ['YOUR COMFORT RANGE', (y(HI) + y(LO)) / 2, C.c3], ['TOO QUIET', y(LO) + 16 * d, 'rgba(255,255,255,.6)']].forEach(function (L) {
            var tw = g.measureText(L[0]).width; g.fillStyle = 'rgba(5,9,14,.82)'; g.fillRect(8 * d, L[1] - 10 * d, tw + 12 * d, 20 * d); g.fillStyle = L[2]; g.fillText(L[0], 14 * d, L[1]);
          });
          // playhead dot at the right edge
          var last = pts[pts.length - 1]; g.fillStyle = '#fff'; g.shadowColor = C.c3; g.shadowBlur = 14 * d; g.beginPath(); g.arc(last[0] - 6 * d, last[1], 5 * d, 0, TAU); g.fill(); g.shadowBlur = 0;
        }
        visible(cv, function (x) { v = x; });
        if (R) draw(0);
        else ctx.raf(function (t) { if (!v) return; k += ((on ? 1 : 0) - k) * .08; draw(t); });
      })();

      /* ---------- the satisfying dial ---------- */
      (function () {
        var box = body.querySelector('.sd-big'), cv = box.querySelector('canvas'), g = cv.getContext('2d'), rd = box.querySelector('.sd-read'), snd = body.querySelector('.sd-snd'),
          sz = fitSq(cv, 2), val = .4, vel = 0, drag = false, last = 0, lastNotch = Math.round(.4 * (N - 1)), hl = -1, hlT = 0, sound = false, ac = null, v = !!R, dirty = true;
        ctx.on(window, 'resize', function () { sz = fitSq(cv, 2); dirty = true; if (R) draw(0); }); watch(ctx, cv, function () { sz = fitSq(cv, 2); dirty = true; if (R) draw(0); });
        function tick() {
          if (!sound) return;
          try {
            ac = ac || new (window.AudioContext || window.webkitAudioContext)();
            var o = ac.createOscillator(), gn = ac.createGain(), t0 = ac.currentTime;
            o.type = 'triangle'; o.frequency.setValueAtTime(1800 + val * 900, t0); o.frequency.exponentialRampToValueAtTime(600, t0 + .03);
            gn.gain.setValueAtTime(.12, t0); gn.gain.exponentialRampToValueAtTime(.0001, t0 + .045);
            o.connect(gn).connect(ac.destination); o.start(t0); o.stop(t0 + .05);
          } catch (e) {}
        }
        ctx.cleanup(function () { if (ac && ac.close) try { ac.close(); } catch (e) {} });
        snd.addEventListener('click', function () { sound = !sound; snd.setAttribute('aria-pressed', sound); snd.classList.toggle('on', sound); snd.querySelector('span').textContent = sound ? 'Notch sound on' : 'Notch sound off'; if (sound) tick(); });
        function set(nv) {
          nv = clamp(nv, 0, 1); if (nv === val) return; val = nv; dirty = true;
          var nn = Math.round(val * (N - 1)); if (nn !== lastNotch) { lastNotch = nn; hl = nn; hlT = performance.now(); tick(); }
          box.setAttribute('aria-valuenow', Math.round(val * 100));
        }
        function ang(e) { var r = box.getBoundingClientRect(); return Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180 / Math.PI; }
        cv.addEventListener('pointerdown', function (e) { drag = true; last = ang(e); vel = 0; cv.setPointerCapture(e.pointerId); box.classList.add('grab'); e.preventDefault(); });
        cv.addEventListener('pointermove', function (e) { if (!drag) return; var a = ang(e), d = a - last; if (d > 180) d -= 360; if (d < -180) d += 360; last = a; vel = d / SW; set(val + d / SW); if (R) draw(0); });
        function end() { drag = false; box.classList.remove('grab'); }
        cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
        box.addEventListener('keydown', function (e) {
          var s = 1 / (N - 1), m = { ArrowRight: s, ArrowUp: s, ArrowLeft: -s, ArrowDown: -s, PageUp: s * 6, PageDown: -s * 6, Home: -1, End: 1 }[e.key];
          if (m == null) return; e.preventDefault(); vel = 0; set(val + m); draw(performance.now());
        });
        function draw(t) {
          var flash = hl >= 0 && t - hlT < 140 ? hl : -1;
          drawDial(g, sz.w, sz.h, { val: val, t: t, rk: .42, glow: .9, hl: flash }, C); readout(rd, { val: val });
        }
        visible(box, function (x) { v = x; });
        if (R) draw(0);
        else ctx.raf(function (t) {
          if (!v) return;
          if (!drag && Math.abs(vel) > .0004) { set(val + vel); vel *= .93; if (val <= 0 || val >= 1) vel *= -.35; }
          if (dirty || (hl >= 0 && t - hlT < 200)) { draw(t); dirty = false; }
        });
      })();

      /* ---------- scroll choreography ---------- */
      ctx.gsap(function () {
        var gsap = window.gsap, ST = window.ScrollTrigger;
        ST.create({ trigger: stage, start: 'top top', end: 'bottom bottom', onUpdate: function (s) { target = s.progress; if (R) { cur = target; drawStage(0); } }, onRefresh: function (s) { target = s.progress; if (R) { cur = target; drawStage(0); } } });
        body.querySelectorAll('.odo').forEach(kit.odometer);   // download counter rolls up when it scrolls into view
        if (R) return;
        body.querySelectorAll('.sd-h, .sd-cta-h').forEach(function (h) { gsap.from(kit.splitReveal(h), { yPercent: 115, rotate: 3, duration: 1.05, stagger: .07, ease: 'power4.out', scrollTrigger: { trigger: h, start: 'top 88%' } }); });
        body.querySelectorAll('.p2-eyebrow').forEach(function (el) { ST.create({ trigger: el, start: 'top 92%', once: true, onEnter: function () { kit.scramble(el); } }); });
        gsap.to(body.querySelector('.sd-hero-in'), { y: -90, opacity: 0, ease: 'none', scrollTrigger: { trigger: body.querySelector('.sd-hero'), start: 'top top', end: 'bottom top', scrub: true } });
        gsap.to(body.querySelector('.sd-rings'), { rotate: 50, scale: 1.25, ease: 'none', scrollTrigger: { trigger: body.querySelector('.sd-hero'), start: 'top top', end: 'bottom top', scrub: true } });
        gsap.to(body.querySelectorAll('.sd-stmt-t .w'), { opacity: 1, ease: 'none', stagger: .1, scrollTrigger: { trigger: body.querySelector('.sd-stmt'), start: 'top 75%', end: 'bottom 60%', scrub: 1 } });
        gsap.from(body.querySelector('.sd-vizbox'), { y: 70, opacity: 0, duration: 1.1, ease: 'power3.out', scrollTrigger: { trigger: body.querySelector('.sd-vizbox'), start: 'top 88%' } });
        gsap.fromTo(body.querySelector('.sd-big'), { rotate: -40, scale: .85, opacity: 0 }, { rotate: 0, scale: 1, opacity: 1, duration: 1.3, ease: 'power3.out', scrollTrigger: { trigger: body.querySelector('.sd-big'), start: 'top 85%' } });
        var feats = body.querySelectorAll('.sd-feat'); gsap.set(feats, { opacity: 0 });
        ST.batch(feats, { start: 'top 90%', once: true, onEnter: function (els) { gsap.fromTo(els, { opacity: 0, y: 40, scale: .96 }, { opacity: 1, y: 0, scale: 1, stagger: .1, duration: .9, ease: 'power3.out' }); } });
        gsap.fromTo(body.querySelector('.sd-ring'), { rotate: -90 }, { rotate: 0, ease: 'none', scrollTrigger: { trigger: body.querySelector('.sd-feats'), start: 'top bottom', end: 'bottom top', scrub: true } });
        gsap.fromTo(body.querySelector('.sd-cta-ring'), { rotate: -60, scale: .8 }, { rotate: 30, scale: 1, ease: 'none', scrollTrigger: { trigger: body.querySelector('.sd-cta'), start: 'top bottom', end: 'bottom bottom', scrub: true } });
      }, body);
    }
  };
})();
