/* mosaic: bespoke product page. Registered as window.BLApps['mosaic']. See assets/apps/README.md.
   Concept: "tiles". The opening animation assembles a browser window out of hundreds of mosaic tiles;
   the page itself is a living mosaic: sections are tiles that pop, rearrange, recolour and flip as you scroll. */
(function () {
  'use strict';
  window.BLApps = window.BLApps || {};

  var BLUE = [58, 104, 200];   // the second colour in Mosaic's own icon, used sparingly

  /* ---------- feature list (expanded from the owner's list; nothing invented) ---------- */
  var GROUPS = [
    { k: 'Work', items: [
      ['CrossWork', 'Work across tabs and pages side by side. Keep what you need in view together instead of flicking back and forth.']] },
    { k: 'Make it yours', items: [
      ['Customisability', 'Mosaic is built to be customised. Shape how it looks and feels until it suits the way you browse.']] },
    { k: 'Privacy and safety', items: [
      ['Virtually no telemetry', 'Mosaic sends next to nothing back about how you use it. What you do in your browser stays with you.'],
      ['Built-in blockers', 'Blockers come built in, so there is nothing extra to hunt down and install.'],
      ['Built-in safeguards', 'Safeguards are part of the browser from the start, working quietly in the background while you browse.']] },
    { k: 'Two engines', items: [
      ['Chromium', 'Run Mosaic on the Chromium engine.'],
      ['Mozilla', 'Or run it on Mozilla’s engine instead.'],
      ['Switch between them', 'Move between Chromium and Mozilla without changing browsers.']] },
    { k: 'Everywhere you are', items: [
      ['Account sync', 'Sign in and your Mosaic comes with you, kept in sync across your devices.']] },
    { k: 'Performance', items: [
      ['Extra-low RAM usage', 'Built to use very little memory, leaving more room for everything else you run.'],
      ['Out of your way', 'A fast, clean browser that gets out of your way.']] }
  ];

  /* ---------- small helpers ---------- */
  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function ease(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function seg(p, a, b) { return clamp01((p - a) / (b - a)); }
  function parseCol(s) {
    s = String(s || '').trim();
    var m = s.match(/hsla?\(\s*([\d.]+)[ ,]+([\d.]+)%[ ,]+([\d.]+)%/);
    if (m) {
      var h = (+m[1] % 360) / 360, sa = +m[2] / 100, l = +m[3] / 100;
      if (!sa) return [l * 255, l * 255, l * 255];
      var q = l < .5 ? l * (1 + sa) : l + sa - l * sa, pp = 2 * l - q;
      var f = function (t) { if (t < 0) t += 1; if (t > 1) t -= 1; if (t < 1 / 6) return pp + (q - pp) * 6 * t; if (t < .5) return q; if (t < 2 / 3) return pp + (q - pp) * (2 / 3 - t) * 6; return pp; };
      return [f(h + 1 / 3) * 255, f(h) * 255, f(h - 1 / 3) * 255];
    }
    m = s.match(/^#([0-9a-f]{6})$/i);
    if (m) { var n = parseInt(m[1], 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
    return [238, 123, 55];
  }
  function mix(a, b, t) { return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; }
  function rgb(c, k) { k = k == null ? 1 : k; return 'rgb(' + Math.min(255, c[0] * k | 0) + ',' + Math.min(255, c[1] * k | 0) + ',' + Math.min(255, c[2] * k | 0) + ')'; }
  function themeStyle(stops) { return '--c1:' + stops[0] + ';--c2:' + stops[1] + ';--c3:' + stops[2] + ';--grad:linear-gradient(100deg,' + stops[0] + ' 0%,' + stops[1] + ' 50%,' + stops[2] + ' 100%)'; }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  // scroll progress of a tall (sticky) section: 0 when its top reaches the top, 1 when its bottom reaches the bottom
  function stickyProg(el) { var r = el.getBoundingClientRect(), d = r.height - innerHeight; return d <= 0 ? (r.top <= 0 ? 1 : 0) : clamp01(-r.top / d); }

  /* =====================================================================
     OPENING: tiles scatter on black, fly together into a browser window,
     ripple as it comes into focus, then the name lands.
     ===================================================================== */
  function intro(host, onReveal, kit, p, api) {
    var stops = api.stopsFor(p).map(kit.lift), C = stops.map(parseCol);
    return kit.scrollIntro(host, { vh: 720, flash: stops[2], hint: 'Scroll to assemble', build: function (stage) {
      var wrap = document.createElement('div');
      wrap.className = 'app-mosaic mzi'; wrap.setAttribute('style', themeStyle(stops));
      wrap.innerHTML = '<canvas class="mzi-cv"></canvas>'
        + '<p class="mzi-cap" data-a="0" data-b=".15">Hundreds of pieces.</p>'
        + '<p class="mzi-cap" data-a=".24" data-b=".5">Falling into place.</p>'
        + '<p class="mzi-cap" data-a=".58" data-b=".8">One browser.</p>'
        + '<div class="mzi-title"><b style="' + api.nstyle(p) + '">' + kit.esc(kit.plainName(p)) + '.</b><span>' + kit.esc(p.tagline || '') + '</span></div>';
      stage.appendChild(wrap);
      var cv = wrap.querySelector('canvas'), g = cv.getContext('2d'), caps = [].slice.call(wrap.querySelectorAll('.mzi-cap')), title = wrap.querySelector('.mzi-title');
      var W = 0, H = 0, dpr = 1, tiles = [], cell = 10, ox = 0, oy = 0, ww = 0, wh = 0, maxD = 1;
      var BG = [15, 12, 10], DARK = [26, 20, 16], PILL = [46, 37, 31], LINE = [236, 226, 214], LINE2 = [116, 104, 94];

      function colourAt(c, r, cols, rows) {
        var tabR = Math.max(1, Math.round(rows * .07)), adR = Math.max(1, Math.round(rows * .05)), cs = tabR + adR;
        var tw = Math.max(3, Math.round(cols * .17)), t0 = Math.max(4, Math.round(cols * .14));
        if (r < tabR) {                                                 // tab strip
          if (c >= 1 && c <= 3 && r === tabR - 1) return [C[0], C[1], C[2]][c - 1];
          if (c >= t0 && c < t0 + tw) return C[1];
          if (c > t0 + tw && c < t0 + tw * 2) return [52, 40, 32];
          if (c > t0 + tw * 2 && c < t0 + tw * 3 && c < cols - 1) return [40, 31, 25];
          return DARK;
        }
        if (r < cs) {                                                   // address bar
          if (c === t0 - 1) return C[2];
          if (c >= t0 - 2 && c < cols - 2) return PILL;
          return [20, 16, 13];
        }
        var u = (c + .5) / cols, v = (r - cs + .5) / (rows - cs);
        if (v < .44 && u > .04 && u < .96 && v > .04) {                 // hero image: a sunset in the product colours
          var t = clamp01(u * .55 + v * 1.1), col = t < .5 ? mix(C[2], C[1], t * 2) : mix(C[1], C[0], (t - .5) * 2);
          var dx = u - .74, dy = v - .16, sun = Math.exp(-(dx * dx + dy * dy) / .006);
          col = mix(col, [255, 240, 220], sun * .75);
          if (v > .34) col = mix(col, mix(BLUE, BG, .35), clamp01((v - .34) / .1) * (u < .5 ? .9 : .55));
          return col;
        }
        if (v > .5 && v < .56 && u > .04 && u < .58) return LINE;
        if (v > .6 && v < .64 && u > .04 && u < .42) return LINE2;
        if (v > .72 && v < .96) {                                       // three cards
          var cards = [[.04, .31], [.355, .645], [.69, .96]];
          for (var i = 0; i < 3; i++) if (u > cards[i][0] && u < cards[i][1]) return i === 1 ? mix(BLUE, BG, .2) : mix(C[i === 0 ? 1 : 2], BG, i === 0 ? .15 : .3);
        }
        return BG;
      }
      function layout() {
        W = stage.clientWidth || innerWidth; H = stage.clientHeight || innerHeight; dpr = Math.min(devicePixelRatio || 1, 2);
        cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.style.width = W + 'px'; cv.style.height = H + 'px';
        var port = W < H * .9, cols;
        ww = Math.min(W * (port ? .88 : .78), 1180);
        wh = port ? Math.min(H * .56, ww * 1.45) : Math.min(H * .64, ww * .6);
        cols = port ? 20 : Math.max(24, Math.min(46, Math.round(ww / 26)));
        cell = ww / cols; var rows = Math.max(10, Math.round(wh / cell)); wh = rows * cell;
        ox = (W - ww) / 2; oy = (H - wh) / 2 - H * .03;
        tiles = []; maxD = 0;
        var cx = W / 2, cy = oy + wh / 2;
        for (var r = 0; r < rows; r++) for (var c = 0; c < cols; c++) {
          var tx = ox + c * cell, ty = oy + r * cell, d = Math.hypot(tx + cell / 2 - cx, ty + cell / 2 - cy); if (d > maxD) maxD = d;
          var ang = Math.random() * 6.283, rad = Math.max(W, H) * rnd(.15, .75);
          tiles.push({ tx: tx, ty: ty, d: d, col: colourAt(c, r, cols, rows), j: rnd(.86, 1.08),
            sx: cx + Math.cos(ang) * rad * 1.1 - cell / 2, sy: H / 2 + Math.sin(ang) * rad * .8 - cell / 2,
            rot: rnd(-3, 3), sc: rnd(.35, 1.25), a0: rnd(.18, .85), dl: 0, ph: Math.random() * 6.283, sw: rnd(-1, 1) * Math.max(W, H) * .12 });
        }
        tiles.forEach(function (t) { t.dl = clamp01(t.d / maxD) * .38 + Math.random() * .22; });
      }
      layout();

      function update(pr, now) {
        var ts = now / 1000, q = seg(pr, .04, .6), rip = seg(pr, .56, .82), fin = seg(pr, .8, .95);
        g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
        // warm glow behind the window as it assembles
        var glow = clamp01(q * 1.2) * (1 - fin * .4), cx = W / 2, cy = oy + wh / 2;
        if (glow > .01) {
          var rg = g.createRadialGradient(cx, cy, 0, cx, cy, Math.max(ww, wh) * .85);
          rg.addColorStop(0, 'rgba(' + (C[1][0] | 0) + ',' + (C[1][1] | 0) + ',' + (C[1][2] | 0) + ',' + (.22 * glow).toFixed(3) + ')'); rg.addColorStop(1, 'rgba(0,0,0,0)');
          g.fillStyle = rg; g.fillRect(0, 0, W, H);
        }
        var R = rip * (maxD + cell * 6), band = cell * 3.2, gap = cell * lerp(.3, .07, ease(rip)), zoom = 1 + ease(fin) * .1, dim = 1 - ease(fin) * .74;
        for (var i = 0; i < tiles.length; i++) {
          var t = tiles[i], k = ease(clamp01((q - t.dl) / .4)), drift = 1 - k;
          var x = lerp(t.sx, t.tx, k) + Math.sin(k * Math.PI) * t.sw + Math.sin(ts * .7 + t.ph) * 16 * drift;
          var y = lerp(t.sy, t.ty, k) + Math.cos(ts * .6 + t.ph * 1.3) * 16 * drift;
          var b = rip > 0 && rip < 1 ? Math.exp(-Math.pow((t.d - R) / band, 2)) : 0;
          var s = lerp(cell * t.sc, cell, k) * (1 + b * .4) - gap, rot = t.rot * drift + b * .25 * (t.ph > 3 ? 1 : -1);
          x = cx + (x - cx) * zoom; y = cy + (y - cy) * zoom; s *= zoom;
          var col = k < 1 ? mix(mix(t.col, [90, 80, 72], .45), t.col, k) : t.col;
          g.globalAlpha = lerp(t.a0, 1, k);
          g.fillStyle = rgb(col, t.j * (1 + b * .55) * dim);
          if (rot > .002 || rot < -.002) {
            var hx = x + cell * zoom / 2, hy = y + cell * zoom / 2;
            g.setTransform(dpr * Math.cos(rot), dpr * Math.sin(rot), -dpr * Math.sin(rot), dpr * Math.cos(rot), hx * dpr, hy * dpr);
            g.fillRect(-s / 2, -s / 2, s, s); g.setTransform(dpr, 0, 0, dpr, 0, 0);
          } else g.fillRect(x + (cell * zoom - s) / 2, y + (cell * zoom - s) / 2, s, s);
        }
        g.globalAlpha = 1;
        caps.forEach(function (c) {
          var a = +c.getAttribute('data-a'), bb = +c.getAttribute('data-b'), o = Math.min(seg(pr, a, a + .05), 1 - seg(pr, bb - .05, bb));
          if (a === 0) o = 1 - seg(pr, bb - .06, bb);
          c.style.opacity = o.toFixed(3); c.style.transform = 'translateY(' + ((1 - o) * 14).toFixed(1) + 'px)';
        });
        var to = ease(fin);
        title.style.opacity = to.toFixed(3); title.style.transform = 'translate(-50%,-50%) scale(' + (.9 + to * .1).toFixed(3) + ')';
      }
      return { update: update, resize: layout, destroy: function () { tiles = []; } };
    } }, onReveal);
  }

  /* =====================================================================
     PAGE
     ===================================================================== */
  function chromeHTML(extra) {
    return '<div class="mz-chrome"><span class="mz-dots"><i></i><i></i><i></i></span><span class="mz-tabs"><i class="act"></i><i></i><i></i><i></i></span></div>'
      + '<div class="mz-addr"><span class="mz-lock"></span><span class="mz-url">' + (extra || '') + '</span></div>';
  }
  function pageHTML(v) {
    return '<div class="mz-pg pv' + v + '"><div class="pg-hero"></div><div class="pg-l"></div><div class="pg-l s"></div><div class="pg-cards"><i></i><i></i><i></i></div></div>';
  }

  function render(body, p, api, kit, ctx) {
    var esc = kit.esc, ns = api.nstyle(p), name = esc(kit.plainName(p)), reduce = kit.reduce;
    var stops = api.stopsFor(p).map(kit.lift);
    var pill = api.dlPill(p), home = '<button class="cta cta-ghost" data-nav="home"><svg viewBox="0 0 24 24" style="transform:scaleX(-1)"><use href="#i-arr"/></svg><span>Return home</span></button>';

    var PIECES = [
      ['cross', 'mz-cross', 'CrossWork', 'Tabs and pages, side by side.'],
      ['skin', 'mz-skin', 'Customisability', 'Make it look and feel like yours.'],
      ['eng', 'mz-engine', 'Two engines', 'Chromium or Mozilla, your call.'],
      ['tele', 'mz-privacy', 'Virtually no telemetry', 'Next to nothing sent back.'],
      ['shield', 'mz-shield', 'Blockers and safeguards', 'Built in, from the start.'],
      ['ram', 'mz-ram', 'Extra-low RAM', 'Light on memory.'],
      ['sync', 'mz-sync', 'Account sync', 'Your Mosaic, on every device.']
    ];
    var ART = {
      cross: '<i></i><i></i><i></i>',
      skin: '<i></i><i></i><i></i><i></i><i></i>',
      eng: '<i></i>',
      tele: '<i></i><i></i><i></i>',
      shield: '<svg viewBox="0 0 24 24"><path d="M12 3l7 3v6c0 4.4-3 7.6-7 9-4-1.4-7-4.6-7-9V6z"/><path d="M9 12l2 2 4-4"/></svg>',
      ram: '<i></i>',
      sync: '<i></i><i></i>'
    };
    var SKINS = [['Ember', stops[1]], ['Peach', stops[2]], ['Rose', '#ff6b8b'], ['Violet', '#9b7bff'], ['Sea', '#33c3b0'], ['Cobalt', '#4f7ff0']];
    // engine layouts: [left, top, width, height] in % of the page area
    var ENG = {
      c: [[0, 0, 64, 46], [66, 0, 34, 22], [66, 24, 34, 22], [0, 50, 23.5, 22], [25.5, 50, 23.5, 22], [51, 50, 23.5, 22], [76.5, 50, 23.5, 22], [0, 76, 49, 24], [51, 76, 49, 24]],
      m: [[0, 0, 30, 31], [0, 34.5, 30, 31], [0, 69, 30, 31], [33, 0, 67, 54], [33, 58, 32, 18], [67, 58, 33, 18], [33, 80, 21, 20], [56, 80, 21, 20], [79, 80, 21, 20]]
    };

    var h = '';
    /* 1. hero: a wall of live tiles */
    h += '<section class="mz-hero">'
      + '<div class="mz-wall" aria-hidden="true"></div><div class="mz-hero-shade" aria-hidden="true"></div>'
      + '<div class="mz-hero-in">' + api.iconSlot(p, 'px-badge mz-badge')
      + '<p class="p2-status p2-rise" style="--d:.05s"><span class="dot soon"></span>Coming soon</p>'
      + '<h1 class="mz-title p2-rise" style="--d:.15s;' + ns + '"><span class="gradx shine">' + name + '.</span></h1>'
      + '<p class="mz-lede p2-rise" style="--d:.3s">' + esc(p.tagline || 'A fast, clean browser that gets out of your way.') + '</p>'
      + '<div class="mz-cta-row p2-rise" style="--d:.45s">' + pill + home + '</div></div>'
      + '<div class="mz-cue" aria-hidden="true"><span>Scroll</span><i></i></div></section>';

    /* 2. the pieces: a bento index that assembles as you scroll */
    h += '<section class="mz-sec mz-pieces" id="mz-pieces"><div class="mz-head">'
      + '<p class="p2-eyebrow">The pieces</p><h2 class="mz-h2" style="' + ns + '">Every piece, <span class="gradx">in its place.</span></h2>'
      + '<p class="p2-sub">Each idea is a tile, and together they make the browser. Tap one to jump to it.</p></div><div class="mz-bento">'
      + PIECES.map(function (pc, i) {
        return '<button type="button" class="mz-b b-' + pc[0] + '" data-go="' + pc[1] + '" style="--k:0">'
          + '<span class="mz-b-n">0' + (i + 1) + '</span><span class="mz-b-art art-' + pc[0] + '" aria-hidden="true">' + ART[pc[0]] + '</span>'
          + '<span class="mz-b-t"><b style="' + ns + '">' + esc(pc[2]) + '</b><em>' + esc(pc[3]) + '</em></span><span class="mz-b-go" aria-hidden="true">→</span></button>';
      }).join('') + '</div></section>';

    /* 3. CrossWork: one page becomes two, then four, side by side */
    h += '<section class="mz-cross" id="mz-cross"><div class="mz-cross-sticky"><div class="mz-cross-copy">'
      + '<p class="p2-eyebrow">CrossWork</p><h2 class="mz-h2" style="' + ns + '">Side by side, <span class="gradx">not back and forth.</span></h2>'
      + '<p class="p2-sub">CrossWork lets you work across tabs and pages side by side, so what you need stays in view together.</p>'
      + '<ol class="mz-steps"><li class="on"><span>1</span>Start with a page.</li><li><span>2</span>Bring another alongside it.</li><li><span>3</span>Work across them together.</li></ol></div>'
      + '<div class="mz-win mz-cross-win">' + chromeHTML('crosswork') + '<div class="mz-panes">' + [0, 1, 2, 3].map(function (i) { return '<div class="mz-pane">' + pageHTML(i) + '</div>'; }).join('') + '</div></div>'
      + '</div></section>';

    /* 4. customise: pick options, the mock re-skins */
    h += '<section class="mz-sec mz-skin" id="mz-skin"><div class="mz-skin-in"><div class="mz-skin-copy">'
      + '<p class="p2-eyebrow">Customisability</p><h2 class="mz-h2" style="' + ns + '">Yours, <span class="gradx">down to the tile.</span></h2>'
      + '<p class="p2-sub">Mosaic is built to be customised. Shape how it looks and feels until it suits the way you browse.</p>'
      + '<div class="mz-ctl"><span class="mz-ctl-l">Accent</span><div class="mz-sw" role="group" aria-label="Accent colour">'
      + SKINS.map(function (s, i) { return '<button type="button" class="' + (i ? '' : 'on') + '" data-c="' + s[1] + '" style="--s:' + s[1] + '" aria-label="' + s[0] + '"></button>'; }).join('') + '</div></div>'
      + '<div class="mz-ctl"><span class="mz-ctl-l">Theme</span><div class="mz-seg" data-k="theme"><button type="button" class="on" data-v="dark">Dark</button><button type="button" data-v="dim">Dim</button><button type="button" data-v="light">Light</button></div></div>'
      + '<div class="mz-ctl"><span class="mz-ctl-l">Tabs</span><div class="mz-seg" data-k="tabs"><button type="button" class="on" data-v="top">Top</button><button type="button" data-v="side">Side</button></div></div>'
      + '<div class="mz-ctl"><span class="mz-ctl-l">Corners</span><div class="mz-seg" data-k="corner"><button type="button" class="on" data-v="round">Round</button><button type="button" data-v="square">Square</button></div></div>'
      + '<p class="mz-note">Example options, shown for illustration.</p></div>'
      + '<div class="mz-skin-stage"><div class="mz-skin-win" data-theme="dark" data-tabs="top" data-corner="round" style="--mzsk:' + stops[1] + '">'
      + '<div class="sk-tabs"><i class="act"></i><i></i><i></i></div><div class="sk-main"><div class="sk-addr"><span></span></div>'
      + '<div class="sk-page"><div class="sk-hero"></div><div class="sk-l"></div><div class="sk-l s"></div><div class="sk-row"><i></i><i></i><i></i></div></div></div></div></div>'
      + '</div></section>';

    /* 5. engine switch: Chromium <-> Mozilla, the mock morphs */
    h += '<section class="mz-sec mz-engine" id="mz-engine"><div class="mz-head center">'
      + '<p class="p2-eyebrow">Two engines</p><h2 class="mz-h2" style="' + ns + '">Chromium or Mozilla. <span class="gradx">Flip the switch.</span></h2>'
      + '<p class="p2-sub">Switch between the Chromium and Mozilla engines without leaving Mosaic.</p></div>'
      + '<div class="mz-switch"><button type="button" class="mz-eng-l on" data-e="c">Chromium</button>'
      + '<button type="button" class="mz-tg" role="switch" aria-checked="false" aria-label="Use the Mozilla engine"><i></i></button>'
      + '<button type="button" class="mz-eng-l" data-e="m">Mozilla</button></div>'
      + '<div class="mz-win mz-eng-win" data-eng="c">' + chromeHTML('<span class="mz-eng-tag">Chromium</span>') + '<div class="mz-eng-area">'
      + ENG.c.map(function (l, i) { return '<i style="--i:' + i + ';left:' + l[0] + '%;top:' + l[1] + '%;width:' + l[2] + '%;height:' + l[3] + '%"></i>'; }).join('') + '</div></div></section>';

    /* 6. privacy pair: telemetry feed + shield */
    h += '<section class="mz-sec mz-duo" id="mz-privacy"><div class="mz-duo-in">'
      + '<article class="mz-card mz-tele" style="--k:0"><p class="p2-eyebrow">Virtually no telemetry</p>'
      + '<h3 class="mz-h3" style="' + ns + '">A feed with <span class="gradx">nothing in it.</span></h3>'
      + '<p class="mz-p">Mosaic sends next to nothing back about how you use it. This is what the outbound feed has to say about you.</p>'
      + '<div class="mz-feed" aria-hidden="true"><div class="mz-feed-h"><span>Outbound telemetry</span><span class="live"><i></i>Listening</span></div>'
      + '<div class="mz-feed-cols"><span>Time</span><span>Destination</span><span>Payload</span></div>'
      + '<div class="mz-feed-b"><b></b><b></b><b></b><b></b><b></b><div class="mz-scan"></div><div class="mz-feed-empty">Quiet. Virtually nothing to report<span class="caret"></span></div></div></div></article>'
      + '<article class="mz-card mz-shieldc" id="mz-shield" style="--k:0"><p class="p2-eyebrow">Built-in blockers and safeguards</p>'
      + '<h3 class="mz-h3" style="' + ns + '">Caught <span class="gradx">before they land.</span></h3>'
      + '<p class="mz-p">Blockers and safeguards come built in, so there is nothing extra to hunt down and install.</p>'
      + '<div class="mz-arena" aria-hidden="true"><div class="mz-lane"></div>'
      + '<svg class="mz-shield-svg" viewBox="0 0 60 70"><defs><linearGradient id="mzSg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + stops[2] + '"/><stop offset=".5" stop-color="' + stops[1] + '"/><stop offset="1" stop-color="' + stops[0] + '"/></linearGradient></defs>'
      + '<path d="M30 3l24 9v19c0 15-10 27-24 35C16 58 6 46 6 31V12z" fill="url(#mzSg)" fill-opacity=".18" stroke="url(#mzSg)" stroke-width="2.5"/><path d="M21 35l7 7 12-14" fill="none" stroke="' + stops[2] + '" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>'
      + '<div class="mz-page-mini">' + pageHTML(1) + '</div><div class="mz-caught"><span>Caught</span><div class="mz-caught-g">' + new Array(19).join('<i></i>') + '</div></div></div></article>'
      + '</div></section>';

    /* 7. RAM + sync pair */
    var ticks = '';
    for (var ti = 0; ti <= 10; ti++) { var a = Math.PI + ti / 10 * Math.PI, r1 = 78, r2 = ti % 5 ? 70 : 64; ticks += '<line x1="' + (100 + Math.cos(a) * r1).toFixed(1) + '" y1="' + (100 + Math.sin(a) * r1).toFixed(1) + '" x2="' + (100 + Math.cos(a) * r2).toFixed(1) + '" y2="' + (100 + Math.sin(a) * r2).toFixed(1) + '"/>'; }
    h += '<section class="mz-sec mz-duo rev" id="mz-ram"><div class="mz-duo-in">'
      + '<article class="mz-card mz-ramc" style="--k:0"><p class="p2-eyebrow">Extra-low RAM usage</p>'
      + '<h3 class="mz-h3" style="' + ns + '">Light on <span class="gradx">memory.</span></h3>'
      + '<p class="mz-p">Mosaic is built to use very little memory, leaving more room for everything else you run.</p>'
      + '<div class="mz-gauge"><svg viewBox="0 0 200 116" aria-hidden="true"><defs><linearGradient id="mzGg" x1="0" x2="1"><stop offset="0" stop-color="' + stops[2] + '"/><stop offset="1" stop-color="' + stops[0] + '"/></linearGradient></defs>'
      + '<path class="g-track" d="M14 100 A86 86 0 0 1 186 100"/><path class="g-low" d="M14 100 A86 86 0 0 1 44.6 34.1"/>'
      + '<g class="g-ticks">' + ticks + '</g><g class="g-needle"><line x1="100" y1="100" x2="100" y2="30"/><circle cx="100" cy="100" r="7"/></g></svg>'
      + '<div class="mz-gauge-l"><span>Low</span><span>Memory</span><span>High</span></div></div>'
      + '<p class="mz-note">Illustration, not a measurement.</p></article>'
      + '<article class="mz-card mz-syncc" id="mz-sync" style="--k:0"><p class="p2-eyebrow">Account sync</p>'
      + '<h3 class="mz-h3" style="' + ns + '">One account, <span class="gradx">every device.</span></h3>'
      + '<p class="mz-p">Sign in and your Mosaic comes with you, kept in sync across your devices.</p>'
      + '<div class="mz-devs" aria-hidden="true"><span class="mz-signed"><i></i>Signed in</span>'
      + '<div class="mz-dev lap"><div class="scr">' + new Array(7).join('<i></i>') + '</div><div class="base"></div></div>'
      + '<div class="mz-dev tab"><div class="scr">' + new Array(7).join('<i></i>') + '</div></div>'
      + '<div class="mz-dev ph"><div class="scr">' + new Array(7).join('<i></i>') + '</div></div>'
      + '<span class="mz-pulse p1"></span><span class="mz-pulse p2"></span></div></article>'
      + '</div></section>';

    /* 8. the full feature list */
    h += '<section class="mz-sec mz-list" id="mz-list"><div class="mz-head"><p class="p2-eyebrow">Everything in ' + name + '</p>'
      + '<h2 class="mz-h2" style="' + ns + '">The whole <span class="gradx">picture.</span></h2></div><div class="mz-groups">'
      + GROUPS.map(function (gr, gi) {
        return '<div class="mz-group g' + gi + ' n' + gr.items.length + '"><div class="mz-group-h"><span class="sq"></span>' + esc(gr.k) + '</div>'
          + gr.items.map(function (it) { return '<div class="mz-item"><b style="' + ns + '">' + esc(it[0]) + '</b><p>' + esc(it[1]) + '</p></div>'; }).join('') + '</div>';
      }).join('') + '</div></section>';

    /* 9. closing: tiles flip over to reveal the gradient */
    h += '<section class="mz-cta" id="mz-cta"><div class="mz-flip" aria-hidden="true"></div><div class="mz-cta-shade" aria-hidden="true"></div><div class="mz-cta-in">'
      + api.iconSlot(p, 'pcta-badge mz-cta-badge')
      + '<h2 class="mz-cta-h" style="' + ns + '">' + name + ' is <span class="gradx">coming together.</span></h2>'
      + '<p class="mz-cta-p">' + esc(p.tagline || '') + ' Coming soon.</p>'
      + '<div class="mz-cta-row">' + pill + home + '</div></div></section>';

    body.innerHTML = h;

    /* ---------------- hero wall ---------------- */
    var hero = body.querySelector('.mz-hero'), wall = body.querySelector('.mz-wall'), wTiles = [], wCols = 1, wCell = 60, heroVis = true;
    function buildWall() {
      var r = hero.getBoundingClientRect(), size = innerWidth < 700 ? 42 : 68;
      if (r.width < 10 || r.height < 10) return;
      wCols = Math.max(4, Math.ceil(r.width / size)); wCell = r.width / wCols;
      var rows = Math.ceil(r.height / wCell) + 1, cx = wCols / 2, cy = rows / 2, out = '';
      for (var y = 0; y < rows; y++) for (var x = 0; x < wCols; x++) {
        var d = Math.hypot(x + .5 - cx, (y + .5 - cy) * 1.2), rr = Math.random(), cls = 's' + (rr * 4 | 0);
        if (rr > .93) cls += ' l' + (1 + (Math.random() * 3 | 0)); else if (rr > .915) cls += ' lb';
        out += '<i class="' + cls + '" style="--d:' + (d * .045 + Math.random() * .12).toFixed(2) + 's"></i>';
      }
      wall.style.setProperty('--cell', wCell + 'px'); wall.style.gridTemplateColumns = 'repeat(' + wCols + ',1fr)';
      wall.innerHTML = out; wTiles = [].slice.call(wall.children);
    }
    // the host can still be hidden while render runs, so (re)build the wall whenever the hero gets a real size
    var wallW = 0, wallH = 0, rzT = 0, flipMob = innerWidth < 700;
    function sizeCheck() {
      var r = hero.getBoundingClientRect();
      if (r.width > 10 && (Math.abs(r.width - wallW) > 40 || r.height - wallH > 120)) { wallW = r.width; wallH = r.height; buildWall(); }
      if ((innerWidth < 700) !== flipMob) { flipMob = innerWidth < 700; buildFlip(); }
    }
    if (window.ResizeObserver) { var ro = new ResizeObserver(function () { clearTimeout(rzT); rzT = setTimeout(sizeCheck, wTiles.length ? 160 : 0); }); ro.observe(hero); ctx.cleanup(function () { ro.disconnect(); }); }
    ctx.on(window, 'resize', function () { clearTimeout(rzT); rzT = setTimeout(sizeCheck, 160); });
    requestAnimationFrame(sizeCheck);
    ctx.cleanup(function () { clearTimeout(rzT); });
    var hio = new IntersectionObserver(function (es) { heroVis = es[0].isIntersecting; }); hio.observe(hero); ctx.cleanup(function () { hio.disconnect(); });
    if (!reduce) {
      var lv = ['l1', 'l2', 'l3', 'lb'];
      var iv = setInterval(function () {
        if (!heroVis || !wTiles.length || document.hidden) return;
        for (var n = 0; n < 5; n++) {
          var t = wTiles[Math.random() * wTiles.length | 0];
          lv.forEach(function (c) { t.classList.remove(c); });
          if (Math.random() < .55) t.classList.add(lv[Math.random() < .14 ? 3 : Math.random() * 3 | 0]);
        }
      }, 240);
      ctx.cleanup(function () { clearInterval(iv); });
      if (kit.fine) ctx.on(hero, 'pointermove', function (e) {
        var r = wall.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) / wCell), y = Math.floor((e.clientY - r.top) / wCell);
        var t = wTiles[y * wCols + x]; if (!t || t._hot) return;
        t._hot = 1; t.classList.add('hot'); setTimeout(function () { t.classList.remove('hot'); t._hot = 0; }, 700);
      });
    }

    /* ---------------- bento jump links ---------------- */
    body.querySelectorAll('.mz-b').forEach(function (b) {
      b.addEventListener('click', function () {
        var t = document.getElementById(b.getAttribute('data-go')); if (!t) return;
        var y = t.getBoundingClientRect().top + scrollY - 90;
        window.scrollTo({ top: Math.max(0, y), behavior: reduce ? 'auto' : 'smooth' });
      });
    });

    /* ---------------- CrossWork panes (sticky, driven by scroll) ---------------- */
    var cross = body.querySelector('.mz-cross'), panes = [].slice.call(cross.querySelectorAll('.mz-pane')), steps = [].slice.call(cross.querySelectorAll('.mz-steps li')), ctabs = [].slice.call(cross.querySelectorAll('.mz-tabs i'));
    var G = 1.5, HW = 50 - G / 2;
    var LAY = [
      [[0, 0, 100, 100, 1], [104, 0, 100, 100, 0], [0, 104, HW, HW, 0], [50 + G / 2, 104, HW, HW, 0]],
      [[0, 0, HW, 100, 1], [50 + G / 2, 0, HW, 100, 1], [0, 104, HW, HW, 0], [50 + G / 2, 104, HW, HW, 0]],
      [[0, 0, HW, HW, 1], [50 + G / 2, 0, HW, HW, 1], [0, 50 + G / 2, HW, HW, 1], [50 + G / 2, 50 + G / 2, HW, HW, 1]]
    ];
    var crossS = -1, stepOn = -1;
    function applyCross(s) {
      var a = ease(seg(s, .2, .4)), b = ease(seg(s, .56, .76)), L;
      panes.forEach(function (pn, i) {
        L = []; for (var k = 0; k < 5; k++) L.push(lerp(lerp(LAY[0][i][k], LAY[1][i][k], a), LAY[2][i][k], b));
        pn.style.left = L[0].toFixed(2) + '%'; pn.style.top = L[1].toFixed(2) + '%'; pn.style.width = L[2].toFixed(2) + '%'; pn.style.height = L[3].toFixed(2) + '%'; pn.style.opacity = L[4].toFixed(3);
      });
      var st = s < .3 ? 0 : s < .64 ? 1 : 2;
      if (st !== stepOn) { stepOn = st; steps.forEach(function (li, i) { li.classList.toggle('on', i === st); li.classList.toggle('done', i < st); }); ctabs.forEach(function (t, i) { t.classList.toggle('act', i <= [0, 1, 3][st]); }); }
    }
    applyCross(reduce ? 1 : 0);
    if (reduce) cross.style.height = 'auto';

    /* ---------------- CTA flip grid ---------------- */
    var flip = body.querySelector('.mz-flip'), fTiles = [], fCols = 1, fRows = 1, ctaSec = body.querySelector('.mz-cta'), ctaS = -1;
    function buildFlip() {
      var mob = innerWidth < 700; fCols = mob ? 6 : 12; fRows = mob ? 11 : 7;
      flip.style.gridTemplateColumns = 'repeat(' + fCols + ',1fr)'; flip.style.gridTemplateRows = 'repeat(' + fRows + ',1fr)';
      var out = '';
      for (var y = 0; y < fRows; y++) for (var x = 0; x < fCols; x++) {
        out += '<i style="--bx:' + (x / (fCols - 1) * 100).toFixed(2) + '%;--by:' + (y / (fRows - 1) * 100).toFixed(2) + '%"><b></b><s></s></i>';
      }
      flip.style.setProperty('--fc', fCols); flip.style.setProperty('--fr', fRows);
      flip.innerHTML = out; fTiles = [].slice.call(flip.children).map(function (el, i) { return { el: el, x: i % fCols, y: (i / fCols) | 0, last: -1 }; });
      ctaS = -1; if (reduce) applyFlip(1);
    }
    function applyFlip(s) {
      var span = fCols + fRows;
      fTiles.forEach(function (t) {
        var d = (t.x + (fRows - 1 - t.y)) / span, k = ease(clamp01((s - d * .55) / .4)), deg = Math.round(k * 180);
        if (deg !== t.last) { t.last = deg; t.el.style.transform = 'rotateY(' + deg + 'deg)'; }
      });
    }
    buildFlip();

    /* ---------------- scroll loop for the sticky / scrubbed pieces ---------------- */
    var sm = { cross: 0, cta: 0, gauge: 0 }, gaugeEl = body.querySelector('.g-needle'), ramCard = body.querySelector('.mz-ramc');
    if (!reduce) {
      ctx.raf(function (t) {
        var c = stickyProg(cross), r = ctaSec.getBoundingClientRect(), k = clamp01((innerHeight - r.top) / (innerHeight * 1.05));
        sm.cross += (c - sm.cross) * .14; sm.cta += (k - sm.cta) * .12;
        if (Math.abs(sm.cross - crossS) > .0004) { crossS = sm.cross; applyCross(sm.cross); }
        if (Math.abs(sm.cta - ctaS) > .0004) { ctaS = sm.cta; applyFlip(sm.cta); }
        // RAM gauge: a start-up sweep as the card enters, then it settles low and breathes
        var gr = ramCard.getBoundingClientRect();
        if (gr.bottom > 0 && gr.top < innerHeight) {
          var gp = clamp01((innerHeight - gr.top) / (innerHeight * .9));
          sm.gauge += (gp - sm.gauge) * .1;
          var ang = -76 + Math.sin(sm.gauge * Math.PI) * 120 + Math.sin(t / 900) * 2.5;
          gaugeEl.setAttribute('transform', 'rotate(' + ang.toFixed(2) + ' 100 100)');
        }
      });
    } else gaugeEl.setAttribute('transform', 'rotate(-72 100 100)');

    /* ---------------- customise picker ---------------- */
    var skinWin = body.querySelector('.mz-skin-win'), sws = [].slice.call(body.querySelectorAll('.mz-sw button')), touched = false;
    function setAccent(btn) { sws.forEach(function (b) { b.classList.toggle('on', b === btn); }); skinWin.style.setProperty('--mzsk', btn.getAttribute('data-c')); }
    function setSeg(k, v) { var sg = body.querySelector('.mz-seg[data-k=' + k + ']'); sg.querySelectorAll('button').forEach(function (x) { x.classList.toggle('on', x.getAttribute('data-v') === v); }); skinWin.setAttribute('data-' + k, v); }
    sws.forEach(function (b) { b.addEventListener('click', function () { touched = true; setAccent(b); }); });
    body.querySelectorAll('.mz-seg').forEach(function (sg) {
      sg.querySelectorAll('button').forEach(function (b) { b.addEventListener('click', function () { touched = true; setSeg(sg.getAttribute('data-k'), b.getAttribute('data-v')); }); });
    });
    if (!reduce) ctx.inView(skinWin, function () {
      var n = 0, seq = [function () { setAccent(sws[3]); }, function () { setSeg('tabs', 'side'); }, function () { setAccent(sws[4]); setSeg('theme', 'dim'); },
        function () { setSeg('corner', 'square'); setAccent(sws[1]); }, function () { setAccent(sws[0]); setSeg('tabs', 'top'); setSeg('theme', 'dark'); setSeg('corner', 'round'); }];
      var siv = setInterval(function () { if (touched) { clearInterval(siv); return; } if (!document.hidden) { seq[n % seq.length](); n++; } }, 2100);
      ctx.cleanup(function () { clearInterval(siv); });
    }, .45);

    /* ---------------- engine switch ---------------- */
    var engWin = body.querySelector('.mz-eng-win'), engTiles = [].slice.call(engWin.querySelectorAll('.mz-eng-area i')), tg = body.querySelector('.mz-tg'), engTag = engWin.querySelector('.mz-eng-tag'), engL = [].slice.call(body.querySelectorAll('.mz-eng-l')), eng = 'c', engTouched = false;
    function setEng(e) {
      eng = e; engWin.setAttribute('data-eng', e); tg.setAttribute('aria-checked', e === 'm' ? 'true' : 'false'); tg.classList.toggle('on', e === 'm');
      engL.forEach(function (l) { l.classList.toggle('on', l.getAttribute('data-e') === e); });
      engTiles.forEach(function (t, i) { var l = ENG[e][i]; t.style.left = l[0] + '%'; t.style.top = l[1] + '%'; t.style.width = l[2] + '%'; t.style.height = l[3] + '%'; });
      engTag.textContent = e === 'm' ? 'Mozilla' : 'Chromium';
      if (!reduce) kit.scramble(engTag);
    }
    tg.addEventListener('click', function () { engTouched = true; setEng(eng === 'c' ? 'm' : 'c'); });
    engL.forEach(function (l) { l.addEventListener('click', function () { engTouched = true; setEng(l.getAttribute('data-e')); }); });
    if (!reduce) ctx.inView(engWin, function () {
      var eiv = setInterval(function () { if (engTouched) { clearInterval(eiv); return; } if (!document.hidden) setEng(eng === 'c' ? 'm' : 'c'); }, 3400);
      var et = setTimeout(function () { if (!engTouched) setEng('m'); }, 900);
      ctx.cleanup(function () { clearInterval(eiv); clearTimeout(et); });
    }, .4);

    /* ---------------- shield catching trackers ---------------- */
    var arena = body.querySelector('.mz-arena'), shield = arena.querySelector('.mz-shield-svg'), caught = [].slice.call(body.querySelectorAll('.mz-caught-g i')), cIdx = 0, arenaVis = false;
    var aio = new IntersectionObserver(function (es) { arenaVis = es[0].isIntersecting; }, { threshold: .2 }); aio.observe(arena); ctx.cleanup(function () { aio.disconnect(); });
    if (!reduce) {
      var labels = ['tracker', 'tracker', 'ad', 'tracker'];
      var spawnIv = setInterval(function () {
        if (!arenaVis || document.hidden) return;
        var ah = arena.clientHeight, sx = shield.offsetLeft;
        var el = document.createElement('span'); el.className = 'mz-trk'; el.textContent = labels[Math.random() * labels.length | 0];
        arena.appendChild(el);
        var ew = el.offsetWidth, y0 = rnd(.06, .5) * ah, y1 = shield.offsetTop + shield.offsetHeight * rnd(.25, .6) - el.offsetHeight / 2;
        var an = el.animate([{ transform: 'translate(-30px,' + y0 + 'px) scale(.9)', opacity: 0 }, { transform: 'translate(' + (sx * .2) + 'px,' + y0 + 'px) scale(1)', opacity: 1, offset: .15 },
          { transform: 'translate(' + (sx - ew - 2) + 'px,' + y1 + 'px) scale(1)', opacity: 1 }], { duration: 1500, easing: 'cubic-bezier(.4,.1,.7,1)', fill: 'forwards' });
        an.onfinish = function () {
          shield.classList.remove('hit'); void shield.getBoundingClientRect(); shield.classList.add('hit');
          el.animate([{ transform: 'translate(' + (sx - ew - 2) + 'px,' + y1 + 'px) scale(1)', opacity: 1, filter: 'blur(0)' }, { transform: 'translate(' + (sx - ew - 14) + 'px,' + y1 + 'px) scale(1.4)', opacity: 0, filter: 'blur(6px)' }], { duration: 380, fill: 'forwards' }).onfinish = function () { el.remove(); };
          var vis = caught.filter(function (c) { return c.offsetParent !== null; });
          if (cIdx >= vis.length) { caught.forEach(function (c) { c.classList.remove('on'); }); cIdx = 0; }
          if (vis[cIdx]) vis[cIdx++].classList.add('on');
        };
      }, 900);
      ctx.cleanup(function () { clearInterval(spawnIv); });
    } else caught.slice(0, 8).forEach(function (c) { c.classList.add('on'); });

    /* ---------------- sync loop ---------------- */
    var devs = [].slice.call(body.querySelectorAll('.mz-dev .scr')), syncWrap = body.querySelector('.mz-devs'), PAL = [stops[0], stops[1], stops[2], 'rgb(' + BLUE.join(',') + ')', '#2a221c', '#3a2e26'];
    function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.random() * (i + 1) | 0, t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
    function paint(scr, cols, delay) { [].forEach.call(scr.children, function (t, i) { t.style.transitionDelay = (delay + i * .05) + 's'; t.style.background = cols[i]; }); }
    var cur = shuffle(PAL); devs.forEach(function (d) { paint(d, cur, 0); });
    if (!reduce) ctx.inView(syncWrap, function () {
      var yiv = setInterval(function () {
        if (document.hidden) return;
        cur = shuffle(PAL); paint(devs[0], cur, 0);
        syncWrap.classList.remove('go'); void syncWrap.offsetWidth; syncWrap.classList.add('go');
        paint(devs[1], cur, .75); paint(devs[2], cur, .95);
      }, 3200);
      ctx.cleanup(function () { clearInterval(yiv); });
    }, .3);

    /* ---------------- GSAP: entrances, bento assembly, tile recolouring ---------------- */
    ctx.gsap(function () {
      if (reduce) { body.querySelectorAll('.mz-b,.mz-card').forEach(function (el) { el.style.setProperty('--k', 1); }); return; }
      // hero contents drift up as you leave
      gsap.to(body.querySelector('.mz-hero-in'), { y: -80, opacity: 0, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
      gsap.to(wall, { scale: 1.12, opacity: .35, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
      // headings: masked word rise
      body.querySelectorAll('.mz-h2, .mz-h3, .mz-cta-h').forEach(function (el) {
        gsap.from(kit.splitReveal(el), { yPercent: 115, rotate: 3, duration: 1.05, stagger: .06, ease: 'power4.out', scrollTrigger: { trigger: el, start: 'top 88%' } });
      });
      body.querySelectorAll('.mz-sec .p2-eyebrow, .mz-cross .p2-eyebrow').forEach(function (el) { ScrollTrigger.create({ trigger: el, start: 'top 90%', once: true, onEnter: function () { kit.scramble(el); } }); });
      body.querySelectorAll('.mz-head .p2-sub, .mz-skin-copy .p2-sub, .mz-p').forEach(function (el) { gsap.from(el, { opacity: 0, y: 26, duration: .9, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 90%' } }); });
      // bento: tiles fly in from scattered positions and settle (scrubbed), colour filling in as they land
      var bento = body.querySelector('.mz-bento');
      body.querySelectorAll('.mz-b').forEach(function (b, i) {
        gsap.fromTo(b, { x: rnd(-120, 120), y: rnd(60, 200), rotation: rnd(-12, 12), scale: .75, opacity: 0, '--k': 0 },
          { x: 0, y: 0, rotation: 0, scale: 1, opacity: 1, '--k': 1, ease: 'power2.out', scrollTrigger: { trigger: bento, start: 'top ' + (96 - i * 2) + '%', end: 'top ' + (46 - i * 2) + '%', scrub: .8 } });
      });
      // cards: rise and recolour as they cross the screen
      body.querySelectorAll('.mz-card').forEach(function (c, i) {
        gsap.fromTo(c, { y: 90, scale: .94, opacity: 0 }, { y: 0, scale: 1, opacity: 1, duration: 1.1, ease: 'power3.out', delay: (i % 2) * .12, scrollTrigger: { trigger: c, start: 'top 88%' } });
        gsap.fromTo(c, { '--k': 0 }, { '--k': 1, ease: 'none', immediateRender: false, scrollTrigger: { trigger: c, start: 'top 85%', end: 'center 45%', scrub: true } });
      });
      // customise + engine mocks
      gsap.fromTo(skinWin, { rotateY: -18, rotateX: 8, y: 60, opacity: 0 }, { rotateY: 0, rotateX: 0, y: 0, opacity: 1, duration: 1.3, ease: 'power3.out', scrollTrigger: { trigger: skinWin, start: 'top 85%' } });
      gsap.from(body.querySelectorAll('.mz-ctl'), { opacity: 0, y: 24, stagger: .08, duration: .8, ease: 'power3.out', scrollTrigger: { trigger: body.querySelector('.mz-skin-copy .mz-ctl'), start: 'top 92%' } });
      gsap.from(body.querySelector('.mz-switch'), { opacity: 0, y: 24, duration: .8, ease: 'power3.out', scrollTrigger: { trigger: body.querySelector('.mz-switch'), start: 'top 92%' } });
      gsap.fromTo(engWin, { scale: .86, y: 70, opacity: 0 }, { scale: 1, y: 0, opacity: 1, ease: 'none', scrollTrigger: { trigger: engWin, start: 'top 98%', end: 'top 50%', scrub: .8 } });
      // feature list: groups tile in like flipped cards
      ScrollTrigger.batch(body.querySelectorAll('.mz-group'), { start: 'top 90%', once: true, onEnter: function (els) {
        gsap.fromTo(els, { rotateX: -65, y: 50, opacity: 0, transformOrigin: '50% 0%' }, { rotateX: 0, y: 0, opacity: 1, duration: 1, stagger: .1, ease: 'power3.out' });
      } });
      gsap.from(body.querySelectorAll('.mz-cta-in > *'), { opacity: 0, y: 40, stagger: .1, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: ctaSec, start: 'top 45%' } });
    }, body);
  }

  window.BLApps['mosaic'] = { intro: intro, render: render };
})();
