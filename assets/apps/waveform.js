/* waveform: bespoke product page. Registered as window.BLApps['waveform']. See assets/apps/README.md.
   Concept: "live call room". Intro: one gold voice line splits into a group of waveforms, they bend into
   rings as the call connects, and the screen resolves to "Connected". */
(function () {
  'use strict';
  window.BLApps = window.BLApps || {};

  var FONT = "'Satoshi','Space Grotesk',system-ui,sans-serif";
  function ease(t) { return t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t); }
  function cl(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function lerp(a, b, k) { return a + (b - a) * k; }

  var IC = {
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
    cam: '<rect x="3" y="6" width="13" height="12" rx="2.5"/><path d="M16 10.5l5-3v9l-5-3z"/>',
    screen: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/><path d="M12 12.5V7.5M9.6 9.6 12 7.3l2.4 2.3"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="2.5"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/>',
    chat: '<path d="M4 5h16v11H9.5L4 20z"/><path d="M8 9.5h8M8 12.5h5"/>',
    group: '<circle cx="9" cy="9" r="3"/><circle cx="17" cy="10" r="2.4"/><path d="M3.5 19c.8-3 3-4.5 5.5-4.5s4.7 1.5 5.5 4.5M15.5 15.1c2.4-.3 4.3 1 5 3.9"/>',
    phone: '<path d="M5 4h3.5l2 5-2.3 1.4a11 11 0 0 0 5.4 5.4l1.4-2.3 5 2V19a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
    nocloud: '<path d="M7 18.5h10a4 4 0 0 0 .6-7.96A6 6 0 0 0 6.3 9.6 4.5 4.5 0 0 0 7 18.5z"/><path d="M3.5 3.5l17 17"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.4 2.5 3.7 5.5 3.7 9s-1.3 6.5-3.7 9c-2.4-2.5-3.7-5.5-3.7-9S9.6 5.5 12 3z"/>',
    lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    wave: '<path d="M4 14v-4M8 17V7M12 20V4M16 17V7M20 14v-4"/>',
    check: '<path d="M4 12.5l4.5 4.5L20 6"/>'
  };
  function ic(n, c) { return '<svg viewBox="0 0 24 24" aria-hidden="true"' + (c ? ' class="' + c + '"' : '') + '>' + IC[n] + '</svg>'; }

  /* The owner's feature list, expanded (titles + short descriptions). No invented capabilities. */
  var FEATS = [
    { g: 'Talk', items: [
      ['group', 'Group chats', 'Bring everyone into one shared conversation and keep the whole group talking in a single thread.'],
      ['mic', 'Voice calls', 'Call anyone and talk out loud, live, straight from a browser tab.'],
      ['cam', 'Video calls', 'Turn your camera on and see the people you are talking to.']
    ] },
    { g: 'Share', items: [
      ['screen', 'Screen sharing', 'Show your screen to everyone on the call, so they see exactly what you see.'],
      ['image', 'Image sharing', 'Drop images into the conversation for everyone to see.']
    ] },
    { g: 'Private and simple', items: [
      ['nocloud', 'Never saved to servers', 'Your chats and calls are never saved to servers.'],
      ['globe', 'All in a website', 'Everything runs in the browser. There is no app to download or install.']
    ] }
  ];

  /* ============================== INTRO ============================== */
  function intro(host, onReveal, kit, p, api) {
    var st = api.stopsFor(p).map(kit.lift);
    return kit.scrollIntro(host, { vh: 680, flash: '#fff3d6', hint: 'Scroll to connect', build: function (stage) {
      var cv = document.createElement('canvas');
      cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block';
      stage.appendChild(cv);
      var g = cv.getContext('2d'), W = 0, H = 0, dpr = 1;
      try { if (document.fonts && document.fonts.load) document.fonts.load('700 40px ' + FONT); } catch (e) {}
      function resize() { dpr = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; }
      resize();
      var N = 5, M = 150, COL = [st[0], st[1], '#fff1cc', st[2], st[1]], MID = 2;
      function update(pr, t) {
        g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
        var mn = Math.min(W, H), cx = W / 2, cy = H / 2;
        var split = ease((pr - .14) / .22), morph = ease((pr - .38) / .24), merge = ease((pr - .6) / .14), conn = ease((pr - .76) / .1);
        // warm glow
        var gl = g.createRadialGradient(cx, cy, 0, cx, cy, mn * .9);
        gl.addColorStop(0, 'rgba(217,176,100,' + (.05 + .12 * cl(pr / .3) + .1 * conn) + ')'); gl.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = gl; g.fillRect(0, 0, W, H);

        var Lw = Math.min(W * .88, 1150), x0 = cx - Lw / 2;
        var envV = .35 + .65 * Math.pow(Math.abs(Math.sin(t * .0023) * Math.sin(t * .0011 + 1)), .6);
        var ampMax = Math.min(H * .11, 84, W * .1), amp = ampMax * (.25 + .75 * cl(pr / .05 + .4)) * envV * (1 - .7 * conn);
        var base = mn * .12, gapR = mn * .05, Rm = mn * .2, Rc = lerp(Rm, mn * .62, conn);
        g.lineJoin = 'round'; g.lineCap = 'round';
        for (var i = 0; i < N; i++) {
          var a = i === MID ? 1 : split; if (a <= .001) continue;
          /* the line curls into a ring: constant length, curvature grows until it closes on itself */
          var off = (i - MID) * H * .085 * split, ph = (i - MID) * 1.9 * split;
          var k1 = 3 + (i === MID ? 0 : Math.round(((i + 1) % 3) * split)), k2 = 7 + (i === MID ? 0 : Math.round((i % 2 + 1) * split));
          var Ri = lerp(base + i * gapR, Rc, merge), L = lerp(Lw, 6.2832 * Ri, morph), kap = morph * 6.2832 / L, ay = lerp(cy + off, cy + Ri, morph);
          var rot = morph * ((i % 2 ? -1 : 1) * t * .00035 + (i - MID) * .22), cr = Math.cos(rot), sr = Math.sin(rot);
          var ampI = amp * (i === MID ? 1 : .55 + .45 * Math.abs(Math.sin(t * .0017 + i * 1.3))) * lerp(1, .38, morph);
          g.beginPath();
          for (var k = 0; k <= M; k++) {
            var u = k / M, env = lerp(Math.pow(Math.sin(Math.PI * u), .8), 1, morph), s = (u - .5) * L, px, py, nx, ny;
            if (kap < 1e-6) { px = s; py = 0; nx = 0; ny = 1; }
            else { var aa = kap * s; px = Math.sin(aa) / kap; py = -(1 - Math.cos(aa)) / kap; nx = Math.sin(aa); ny = Math.cos(aa); }
            var dsp = (Math.sin(6.2832 * k1 * u + t * .006 + ph) * .55 + Math.sin(6.2832 * k2 * u - t * .009 + ph * 2) * .3 + Math.sin(6.2832 * u + t * .003) * .15) * ampI * env;
            var lx = px + nx * dsp, ly = ay - cy + py + ny * dsp;
            var x = cx + lx * cr - ly * sr, y = cy + lx * sr + ly * cr;
            if (k === 0) g.moveTo(x, y); else g.lineTo(x, y);
          }
          var fade = a * (1 - .85 * conn);
          g.strokeStyle = COL[i]; g.globalAlpha = .14 * fade; g.lineWidth = 9; g.stroke();
          g.globalAlpha = .95 * fade; g.lineWidth = i === MID ? 2.6 : 2; g.stroke();
        }
        g.globalAlpha = 1;
        // connecting ripples
        if (merge > 0) {
          for (var r = 0; r < 3; r++) {
            var ph2 = ((t / 1600) + r / 3) % 1;
            g.globalAlpha = merge * (1 - ph2) * .5 * (1 - conn * .6); g.strokeStyle = st[2]; g.lineWidth = 1.5;
            g.beginPath(); g.arc(cx, cy, Rc + ph2 * mn * .35, 0, 6.2832); g.stroke();
          }
          g.globalAlpha = 1;
        }
        // label
        var lab = pr < .14 ? 'one voice' : pr < .38 ? 'a group' : pr < .76 ? 'connecting' + '...'.slice(0, 1 + Math.floor(t / 400) % 3) : '';
        if (lab) {
          g.font = '500 12px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'middle';
          try { g.letterSpacing = '4px'; } catch (e) {}
          g.fillStyle = 'rgba(255,240,210,.6)'; g.fillText(lab.toUpperCase(), cx, Math.max(64, cy - H * .17 - ampMax - 48));
          try { g.letterSpacing = '0px'; } catch (e) {}
        }
        // "Connected"
        if (conn > 0) {
          var fs = Math.min(W * .15, 112), y0 = cy + (1 - conn) * 18;
          g.globalAlpha = conn; g.textAlign = 'center'; g.textBaseline = 'middle';
          g.font = '700 ' + fs + 'px ' + FONT;
          try { g.letterSpacing = (-fs * .03) + 'px'; } catch (e) {}
          var tw = g.measureText('Connected').width, lg = g.createLinearGradient(cx - tw / 2, 0, cx + tw / 2, 0);
          lg.addColorStop(0, st[0]); lg.addColorStop(.5, st[1]); lg.addColorStop(1, st[2]);
          g.fillStyle = lg; g.fillText('Connected', cx, y0);
          try { g.letterSpacing = '0px'; } catch (e) {}
          g.font = '500 13px ' + FONT;
          try { g.letterSpacing = '3px'; } catch (e) {}
          var lw = g.measureText('IN YOUR BROWSER').width, ly2 = y0 + fs * .62 + 6;
          g.fillStyle = 'rgba(255,240,210,.7)'; g.fillText('IN YOUR BROWSER', cx + 9, ly2);
          try { g.letterSpacing = '0px'; } catch (e) {}
          g.fillStyle = '#5be08f'; g.beginPath(); g.arc(cx + 9 - lw / 2 - 12, ly2, 4, 0, 6.2832); g.fill();
          g.globalAlpha = 1;
        }
      }
      return { update: update, resize: resize, destroy: function () { cv.remove(); } };
    } }, onReveal);
  }

  /* ============================== PAGE ============================== */
  function render(body, p, api, kit, ctx) {
    var esc = kit.esc, ns = api.nstyle(p), R = kit.reduce, name = esc(kit.plainName(p));
    var home = '<button class="cta cta-ghost" data-nav="home"><svg viewBox="0 0 24 24" style="transform:scaleX(-1)"><use href="#i-arr"/></svg><span>Return home</span></button>';
    var STEPS = [
      ['chat', 'Group chats', 'Message the whole group in one shared thread.'],
      ['mic', 'Voice calls', 'Tap call and you are talking, live, in the tab.'],
      ['cam', 'Video calls', 'Cameras on. See everyone face to face.'],
      ['screen', 'Screen sharing', 'Show your screen to the whole call.'],
      ['image', 'Image sharing', 'Drop a picture in and everyone sees it.']
    ];
    var people = [['Maya', 'M'], ['Leo', 'L'], ['Ava', 'A'], ['You', 'Y']];
    function av(pp, i) { return '<span class="wf-av" style="--h:' + i + '">' + pp[1] + '</span>'; }

    var featTiles = [], fi = 0;
    FEATS.forEach(function (grp) { grp.items.forEach(function (f) { featTiles.push({ g: grp.g, f: f, i: fi++ }); }); });
    var tilesHTML = featTiles.map(function (t) {
      var live = t.f[0] === 'mic';
      return '<article class="wf-tile' + (live ? ' live' : '') + ' t-' + t.f[0] + '" style="--i:' + t.i + '">'
        + '<span class="wf-tile-g">' + esc(t.g) + '</span>'
        + (live ? '<div class="wf-tile-demo"></div>' : '<div class="wf-tile-ic">' + ic(t.f[0]) + '</div>')
        + '<div class="wf-tile-copy"><h3 style="' + ns + '">' + esc(t.f[1]) + '</h3><p>' + esc(t.f[2]) + '</p></div>'
        + (live ? '<span class="wf-tag">' + ic('wave') + 'Live · try it</span>' : '') + '</article>';
    }).join('');

    body.innerHTML =
      /* 1. hero: the line is open */
      '<section class="wf-hero"><canvas class="wf-hero-line" aria-hidden="true"></canvas>'
      + '<div class="wf-ripples" aria-hidden="true"><i></i><i></i><i></i><i></i></div>'
      + '<div class="wf-hero-in">' + api.iconSlot(p, 'px-badge wf-badge')
      + '<p class="wf-status p2-rise" style="--d:.1s"><span class="dot"></span>' + esc(p.status || 'Available now') + '</p>'
      + '<h1 class="wf-title p2-rise" style="--d:.2s;' + ns + '"><span class="gradx shine">' + name + '</span><span class="wf-dot">.</span></h1>'
      + '<p class="wf-lede p2-rise" style="--d:.34s">' + esc(p.tagline || '') + '</p>'
      + '<div class="wf-cta p2-rise" style="--d:.48s">' + api.dlControls(p) + home + '</div>'
      + '</div><div class="wf-cue" aria-hidden="true"><span>Scroll</span><i></i></div></section>'

      /* 2. no app: the moment */
      + '<section class="wf-noapp"><div class="wf-na-sticky">'
      + '<div class="wf-ghost g1"><b>Installing…</b><i><s></s></i></div><div class="wf-ghost g2"><b>Update required</b><i><s></s></i></div><div class="wf-ghost g3"><b>Download the app</b><i><s></s></i></div>'
      + '<div class="wf-na-words"><p class="wf-nw"><span style="' + ns + '">No download.</span><i></i></p><p class="wf-nw"><span style="' + ns + '">No install.</span><i></i></p><p class="wf-nw"><span style="' + ns + '">No app.</span><i></i></p></div>'
      + '<div class="wf-na-final"><p class="wf-eyebrow">All in a website</p><h2 style="' + ns + '">Just open <span class="gradx">a tab.</span></h2>'
      + '<div class="wf-tabpill"><span class="fav">' + ic('wave') + '</span><b>' + name + '.</b><span class="live"><i></i>Live</span></div>'
      + '<p class="wf-sub">Group chats, calls, video, voice, screen sharing and image sharing, all in a website. Nothing to download first.</p></div>'
      + '</div></section>'

      /* 3. live call room: stepped scrollytelling */
      + '<section class="wf-room"><div class="wf-room-sticky"><div class="wf-room-in">'
      + '<div class="wf-room-copy"><p class="wf-eyebrow">Inside a call</p><h2 class="wf-room-h" style="' + ns + '">One room. <span class="gradx">Everything in it.</span></h2>'
      + '<ol class="wf-steps">' + STEPS.map(function (s, i) { return '<li data-i="' + i + '"><span class="ic">' + ic(s[0]) + '</span><span class="tx"><b>' + s[1] + '</b><em>' + s[2] + '</em></span><i class="bar"></i></li>'; }).join('') + '</ol><p class="wf-cap"><b></b><span></span></p></div>'
      + '<div class="wf-device" data-s="0"><div class="wf-chrome"><span class="d"></span><span class="d"></span><span class="d"></span><div class="wf-addr">' + ic('lock') + '<span>' + name + '. · in your browser</span></div></div>'
      + '<div class="wf-screen">'
      /* chat */
      + '<div class="wf-scene sc-chat"><div class="wf-chat-h"><div class="wf-avs">' + people.slice(0, 3).map(av).join('') + '</div><div><b>Weekend plans</b><span>Maya, Leo, Ava, you</span></div></div>'
      + '<div class="wf-thread"><div class="wf-b" style="--d:0"><em>Maya</em>Is everyone free Saturday?</div><div class="wf-b" style="--d:1"><em>Leo</em>I’m in!</div>'
      + '<div class="wf-b me" style="--d:2">Same. Call tonight?</div><div class="wf-b" style="--d:3"><em>Ava</em>Calling everyone now</div></div>'
      + '<div class="wf-input"><span>Message the group…</span><i>' + ic('chat') + '</i></div></div>'
      /* voice */
      + '<div class="wf-scene sc-voice"><p class="wf-sc-lab">' + ic('mic') + 'Voice call · Weekend plans</p><div class="wf-voice">' + people.map(function (pp, i) {
          return '<div class="wf-vp' + (i === 0 ? ' talk' : '') + '" style="--d:' + i + '"><div class="wf-vring">' + av(pp, i) + '</div><b>' + pp[0] + '</b><span class="wf-bars"><i></i><i></i><i></i><i></i><i></i></span></div>';
        }).join('') + '</div></div>'
      /* video */
      + '<div class="wf-scene sc-video"><div class="wf-vgrid">' + people.map(function (pp, i) {
          return '<div class="wf-vt" style="--h:' + i + ';--d:' + i + '"><span class="wf-sil"></span><span class="wf-nt">' + (i === 1 ? ic('wave') : '') + pp[0] + '</span></div>';
        }).join('') + '</div></div>'
      /* screen share */
      + '<div class="wf-scene sc-screen"><div class="wf-share"><div class="wf-banner">' + ic('screen') + 'Maya is sharing her screen</div><div class="wf-slide"><div class="wf-sl-top"><i></i><i></i><i></i></div><div class="wf-sl-body"><b></b><span></span><span></span><div class="wf-sl-art"><i></i><i></i><i></i><i></i><i></i></div></div></div></div>'
      + '<div class="wf-strip">' + people.slice(1).map(function (pp, i) { return '<div class="wf-mini" style="--h:' + (i + 1) + '"><span class="wf-sil"></span><span class="wf-nt">' + pp[0] + '</span></div>'; }).join('') + '</div></div>'
      /* image share */
      + '<div class="wf-scene sc-image"><div class="wf-thread"><div class="wf-b"><em>Ava</em>Found the spot for Saturday</div>'
      + '<div class="wf-photo"><div class="wf-pic"><i class="sun"></i><i class="h1"></i><i class="h2"></i></div><span>' + ic('image') + 'Shared with the group</span></div>'
      + '<div class="wf-b me">Perfect. Book it!</div></div></div>'
      + '</div>'
      + '<div class="wf-dock">'
      + '<span class="db k-mic">' + ic('mic') + '</span><span class="db k-cam">' + ic('cam') + '</span><span class="db k-screen">' + ic('screen') + '</span><span class="db k-image">' + ic('image') + '</span><span class="db k-chat">' + ic('chat') + '</span><span class="db end">' + ic('phone') + '</span>'
      + '</div></div>'
      + '</div></div></section>'

      /* 4. never saved to servers: messages dissolve */
      + '<section class="wf-vanish"><div class="wf-vanish-in"><div class="wf-vanish-copy"><p class="wf-eyebrow">Never saved to servers</p>'
      + '<h2 class="wf-h wf-rv" style="' + ns + '">Said. Seen. <span class="gradx">Not stored.</span></h2>'
      + '<p class="wf-sub">Your chats and calls are never saved to servers. Talk, share, hang up, and there is no copy sitting on a server somewhere.</p>'
      + '<div class="wf-nocloud">' + ic('nocloud') + '<span>No server copy</span></div></div>'
      + '<div class="wf-phone"><div class="wf-phone-h"><div class="wf-avs">' + people.slice(0, 2).map(av).join('') + '</div><b>Maya</b><span class="on"><i></i>in call</span></div><div class="wf-feed"></div></div>'
      + '</div></section>'

      /* 5. features, as call tiles */
      + '<section class="wf-people"><div class="wf-head"><p class="wf-eyebrow">Everything in ' + name + '</p>'
      + '<h2 class="wf-h wf-rv" style="' + ns + '">Every feature, <span class="gradx">on screen.</span></h2>'
      + '<p class="wf-sub">All of it lives in one tab. Try the live voice tile: mute it, or hang up.</p></div>'
      + '<div class="wf-tiles">' + tilesHTML + '</div></section>'

      /* 6. CTA: incoming call */
      + '<section class="wf-ring"><div class="wf-ring-glow" aria-hidden="true"></div><div class="wf-call">'
      + '<div class="wf-caller"><span class="rr"></span><span class="rr"></span><span class="rr"></span>' + api.iconSlot(p, 'pcta-badge wf-cbadge') + '</div>'
      + '<p class="wf-incoming"><i></i>Incoming call</p>'
      + '<h2 class="wf-ring-h" style="' + ns + '">Pick <span class="gradx">up.</span></h2>'
      + '<p class="wf-ring-sub">' + esc(p.tagline || '') + '</p>'
      + '<div class="wf-ring-row">' + api.dlPill(p) + home + '</div>'
      + '<p class="wf-plat">Runs in your browser · No app required</p></div></section>';

    var $ = function (s) { return body.querySelector(s); }, $$ = function (s) { return [].slice.call(body.querySelectorAll(s)); };
    var timers = [];
    function later(fn, ms) { var id = setTimeout(fn, ms); timers.push(id); return id; }
    function every(fn, ms) { var id = setInterval(fn, ms); timers.push(id); return id; }
    ctx.cleanup(function () { timers.forEach(function (id) { clearTimeout(id); clearInterval(id); }); });
    function vis(el, fn, th) {
      var io = new IntersectionObserver(function (es) { es.forEach(function (e) { fn(e.isIntersecting); }); }, { threshold: th || 0 });
      io.observe(el); ctx.cleanup(function () { io.disconnect(); });
    }
    var st = api.stopsFor(p).map(kit.lift);

    /* ---- hero: a calm voice line behind the title ---- */
    (function heroLine() {
      var c = $('.wf-hero-line'), hero = $('.wf-hero'), g = c.getContext('2d'), W = 0, H = 0, on = true, my = .5, sm = .5;
      function size() { var r = hero.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2); W = r.width; H = r.height; c.width = W * d; c.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); draw(1200); }
      function draw(t) {
        g.clearRect(0, 0, W, H); sm += (my - sm) * .05;
        var cy = H * .58, amp = Math.min(70, H * .08) * (.6 + .8 * Math.abs(sm - .5));
        for (var i = 0; i < 3; i++) {
          g.beginPath();
          for (var x = 0; x <= W; x += 6) {
            var u = x / W, env = Math.pow(Math.sin(Math.PI * u), 1.4);
            var y = cy + (Math.sin(u * 14 + t * .0012 * (1 + i * .3) + i * 2) * .6 + Math.sin(u * 31 - t * .002 + i) * .4) * amp * env * (1 - i * .25);
            if (x === 0) g.moveTo(x, y); else g.lineTo(x, y);
          }
          g.strokeStyle = st[i === 1 ? 2 : i === 2 ? 0 : 1]; g.globalAlpha = i === 0 ? .55 : .25; g.lineWidth = i === 0 ? 2 : 1.4; g.stroke();
        }
        g.globalAlpha = 1;
      }
      size(); ctx.on(window, 'resize', size);
      if (kit.fine) ctx.on(window, 'pointermove', function (e) { my = e.clientY / innerHeight; }, { passive: true });
      vis(hero, function (v) { on = v; });
      if (!R) ctx.raf(function (t) { if (on) draw(t); });
    })();

    /* ---- no-app moment ---- */
    var na = $('.wf-noapp'), nws = $$('.wf-nw'), ghosts = $$('.wf-ghost'), naFinal = $('.wf-na-final'), naWords = $('.wf-na-words');
    function setNA(pr) {
      nws.forEach(function (w, i) { var k = ease((pr - .06 - i * .12) / .1); w.style.setProperty('--k', k.toFixed(3)); w.classList.toggle('struck', k > .98); });
      var out = ease((pr - .48) / .14);
      naWords.style.opacity = (1 - out).toFixed(3); naWords.style.transform = 'translateY(' + (-out * 60).toFixed(1) + 'px) scale(' + (1 - out * .08).toFixed(3) + ')';
      ghosts.forEach(function (gh, i) {
        var k = ease((pr - .4 - i * .03) / .18), dx = [-1, 1, -.6][i], dy = [-.6, .3, 1][i];
        gh.style.transform = 'translate(' + (dx * k * 70).toFixed(1) + 'vw,' + (dy * k * 60).toFixed(1) + 'vh) rotate(' + (dx * k * 40).toFixed(1) + 'deg)';
        gh.style.opacity = (1 - k).toFixed(3);
      });
      var fin = ease((pr - .56) / .2);
      naFinal.style.opacity = fin.toFixed(3); naFinal.style.transform = 'translateY(' + ((1 - fin) * 50).toFixed(1) + 'px) scale(' + (.94 + .06 * fin).toFixed(3) + ')';
      naFinal.classList.toggle('on', fin > .5);
    }
    if (R) { na.classList.add('static'); setNA(1); } else setNA(0);

    /* ---- call room ---- */
    var room = $('.wf-room'), dev = $('.wf-device'), stepsEl = $$('.wf-steps li'), curS = -1, capB = $('.wf-cap b'), capS = $('.wf-cap span');
    function setRoom(pr) {
      var s = Math.min(4, Math.floor(pr * 5.0001)), sub = cl(pr * 5 - s);
      stepsEl.forEach(function (li, i) { li.style.setProperty('--p', i < s ? 1 : i === s ? sub.toFixed(3) : 0); });
      if (s === curS) return; curS = s;
      dev.setAttribute('data-s', s);
      capB.textContent = STEPS[s][1]; capS.textContent = STEPS[s][2];
      stepsEl.forEach(function (li, i) { li.classList.toggle('on', i === s); li.classList.toggle('done', i < s); });
    }
    setRoom(0);

    /* ---- vanish: messages dissolve after they are read ---- */
    var feed = $('.wf-feed'), vOn = false, MSGS = [['Maya', 'Running five minutes late'], ['me', 'No worries, I saved you a seat'], ['Maya', 'You are the best'], ['me', 'See you soon'], ['Maya', 'Here now. Where are you?'], ['me', 'By the window']], mi = 0;
    function addMsg() {
      var m = MSGS[mi++ % MSGS.length], el = document.createElement('div');
      el.className = 'wf-m' + (m[0] === 'me' ? ' me' : '');
      el.innerHTML = '<p>' + m[1].split('').map(function (ch) {
        var dx = (Math.random() - .5) * 120, dy = -20 - Math.random() * 70, r = (Math.random() - .5) * 120;
        return '<span style="--dx:' + dx.toFixed(0) + 'px;--dy:' + dy.toFixed(0) + 'px;--r:' + r.toFixed(0) + 'deg;--dl:' + (Math.random() * .35).toFixed(2) + 's">' + (ch === ' ' ? '&nbsp;' : esc(ch)) + '</span>';
      }).join('') + '</p><em>' + ic('check') + ic('check') + 'Seen</em>';
      feed.appendChild(el);
      requestAnimationFrame(function () { el.classList.add('in'); });
      later(function () { el.classList.add('seen'); }, 900);
      later(function () { el.classList.add('gone'); }, 2300);
      later(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 3600);
    }
    if (R) {
      feed.innerHTML = '<div class="wf-m in seen"><p>Running five minutes late</p><em>' + ic('check') + ic('check') + 'Seen</em></div><div class="wf-m me in seen"><p>No worries, I saved you a seat</p><em>' + ic('check') + ic('check') + 'Seen</em></div>';
    } else {
      vis($('.wf-phone'), function (v) { vOn = v; }, .2);
      every(function () { if (vOn && !document.hidden) addMsg(); }, 1300);
    }

    /* ---- feature tiles: live voice demo + a "speaking" ring that moves around ---- */
    ctx.demo('wave', $('.wf-tile-demo'));
    var tiles = $$('.wf-tile'), sp = 0, tOn = false;
    vis($('.wf-tiles'), function (v) { tOn = v; });
    if (!R) every(function () { if (!tOn) return; tiles.forEach(function (t) { t.classList.remove('speak'); }); sp = (sp + 1) % tiles.length; tiles[sp].classList.add('speak'); }, 1800);
    var endBtn = $('.wf-tile-demo .end');
    if (endBtn) endBtn.addEventListener('click', function () {
      var t = endBtn.closest('.wf-tile'); t.classList.add('ended');
      later(function () { t.classList.remove('ended'); }, 2200);
    });

    /* ---- scroll-driven motion ---- */
    ctx.gsap(function () {
      var ST = window.ScrollTrigger;
      ST.create({ trigger: room, start: 'top top', end: 'bottom bottom', onUpdate: function (s) { setRoom(s.progress); } });
      if (R) return;
      ST.create({ trigger: na, start: 'top top', end: 'bottom bottom', onUpdate: function (s) { setNA(s.progress); } });
      $$('.wf-rv').forEach(function (h) {
        gsap.from(kit.splitReveal(h), { yPercent: 115, rotate: 3, duration: 1.05, stagger: .07, ease: 'power4.out', scrollTrigger: { trigger: h, start: 'top 88%' } });
      });
      $$('.wf-vanish .wf-sub, .wf-people .wf-sub, .wf-nocloud, .wf-phone').forEach(function (el) {
        gsap.from(el, { opacity: 0, y: 40, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 90%' } });
      });
      ST.batch(tiles, { start: 'top 90%', once: true, onEnter: function (els) { gsap.fromTo(els, { opacity: 0, y: 60, scale: .96 }, { opacity: 1, y: 0, scale: 1, stagger: .08, duration: .9, ease: 'power3.out' }); } });
      // the device eases up into place as the room arrives
      gsap.fromTo(dev, { y: 80, rotateX: 14, opacity: .3 }, { y: 0, rotateX: 0, opacity: 1, ease: 'none', scrollTrigger: { trigger: room, start: 'top 90%', end: 'top top', scrub: 1 } });
      // CTA: the call card rises, rings speed up
      gsap.from($('.wf-call'), { y: 80, opacity: 0, scale: .94, duration: 1.1, ease: 'power3.out', scrollTrigger: { trigger: $('.wf-ring'), start: 'top 70%' } });
    }, body);
  }

  window.BLApps['waveform'] = { intro: intro, render: render };
})();
