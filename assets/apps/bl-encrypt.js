/* bl-encrypt: bespoke product page. Registered as window.BLApps['bl-encrypt']. See assets/apps/README.md.
   Concept: "terminal / vault". Intro: a plaintext message passes through counter-rotating cascade rings,
   each ring scrambling it further, then a lock snaps shut. */
(function () {
  'use strict';
  window.BLApps = window.BLApps || {};

  var MSG = 'meet me at the library at six.';
  var GLY = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz0123456789+/=#$%&@!?<>{}[]*~^';
  var FONT = "'JetBrainsMono-Variable','JetBrains Mono',ui-monospace,monospace";

  function hash(i, s) { var x = Math.sin(i * 12.9898 + s * 78.233) * 43758.5453; return x - Math.floor(x); }
  /* deterministic scramble: replaces `frac` of the characters with glyphs from `alpha` */
  function scr(str, seed, frac, alpha) {
    alpha = alpha || GLY; var o = '';
    for (var i = 0; i < str.length; i++) {
      var c = str[i];
      if (hash(i, seed) < frac) o += alpha[Math.floor(hash(i + 31, seed + 7) * alpha.length)];
      else o += c;
    }
    return o;
  }
  function layered(level, frac) {           // plaintext run through `level` cascade layers (last one part-way)
    var s = MSG, F = [0, .5, .82, 1];
    for (var k = 1; k <= level; k++) s = scr(s, k * 17 + 3, k === level ? F[k] * frac : F[k]);
    return s;
  }
  function ease(t) { return t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t); }
  function cl(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

  var IC = {
    lock: '<path d="M7 11V8a5 5 0 0 1 10 0v3"/><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M12 15v2"/>',
    unlock: '<path d="M7 11V8a5 5 0 0 1 9.6-2"/><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M12 15v2"/>',
    key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M17 6l3 3M14.5 8.5l2 2"/>',
    layers: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 12.5l9 5 9-5"/><path d="M3 17l9 5 9-5"/>',
    models: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    eyeoff: '<path d="M2 12s3.6-7 10-7c2 0 3.8.7 5.3 1.7M22 12s-3.6 7-10 7c-2 0-3.8-.7-5.3-1.7"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/><path d="M3 3l18 18"/>',
    dl: '<path d="M12 3v12M7 10l5 5 5-5M4 20h16"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    scan: '<path d="M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4"/><path d="M4 12h16"/>',
    file: '<path d="M6 2h8l5 5v15H6z"/><path d="M14 2v5h5"/>',
    check: '<path d="M5 12l5 5L20 7"/>'
  };
  function ic(n) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + IC[n] + '</svg>'; }

  /* The owner's feature list, expanded (titles + short descriptions). No invented capabilities. */
  var FEATS = [
    { g: 'Encryption', items: [
      ['layers', 'Multi-Layer Cascade', 'Your message is encrypted in layers, each one stacked on the last, so what comes out has been scrambled more than once.'],
      ['models', 'Multiple models', 'Choose between more than one encryption model and use the one that suits what you are protecting.'],
      ['key', 'Optional password encryption', 'Add a password as an extra lock when you want one, or leave it off. Your call, every time.']
    ] },
    { g: 'Privacy', items: [
      ['scan', 'Untraceable by AI', 'Ciphertext built to give AI nothing to hold on to: no pattern to spot and no trail back to the original.'],
      ['eyeoff', 'Incognito mode', 'Switch on incognito mode for the moments you would rather work out of sight.']
    ] },
    { g: 'Keep and review', items: [
      ['dl', 'Downloadable encryption', 'Download your encrypted result as a file, ready to keep or pass on.'],
      ['clock', 'Encryption history', 'Look back over what you have encrypted in a running history log.']
    ] }
  ];

  var MODELS = [
    { id: 'model_a', out: function () { var o = []; for (var i = 0; i < 22; i++) o.push(('0' + Math.floor(hash(i, 5) * 256).toString(16)).slice(-2)); return o.join(' '); } },
    { id: 'model_b', out: function () { var a = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/', o = ''; for (var i = 0; i < 42; i++) o += a[Math.floor(hash(i, 9) * 64)]; return o + '=='; } },
    { id: 'model_c', out: function () { var a = '░▒▓█▚▞▛▜▙▟▖▗▘▝', o = ''; for (var i = 0; i < 40; i++) { o += a[Math.floor(hash(i, 13) * a.length)]; if (i % 8 === 7) o += ' '; } return o.trim(); } }
  ];

  /* ============================== INTRO ============================== */
  function intro(host, onReveal, kit, p, api) {
    var st = api.stopsFor(p).map(kit.lift);
    return kit.scrollIntro(host, { vh: 720, flash: '#dfe6f2', hint: 'Scroll to encrypt', build: function (stage) {
      var cv = document.createElement('canvas');
      cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block';
      stage.appendChild(cv);
      var g = cv.getContext('2d'), W = 0, H = 0, dpr = 1, S = 1;
      try { if (document.fonts && document.fonts.load) { document.fonts.load('700 20px ' + FONT); document.fonts.load('400 14px ' + FONT); } } catch (e) {}
      function resize() { dpr = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; S = Math.min(1.25, Math.max(.62, Math.min(W, H) / 820)); }
      resize();
      var NR = 4;
      function ringR(i, pr) {                       // ring contracts from off-screen to its resting radius
        var a = .07 + i * .105, b = a + .24, end = (96 + i * 40) * S, start = Math.hypot(W, H) / 2 + 60;
        if (pr <= a) return { r: start, on: 0, a: a, b: b, end: end };
        var k = ease((pr - a) / (b - a));
        return { r: start + (end - start) * k, on: cl((pr - a) / .04), a: a, b: b, end: end, k: k };
      }
      function update(pr, t) {
        g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
        var cx = W / 2, cy = H / 2, fs = Math.min(40, (W * .86) / (MSG.length * .6)), cw = fs * .6;
        // background glow
        var bgk = cl(pr / .2);
        var rg = g.createRadialGradient(cx, cy, 0, cx, cy, Math.max(W, H) * .7);
        rg.addColorStop(0, 'rgba(140,155,180,' + (.10 * bgk) + ')'); rg.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = rg; g.fillRect(0, 0, W, H);

        var rings = []; for (var i = 0; i < NR; i++) rings.push(ringR(i, pr));
        // phase: lock assembly
        var lockIn = ease((pr - .66) / .1), snap = ease((pr - .78) / .07), sealed = cl((pr - .85) / .06);
        var msgDrop = ease((pr - .64) / .12);

        // rings of characters
        var rfs = Math.round(Math.max(10, Math.min(15, 13 * S)));
        g.textAlign = 'center'; g.textBaseline = 'middle';
        for (i = 0; i < NR; i++) {
          var R = rings[i]; if (!R.on) continue;
          var r = R.r * (1 - .14 * snap), dir = i % 2 ? -1 : 1, rot = dir * (pr * (5 + i * 1.4) + t * .00012 * (1 + i * .5));
          var N = Math.min(240, Math.max(18, Math.floor(Math.PI * 2 * r / (rfs * 1.05))));
          var moving = R.k != null && R.k < 1;
          g.globalAlpha = R.on * (.16 + .12 * (1 - sealed));
          g.strokeStyle = st[2]; g.lineWidth = 1; g.beginPath(); g.arc(cx, cy, r + rfs * .9, 0, 6.2832); g.stroke();
          g.font = '500 ' + rfs + 'px ' + FONT;
          for (var k = 0; k < N; k++) {
            var ang = rot + k / N * 6.2832, x = cx + Math.cos(ang) * r, y = cy + Math.sin(ang) * r;
            var tw = (k * 7 + i * 3) % 11 === 0, ch = GLY[Math.floor(hash(k, i * 5 + (tw || moving ? Math.floor(t / 110) : 0)) * GLY.length)];
            g.globalAlpha = R.on * (tw ? .95 : .42 + .2 * Math.sin(k * .7 + t * .002));
            g.fillStyle = tw ? '#ffffff' : st[2];
            g.save(); g.translate(x, y); g.rotate(ang + Math.PI / 2); g.fillText(ch, 0, 0); g.restore();
          }
        }
        g.globalAlpha = 1;

        // the message: each character's level = how many rings have passed over it
        var outerR = (96 + (NR - 1) * 40) * S * .86, mx0 = cx - (MSG.length * cw) / 2 + cw / 2, my = cy + msgDrop * (outerR + 44), mfs = fs * (1 - .45 * msgDrop);
        var typed = Math.floor(cl(pr / .06) * MSG.length);
        if (pr < .005) typed = MSG.length;
        g.font = '600 ' + mfs + 'px ' + FONT;
        var allLv = 99;
        for (var j = 0; j < MSG.length; j++) {
          var dx = (j - (MSG.length - 1) / 2) * cw, d = Math.abs(dx), lv = 0, flick = false;
          for (i = 0; i < NR; i++) {
            var Ri = rings[i];
            if (pr >= Ri.b || (Ri.on && Ri.r <= d + fs * .4)) { lv++; if (Ri.k != null && Ri.k < 1 && Ri.k > .02) flick = true; }
          }
          allLv = Math.min(allLv, lv);
          var c = MSG[j];
          if (lv > 0) c = GLY[Math.floor(hash(j, lv * 19 + (flick ? Math.floor(t / 70) : 0)) * GLY.length)];
          var x2 = cx + dx * (1 - .45 * msgDrop);
          g.globalAlpha = (j < typed ? 1 : 0) * (1 - .55 * msgDrop);
          g.fillStyle = lv === 0 ? '#f4f6fa' : lv >= NR ? st[2] : (lv % 2 ? '#c9d2e0' : st[2]);
          if (lv > 0 && flick) g.fillStyle = '#ffffff';
          g.fillText(c, x2, my);
        }
        // caret while typing
        if (pr < .08 && pr >= .005) { g.globalAlpha = (Math.floor(t / 450) % 2) ? .9 : 0; g.fillStyle = '#fff'; g.fillRect(mx0 + (typed - .5) * cw + 2, my - fs * .55, Math.max(2, fs * .09), fs * 1.1); }
        g.globalAlpha = 1;

        // label
        var lab = pr < .1 ? 'plaintext' : allLv >= NR ? 'ciphertext' : 'cascade · layer ' + Math.min(NR, allLv + 1);
        g.font = '500 ' + Math.round(11 * Math.max(1, S)) + 'px ' + FONT;
        g.fillStyle = 'rgba(255,255,255,.55)'; g.globalAlpha = 1 - lockIn;
        var lyy = Math.max(64, cy - (96 + 3 * 40) * S - 50);
        g.fillText('[ ' + lab + ' ]', cx, lyy);
        g.globalAlpha = 1;

        // the lock
        if (lockIn > 0) {
          var s = Math.max(40, Math.min(84, Math.min(W, H) * .085)), bw = s * 1.5, bh = s * 1.18, by = cy - bh * .25 + (1 - lockIn) * 30;
          g.globalAlpha = lockIn;
          // shackle (raised until it snaps)
          var raise = (1 - snap) * s * .55, over = snap > 0 && snap < 1 ? Math.sin(snap * Math.PI) * s * .08 : 0;
          g.strokeStyle = snap >= 1 ? '#ffffff' : st[2]; g.lineWidth = s * .17; g.lineCap = 'round';
          g.beginPath(); var sx = s * .44, sy = by - raise + over;
          g.moveTo(cx - sx, sy + s * .1); g.lineTo(cx - sx, sy - s * .32); g.arc(cx, sy - s * .32, sx, Math.PI, 0); g.lineTo(cx + sx, sy + s * .1); g.stroke();
          // body
          var lg = g.createLinearGradient(cx - bw / 2, by, cx + bw / 2, by + bh);
          lg.addColorStop(0, st[0]); lg.addColorStop(.55, st[1]); lg.addColorStop(1, st[2]);
          g.fillStyle = lg; roundRect(g, cx - bw / 2, by, bw, bh, s * .2); g.fill();
          g.strokeStyle = 'rgba(255,255,255,' + (.35 + .55 * snap) + ')'; g.lineWidth = 1.5; g.stroke();
          g.fillStyle = '#05060a'; g.beginPath(); g.arc(cx, by + bh * .42, s * .13, 0, 6.2832); g.fill(); g.fillRect(cx - s * .05, by + bh * .42, s * .1, s * .3);
          // snap shockwave
          if (snap > .95) {
            var w = cl((pr - .85) / .1);
            g.globalAlpha = (1 - w) * .9; g.strokeStyle = '#ffffff'; g.lineWidth = 2;
            g.beginPath(); g.arc(cx, by + bh / 2, s + w * Math.max(W, H) * .5, 0, 6.2832); g.stroke();
          }
          g.globalAlpha = 1;
          // "sealed."
          if (sealed > 0) {
            var tfs = Math.min(92, W * .14);
            g.globalAlpha = sealed; g.fillStyle = '#ffffff'; g.font = '700 ' + tfs + 'px ' + FONT;
            g.fillText('sealed.', cx, Math.max(tfs * .7 + 20, cy - outerR - tfs * .55 - 20) - (1 - sealed) * 20);
            g.globalAlpha = 1;
          }
        }
      }
      return { update: update, resize: resize, destroy: function () { cv.remove(); } };
    } }, onReveal);
  }
  function roundRect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

  /* ============================== PAGE ============================== */
  function render(body, p, api, kit, ctx) {
    var esc = kit.esc, ns = api.nstyle(p), R = kit.reduce, root = body.closest('.p2') || body;
    var home = '<button class="cta cta-ghost" data-nav="home"><svg viewBox="0 0 24 24" style="transform:scaleX(-1)"><use href="#i-arr"/></svg><span>Return home</span></button>';
    var name = esc(kit.plainName(p));

    var plates = ['input · plaintext', 'layer 1', 'layer 2', 'layer n · ciphertext'].map(function (l, i) {
      return '<div class="bx-plate" data-i="' + i + '"><span class="bx-plate-l">' + l + '</span><span class="bx-plate-t">' + esc(layered(i, 1)) + '</span></div>';
    }).join('');

    var manGroups = FEATS.map(function (grp) {
      return '<div class="bx-man-g"><h4>' + esc(grp.g.toUpperCase()) + '</h4><dl>' + grp.items.map(function (f) {
        return '<div class="bx-man-i"><dt><span class="bx-man-ic">' + ic(f[0]) + '</span>' + esc(f[1]) + '</dt><dd>' + esc(f[2]) + '</dd></div>';
      }).join('') + '</dl></div>';
    }).join('');

    var HIST = [
      ['just now', 'sealed', 'meet me at the library…', 'model_b', true],
      ['4 min ago', 'sealed', 'door code for friday…', 'model_a', false],
      ['today', 'sealed', 'notes for the pitch…', 'model_c', true],
      ['yesterday', 'opened', 'reply from sam…', 'model_b', true],
      ['yesterday', 'sealed', 'shopping list…', 'model_a', false]
    ];
    var histRows = HIST.map(function (h, i) {
      return '<li class="bx-row" style="--i:' + i + '"><span class="t">' + h[0] + '</span><span class="a ' + h[1] + '">[' + h[1] + ']</span>'
        + '<span class="m"><span class="pl">' + esc(h[2]) + '</span><span class="ct">' + esc(scr(h[2], i + 40, 1)) + '</span></span><span class="md">' + h[3] + '</span>'
        + '<span class="lk' + (h[4] ? ' on' : '') + '" title="' + (h[4] ? 'password' : 'no password') + '">' + ic(h[4] ? 'lock' : 'unlock') + '</span></li>';
    }).join('');

    var scanLines = ''; for (var li = 0; li < 9; li++) scanLines += '<div class="bx-sl">' + esc(scr(new Array(161).join('x'), li * 7 + 1, 1)) + '</div>';

    body.innerHTML =
      /* 1. hero: terminal boot */
      '<section class="bx-hero"><canvas class="bx-rain" aria-hidden="true"></canvas><div class="bx-hero-vig" aria-hidden="true"></div>'
      + '<div class="bx-hero-in"><div class="bx-hero-copy">'
      + '<p class="bx-prompt p2-rise" style="--d:.05s"><span class="u">guest@bl-encrypt</span><span class="d">:~$</span> <span class="bx-cmd">open --seal</span><i class="bx-caret"></i></p>'
      + '<div class="bx-badge-wrap p2-rise" style="--d:.12s">' + api.iconSlot(p, 'px-badge bx-badge') + '</div>'
      + '<p class="bx-status p2-rise" style="--d:.2s"><span class="br">[</span><span class="dot"></span>' + esc(p.status || 'Available now') + '<span class="br">]</span></p>'
      + '<h1 class="bx-title p2-rise" style="--d:.28s;' + ns + '"><span class="gradx shine">' + name + '</span><i class="bx-blk" aria-hidden="true"></i></h1>'
      + '<p class="bx-lede p2-rise" style="--d:.4s">' + esc(p.tagline || '') + '</p>'
      + '<div class="bx-cta p2-rise" style="--d:.52s">' + api.dlControls(p) + '<div class="bx-cta-2">' + home + '</div></div>'
      + '</div>'
      + '<div class="bx-term p2-rise" style="--d:.45s"><div class="bx-bar"><i></i><i></i><i></i><b>bl-encrypt — live</b></div>'
      + '<div class="bx-term-body"><p class="bx-c">// type a message. watch it turn to noise.</p><div class="bx-demo"></div></div></div>'
      + '</div><div class="bx-cue" aria-hidden="true">scroll<i></i></div></section>'

      /* 2. multi-layer cascade: plates stack and peel */
      + '<section class="bx-cascade"><div class="bx-cas-sticky"><div class="bx-cas-in">'
      + '<div class="bx-cas-copy"><p class="bx-eyebrow"><span>01</span> multi-layer cascade</p>'
      + '<h2 class="bx-h" style="' + ns + '">One message.<br><span class="gradx">Layer on layer.</span></h2>'
      + '<ol class="bx-steps"><li>plaintext goes in</li><li>layer 1 wraps it</li><li>layer 2 wraps that</li><li>…and the next layer</li><li>ciphertext comes out</li></ol>'
      + '<p class="bx-sub">The cascade encrypts your message, then encrypts the result again. Every layer starts where the last one stopped.</p></div>'
      + '<div class="bx-cas-stage"><div class="bx-stack">' + plates + '</div><div class="bx-cas-read"><span class="k">out&gt;</span> <span class="v">' + esc(MSG) + '</span></div></div>'
      + '</div></div></section>'

      /* 3. multiple models: tabbed console */
      + '<section class="bx-models bx-sec"><div class="bx-head"><p class="bx-eyebrow"><span>02</span> multiple models</p>'
      + '<h2 class="bx-h bx-rv" style="' + ns + '">Same message. <span class="gradx">Your choice of model.</span></h2>'
      + '<p class="bx-sub">BL Encrypt gives you more than one encryption model. Switch between them and the same words come out completely different.</p></div>'
      + '<div class="bx-console"><div class="bx-tabs" role="tablist">' + MODELS.map(function (m, i) { return '<button role="tab" aria-selected="' + (i === 0) + '" class="' + (i === 0 ? 'on' : '') + '" data-m="' + i + '">' + m.id + '</button>'; }).join('') + '<span class="bx-tab-ink"></span></div>'
      + '<div class="bx-mbody"><div class="bx-io"><span class="k">in</span><span class="v">' + esc(MSG) + '</span></div>'
      + '<div class="bx-io out"><span class="k">out</span><span class="v bx-mout"></span></div>'
      + '<p class="bx-c bx-mnote">// illustrative output · <span class="bx-mname">model_a</span> selected</p></div></div></section>'

      /* 4. optional password: toggle */
      + '<section class="bx-pass bx-sec"><div class="bx-split"><div class="bx-split-copy"><p class="bx-eyebrow"><span>03</span> optional password</p>'
      + '<h2 class="bx-h bx-rv" style="' + ns + '">Add a lock. <span class="gradx">Or don’t.</span></h2>'
      + '<p class="bx-sub">Password encryption is optional. Turn it on when a message deserves a second lock, leave it off when it doesn’t.</p>'
      + '<div class="bx-togrow"><button class="bx-switch" role="switch" aria-checked="false" aria-label="Password encryption"><i></i></button><span>password: <b class="bx-pstate">off</b></span></div></div>'
      + '<div class="bx-pcard" data-on="0"><div class="bx-bar"><i></i><i></i><i></i><b>seal message</b></div>'
      + '<div class="bx-pc-body"><div class="bx-field"><span class="k">message</span><span class="v">' + esc(MSG) + '</span></div>'
      + '<div class="bx-field bx-pw"><span class="k">password</span><span class="v"><span class="dots"></span><i class="bx-caret"></i></span></div>'
      + '<div class="bx-field out"><span class="k">result</span><span class="v bx-pout"></span></div>'
      + '<div class="bx-locks"><span class="bx-lock l1">' + ic('lock') + '<em>encryption</em></span><span class="bx-plus">+</span><span class="bx-lock l2">' + ic('key') + '<em>password</em></span></div></div></div>'
      + '</div></section>'

      /* 5. untraceable by AI: the scanner that finds nothing */
      + '<section class="bx-scan bx-sec"><div class="bx-head center"><p class="bx-eyebrow"><span>04</span> untraceable by AI</p>'
      + '<h2 class="bx-h bx-rv" style="' + ns + '">Nothing here <span class="gradx">to recognise.</span></h2>'
      + '<p class="bx-sub">AI finds meaning by finding patterns. BL Encrypt’s ciphertext is built to leave none, so there is nothing to trace back.</p></div>'
      + '<div class="bx-scanbox"><div class="bx-grid">' + scanLines + '</div><div class="bx-beam" aria-hidden="true"></div><div class="bx-lens" aria-hidden="true"></div>'
      + '<div class="bx-hud"><div class="r"><span>ai.scan</span><b class="bx-hs">scanning…</b></div><div class="bx-meter"><i></i></div><div class="r"><span>pattern</span><b class="bx-hp">searching</b></div></div>'
      + '<div class="bx-corner tl"></div><div class="bx-corner tr"></div><div class="bx-corner bl"></div><div class="bx-corner br"></div></div></section>'

      /* 6. downloadable encryption: file card */
      + '<section class="bx-dl bx-sec"><div class="bx-split flip"><div class="bx-split-copy"><p class="bx-eyebrow"><span>05</span> downloadable encryption</p>'
      + '<h2 class="bx-h bx-rv" style="' + ns + '">Take it <span class="gradx">with you.</span></h2>'
      + '<p class="bx-sub">Download what you encrypt as a file. Keep it, send it, store it anywhere: it stays sealed.</p></div>'
      + '<div class="bx-filewrap"><div class="bx-file"><div class="bx-file-top"><div class="bx-file-ic">' + ic('file') + '<span>' + ic('lock') + '</span></div>'
      + '<div class="bx-file-meta"><b>encrypted-message</b><span>ciphertext · ready</span></div></div>'
      + '<pre class="bx-file-pre">' + esc(scr(MSG + ' ' + MSG + ' ' + MSG.slice(0, 20), 3, 1)).replace(/(.{20})/g, '$1\n').trim() + '</pre>'
      + '<button class="bx-dlbtn" type="button"><span class="bx-dl-l">' + ic('dl') + '<span>download</span></span><i class="bx-dl-p"></i></button></div>'
      + '<p class="bx-c">// demo only · the real download happens in ' + name + '</p></div>'
      + '</div></section>'

      /* 7. incognito: the page goes dark */
      + '<section class="bx-incog"><div class="bx-incog-in"><p class="bx-eyebrow"><span>06</span> incognito mode</p>'
      + '<div class="bx-eye"><span class="on">' + ic('eye') + '</span><span class="off">' + ic('eyeoff') + '</span></div>'
      + '<h2 class="bx-h" style="' + ns + '">Go <span class="gradx">incognito.</span></h2>'
      + '<p class="bx-sub">Switch to incognito mode when you would rather work out of sight. Try the switch: the rest of this page fades out to show the idea.</p>'
      + '<button class="bx-big-switch" role="switch" aria-checked="false" aria-label="Incognito mode"><span class="t">incognito</span><i></i><span class="s">off</span></button></div></section>'

      /* 8. encryption history: the log */
      + '<section class="bx-hist bx-sec"><div class="bx-head"><p class="bx-eyebrow"><span>07</span> encryption history</p>'
      + '<h2 class="bx-h bx-rv" style="' + ns + '">Everything you sealed, <span class="gradx">on record.</span></h2>'
      + '<p class="bx-sub">Encryption history keeps a running log, so you can look back at what you encrypted and when. Hover or tap a row to peek at what went in.</p></div>'
      + '<div class="bx-log"><div class="bx-bar"><i></i><i></i><i></i><b>history.log</b><button class="bx-clear" type="button">clear</button></div>'
      + '<div class="bx-log-head"><span>when</span><span>action</span><span>message</span><span>model</span><span>lock</span></div>'
      + '<ol class="bx-rows">' + histRows + '</ol><p class="bx-c bx-log-empty">// history cleared · refilling the demo…</p></div></section>'

      /* 9. features, as a man page */
      + '<section class="bx-man bx-sec"><div class="bx-head center"><p class="bx-eyebrow"><span>08</span> every feature</p>'
      + '<h2 class="bx-h bx-rv" style="' + ns + '">Read the <span class="gradx">manual.</span></h2></div>'
      + '<div class="bx-man-win"><div class="bx-bar"><i></i><i></i><i></i><b>man bl-encrypt</b></div><div class="bx-man-body">'
      + '<div class="bx-man-top"><span>BL-ENCRYPT(1)</span><span class="mid">BlackLemon</span><span>BL-ENCRYPT(1)</span></div>'
      + '<h4>NAME</h4><p class="bx-man-p"><b>' + name + '</b> · ' + esc(p.tagline || '') + '</p>'
      + manGroups + '</div></div></section>'

      /* 10. CTA: the vault door */
      + '<section class="bx-vault"><div class="bx-door" aria-hidden="true">'
      + doorSVG() + '<div class="bx-door-core">' + api.iconSlot(p, 'pcta-badge bx-cbadge') + '</div></div>'
      + '<h2 class="bx-h bx-vh" style="' + ns + '">Lock it <span class="gradx">down.</span></h2>'
      + '<div class="bx-vrow">' + api.dlPill(p) + home + '</div>'
      + '<p class="bx-plat">On the web · Open it in your browser</p></section>'

      + '<div class="bx-veil" aria-hidden="true"></div><button class="bx-chip" type="button">' + ic('eyeoff') + '<span>incognito on · turn off</span></button>';

    var $ = function (s) { return body.querySelector(s); }, $$ = function (s) { return [].slice.call(body.querySelectorAll(s)); };
    var timers = [];
    function later(fn, ms) { var id = setTimeout(fn, ms); timers.push(id); return id; }
    function every(fn, ms) { var id = setInterval(fn, ms); timers.push(id); return id; }
    ctx.cleanup(function () { timers.forEach(function (id) { clearTimeout(id); clearInterval(id); }); root.classList.remove('bx-ghost'); });
    function vis(el, fn, th) {            // repeated visibility callback, disconnected on leave
      var io = new IntersectionObserver(function (es) { es.forEach(function (e) { fn(e.isIntersecting); }); }, { threshold: th || 0 });
      io.observe(el); ctx.cleanup(function () { io.disconnect(); });
    }

    /* ---- hero: cipher demo + ciphertext rain ---- */
    ctx.demo('cipher', $('.bx-demo'));
    (function rain() {
      var c = $('.bx-rain'), hero = $('.bx-hero'); if (!c) return;
      var g = c.getContext('2d'), W = 0, H = 0, cols = [], step = 18, on = true, last = 0;
      function draw(t) {
        g.clearRect(0, 0, W, H); g.font = '13px ' + FONT; g.textAlign = 'center';
        for (var i = 0; i < cols.length; i++) {
          var cc = cols[i]; if (!R) { cc.y += cc.v * 2.2; if (cc.y - cc.len * step > H) cc.y = -Math.random() * 200; }
          for (var k = 0; k < cc.len; k++) {
            var y = cc.y - k * step; if (y < -20 || y > H + 20) continue;
            g.globalAlpha = (k === 0 ? .5 : .18 * (1 - k / cc.len));
            g.fillStyle = k === 0 ? '#ffffff' : '#8d97aa';
            g.fillText(GLY[Math.floor(hash(i * 31 + k, Math.floor(t / 400) + Math.floor(cc.y / step)) * GLY.length)], i * step + step / 2, y);
          }
        }
        g.globalAlpha = 1;
      }
      function size() {
        var r = hero.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2); W = r.width; H = r.height; c.width = W * d; c.height = H * d; g.setTransform(d, 0, 0, d, 0, 0);
        cols = []; var n = Math.ceil(W / step); for (var i = 0; i < n; i++) cols.push({ y: Math.random() * H, v: .25 + Math.random() * .6, len: 6 + Math.floor(Math.random() * 14) }); draw(0);
      }
      size(); ctx.on(window, 'resize', size);
      vis(hero, function (v) { on = v; });
      if (!R) ctx.raf(function (t) { if (!on || t - last < 33) return; last = t; draw(t); });
    })();

    /* ---- cascade ---- */
    var cas = $('.bx-cascade'), platesEl = $$('.bx-plate'), steps = $$('.bx-steps li'), readV = $('.bx-cas-read .v'), lastCasText = '';
    function setCas(pr) {
      var s = pr * 5.2, gk = innerWidth < 620 ? .62 : 1, gap = (14 + 64 * ease(s / 1.3) - 44 * ease((s - 4.2) / .8)) * gk;
      var top = Math.min(3, Math.floor(s));
      platesEl.forEach(function (pl, i) {
        var appear = i === 0 ? 1 : ease(s - i + .6), lift = (1 - appear) * 160;
        pl.style.transform = 'translate(-50%,-50%) translateZ(' + (i * gap + lift).toFixed(1) + 'px)';
        pl.style.opacity = (.08 + .92 * appear).toFixed(3);
        pl.classList.toggle('act', i === top);
        if (i > 0) { var tx = layered(i, cl(s - i + .2)), te = pl.querySelector('.bx-plate-t'); if (te.textContent !== tx) te.textContent = tx; }
      });
      var stepI = Math.min(4, Math.floor(s));
      steps.forEach(function (li, i) { li.classList.toggle('on', i === stepI); li.classList.toggle('done', i < stepI); });
      cas.classList.toggle('sealed', s >= 4.2);
      var out = s < 1 ? MSG : layered(Math.min(3, Math.floor(s)), s >= 4 ? 1 : cl(s - Math.floor(s) + .2));
      if (out !== lastCasText) { readV.textContent = out; lastCasText = out; }
    }
    if (R) { cas.classList.add('static'); setCas(.84); } else setCas(0);

    /* ---- models ---- */
    var mout = $('.bx-mout'), mname = $('.bx-mname'), tabs = $$('.bx-tabs button'), ink = $('.bx-tab-ink'), curM = -1, mAnim = 0, userPicked = false;
    function inkTo(b) { ink.style.width = b.offsetWidth + 'px'; ink.style.transform = 'translateX(' + b.offsetLeft + 'px)'; }
    function pickModel(i) {
      if (i === curM) return; curM = i;
      tabs.forEach(function (b, k) { b.classList.toggle('on', k === i); b.setAttribute('aria-selected', k === i); });
      inkTo(tabs[i]); mname.textContent = MODELS[i].id;
      var fin = MODELS[i].out(), t0 = performance.now(), id = ++mAnim;
      if (R) { mout.textContent = fin; return; }
      (function tick(now) {
        if (id !== mAnim || !mout.isConnected) return;
        var k = cl((now - t0) / 700), o = '';
        for (var j = 0; j < fin.length; j++) o += (fin[j] === ' ' || j / fin.length < k) ? fin[j] : GLY[Math.floor(Math.random() * GLY.length)];
        mout.textContent = o; if (k < 1) requestAnimationFrame(tick);
      })(t0);
    }
    tabs.forEach(function (b, i) { b.addEventListener('click', function () { userPicked = true; pickModel(i); }); });
    pickModel(0);
    ctx.on(window, 'resize', function () { if (curM >= 0) inkTo(tabs[curM]); });
    var mVis = false; vis($('.bx-console'), function (v) { mVis = v; }, .4);
    if (!R) every(function () { if (mVis && !userPicked) pickModel((curM + 1) % MODELS.length); }, 2600);

    /* ---- password ---- */
    var pcard = $('.bx-pcard'), sw = $('.bx-switch'), pstate = $('.bx-pstate'), dots = $('.bx-pw .dots'), pout = $('.bx-pout'), dotT = 0;
    function setPass(on) {
      pcard.setAttribute('data-on', on ? '1' : '0'); sw.setAttribute('aria-checked', on); pstate.textContent = on ? 'on' : 'off';
      pout.textContent = on ? scr(MSG, 77, 1) : scr(MSG, 23, 1);
      clearInterval(dotT); dots.textContent = '';
      if (on) { var n = 0; if (R) dots.textContent = '••••••••••'; else dotT = every(function () { n++; dots.textContent = new Array(n + 1).join('•'); if (n >= 10) clearInterval(dotT); }, 90); }
    }
    sw.addEventListener('click', function () { setPass(sw.getAttribute('aria-checked') !== 'true'); });
    setPass(false);
    var pTouched = false; sw.addEventListener('click', function () { pTouched = true; });
    ctx.inView(pcard, function () { later(function () { if (!pTouched) setPass(true); }, 1100); }, .5);

    /* ---- scanner ---- */
    var box = $('.bx-scanbox'), sls = $$('.bx-sl'), hs = $('.bx-hs'), hp = $('.bx-hp'), meter = $('.bx-meter i'), lens = $('.bx-lens'), scanOn = false, phase = 0;
    vis(box, function (v) { scanOn = v; box.classList.toggle('run', v && !R); });
    var PH = [['scanning…', 'searching'], ['matching…', 'searching'], ['matching…', 'inconclusive'], ['no pattern found', 'none']];
    function setPhase(i) { hs.textContent = PH[i][0]; hp.textContent = PH[i][1]; box.classList.toggle('fail', i === 3); }
    if (R) setPhase(3);
    else {
      every(function () {
        if (!scanOn) return;
        var n = Math.floor(Math.random() * 3) + 2;
        for (var k = 0; k < n; k++) { var l = sls[Math.floor(Math.random() * sls.length)], t = l.textContent.split(''), pos = Math.floor(Math.random() * t.length); for (var q = 0; q < 6; q++) t[(pos + q) % t.length] = GLY[Math.floor(Math.random() * GLY.length)]; l.textContent = t.join(''); }
        meter.style.width = (5 + Math.random() * (phase === 3 ? 3 : 14)).toFixed(1) + '%';
      }, 110);
      every(function () { if (!scanOn) return; phase = (phase + 1) % 4; setPhase(phase); }, 1500);
      setPhase(0);
    }
    if (kit.fine && !R) {
      box.addEventListener('pointermove', function (e) { var r = box.getBoundingClientRect(); lens.style.transform = 'translate(' + (e.clientX - r.left - 70) + 'px,' + (e.clientY - r.top - 70) + 'px)'; box.classList.add('lensed'); });
      box.addEventListener('pointerleave', function () { box.classList.remove('lensed'); });
    }

    /* ---- download ---- */
    var dlb = $('.bx-dlbtn'), dlLab = $('.bx-dl-l span'), busy = false;
    dlb.addEventListener('click', function () {
      if (busy) return; busy = true; dlb.classList.add('go'); dlLab.textContent = 'preparing…';
      later(function () { dlb.classList.add('done'); dlb.classList.remove('go'); dlLab.textContent = 'saved'; }, R ? 50 : 1300);
      later(function () { dlb.classList.remove('done'); dlLab.textContent = 'download'; busy = false; }, R ? 1600 : 3200);
    });

    /* ---- incognito ---- */
    var big = $('.bx-big-switch'), chip = $('.bx-chip'), incogSec = $('.bx-incog');
    function setGhost(on) {
      root.classList.toggle('bx-ghost', on); big.setAttribute('aria-checked', on); big.querySelector('.s').textContent = on ? 'on' : 'off';
      incogSec.classList.toggle('on', on);
    }
    big.addEventListener('click', function () { setGhost(big.getAttribute('aria-checked') !== 'true'); });
    chip.addEventListener('click', function () { setGhost(false); });
    vis(incogSec, function (v) { if (!v && root.classList.contains('bx-ghost')) setGhost(false); });

    /* ---- history ---- */
    var log = $('.bx-log'), clr = $('.bx-clear');
    $$('.bx-row').forEach(function (r) { r.addEventListener('click', function () { r.classList.toggle('peek'); }); });
    ctx.inView(log, function () { log.classList.add('in'); }, .25);
    clr.addEventListener('click', function () {
      if (log.classList.contains('cleared')) return;
      log.classList.add('cleared'); log.classList.remove('in');
      later(function () { log.classList.remove('cleared'); void log.offsetWidth; log.classList.add('in'); }, R ? 600 : 1800);
    });

    /* ---- scroll-driven motion ---- */
    ctx.gsap(function () {
      var ST = window.ScrollTrigger;
      if (R) return;
      ST.create({ trigger: cas, start: 'top top', end: 'bottom bottom', onUpdate: function (s) { setCas(s.progress); } });
      $$('.bx-rv').forEach(function (h) {
        gsap.from(kit.splitReveal(h), { yPercent: 115, duration: 1, stagger: .06, ease: 'power4.out', scrollTrigger: { trigger: h, start: 'top 88%' } });
      });
      $$('.bx-eyebrow').forEach(function (el) { ST.create({ trigger: el, start: 'top 92%', once: true, onEnter: function () { var t = el.querySelector('span'); if (t) kit.scramble(t); } }); });
      $$('.bx-sec .bx-sub, .bx-console, .bx-pcard, .bx-scanbox, .bx-filewrap, .bx-log, .bx-man-win').forEach(function (el) {
        gsap.from(el, { opacity: 0, y: 44, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 90%' } });
      });
      gsap.from($$('.bx-man-i'), { opacity: 0, x: -24, stagger: .06, duration: .7, ease: 'power2.out', scrollTrigger: { trigger: $('.bx-man-body'), start: 'top 75%' } });
      // vault door: rings counter-rotate as you scroll in, then the core lights up
      var vault = $('.bx-vault');
      var door = [['.r1', -200], ['.r2', 160], ['.r3', -120], ['.bolts', 90]].map(function (d) { return [$('.bx-door ' + d[0]), d[1]]; });
      var core = $('.bx-door-core'), dv = 0, dt = 0;
      function spinDoor(k) { door.forEach(function (d) { d[0].setAttribute('transform', 'rotate(' + (d[1] * (1 - k)).toFixed(2) + ' 200 200)'); }); var c = cl((k - .5) / .5); core.style.opacity = c.toFixed(3); core.style.transform = 'scale(' + (.4 + .6 * c).toFixed(3) + ')'; }
      spinDoor(0);
      ST.create({ trigger: vault, start: 'top 95%', end: 'center 55%', onUpdate: function (s) { dt = s.progress; } });
      ctx.raf(function () { if (Math.abs(dt - dv) < .0005) return; dv += (dt - dv) * .12; spinDoor(dv); });
      gsap.from($$('.bx-vh, .bx-vrow, .bx-plat'), { opacity: 0, y: 34, stagger: .1, duration: .9, ease: 'power3.out', scrollTrigger: { trigger: $('.bx-vh'), start: 'top 92%' } });
    }, body);
  }

  function doorSVG() {
    var ticks = '', nums = '', bolts = '', i;
    for (i = 0; i < 72; i++) { var long = i % 6 === 0; ticks += '<line x1="200" y1="' + (long ? 20 : 27) + '" x2="200" y2="38" transform="rotate(' + (i * 5) + ' 200 200)"' + (long ? ' class="lg"' : '') + '/>'; }
    for (i = 0; i < 12; i++) { nums += '<text x="200" y="70" transform="rotate(' + (i * 30) + ' 200 200)">' + GLY[(i * 7) % 36] + '</text>'; }
    for (i = 0; i < 8; i++) { bolts += '<rect x="193" y="92" width="14" height="24" rx="4" transform="rotate(' + (i * 45) + ' 200 200)"/>'; }
    return '<svg class="bx-door-svg" viewBox="0 0 400 400">'
      + '<circle cx="200" cy="200" r="197" class="rim"/>'
      + '<g class="r1">' + ticks + '</g>'
      + '<g class="r2"><circle cx="200" cy="200" r="150" class="ring"/>' + nums + '</g>'
      + '<g class="r3"><circle cx="200" cy="200" r="124" class="ring dash"/></g>'
      + '<g class="bolts">' + bolts + '</g>'
      + '<circle cx="200" cy="200" r="84" class="core"/></svg>';
  }

  window.BLApps['bl-encrypt'] = { intro: intro, render: render };
})();
