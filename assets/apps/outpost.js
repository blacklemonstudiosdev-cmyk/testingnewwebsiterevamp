/* outpost: bespoke product page. Registered as window.BLApps['outpost']. See assets/apps/README.md.
   Concept: "mission control". The opening animation is a radar sweep that pings each service until every
   system is watched; the page is a sand-toned status board: bulletin, live board, channels, watch log,
   an expanding grid for "and many more", a spec sheet and a radar CTA. Service names are plain text only. */
(function () {
  'use strict';
  window.BLApps = window.BLApps || {};

  /* ---------- content (expanded from the owner's list; nothing invented) ---------- */
  var CATS = [
    { k: 'host', code: 'HOST', name: 'Hosting & edge', line: 'Where your sites and apps live, watched together.',
      items: [['Vercel', 'Keep watch on your Vercel projects.'], ['Render', 'Watch your Render services alongside them.'], ['Cloudflare', 'Keep Cloudflare in view with the rest of your stack.']] },
    { k: 'mail', code: 'MAIL', name: 'Email', line: 'Your inboxes, on the same board as everything else.',
      items: [['Gmail', 'Monitor Gmail on the same board as your infrastructure.'], ['Outlook', 'Outlook too, watched the same way.']] },
    { k: 'infra', code: 'INFRA', name: 'Infrastructure', line: 'Your own hardware, right next to the cloud.',
      items: [['Servers', 'Keep an eye on your servers.'], ['NAS', 'Watch your NAS alongside the rest of your setup.']] },
    { k: 'msg', code: 'MSG', name: 'Messaging', line: 'Messaging, watched like everything else.',
      items: [['WhatsApp', 'Monitor WhatsApp alongside the rest of your services.']] },
    { k: 'keys', code: 'KEYS', name: 'Secrets', line: 'The keys your stack runs on, kept in view.',
      items: [['API keys', 'Keep your API keys under watch.']] },
    { k: 'pay', code: 'PAY', name: 'Payments', line: 'The engines behind your payments, watched.',
      items: [['Payment engines', 'Monitor the payment engines you rely on.']] }
  ];
  var ESSENTIALS = { code: 'CORE', name: 'The essentials', items: [
    ['Point it at a repo', 'Start by pointing Outpost at a repo.'],
    ['Uptime, live', 'Watch your uptime as it happens, not after the fact.'],
    ['A web app', 'Outpost is a monitoring web app, so your board lives in the browser.']] };
  var MORE = { code: 'MORE', name: 'And many more', items: [['And many more', 'Outpost watches more than the services named here, all from the same place.']] };
  // the order the owner listed them in, for the radar and the board
  var SERVICES = [['Vercel', 'host'], ['Render', 'host'], ['Gmail', 'mail'], ['Outlook', 'mail'], ['Servers', 'infra'], ['NAS', 'infra'], ['WhatsApp', 'msg'], ['API keys', 'keys'], ['Payment engines', 'pay'], ['Cloudflare', 'host']];
  function catOf(k) { for (var i = 0; i < CATS.length; i++) if (CATS[i].k === k) return CATS[i]; return CATS[0]; }

  /* ---------- helpers ---------- */
  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function ease(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function seg(p, a, b) { return clamp01((p - a) / (b - a)); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function parseCol(s) {
    s = String(s || '').trim();
    var m = s.match(/hsla?\(\s*([\d.]+)[ ,]+([\d.]+)%[ ,]+([\d.]+)%/);
    if (m) {
      var h = (+m[1] % 360) / 360, sa = +m[2] / 100, l = +m[3] / 100;
      if (!sa) return [l * 255, l * 255, l * 255];
      var q = l < .5 ? l * (1 + sa) : l + sa - l * sa, pp = 2 * l - q;
      var f = function (t) { if (t < 0) t += 1; if (t > 1) t -= 1; if (t < 1 / 6) return pp + (q - pp) * 6 * t; if (t < .5) return q; if (t < 2 / 3) return pp + (q - pp) * (2 / 3 - t) * 6; return pp; };
      return [f(h + 1 / 3) * 255 | 0, f(h) * 255 | 0, f(h - 1 / 3) * 255 | 0];
    }
    m = s.match(/^#([0-9a-f]{6})$/i);
    if (m) { var n = parseInt(m[1], 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
    return [203, 185, 148];
  }
  function rgba(c, a) { return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a.toFixed(3) + ')'; }
  function themeStyle(stops) { return '--c1:' + stops[0] + ';--c2:' + stops[1] + ';--c3:' + stops[2] + ';--grad:linear-gradient(100deg,' + stops[0] + ' 0%,' + stops[1] + ' 50%,' + stops[2] + ' 100%)'; }
  function stickyProg(el) { var r = el.getBoundingClientRect(), d = r.height - innerHeight; return d <= 0 ? (r.top <= 0 ? 1 : 0) : clamp01(-r.top / d); }

  /* =====================================================================
     OPENING: radar sweep. Each service pings as the beam passes it,
     until the screen reads "All systems watched".
     ===================================================================== */
  function intro(host, onReveal, kit, p, api) {
    var stops = api.stopsFor(p).map(kit.lift), C = stops.map(parseCol), ns = api.nstyle(p);
    var RADII = [.62, .4, .82, .55, .74, .3, .88, .48, .68, .58];
    var ANG = SERVICES.map(function (_, i) { return -72 + i * 33 + (i % 2 ? 6 : -4); });   // degrees, 0 = east, clockwise
    return kit.scrollIntro(host, { vh: 680, flash: stops[2], hint: 'Scroll to sweep', build: function (stage) {
      var wrap = document.createElement('div');
      wrap.className = 'app-outpost opi'; wrap.setAttribute('style', themeStyle(stops));
      wrap.innerHTML = '<canvas class="opi-cv"></canvas>'
        + '<div class="opi-hud"><span class="opi-brand" style="' + ns + '">' + kit.esc(kit.plainName(p)) + '</span><span>Sweep · <b class="opi-brg">000</b>°</span><span>Watching <b class="opi-n">00</b> / ' + pad(SERVICES.length) + '</span></div>'
        + SERVICES.map(function (s, i) { return '<div class="opi-lab" data-i="' + i + '"><i></i><b>' + kit.esc(s[0]) + '</b></div>'; }).join('')
        + '<div class="opi-final"><span class="opi-k">Status</span><b style="' + ns + '">All systems<br>watched.</b></div>';
      stage.appendChild(wrap);
      var cv = wrap.querySelector('canvas'), g = cv.getContext('2d'), labs = [].slice.call(wrap.querySelectorAll('.opi-lab')), fin = wrap.querySelector('.opi-final'), brg = wrap.querySelector('.opi-brg'), cnt = wrap.querySelector('.opi-n');
      var W = 0, H = 0, dpr = 1, cx = 0, cy = 0, R = 100, narrow = false, pts = [], lastN = -1;
      function layout() {
        W = stage.clientWidth || innerWidth; H = stage.clientHeight || innerHeight; dpr = Math.min(devicePixelRatio || 1, 2);
        cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.style.width = W + 'px'; cv.style.height = H + 'px';
        narrow = W < 700; cx = W / 2; cy = H * (narrow ? .5 : .52); R = Math.min(W * (narrow ? .43 : .4), H * .4);
        pts = ANG.map(function (a, i) {
          var rr = RADII[i] * R, x = cx + Math.cos(a * Math.PI / 180) * rr, y = cy + Math.sin(a * Math.PI / 180) * rr;
          var lab = labs[i]; lab.classList.toggle('n', narrow); lab.classList.toggle('l', !narrow && Math.cos(a * Math.PI / 180) < -0.05);
          lab.style.left = (narrow ? Math.max(52, Math.min(W - 52, x)) : x) + 'px'; lab.style.top = y + 'px';
          if (narrow) lab.style.setProperty('--dx', (x - Math.max(52, Math.min(W - 52, x))) + 'px');
          return { x: x, y: y, a: a };
        });
      }
      layout();
      function update(pr, now) {
        var ts = now / 1000, sw = seg(pr, .02, .72), th = -90 + sw * 360, done = seg(pr, .74, .8), F = seg(pr, .8, .94), fade = 1 - ease(F) * .6;
        g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
        var bg = g.createRadialGradient(cx, cy, 0, cx, cy, R * 1.6); bg.addColorStop(0, rgba(C[0], .14 * fade)); bg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
        // grid + rings
        g.lineWidth = 1; g.strokeStyle = rgba(C[2], .07 * fade);
        var step = R / 4; g.beginPath();
        for (var gx = cx % step; gx < W; gx += step) { g.moveTo(gx, 0); g.lineTo(gx, H); }
        for (var gy = cy % step; gy < H; gy += step) { g.moveTo(0, gy); g.lineTo(W, gy); }
        g.stroke();
        for (var k = 1; k <= 4; k++) { g.beginPath(); g.arc(cx, cy, R * k / 4, 0, 6.2832); g.strokeStyle = rgba(C[2], (k === 4 ? .5 : .2) * fade); g.lineWidth = k === 4 ? 1.5 : 1; g.stroke(); }
        g.beginPath(); g.moveTo(cx - R, cy); g.lineTo(cx + R, cy); g.moveTo(cx, cy - R); g.lineTo(cx, cy + R); g.strokeStyle = rgba(C[2], .16 * fade); g.stroke();
        // bearing ticks
        g.beginPath();
        for (var d = 0; d < 360; d += 5) { var ra = d * Math.PI / 180, l = d % 30 ? 5 : 11; g.moveTo(cx + Math.cos(ra) * R, cy + Math.sin(ra) * R); g.lineTo(cx + Math.cos(ra) * (R + l), cy + Math.sin(ra) * (R + l)); }
        g.strokeStyle = rgba(C[2], .4 * fade); g.stroke();
        if (!narrow) {
          g.fillStyle = rgba(C[2], .5 * fade); g.font = '500 10px "JetBrains Mono",monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
          for (var b = 0; b < 360; b += 30) { var rb = (b - 90) * Math.PI / 180; g.fillText(pad(b / 10 | 0) + '0', cx + Math.cos(rb) * (R + 26), cy + Math.sin(rb) * (R + 26)); }
        }
        // sweep beam + trail
        var beam = 1 - done;
        if (beam > .01) {
          var N = 40, span = 55;
          for (var s = 0; s < N; s++) {
            var a0 = (th - span * (s + 1) / N) * Math.PI / 180, a1 = (th - span * s / N) * Math.PI / 180;
            g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, R, a0, a1); g.closePath();
            g.fillStyle = rgba(C[1], .3 * Math.pow(1 - s / N, 2) * beam); g.fill();
          }
          var ta = th * Math.PI / 180;
          g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(ta) * R, cy + Math.sin(ta) * R); g.strokeStyle = rgba(C[2], .95 * beam); g.lineWidth = 2; g.stroke();
        }
        // blips
        var n = 0;
        pts.forEach(function (pt, i) {
          var age = th - pt.a, lit = sw > 0 && age >= 0;
          if (lit) n++;
          labs[i].classList.toggle('on', lit);
          if (!lit) return;
          var glow = beam > .01 ? Math.max(.35, 1 - age / 300) : .7 + Math.sin(ts * 2.4 + i) * .3;
          g.beginPath(); g.arc(pt.x, pt.y, 4.5, 0, 6.2832); g.fillStyle = rgba(C[2], glow); g.shadowColor = rgba(C[2], .9); g.shadowBlur = 16; g.fill(); g.shadowBlur = 0;
          if (age < 60 && beam > .01) { var rr = age / 60; g.beginPath(); g.arc(pt.x, pt.y, 6 + rr * 34, 0, 6.2832); g.strokeStyle = rgba(C[2], (1 - rr) * .9); g.lineWidth = 1.5; g.stroke(); }
          if (done > 0) { var ph = ((ts * .8 + i * .13) % 1); g.beginPath(); g.arc(pt.x, pt.y, 6 + ph * 26, 0, 6.2832); g.strokeStyle = rgba(C[2], (1 - ph) * .5 * done); g.lineWidth = 1; g.stroke(); }
        });
        // "all watched": rings roll outward
        if (done > 0) for (var w = 0; w < 3; w++) { var q = ((ts * .35 + w / 3) % 1); g.beginPath(); g.arc(cx, cy, R * (.2 + q * 1.1), 0, 6.2832); g.strokeStyle = rgba(C[2], (1 - q) * .35 * done * fade); g.lineWidth = 1.5; g.stroke(); }
        if (n !== lastN) { lastN = n; cnt.textContent = pad(n); }
        brg.textContent = sw >= 1 ? '360' : ('00' + Math.round(((th + 90) % 360 + 360) % 360)).slice(-3);
        var fo = ease(F); fin.style.opacity = fo.toFixed(3); fin.style.transform = 'translate(-50%,-50%) scale(' + (.92 + fo * .08).toFixed(3) + ')';
        wrap.style.setProperty('--lab', (1 - fo * (narrow ? .85 : .6)).toFixed(3));
      }
      return { update: update, resize: layout, destroy: function () {} };
    } }, onReveal);
  }

  /* =====================================================================
     PAGE
     ===================================================================== */
  function vizHTML(c, esc) {
    if (c.k === 'host') return '<div class="vz vz-host">' + c.items.map(function (it, i) {
      return '<div class="vz-row"><span class="nm">' + esc(it[0]) + '</span><svg viewBox="0 0 240 36" preserveAspectRatio="none" aria-hidden="true"><path style="--o:' + (i * 90) + 'px" d="M0 18 H70 L78 6 L86 30 L94 12 L100 18 H240"/></svg><i class="op-led on"></i></div>';
    }).join('') + '</div>';
    if (c.k === 'mail') return '<div class="vz vz-mail">' + c.items.map(function (it, i) {
      return '<div class="vz-env" style="--d:' + (i * .9) + 's"><span class="ring"></span><svg viewBox="0 0 48 36" aria-hidden="true"><rect x="2" y="2" width="44" height="32" rx="5"/><path d="M3 5l21 16L45 5"/></svg><b>' + esc(it[0]) + '</b><i class="op-led on"></i></div>';
    }).join('') + '</div>';
    if (c.k === 'infra') {
      var u = '';
      for (var i = 0; i < 3; i++) u += '<div class="vz-u"><span>Server ' + pad(i + 1) + '</span><em>' + new Array(7).join('<i></i>') + '</em></div>';
      return '<div class="vz vz-rack">' + u + '<div class="vz-u nas"><span>NAS</span><em>' + new Array(5).join('<b><i></i></b>') + '</em></div></div>';
    }
    if (c.k === 'msg') return '<div class="vz vz-chat"><div class="hd"><b>WhatsApp</b><span><i class="op-led on"></i>Watching</span></div><p class="b1"></p><p class="b2"></p><p class="b3"></p><p class="b4"></p></div>';
    if (c.k === 'keys') {
      var r = '';
      for (var j = 0; j < 4; j++) r += '<div class="vz-k"><span>KEY ' + pad(j + 1) + '</span><code>•••• •••• •••• ••••</code><i class="op-led on"></i></div>';
      return '<div class="vz vz-keys">' + r + '<div class="vz-scan"></div></div>';
    }
    return '<div class="vz vz-pay"><div class="node"><i class="op-led on"></i>Payment engine</div><div class="flow"><i></i><i></i><i></i><i></i></div><div class="node">Outpost</div></div>';
  }

  function render(body, p, api, kit, ctx) {
    var esc = kit.esc, ns = api.nstyle(p), name = esc(kit.plainName(p)), reduce = kit.reduce, stops = api.stopsFor(p).map(kit.lift), C = stops.map(parseCol);
    var pill = api.dlPill(p), home = '<button class="cta cta-ghost" data-nav="home"><svg viewBox="0 0 24 24" style="transform:scaleX(-1)"><use href="#i-arr"/></svg><span>Return home</span></button>';
    var tag = p.tagline || 'Point it at a repo and watch your uptime, live.';
    var listSentence = 'Vercel, Render, Gmail and Outlook, servers, NAS, WhatsApp, API keys, payment engines, Cloudflare and many more.';
    var h = '';

    /* 1. hero: mission control */
    var tick = SERVICES.map(function (s) { return '<span><i></i>' + esc(s[0]) + '</span>'; }).join('') + '<span><i></i>And many more</span>';
    h += '<section class="op-hero"><div class="op-gridbg" aria-hidden="true"></div>'
      + '<div class="op-radar-bg" aria-hidden="true"><i></i><i></i><i></i><i></i><b></b></div>'
      + '<div class="op-hud tl" aria-hidden="true"><span>' + name + '</span><span>Mission control</span></div>'
      + '<div class="op-hud tr" aria-hidden="true"><span>Local time</span><span class="op-clock">--:--:--</span></div>'
      + '<div class="op-hero-in">' + api.iconSlot(p, 'px-badge op-badge')
      + '<p class="p2-status p2-rise" style="--d:.05s"><span class="dot soon"></span>Coming soon</p>'
      + '<h1 class="op-title p2-rise" style="--d:.15s;' + ns + '"><span class="gradx shine">' + name + '.</span></h1>'
      + '<p class="op-lede p2-rise" style="--d:.3s">' + esc(tag) + '</p>'
      + '<div class="op-cta-row p2-rise" style="--d:.45s">' + pill + home + '</div></div>'
      + '<div class="op-ticker" aria-hidden="true"><div class="op-ticker-row">' + tick + tick + tick + '</div></div></section>';

    /* 2. bulletin: split-flap board spelling the tagline */
    h += '<section class="op-sec op-bulletin"><div class="op-panel op-flap-panel"><div class="op-panel-h"><span>Bulletin</span><span class="op-blink">● Live</span></div>'
      + '<div class="op-flap" role="img" aria-label="' + esc(tag) + '"></div>'
      + '<div class="op-panel-f"><span>Outpost</span><span>Uptime, watched</span></div></div></section>';

    /* 3. status board */
    h += '<section class="op-sec op-board" id="op-board"><div class="op-head"><p class="p2-eyebrow">Status board</p>'
      + '<h2 class="op-h2" style="' + ns + '">Every service. <span class="gradx">One board.</span></h2>'
      + '<p class="p2-sub">Outpost monitors ' + esc(listSentence) + '</p></div><div class="op-tiles">'
      + SERVICES.map(function (s, i) {
        var c = catOf(s[1]);
        return '<div class="op-tile" style="--i:' + i + '"><div class="op-tile-h"><span class="op-code">' + c.code + '-' + pad(i + 1) + '</span><i class="op-led"></i></div>'
          + '<b style="' + ns + '">' + esc(s[0]) + '</b><canvas class="op-spark" aria-hidden="true"></canvas>'
          + '<div class="op-tile-f"><span class="op-state">Standby</span><span>' + esc(c.name) + '</span></div></div>';
      }).join('') + '</div><p class="op-note">Illustrative preview. Lines and lights here are for show, not live data.</p></section>';

    /* 4. channels: one per category */
    h += '<section class="op-chan" id="op-chan"><div class="op-chan-in"><aside class="op-rail"><div class="op-rail-in">'
      + '<p class="p2-eyebrow">Channels</p><h2 class="op-h2 sm" style="' + ns + '">Sorted by <span class="gradx">what they do.</span></h2><ol>'
      + CATS.map(function (c, i) { return '<li data-i="' + i + '"><span>CH ' + pad(i + 1) + '</span>' + esc(c.name) + '</li>'; }).join('') + '</ol></div></aside><div class="op-chs">'
      + CATS.map(function (c, i) {
        return '<article class="op-panel op-ch" data-i="' + i + '"><div class="op-panel-h"><span>CH ' + pad(i + 1) + ' · ' + esc(c.name) + '</span><span><i class="op-led on"></i>' + c.items.length + ' watched</span></div>'
          + '<div class="op-ch-body"><div class="op-ch-copy"><h3 class="op-h3" style="' + ns + '">' + esc(c.items.map(function (it) { return it[0]; }).join(', ').replace(/, ([^,]*)$/, ' and $1')) + '</h3>'
          + '<p class="op-line">' + esc(c.line) + '</p><ul>' + c.items.map(function (it) { return '<li><b>' + esc(it[0]) + '</b><span>' + esc(it[1]) + '</span></li>'; }).join('') + '</ul></div>'
          + '<div class="op-ch-viz" aria-hidden="true">' + vizHTML(c, esc) + '</div></div></article>';
      }).join('') + '</div></div></section>';

    /* 5. watch log (illustrative) */
    var LOG = [
      ['09:00:00', 'Outpost', 'Watch started', 'info'], ['09:00:02', 'Vercel', 'Responding', 'ok'], ['09:00:02', 'Render', 'Responding', 'ok'], ['09:00:03', 'Cloudflare', 'Responding', 'ok'],
      ['09:00:04', 'Gmail', 'Reachable', 'ok'], ['09:00:04', 'Outlook', 'Reachable', 'ok'], ['09:00:05', 'Servers', 'Online', 'ok'], ['09:00:05', 'NAS', 'Online', 'ok'],
      ['09:00:06', 'WhatsApp', 'Watching', 'ok'], ['09:00:06', 'API keys', 'Watching', 'ok'], ['09:00:07', 'Payment engines', 'Watching', 'ok'],
      ['11:42:10', 'Render', 'Not responding', 'bad'], ['11:44:38', 'Render', 'Back up', 'ok'], ['11:44:39', 'Outpost', 'All systems watched', 'info']];
    h += '<section class="op-sec op-log" id="op-log"><div class="op-log-in"><div class="op-head op-log-head"><p class="p2-eyebrow">Watch log</p>'
      + '<h2 class="op-h2" style="' + ns + '">What happened, <span class="gradx">and when.</span></h2>'
      + '<p class="p2-sub">When something changes, you see it. When it comes back, you see that too.</p><p class="op-note">Example timeline, for illustration.</p></div>'
      + '<div class="op-panel op-log-panel"><div class="op-panel-h"><span>Log</span><span>Today</span></div><div class="op-log-list"><div class="op-log-line"><i></i></div>'
      + LOG.map(function (e) { return '<div class="op-ev ' + e[3] + '"><span class="t">' + e[0] + '</span><i class="dot"></i><b>' + esc(e[1]) + '</b><span class="s">' + esc(e[2]) + '</span></div>'; }).join('')
      + '</div></div></div></section>';

    /* 6. and many more: the board zooms out into a much bigger grid */
    h += '<section class="op-more" id="op-more"><div class="op-more-sticky"><div class="op-more-grid" aria-hidden="true"></div>'
      + '<div class="op-more-copy"><p class="p2-eyebrow">And many more</p><h2 class="op-h2" style="' + ns + '">The board <span class="gradx">keeps going.</span></h2>'
      + '<p class="p2-sub">' + esc(listSentence) + '</p></div></div></section>';

    /* 7. spec sheet: the full feature list */
    var GROUPS = [ESSENTIALS].concat(CATS, [MORE]), n = 0;
    h += '<section class="op-sec op-spec" id="op-spec"><div class="op-head"><p class="p2-eyebrow">Spec sheet</p>'
      + '<h2 class="op-h2" style="' + ns + '">The full <span class="gradx">manifest.</span></h2></div><div class="op-spec-t">'
      + GROUPS.map(function (gr, gi) {
        return '<div class="op-spec-g"><div class="op-spec-gh"><span>GRP ' + pad(gi + 1) + '</span><b style="' + ns + '">' + esc(gr.name) + '</b><em>' + gr.items.length + (gr.items.length === 1 ? ' item' : ' items') + '</em></div>'
          + gr.items.map(function (it) { n++; return '<div class="op-spec-r"><span class="code">OP-' + pad(n) + '</span><b>' + esc(it[0]) + '</b><p>' + esc(it[1]) + '</p><i class="op-led on"></i></div>'; }).join('') + '</div>';
      }).join('') + '</div></section>';

    /* 8. CTA: radar */
    h += '<section class="op-cta" id="op-cta"><div class="op-cta-radar" aria-hidden="true"><i></i><i></i><i></i><i></i><b></b></div><div class="op-cta-in">'
      + '<div class="op-cta-icon">' + api.iconSlot(p, 'pcta-badge op-cta-badge') + '</div>'
      + '<h2 class="op-cta-h" style="' + ns + '">Mission control, <span class="gradx">coming soon.</span></h2>'
      + '<p class="op-cta-p">' + esc(tag) + '</p><div class="op-cta-row">' + pill + home + '</div></div></section>';

    body.innerHTML = h;

    /* ---------------- clock ---------------- */
    var clock = body.querySelector('.op-clock');
    function tickClock() { var d = new Date(); clock.textContent = pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds()); }
    tickClock(); var civ = setInterval(tickClock, 1000); ctx.cleanup(function () { clearInterval(civ); });

    /* ---------------- split-flap bulletin ---------------- */
    var flap = body.querySelector('.op-flap'), flapMode = '', flapCells = [], flapTimers = [];
    var CH = ' ABCDEFGHIJKLMNOPQRSTUVWXYZ.,\'';
    function linesFor(w) {
      var words = tag.toUpperCase().split(/\s+/), cols = w < 700 ? 13 : 18, lines = [], cur = '';
      words.forEach(function (wd) { if ((cur ? cur.length + 1 : 0) + wd.length > cols) { lines.push(cur); cur = wd; } else cur = cur ? cur + ' ' + wd : wd; });
      if (cur) lines.push(cur);
      return { cols: cols, lines: lines };
    }
    function buildFlap() {
      var L = linesFor(innerWidth), out = '';
      flapMode = L.cols + ':' + L.lines.length;
      flap.style.setProperty('--cols', L.cols);
      L.lines.forEach(function (ln) {
        var padL = Math.floor((L.cols - ln.length) / 2), full = new Array(padL + 1).join(' ') + ln; full += new Array(L.cols - full.length + 1).join(' ');
        for (var i = 0; i < L.cols; i++) out += '<span class="op-fc" data-c="' + esc(full[i]) + '"><b>' + (reduce ? esc(full[i]) : ' ') + '</b></span>';
      });
      flap.innerHTML = out; flapCells = [].slice.call(flap.children);
    }
    function runFlap() {
      flapTimers.forEach(clearTimeout); flapTimers = [];
      flapCells.forEach(function (cell, i) {
        var target = cell.getAttribute('data-c'), b = cell.firstChild, steps = target === ' ' ? 2 + (Math.random() * 3 | 0) : 6 + (Math.random() * 10 | 0), k = 0;
        (function flipOnce() {
          var ch = k >= steps ? target : CH[1 + (Math.random() * (CH.length - 1) | 0)];
          b.textContent = ch; cell.classList.remove('f'); void cell.offsetWidth; cell.classList.add('f');
          if (k++ < steps) flapTimers.push(setTimeout(flipOnce, 55 + Math.random() * 40));
        })();
        void i;
      });
    }
    buildFlap();
    ctx.cleanup(function () { flapTimers.forEach(clearTimeout); });
    if (!reduce) ctx.inView(flap, function () { runFlap(); }, .5);

    /* ---------------- status board: boot + sparklines ---------------- */
    var tiles = [].slice.call(body.querySelectorAll('.op-tile')), sparks = tiles.map(function (t) { var c = t.querySelector('canvas'); return { c: c, g: c.getContext('2d'), seed: Math.random() * 10 }; });
    var boardVis = false, booted = false;
    function sizeSparks() { sparks.forEach(function (s) { var r = s.c.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2); if (r.width > 4) { s.c.width = r.width * d; s.c.height = r.height * d; } }); }
    function drawSparks(t) {
      var ts = t / 1000;
      sparks.forEach(function (s, i) {
        var c = s.c, g = s.g, w = c.width, hh = c.height; if (w < 8) return;
        g.clearRect(0, 0, w, hh);
        var on = booted && tiles[i].classList.contains('on');
        g.lineWidth = Math.max(1.5, hh / 22); g.lineJoin = 'round'; g.strokeStyle = on ? rgba(C[2], .95) : 'rgba(255,255,255,.14)';
        g.beginPath();
        var last = 0;
        for (var x = 0; x <= w; x += 3) {
          var u = x / w, v = on ? (Math.sin(u * 7 + ts * 1.6 + s.seed) * .22 + Math.sin(u * 19 - ts * 2.3 + s.seed * 2) * .1 + Math.sin(u * 3 + ts * .7) * .08) : 0;
          var y = hh * (.55 - v); if (x === 0) g.moveTo(x, y); else g.lineTo(x, y); last = y;
        }
        g.stroke();
        if (on) {
          g.lineTo(w, hh); g.lineTo(0, hh); g.closePath(); var gr = g.createLinearGradient(0, 0, 0, hh); gr.addColorStop(0, rgba(C[1], .25)); gr.addColorStop(1, rgba(C[1], 0)); g.fillStyle = gr; g.fill();
          g.beginPath(); g.arc(w - 3, last, Math.max(2.5, hh / 14), 0, 6.2832); g.fillStyle = rgba(C[2], 1); g.fill();
        }
      });
    }
    var bio = new IntersectionObserver(function (es) { boardVis = es[0].isIntersecting; if (boardVis) sizeSparks(); }, { threshold: .05 });
    bio.observe(body.querySelector('.op-tiles')); ctx.cleanup(function () { bio.disconnect(); });
    function boot() {
      if (booted) return; booted = true; sizeSparks();
      tiles.forEach(function (t, i) { var tm = setTimeout(function () { t.classList.add('on'); t.querySelector('.op-state').textContent = 'Watching'; }, reduce ? 0 : 200 + i * 140); ctx.cleanup(function () { clearTimeout(tm); }); });
    }
    ctx.inView(body.querySelector('.op-tiles'), boot, .25);
    ctx.on(window, 'resize', function () { sizeSparks(); if (linesFor(innerWidth).cols + ':' + linesFor(innerWidth).lines.length !== flapMode) { buildFlap(); flapCells.forEach(function (c) { c.firstChild.textContent = c.getAttribute('data-c'); }); } buildMore(); });

    /* ---------------- "and many more": the grid ---------------- */
    var more = body.querySelector('.op-more'), mgrid = body.querySelector('.op-more-grid'), mcopy = body.querySelector('.op-more-copy'), mCells = [], mS0 = 3, mMode = '';
    function buildMore() {
      var mob = innerWidth < 700, cols = mob ? 6 : 15, rows = mob ? 13 : 9, cc = mob ? 2 : 5, cr = mob ? 5 : 2, c0 = (cols - cc) / 2 | 0, r0 = (rows - cr) / 2 | 0;
      var cell = Math.min((innerWidth - 32) / cols, (innerHeight * (mob ? .86 : .82)) / rows);
      mgrid.style.setProperty('--cols', cols); mgrid.style.setProperty('--cell', cell.toFixed(1) + 'px');
      var mode = cols + 'x' + rows; if (mode === mMode) return; mMode = mode;
      var out = '', k = 0, maxD = Math.hypot(cols / 2, rows / 2);
      for (var r = 0; r < rows; r++) for (var c = 0; c < cols; c++) {
        var inC = c >= c0 && c < c0 + cc && r >= r0 && r < r0 + cr, d = Math.hypot(c + .5 - cols / 2, r + .5 - rows / 2) / maxD;
        if (inC) { var s = SERVICES[k++]; out += '<div class="op-mc named" style="--d:0"><i class="op-led on"></i><b>' + esc(s[0]) + '</b></div>'; }
        else out += '<div class="op-mc" style="--d:' + d.toFixed(3) + '"><i class="op-led' + (Math.random() < .5 ? ' on' : '') + '"></i></div>';
      }
      mgrid.innerHTML = out; mCells = [].slice.call(mgrid.children).map(function (el) { return { el: el, d: +el.style.getPropertyValue('--d'), named: el.classList.contains('named') }; });
      mS0 = Math.min(cols / cc, rows / cr) * .92; moreS = -1;
    }
    var moreS = -1;
    function applyMore(s) {
      var z = ease(seg(s, .05, .7)), sc = lerp(mS0, 1, z);
      mgrid.style.transform = 'translate(-50%,-50%) scale(' + sc.toFixed(4) + ')';
      mCells.forEach(function (m) { if (m.named) return; var o = clamp01((z * 1.25 - m.d * .9) / .35); m.el.style.opacity = o.toFixed(3); });
      var co = ease(seg(s, .62, .85)); mcopy.style.opacity = co.toFixed(3); mcopy.style.transform = 'translate(-50%,-50%) translateY(' + ((1 - co) * 30).toFixed(1) + 'px)';
      mgrid.style.setProperty('--dim', (1 - co * .7).toFixed(3));
    }
    buildMore(); applyMore(reduce ? 1 : 0);
    if (reduce) more.style.height = '100vh';

    /* ---------------- channels: rail follows the panels ---------------- */
    var rail = [].slice.call(body.querySelectorAll('.op-rail li')), chs = [].slice.call(body.querySelectorAll('.op-ch')), activeCh = -1;
    function setCh(i) { if (i === activeCh) return; activeCh = i; rail.forEach(function (li, j) { li.classList.toggle('on', j === i); li.classList.toggle('done', j < i); }); chs.forEach(function (c, j) { c.classList.toggle('on', j === i); }); }
    rail.forEach(function (li, i) { li.addEventListener('click', function () { var t = chs[i]; window.scrollTo({ top: t.getBoundingClientRect().top + scrollY - innerHeight * .2, behavior: reduce ? 'auto' : 'smooth' }); }); });
    setCh(0);

    /* ---------------- one loop for scroll-driven parts and the sparklines ---------------- */
    var sm = { more: reduce ? 1 : 0 }, logLine = body.querySelector('.op-log-line i'), logList = body.querySelector('.op-log-list');
    function frame(t) {
      // channel: the panel whose centre is nearest the middle of the screen
      var best = 0, bd = 1e9; chs.forEach(function (c, i) { var r = c.getBoundingClientRect(), d = Math.abs(r.top + r.height / 2 - innerHeight * .5); if (d < bd) { bd = d; best = i; } }); setCh(best);
      if (!reduce) {
        var mp = stickyProg(more); sm.more += (mp - sm.more) * .12;
        if (Math.abs(sm.more - moreS) > .0004) { moreS = sm.more; applyMore(sm.more); }
        var lr = logList.getBoundingClientRect(), lp = clamp01((innerHeight * .75 - lr.top) / lr.height);
        logLine.style.transform = 'scaleY(' + lp.toFixed(4) + ')';
      }
      if (boardVis) drawSparks(reduce ? 0 : t);
    }
    if (reduce) { logLine.style.transform = 'scaleY(1)'; ctx.on(window, 'scroll', function () { frame(0); }, { passive: true }); frame(0); }
    else ctx.raf(frame);

    /* ---------------- GSAP entrances ---------------- */
    ctx.gsap(function () {
      if (reduce) return;
      var hero = body.querySelector('.op-hero');
      gsap.to(body.querySelector('.op-hero-in'), { y: -70, opacity: 0, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
      gsap.to(body.querySelector('.op-radar-bg'), { yPercent: 18, scale: 1.15, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
      body.querySelectorAll('.op-h2, .op-h3, .op-cta-h').forEach(function (el) {
        gsap.from(kit.splitReveal(el), { yPercent: 115, duration: 1, stagger: .06, ease: 'power4.out', scrollTrigger: { trigger: el, start: 'top 88%' } });
      });
      body.querySelectorAll('.p2-eyebrow').forEach(function (el) { ScrollTrigger.create({ trigger: el, start: 'top 90%', once: true, onEnter: function () { kit.scramble(el); } }); });
      body.querySelectorAll('.op-head .p2-sub, .op-line, .op-note').forEach(function (el) { gsap.from(el, { opacity: 0, y: 24, duration: .9, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 92%' } }); });
      gsap.fromTo(body.querySelector('.op-flap-panel'), { opacity: 0, y: 60, rotateX: 18 }, { opacity: 1, y: 0, rotateX: 0, duration: 1.2, ease: 'power3.out', scrollTrigger: { trigger: body.querySelector('.op-flap-panel'), start: 'top 88%' } });
      ScrollTrigger.batch(tiles, { start: 'top 92%', once: true, onEnter: function (els) { gsap.fromTo(els, { opacity: 0, y: 40, scale: .96 }, { opacity: 1, y: 0, scale: 1, duration: .8, stagger: .06, ease: 'power3.out' }); } });
      chs.forEach(function (c) { gsap.fromTo(c, { opacity: .25, y: 50 }, { opacity: 1, y: 0, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: c, start: 'top 85%' } }); });
      ScrollTrigger.batch(body.querySelectorAll('.op-ev'), { start: 'top 88%', once: true, onEnter: function (els) { gsap.fromTo(els, { opacity: 0, x: -24 }, { opacity: 1, x: 0, duration: .6, stagger: .07, ease: 'power3.out' }); } });
      ScrollTrigger.batch(body.querySelectorAll('.op-spec-r'), { start: 'top 92%', once: true, onEnter: function (els) {
        gsap.fromTo(els, { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: .6, stagger: .05, ease: 'power3.out' });
        els.forEach(function (r) { kit.scramble(r.querySelector('.code')); });
      } });
      var cta = body.querySelector('.op-cta');
      gsap.fromTo(body.querySelector('.op-cta-radar'), { scale: .5, opacity: 0 }, { scale: 1, opacity: 1, ease: 'none', scrollTrigger: { trigger: cta, start: 'top bottom', end: 'center center', scrub: 1 } });
      gsap.from(body.querySelectorAll('.op-cta-in > *'), { opacity: 0, y: 36, stagger: .1, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: cta, start: 'top 50%' } });
    }, body);
  }

  window.BLApps['outpost'] = { intro: intro, render: render };
})();
