/* nexus: bespoke product page. Registered as window.BLApps['nexus']. See assets/apps/README.md.
   Concept: "your desktop OS". The opening animation is a retro pixel boot: pixels assemble on black into a
   desktop of widgets with a pixel clock and progress bar, then fly together into NEXUS in pixel type.
   The page is a desktop: a dock of feature apps, windows that open as you scroll, a working calculator,
   a focus timer ring, desktop widgets, a dense bento wall and an XP bar that fills as you scroll. */
(function () {
  'use strict';
  window.BLApps = window.BLApps || {};

  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function sm(a, b, x) { var t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); }
  function famOf(api, p) { return String(api.nstyle(p)).split(';')[0].replace(/^font-family:/, ''); }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function hhmm() { var d = new Date(); return pad2(d.getHours()) + ':' + pad2(d.getMinutes()); }

  /* ---------- 8x8 pixel icons, one per feature ---------- */
  var PX = {
    timetable: ['.#....#.', '########', '#......#', '##.#.#.#', '#......#', '##.#.#.#', '#......#', '########'],
    tasks: ['.......#', '......##', '#....##.', '##..##..', '.####...', '..##....', '........', '........'],
    timers: ['..####..', '...##...', '.######.', '#..#...#', '#..##..#', '#......#', '#......#', '.######.'],
    reminders: ['...##...', '..####..', '.######.', '.######.', '.######.', '########', '........', '...##...'],
    countdowns: ['########', '.#....#.', '..#..#..', '...##...', '...##...', '..#..#..', '.#.##.#.', '########'],
    goals: ['.#......', '.#####..', '.######.', '.#####..', '.#......', '.#......', '.#......', '###.....'],
    focus: ['..####..', '.#....#.', '#..##..#', '#.#..#.#', '#.#..#.#', '#..##..#', '.#....#.', '..####..'],
    notes: ['.######.', '.#....#.', '.#.##.#.', '.#....#.', '.#.##.#.', '.#....#.', '.#.#..#.', '.######.'],
    writing: ['......##', '.....###', '....###.', '...###..', '..###...', '.###....', '##......', '#.......'],
    journal: ['.######.', '##....#.', '##.##.#.', '##....#.', '##.##.#.', '##....#.', '.######.', '........'],
    braindump: ['.######.', '#......#', '#.#..#.#', '#......#', '.######.', '..#.....', '.#......', '#.......'],
    ai: ['...#....', '...#....', '..###...', '#######.', '..###...', '...#....', '...#....', '........'],
    flashcards: ['..######', '..#....#', '######.#', '#....#.#', '#....###', '#....#..', '######..', '........'],
    calculator: ['.######.', '.#....#.', '.######.', '.##..##.', '.######.', '.##..##.', '.######.', '........'],
    games: ['...##...', '..####..', '.######.', '##.##.##', '########', '..#..#..', '.#.##.#.', '#.#..#.#'],
    xp: ['...##...', '...##...', '########', '.######.', '..####..', '.##..##.', '##....##', '........'],
    widgets: ['###..###', '###..###', '###..###', '........', '........', '###..###', '###..###', '###..###']
  };
  function pix(name, cls) {
    var b = PX[name] || PX.widgets, r = '';
    for (var y = 0; y < 8; y++) { var row = b[y], x = 0; while (x < 8) { if (row[x] === '#') { var x0 = x; while (x < 8 && row[x] === '#') x++; r += '<rect x="' + x0 + '" y="' + y + '" width="' + (x - x0) + '" height="1"/>'; } else x++; } }
    return '<svg class="nx-px ' + (cls || '') + '" viewBox="0 0 8 8" shape-rendering="crispEdges" aria-hidden="true">' + r + '</svg>';
  }

  /* ---------- the owner's features, expanded (only what was listed) ---------- */
  var F = {
    timetable: ['Timetable', 'Lay out your week and see what is on next at a glance.'],
    tasks: ['Tasks', 'Keep a list of what needs doing and tick things off as you go.'],
    reminders: ['Reminders', 'Set reminders so the things that matter do not slip past you.'],
    countdowns: ['Countdowns', 'Count down the days to an exam, a deadline or something you are looking forward to.'],
    goals: ['Goals', 'Write down what you are aiming for and keep it in view every day.'],
    timers: ['Timers', 'Start a timer for anything, from a study block to a short break.'],
    focus: ['Focus', 'Settle into a focused session and give one thing your full attention.'],
    notes: ['Notes', 'Jot things down and keep your notes right next to the rest of your day.'],
    writing: ['Writing tools', 'Tools to help when you sit down to write, built into the same app.'],
    journal: ['Journal', 'A place to look back on the day and write about how it went.'],
    braindump: ['Brain dump', 'Empty everything on your mind onto the page fast, then sort it out later.'],
    ai: ['AI', 'An AI helper built in, there when you want a hand.'],
    flashcards: ['Flashcards', 'Make flashcards and test yourself without leaving Nexus.'],
    calculator: ['Calculator', 'A calculator a click away whenever you need one.'],
    games: ['Games', 'Games for when you have earned a break.'],
    xp: ['XP', 'Earn XP as you go, so getting things done feels like levelling up.'],
    widgets: ['Desktop widgets', 'Put widgets on your desktop so your day stays in view without opening the app.']
  };
  var GROUPS = [
    ['Plan the day', ['timetable', 'tasks', 'reminders', 'countdowns', 'goals']],
    ['Time and focus', ['timers', 'focus']],
    ['Think and write', ['notes', 'writing', 'journal', 'braindump', 'ai']],
    ['Study and play', ['flashcards', 'calculator', 'games', 'xp']],
    ['On your desktop', ['widgets']]
  ];
  var DOCK = ['timetable', 'tasks', 'reminders', 'countdowns', 'goals', 'timers', 'focus', 'notes', 'writing', 'journal', 'braindump', 'ai', 'flashcards', 'calculator', 'games', 'xp', 'widgets'];

  /* ---------- bitmap fonts for the boot canvas ---------- */
  var BIG = {
    N: ['#...#', '##..#', '#.#.#', '#..##', '#...#', '#...#', '#...#'],
    E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
    X: ['#...#', '#...#', '.#.#.', '..#..', '.#.#.', '#...#', '#...#'],
    U: ['#...#', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
    S: ['.####', '#....', '#....', '.###.', '....#', '....#', '####.']
  };
  var DIG = { '0': ['###', '#.#', '#.#', '#.#', '###'], '1': ['.#.', '##.', '.#.', '.#.', '###'], '2': ['###', '..#', '###', '#..', '###'], '3': ['###', '..#', '###', '..#', '###'],
    '4': ['#.#', '#.#', '###', '..#', '..#'], '5': ['###', '#..', '###', '..#', '###'], '6': ['###', '#..', '###', '#.#', '###'], '7': ['###', '..#', '..#', '..#', '..#'],
    '8': ['###', '#.#', '###', '#.#', '###'], '9': ['###', '#.#', '###', '..#', '###'], ':': ['.', '#', '.', '#', '.'] };

  /* =====================================================================
     Opening animation: pixel boot
     ===================================================================== */
  function intro(host, onReveal, kit, p, api) {
    var st = api.stopsFor(p).map(kit.lift), FONT = famOf(api, p);
    return kit.scrollIntro(host, { vh: 680, flash: st[2], hint: 'Scroll to boot', build: function (stage) {
      stage.classList.add('app-nexus', 'nxx-stage');
      stage.setAttribute('style', kit.stageVars(api.stopsFor(p)) + ';--tf:' + FONT);
      var LOG = ['POWER ON', 'CHECKING MEMORY', 'LOADING TIMETABLE', 'LOADING TASKS', 'WAKING WIDGETS', 'STARTING DESKTOP'];
      var segs = ''; for (var i = 0; i < 20; i++) segs += '<i></i>';
      stage.innerHTML = '<canvas class="nxx-cv"></canvas><div class="nxx-scan"></div>'
        + '<div class="nxx-log">' + LOG.map(function (l) { return '<p><span>&gt; ' + l + '</span><b>OK</b></p>'; }).join('') + '</div>'
        + '<div class="nxx-load"><p><span class="nxx-lab">POWER ON</span><b class="nxx-pct">0%</b></p><div class="nxx-bar">' + segs + '</div></div>'
        + '<p class="nxx-tag">One calm dashboard for the day.</p>';
      var cv = stage.querySelector('canvas'), g = cv.getContext('2d');
      var logs = [].slice.call(stage.querySelectorAll('.nxx-log p')), logBox = stage.querySelector('.nxx-log');
      var load = stage.querySelector('.nxx-load'), lab = stage.querySelector('.nxx-lab'), pct = stage.querySelector('.nxx-pct'), bars = [].slice.call(stage.querySelectorAll('.nxx-bar i'));
      var tag = stage.querySelector('.nxx-tag');
      var COL = [st[1], st[0], st[2], '#ffffff', 'rgba(255,255,255,.32)'];
      var W, H, dpr, s, cols, rows, P = [], clockR = null, goalsR = null, letters = null, lastBars = -1;

      function rnd(seed) { var x = Math.sin(seed * 127.1) * 43758.5453; return x - Math.floor(x); }
      function layout() {
        W = innerWidth; H = innerHeight; dpr = Math.min(window.devicePixelRatio || 1, 2);
        cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
        s = Math.max(3, Math.min(9, Math.round(Math.min(W, H) / 95)));
        cols = Math.floor(W / s); rows = Math.floor(H / s);
        var portrait = W < H * .9, DW = portrait ? 56 : 100, DH = portrait ? 100 : 56;
        // keep the desktop clear of the boot log (top) and the loader (bottom)
        var topRes = Math.ceil((logBox.offsetTop + logBox.offsetHeight + 18) / s), botRes = Math.ceil((H - load.offsetTop + 18) / s), avail = Math.max(20, rows - topRes - botRes);
        var f = Math.max(.4, Math.min((cols - 6) / DW, avail / DH));
        var ox = Math.round((cols - DW * f) / 2), oy = topRes + Math.round((avail - DH * f) / 2);
        function R(x, y, w, h, k) { return { x: ox + Math.round(x * f), y: oy + Math.round(y * f), w: Math.max(5, Math.round(w * f)), h: Math.max(5, Math.round(h * f)), k: k }; }
        var WG = portrait
          ? [R(0, 0, 56, 16, 'clock'), R(0, 19, 56, 30, 'tt'), R(0, 52, 34, 22, 'tasks'), R(37, 52, 19, 22, 'ring'), R(0, 77, 56, 12, 'goals'), R(8, 92, 40, 8, 'dock')]
          : [R(0, 0, 46, 38, 'tt'), R(49, 0, 28, 15, 'clock'), R(80, 0, 20, 22, 'ring'), R(49, 18, 28, 20, 'tasks'), R(80, 25, 20, 13, 'goals'), R(22, 44, 56, 10, 'dock')];
        var A = [];
        function put(x, y, c) { A.push([x, y, c]); }
        WG.forEach(function (w, wi) {
          var x, y;
          for (x = w.x; x < w.x + w.w; x++) { put(x, w.y, 0); put(x, w.y + w.h - 1, 0); }
          for (y = w.y + 1; y < w.y + w.h - 1; y++) { put(w.x, y, 0); put(w.x + w.w - 1, y, 0); }
          if (w.k !== 'dock' && w.h > 8) for (x = w.x + 1; x < w.x + w.w - 1; x++) { put(x, w.y + 1, 1); if (w.h > 14) put(x, w.y + 2, 1); }
          var ix = w.x + 2, iy = w.y + (w.h > 14 ? 5 : 4), iw = w.w - 4, ih = w.y + w.h - 2 - iy;
          if (w.k === 'tt') {
            var colsN = 5, cwid = Math.max(2, Math.floor((iw - (colsN - 1)) / colsN));
            for (var c = 0; c < colsN; c++) {
              var yy = iy, bi = 0;
              while (yy < iy + ih - 1) {
                var bh = 2 + Math.floor(rnd(wi * 31 + c * 7 + bi) * Math.max(2, ih / 3)), on = rnd(c * 13 + bi * 3 + 1) > .28;
                for (var by = yy; by < Math.min(iy + ih, yy + bh); by++) for (var bx = 0; bx < cwid; bx++) if (on) put(ix + c * (cwid + 1) + bx, by, (c + bi) % 3 === 0 ? 3 : (c + bi) % 3 === 1 ? 2 : 0);
                yy += bh + 1; bi++;
              }
            }
          } else if (w.k === 'tasks') {
            for (var ty = iy; ty + 1 < iy + ih; ty += 4) {
              put(ix, ty, 2); put(ix + 1, ty, 2); put(ix, ty + 1, 2); put(ix + 1, ty + 1, 2);
              var len = Math.round((iw - 5) * (.45 + rnd(ty) * .5));
              for (var tx = 0; tx < len; tx++) put(ix + 4 + tx, ty + (ty % 2 ? 1 : 0), 4);
            }
          } else if (w.k === 'ring') {
            var cx = w.x + w.w / 2 - .5, cy = iy + ih / 2 - .5, rr = Math.max(2, Math.min(iw, ih) / 2 - 1);
            for (y = iy; y < iy + ih; y++) for (x = ix; x < ix + iw; x++) {
              var d = Math.hypot(x - cx, y - cy);
              if (Math.abs(d - rr) < .75) put(x, y, Math.atan2(y - cy, x - cx) < 1.2 ? 2 : 4);
              else if (d < Math.max(1, rr * .22)) put(x, y, 3);
            }
          } else if (w.k === 'goals') {
            goalsR = { x: ix, y: iy, w: iw, h: ih };
            for (var gy = iy; gy < iy + ih; gy += 3) for (var gx = 0; gx < iw; gx++) put(ix + gx, gy, 4);
          } else if (w.k === 'dock') {
            var n = Math.max(3, Math.floor((w.w - 3) / 5));
            for (var di = 0; di < n; di++) for (var dy = 0; dy < 3 && w.y + 3 + dy < w.y + w.h - 1; dy++) for (var dx = 0; dx < 3; dx++) put(w.x + 3 + di * 5 + dx, w.y + Math.max(2, Math.floor((w.h - 3) / 2)) + dy, di % 3 === 0 ? 2 : di % 3 === 1 ? 0 : 3);
          } else if (w.k === 'clock') clockR = { x: ix, y: iy, w: iw, h: ih };
        });
        // NEXUS letters
        var k = Math.max(2, Math.floor(Math.min(cols * .8 / 29, rows * .3 / 7)));
        var lw = 29 * k, lh = 7 * k, lx = Math.round((cols - lw) / 2), ly = Math.round(rows * .46 - lh / 2), B = [];
        'NEXUS'.split('').forEach(function (ch, li) {
          var bm = BIG[ch];
          for (var yy = 0; yy < 7; yy++) for (var xx = 0; xx < 5; xx++) if (bm[yy][xx] === '#') {
            for (var sy = 0; sy < k; sy++) for (var sx = 0; sx < k; sx++) {
              if (k >= 3 && (sx === k - 1 || sy === k - 1)) continue;   // chunky pixels with a hairline gap
              var px = lx + (li * 6 + xx) * k + sx, py = ly + yy * k + sy, t = (px - lx) / lw;
              B.push([px, py, yy === 0 && sy === 0 ? 3 : t < .34 ? 1 : t < .67 ? 0 : 2]);
            }
          }
        });
        letters = { x: lx, y: ly, w: lw, h: lh };
        A.sort(function (a, b) { return (a[0] + a[1] * .35) - (b[0] + b[1] * .35); });
        B.sort(function (a, b) { return (a[0] + a[1] * .35) - (b[0] + b[1] * .35); });
        var N = Math.max(A.length, B.length);
        P = [];
        for (var j = 0; j < N; j++) {
          var a = A[Math.floor(j * A.length / N)], b2 = B[Math.floor(j * B.length / N)];
          P.push({ sx: Math.random() * cols, sy: Math.random() * rows, ax: a[0], ay: a[1], ac: a[2], bx: b2[0], by: b2[1], bc: b2[2], d: Math.random(), d2: Math.random() });
        }
      }
      layout();

      function easeOut(t) { return 1 - Math.pow(1 - t, 3); }
      function easeIO(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
      function drawDigits(str, x0, y0, kk, col, colonA) {
        g.fillStyle = col; var cx = x0, base = g.globalAlpha;
        for (var i = 0; i < str.length; i++) {
          var bm = DIG[str[i]]; if (!bm) continue;
          g.globalAlpha = str[i] === ':' ? base * colonA : base;
          for (var y = 0; y < 5; y++) for (var x = 0; x < bm[0].length; x++) if (bm[y][x] === '#') g.fillRect((cx + x * kk) * s, (y0 + y * kk) * s, kk * s - 1, kk * s - 1);
          cx += (bm[0].length + 1) * kk;
        }
        g.globalAlpha = base;
      }
      function frame(pr, t) {
        g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
        var asm = clamp01((pr - .08) / .42), mor = clamp01((pr - .77) / .14), sz = s >= 4 ? s - 1 : s;
        // blinking boot cursor
        if (pr < .1) { if (Math.floor(t / 420) % 2 === 0) { g.fillStyle = COL[0]; g.fillRect(Math.floor(cols / 2) * s, Math.floor(rows / 2) * s, s * 2, s * 3); } }
        // glow behind the finished word
        var fin = sm(.86, .95, pr);
        if (fin > 0 && letters) {
          var gx = (letters.x + letters.w / 2) * s, gy = (letters.y + letters.h / 2) * s, gr = letters.w * s * .7;
          var grd = g.createRadialGradient(gx, gy, 0, gx, gy, gr); grd.addColorStop(0, COL[0]); grd.addColorStop(1, 'rgba(0,0,0,0)');
          g.globalAlpha = .35 * fin; g.fillStyle = grd; g.fillRect(gx - gr, gy - gr, gr * 2, gr * 2); g.globalAlpha = 1;
        }
        if (asm > 0) {
          for (var i = 0; i < P.length; i++) {
            var q = P[i], ta = easeOut(clamp01((asm - q.d * .5) / .5)), x, y, c, al;
            if (mor > 0) {
              var tb = easeIO(clamp01((mor - q.d2 * .35) / .65));
              x = q.ax + (q.bx - q.ax) * tb; y = q.ay + (q.by - q.ay) * tb; c = tb > .5 ? q.bc : q.ac; al = 1;
              if (tb > 0 && tb < 1) { x += Math.sin(q.d * 20 + tb * 6) * 2 * (1 - tb) * tb * 4; }
            } else {
              x = q.sx + (q.ax - q.sx) * ta; y = q.sy + (q.ay - q.sy) * ta; c = q.ac; al = .15 + .85 * ta;
            }
            g.globalAlpha = al; g.fillStyle = COL[c];
            g.fillRect(Math.round(x) * s, Math.round(y) * s, sz, sz);
          }
          g.globalAlpha = 1;
        }
        // live widgets once the desktop has assembled
        var live = sm(.42, .5, pr) * (1 - sm(.77, .8, pr));
        if (live > 0) {
          g.globalAlpha = live;
          if (clockR) {
            var kk = Math.max(1, Math.floor(Math.min(clockR.w / 18, (clockR.h - 1) / 5)));
            var wd = 18 * kk - kk, x0 = clockR.x + Math.round((clockR.w - wd) / 2), y0 = clockR.y + Math.round((clockR.h - 5 * kk) / 2);
            drawDigits(hhmm(), x0, y0, kk, '#ffffff', Math.floor(t / 600) % 2 ? .2 : 1);
          }
          if (goalsR) {
            var fill = sm(.5, .74, pr), lens = [.82, .56, .68];
            g.fillStyle = COL[2];
            for (var gi = 0, gy2 = goalsR.y; gy2 < goalsR.y + goalsR.h; gy2 += 3, gi++) {
              var L = Math.round(goalsR.w * lens[gi % 3] * fill);
              g.fillRect(goalsR.x * s, gy2 * s, Math.max(0, L * s - 1), sz);
            }
          }
          g.globalAlpha = 1;
        }
        // DOM: log, loader, tagline
        var shown = Math.min(LOG.length, Math.floor(clamp01(pr / .5) * LOG.length) + (pr > .005 ? 1 : 0));
        logs.forEach(function (l, li) { l.classList.toggle('on', li < shown); l.classList.toggle('ok', li < shown - 1 || (li === LOG.length - 1 && pr > .5)); });
        logBox.style.opacity = (1 - sm(.74, .8, pr)).toFixed(3);
        var lp = clamp01(pr / .76), nb = Math.round(lp * bars.length);
        if (nb !== lastBars) { lastBars = nb; bars.forEach(function (b, bi) { b.classList.toggle('on', bi < nb); }); }
        pct.textContent = Math.round(lp * 100) + '%';
        lab.textContent = pr < .08 ? 'POWER ON' : pr < .5 ? 'LOADING WIDGETS' : pr < .76 ? 'STARTING DESKTOP' : 'READY';
        load.style.opacity = (1 - sm(.78, .84, pr)).toFixed(3);
        var to = sm(.88, .93, pr); tag.style.opacity = to.toFixed(3); tag.style.transform = 'translateY(' + ((1 - to) * 12).toFixed(1) + 'px)';
        if (letters) tag.style.top = ((letters.y + letters.h) * s + Math.max(22, s * 4)) + 'px';
      }
      frame(0, performance.now());
      return { update: frame, resize: layout, destroy: function () { stage.innerHTML = ''; } };
    } }, onReveal);
  }

  /* =====================================================================
     Page
     ===================================================================== */
  function render(body, p, api, kit, ctx) {
    var esc = kit.esc, ns = api.nstyle(p), FONT = famOf(api, p), reduce = kit.reduce, name = kit.plainName(p);
    var st = api.stopsFor(p).map(kit.lift);
    body.style.setProperty('--tf', FONT);
    function win(title, icon, inner, cls) {
      return '<div class="nx-win ' + (cls || '') + '"><div class="nx-bar"><span class="nx-bar-ic">' + pix(icon) + '</span><b>' + esc(title) + '</b><span class="nx-bar-btns"><i></i><i></i><i></i></span></div><div class="nx-win-body">' + inner + '</div></div>';
    }
    function head(eb, h2, sub, center) {
      return '<div class="nx-head' + (center ? ' center' : '') + '"><p class="nx-eb">' + eb + '</p><h2 class="nx-h">' + h2 + '</h2>' + (sub ? '<p class="p2-sub">' + sub + '</p>' : '') + '</div>';
    }

    /* ---- hero: the desktop ---- */
    var shortcuts = ['timetable', 'notes', 'journal', 'games'];
    var hero = '<section class="nx-hero"><div class="nx-wall" aria-hidden="true"><div class="aurora"><i class="a1"></i><i class="a2"></i><i class="a3"></i><i class="a4"></i></div><div class="nx-grid"></div></div>'
      + '<div class="nx-icons" aria-label="Desktop shortcuts">' + shortcuts.map(function (k) { return '<button type="button" class="nx-sc" data-open="' + k + '">' + pix(k) + '<span>' + esc(F[k][0]) + '</span></button>'; }).join('') + '</div>'
      + '<div class="nx-clockw" aria-hidden="true"><span class="nx-clock-t">' + hhmm() + '</span><span class="nx-clock-d"></span></div>'
      + '<div class="nx-hero-in">' + api.iconSlot(p, 'px-badge nx-badge')
      + '<p class="p2-status p2-rise" style="--d:.1s"><span class="dot"></span>' + esc(p.status || 'Available Now') + '</p>'
      + '<h1 class="nx-title p2-rise" style="--d:.2s;' + ns + '"><span class="gradx shine">' + esc(name) + '</span></h1>'
      + '<p class="p2-lede">' + kit.animWords(p.tagline || '') + '</p>'
      + '<div class="p2-cta p2-rise" style="--d:.55s">' + api.dlControls(p) + '</div></div>'
      + '<nav class="nx-dock p2-rise" style="--d:.8s" aria-label="Nexus features">' + DOCK.map(function (k) { return '<button type="button" class="nx-dk" data-open="' + k + '" aria-label="' + esc(F[k][0]) + '">' + pix(k) + '<span class="nx-tip">' + esc(F[k][0]) + '</span></button>'; }).join('') + '</nav>'
      + '</section>';

    /* ---- plan the day: windows open one by one as you scroll ---- */
    var PLAN = ['timetable', 'tasks', 'reminders', 'countdowns', 'goals'];
    var days = ['MON', 'TUE', 'WED', 'THU', 'FRI'], subj = [['Maths', 'English', 'Free', 'Science'], ['History', 'Maths', 'Art', 'Free'], ['Science', 'Free', 'English', 'Maths'], ['English', 'Science', 'Maths', 'PE'], ['Art', 'History', 'Free', 'English']];
    var tt = '<div class="nx-tt">' + days.map(function (d, i) { return '<div class="nx-tt-col"><b>' + d + '</b>' + subj[i].map(function (s2, j) { return '<span class="' + (s2 === 'Free' ? 'free' : 's' + ((i + j) % 3)) + '" style="--i:' + (i * 4 + j) + '">' + s2 + '</span>'; }).join('') + '</div>'; }).join('') + '</div>';
    var tasks = '<ul class="nx-tasks">' + ['Finish maths homework', 'Read chapter 4', 'Email the club', 'Pack PE kit', 'Plan the essay'].map(function (t2) { return '<li><i></i><span>' + t2 + '</span></li>'; }).join('') + '</ul>';
    var rem = '<div class="nx-toasts">' + [['Library book due', 'Today'], ['Revise for the quiz', 'Tomorrow'], ['Call the dentist', 'Friday']].map(function (r) { return '<div class="nx-toast">' + pix('reminders') + '<div><b>' + r[0] + '</b><span>' + r[1] + '</span></div></div>'; }).join('') + '</div>';
    var cd = '<div class="nx-cd"><span class="nx-cd-k">Exams start in</span><span class="nx-cd-n"><b>12</b><em>days</em></span><span class="nx-cd-bar"><i></i></span></div>';
    var goals = '<div class="nx-goals">' + [['Read 10 books', 70], ['Learn 200 words', 45], ['Run every week', 85]].map(function (gg) { return '<div class="nx-goal"><span>' + gg[0] + '</span><i style="--w:' + gg[1] + '%"></i></div>'; }).join('') + '</div>';
    var planWins = [win('Timetable', 'timetable', tt, 'w0'), win('Tasks', 'tasks', tasks, 'w1'), win('Reminders', 'reminders', rem, 'w2'), win('Countdowns', 'countdowns', cd, 'w3'), win('Goals', 'goals', goals, 'w4')];
    var plan = '<section class="nx-plan" data-sec="plan"><div class="nx-plan-sticky"><div class="nx-plan-copy">'
      + '<p class="nx-eb">Plan the day</p><h2 class="nx-h">Your day, <span class="gradx">window by window.</span></h2>'
      + '<div class="nx-steps">' + PLAN.map(function (k, i) { return '<div class="nx-step' + (i === 0 ? ' on' : '') + '"><span class="nx-step-n">0' + (i + 1) + ' / 05</span><h3>' + pix(k) + esc(F[k][0]) + '</h3><p>' + esc(F[k][1]) + '</p></div>'; }).join('') + '</div>'
      + '<div class="nx-dots">' + PLAN.map(function (k, i) { return '<i class="' + (i === 0 ? 'on' : '') + '"></i>'; }).join('') + '</div></div>'
      + '<div class="nx-desk">' + planWins.join('') + '</div></div></section>';

    /* ---- focus + timers ---- */
    var R0 = 120, CIRC = 2 * Math.PI * R0;
    var focus = '<section class="nx-sec nx-focus" data-sec="focus"><div class="nx-focus-in">'
      + '<div class="nx-ringwrap"><svg class="nx-ring" viewBox="0 0 280 280" aria-hidden="true"><defs><linearGradient id="nxRingG" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="' + st[0] + '"/><stop offset=".5" stop-color="' + st[1] + '"/><stop offset="1" stop-color="' + st[2] + '"/></linearGradient></defs>'
      + '<circle cx="140" cy="140" r="' + R0 + '" class="nx-ring-bg"/><circle cx="140" cy="140" r="' + R0 + '" class="nx-ring-fg" stroke-dasharray="' + CIRC.toFixed(1) + '" stroke-dashoffset="0"/>'
      + '<g class="nx-ticks">' + (function () { var o = ''; for (var i = 0; i < 60; i++) { var a = i / 60 * Math.PI * 2; o += '<rect x="139" y="6" width="2" height="' + (i % 5 ? 5 : 10) + '" transform="rotate(' + (i * 6) + ' 140 140)"/>'; } return o; })() + '</g></svg>'
      + '<div class="nx-ring-c"><span class="nx-ring-k">Focus</span><b class="nx-time">25:00</b><span class="nx-ring-s">Ready</span></div></div>'
      + '<div class="nx-focus-copy">' + head('Focus + timers', 'Set it. Start it. <span class="gradx">Stay on it.</span>', 'Pick a length, press start and let the ring count down. Try it here.')
      + '<div class="nx-presets" role="group" aria-label="Timer length">' + [[25, 'Focus'], [5, 'Timer'], [1, 'Timer']].map(function (pr, i) { return '<button type="button" class="nx-pre' + (i === 0 ? ' on' : '') + '" data-min="' + pr[0] + '" data-k="' + pr[1] + '">' + pr[0] + ' MIN</button>'; }).join('') + '</div>'
      + '<div class="nx-tbtns"><button type="button" class="nx-btn nx-go">Start</button><button type="button" class="nx-btn ghost nx-reset">Reset</button></div>'
      + '<div class="nx-minis">' + ['focus', 'timers'].map(function (k) { return '<div class="nx-mini">' + pix(k) + '<div><b>' + F[k][0] + '</b><span>' + F[k][1] + '</span></div></div>'; }).join('') + '</div></div></div></section>';

    /* ---- think + write: one window, five tabs ---- */
    var TABS = ['notes', 'journal', 'braindump', 'writing', 'ai'];
    var write = '<section class="nx-sec nx-write" data-sec="write">'
      + head('Think and write', 'Think it. Write it. <span class="gradx">Keep it.</span>', 'Notes, a journal, a brain dump, writing tools and AI, side by side in one window. Click through the tabs.', true)
      + '<div class="nx-wwrap">' + win('Nexus  ·  Write', 'writing', '<div class="nx-editor"><div class="nx-tabs" role="tablist">' + TABS.map(function (k, i) { return '<button type="button" role="tab" class="nx-tab' + (i === 0 ? ' on' : '') + '" data-tab="' + k + '" aria-selected="' + (i === 0) + '">' + pix(k) + '<span>' + esc(F[k][0]) + '</span></button>'; }).join('') + '</div>'
      + '<div class="nx-pane"><div class="nx-pane-top"><b class="nx-pane-t"></b><span class="nx-pane-d"></span></div><div class="nx-pane-b"></div></div></div>', 'nx-big') + '</div></section>';

    /* ---- toolbox: calculator, flashcards, games, XP ---- */
    var keys = [['C', 'fn'], ['±', 'fn'], ['%', 'fn'], ['÷', 'op'], ['7'], ['8'], ['9'], ['×', 'op'], ['4'], ['5'], ['6'], ['−', 'op'], ['1'], ['2'], ['3'], ['+', 'op'], ['0', 'zero'], ['.'], ['=', 'eq']];
    var calc = '<div class="nx-calc"><div class="nx-disp"><span class="nx-disp-h">&nbsp;</span><b class="nx-disp-v">0</b></div><div class="nx-keys">' + keys.map(function (k) { return '<button type="button" class="nx-key ' + (k[1] || '') + '" data-k="' + k[0] + '">' + k[0] + '</button>'; }).join('') + '</div></div>';
    var FC = [['What does a timetable show?', 'Your week, at a glance'], ['7 × 6 = ?', '42'], ['Capital of France?', 'Paris']];
    var flash = '<div class="nx-fc"><button type="button" class="nx-card" aria-label="Flip the card"><span class="nx-card-in"><span class="nx-card-f"><em>Q</em><b>' + esc(FC[0][0]) + '</b></span><span class="nx-card-b"><em>A</em><b>' + esc(FC[0][1]) + '</b></span></span></button>'
      + '<div class="nx-fc-row"><span class="nx-fc-n">1 / 3</span><button type="button" class="nx-btn ghost sm nx-fc-next">Next card</button></div></div>';
    var games = '<div class="nx-game"><div class="nx-inv">' + pix('games', 'a') + pix('games', 'b') + pix('games', 'c') + '</div><div class="nx-ship">' + pix('xp') + '</div><p class="nx-press">Press start</p></div>';
    var xpw = '<div class="nx-xpw"><div class="nx-lvl"><span>LV</span><b class="nx-lvl-n">1</b></div><div class="nx-xpw-r"><p>Every task, every session, every tick: <b>XP</b>.</p><div class="nx-xpbar"><i></i></div><button type="button" class="nx-btn sm nx-xp-add">Tick a task  +XP</button></div></div>';
    var tools = '<section class="nx-sec nx-tools" data-sec="tools">'
      + head('Study and play', 'Little tools. <span class="gradx">Always open.</span>', 'A calculator that works, flashcards to test yourself, games for a break and XP for everything you get done.')
      + '<div class="nx-tgrid">' + win('Calculator', 'calculator', calc, 't-calc') + win('Flashcards', 'flashcards', flash, 't-fc') + win('Games', 'games', games, 't-game') + win('XP', 'xp', xpw, 't-xp') + '</div></section>';

    /* ---- desktop widgets ---- */
    var widgets = '<section class="nx-sec nx-widgets" data-sec="widgets">'
      + head('Desktop widgets', 'Your day, <span class="gradx">on your desktop.</span>', 'Pin widgets to your desktop and see your day without opening the app.', true)
      + '<div class="nx-wp"><div class="nx-wp-sky" aria-hidden="true"></div><div class="nx-wp-hills" aria-hidden="true"></div>'
      + '<div class="nx-wd wd-clock"><span class="nx-wd-k">' + pix('timers') + 'Now</span><b class="nx-wd-clock">' + hhmm() + '</b></div>'
      + '<div class="nx-wd wd-cd"><span class="nx-wd-k">' + pix('countdowns') + 'Countdown</span><b>12<em>days</em></b><span>until exams</span></div>'
      + '<div class="nx-wd wd-task"><span class="nx-wd-k">' + pix('tasks') + 'Up next</span><ul><li class="done">Maths homework</li><li>Read chapter 4</li><li>Pack PE kit</li></ul></div>'
      + '<div class="nx-wd wd-goal"><span class="nx-wd-k">' + pix('goals') + 'Goal</span><div class="nx-wd-ring"><b>70%</b></div><span>Read 10 books</span></div>'
      + '<div class="nx-wd wd-dash"><div class="nx-dashbar"><span>' + pix('widgets') + 'Nexus</span></div><div class="nx-dash-demo"></div></div>'
      + '</div></section>';

    /* ---- bento wall: every feature ---- */
    var tiles = '';
    GROUPS.forEach(function (gr, gi) {
      tiles += '<div class="nx-tile nx-gl g' + gi + '"><span>0' + (gi + 1) + '</span><b>' + esc(gr[0]) + '</b></div>';
      gr[1].forEach(function (k, ki) { tiles += '<article class="nx-tile f-' + k + (gr[1].length % 2 && ki === gr[1].length - 1 ? ' wide2' : '') + '"><span class="nx-tile-ic">' + pix(k) + '</span><h3>' + esc(F[k][0]) + '</h3><p>' + esc(F[k][1]) + '</p></article>'; });
    });
    var bento = '<section class="nx-sec nx-bento" data-sec="bento">'
      + head('Everything in ' + esc(name), 'One app. <span class="gradx">The whole day.</span>', 'Every feature, on one wall.', true)
      + '<div class="nx-wall2">' + tiles + '</div></section>';

    /* ---- CTA ---- */
    var plat = [];
    if (p.mac && p.mac.silicon) plat.push('Apple Silicon'); if (p.mac && p.mac.intel) plat.push('Apple Intel'); if (p.windows) plat.push('Windows');
    var cta = '<section class="nx-cta"><div class="nx-grid" aria-hidden="true"></div><div class="aurora" aria-hidden="true"><i class="a1"></i><i class="a2"></i><i class="a3"></i></div>'
      + '<div class="nx-cta-star"><div class="nx-cta-glow"></div>' + api.iconSlot(p, 'pcta-badge nx-cta-badge') + '</div>'
      + '<p class="nx-eb">Level up your day</p><h2 class="nx-cta-h" style="' + ns + '">Make today <span class="gradx">count.</span></h2>'
      + '<div class="nx-cta-row">' + api.dlPill(p) + '<button class="cta cta-ghost" data-nav="home"><svg viewBox="0 0 24 24" style="transform:scaleX(-1)"><use href="#i-arr"/></svg><span>Return home</span></button></div>'
      + (plat.length ? '<p class="p2-plat">' + plat.map(esc).join('<i>·</i>') + '</p>' : '')
      + (p.counter ? '<div class="p2-count"><div class="odo" data-to="' + esc(p.counter.downloads) + '"></div><p>downloads and counting</p></div>' : '')
      + (p.disclaimer ? '<p class="p2-note">' + esc(p.disclaimer) + '</p>' : '')
      + '</section>';

    /* ---- XP HUD (fills as you scroll the page) ---- */
    var hud = '<div class="nx-hud" aria-hidden="true"><span class="nx-hud-lv">LV <b>1</b></span><span class="nx-hud-bar"><i></i></span><span class="nx-hud-xp">XP</span><span class="nx-hud-up">Level up!</span></div>';

    body.innerHTML = hero + plan + focus + write + tools + widgets + bento + cta + hud;

    var q = function (s2) { return body.querySelector(s2); }, qa = function (s2) { return [].slice.call(body.querySelectorAll(s2)); };
    var timers = [], ivs = [], rafId = 0;
    function later(fn, ms) { var t = setTimeout(fn, ms); timers.push(t); return t; }
    ctx.cleanup(function () { timers.forEach(clearTimeout); ivs.forEach(clearInterval); cancelAnimationFrame(rafId); timers = []; ivs = []; });

    /* live clocks */
    var DOW = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    function tickClock() {
      var t = hhmm(); qa('.nx-clock-t, .nx-wd-clock').forEach(function (el) { el.textContent = t; });
      var d = new Date(), cd2 = q('.nx-clock-d'); if (cd2) cd2.textContent = DOW[d.getDay()];
    }
    tickClock(); ivs.push(setInterval(tickClock, 15000));

    /* ---- the XP HUD ---- */
    var hudEl = q('.nx-hud'), hudBar = q('.nx-hud-bar i'), hudLv = q('.nx-hud-lv b'), leveled = false, hudOff = false;
    function pop(txt, x, y) {
      if (reduce) return;
      var e = document.createElement('span'); e.className = 'nx-pop'; e.textContent = txt; e.style.left = x + 'px'; e.style.top = y + 'px';
      body.appendChild(e); later(function () { if (e.parentNode) e.parentNode.removeChild(e); }, 1300);
    }
    function hudXP() { var r = hudEl.getBoundingClientRect(); pop('+XP', r.left + r.width - 30, r.top - 6); }
    var ctaEl = q('.nx-cta');
    function setHud(pr) {
      // fills as the page scrolls; levels up once the download section is reached; steps aside for the site footer
      var cr = ctaEl.getBoundingClientRect(), up = cr.top < innerHeight * .55, off = cr.bottom < innerHeight - 4;
      hudEl.classList.toggle('show', pr > .015 && !off);
      hudBar.style.transform = 'scaleX(' + (up ? 1 : clamp01(pr / .9)).toFixed(4) + ')';
      if (up !== leveled) {
        leveled = up; hudEl.classList.toggle('up', up); hudLv.textContent = up ? 2 : 1;
        if (up && !reduce && !off) { var r = hudEl.getBoundingClientRect(); kit.burst(r.left + 40, r.top + r.height / 2, 22, st.concat(['#ffffff'])); }
      }
    }

    /* ---- dock + shortcuts jump to a window ---- */
    var where = { timetable: ['plan', 0], tasks: ['plan', 1], reminders: ['plan', 2], countdowns: ['plan', 3], goals: ['plan', 4], timers: ['focus'], focus: ['focus'],
      notes: ['write', 'notes'], journal: ['write', 'journal'], braindump: ['write', 'braindump'], writing: ['write', 'writing'], ai: ['write', 'ai'],
      calculator: ['tools', 't-calc'], flashcards: ['tools', 't-fc'], games: ['tools', 't-game'], xp: ['tools', 't-xp'], widgets: ['widgets'] };
    function openFeature(k) {
      var w = where[k]; if (!w) return;
      var sec = q('[data-sec="' + w[0] + '"]'), top = sec.getBoundingClientRect().top + scrollY, y = top - 70;
      if (w[0] === 'plan') { var span = sec.offsetHeight - innerHeight; y = top + span * ((w[1] + .5) / PLAN.length); }
      if (w[0] === 'write') { selectTab(w[1], true); }
      if (w[0] === 'tools') { var el = q('.' + w[1]); if (el) { y = el.getBoundingClientRect().top + scrollY - 120; el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); } }
      window.scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
    }
    qa('[data-open]').forEach(function (b) { b.addEventListener('click', function () { openFeature(b.getAttribute('data-open')); }); });

    /* ---- plan windows ---- */
    var planWinEls = qa('.nx-desk .nx-win'), steps = qa('.nx-step'), dots = qa('.nx-dots i'), taskLis = qa('.nx-tasks li'), toastEls = qa('.nx-toast'), cdN = q('.nx-cd-n b'), cdBar = q('.nx-cd-bar i');
    var curStep = -1;
    function setPlan(pr) {
      var n = PLAN.length, sp = Math.min(n - 1, Math.floor(pr * n)), lp = clamp01(pr * n - sp);
      planWinEls.forEach(function (w, i) { w.classList.toggle('open', i <= sp); w.classList.toggle('front', i === sp); });
      if (sp !== curStep) { curStep = sp; steps.forEach(function (s2, i) { s2.classList.toggle('on', i === sp); }); dots.forEach(function (d, i) { d.classList.toggle('on', i <= sp); }); }
      var ticks = sp > 1 ? taskLis.length : sp === 1 ? Math.floor(lp * 4.2) : 0;
      taskLis.forEach(function (li, i) { li.classList.toggle('done', i < ticks); });
      var toasts = sp > 2 ? 3 : sp === 2 ? 1 + Math.floor(lp * 2.99) : 0;
      toastEls.forEach(function (t, i) { t.classList.toggle('in', i < toasts); });
      var cdp = sp > 3 ? 1 : sp === 3 ? lp : 0;
      cdN.textContent = 12 - Math.round(cdp * 4); cdBar.style.transform = 'scaleX(' + (.35 + cdp * .3).toFixed(3) + ')';
    }

    /* ---- focus timer ---- */
    var ringFg = q('.nx-ring-fg'), timeEl = q('.nx-time'), ringS = q('.nx-ring-s'), ringK = q('.nx-ring-k'), goBtn = q('.nx-go');
    var total = 25 * 60, left = total, running = false, lastT = 0;
    function drawRing() {
      var m = Math.floor(Math.ceil(left) / 60), sec = Math.ceil(left) % 60;
      timeEl.textContent = pad2(m) + ':' + pad2(sec);
      ringFg.setAttribute('stroke-dashoffset', (CIRC * (1 - left / total)).toFixed(1));
    }
    function stopRun() { running = false; cancelAnimationFrame(rafId); goBtn.textContent = left <= 0 ? 'Again' : 'Start'; q('.nx-ringwrap').classList.remove('run'); }
    function loop(now) {
      if (!running) return;
      left = Math.max(0, left - (now - lastT) / 1000); lastT = now; drawRing();
      if (left <= 0) {
        stopRun(); ringS.textContent = 'Done!'; q('.nx-ringwrap').classList.add('done');
        var r = q('.nx-ringwrap').getBoundingClientRect(); kit.burst(r.left + r.width / 2, r.top + r.height / 2, 24, st.concat(['#ffffff'])); hudXP();
        return;
      }
      rafId = requestAnimationFrame(loop);
    }
    goBtn.addEventListener('click', function () {
      if (running) { stopRun(); ringS.textContent = 'Paused'; return; }
      if (left <= 0) { left = total; q('.nx-ringwrap').classList.remove('done'); }
      running = true; lastT = performance.now(); goBtn.textContent = 'Pause'; ringS.textContent = 'Running'; q('.nx-ringwrap').classList.add('run');
      rafId = requestAnimationFrame(loop);
    });
    q('.nx-reset').addEventListener('click', function () { stopRun(); left = total; ringS.textContent = 'Ready'; q('.nx-ringwrap').classList.remove('done'); goBtn.textContent = 'Start'; drawRing(); });
    qa('.nx-pre').forEach(function (b) {
      b.addEventListener('click', function () {
        qa('.nx-pre').forEach(function (x) { x.classList.toggle('on', x === b); });
        stopRun(); total = +b.getAttribute('data-min') * 60; left = total; ringK.textContent = b.getAttribute('data-k'); ringS.textContent = 'Ready'; goBtn.textContent = 'Start';
        q('.nx-ringwrap').classList.remove('done'); drawRing();
      });
    });
    drawRing();

    /* ---- writing window: tabs with a typewriter ---- */
    var PANES = {
      notes: ['Biology: cells', 'Notes', { lines: ['Nucleus: holds the DNA', 'Mitochondria: release energy', 'Membrane: controls what gets in and out', 'Ribosomes: build proteins'] }],
      journal: ['Tuesday', 'Journal', { text: 'Finished the essay plan before lunch. The afternoon dragged, but a walk helped me reset. Tomorrow: start the introduction and keep the phone in the other room.' }],
      braindump: ['Everything on my mind', 'Brain dump', { chips: ['email form tutor', 'buy a notebook', 'revise chapter 4', 'call grandma', 'fix bike light', 'plan the weekend', 'return library book', 'birthday gift for Sam'] }],
      writing: ['Essay draft', 'Writing tools', { tools: true, text: 'The industrial revolution changed more than how things were made. It changed where people lived, how they worked and what a day looked like.' }],
      ai: ['Ask AI', 'AI', { chat: ['Summarise my biology notes', 'Cells keep their DNA in the nucleus, get energy from mitochondria, build proteins in ribosomes and use the membrane to control what passes in and out.'] }]
    };
    var paneT = q('.nx-pane-t'), paneD = q('.nx-pane-d'), paneB = q('.nx-pane-b'), tabs = qa('.nx-tab'), typeIv = 0, curTab = 'notes', userPicked = false, cycleT = 0;
    function typeInto(el, text, done) {
      clearInterval(typeIv); var i = 0; el.textContent = '';
      if (reduce) { el.textContent = text; if (done) done(); return; }
      typeIv = setInterval(function () { i += 2; el.textContent = text.slice(0, i); if (i >= text.length) { clearInterval(typeIv); if (done) done(); } }, 22);
      ivs.push(typeIv);
    }
    function selectTab(k, byUser) {
      if (byUser) userPicked = true;
      curTab = k; tabs.forEach(function (t) { var on = t.getAttribute('data-tab') === k; t.classList.toggle('on', on); t.setAttribute('aria-selected', on); });
      var d = PANES[k], c = d[2]; paneT.textContent = d[0]; paneD.textContent = d[1]; clearInterval(typeIv);
      paneB.className = 'nx-pane-b k-' + k;
      if (c.lines) {
        paneB.innerHTML = '<ul>' + c.lines.map(function () { return '<li></li>'; }).join('') + '</ul>';
        var lis = [].slice.call(paneB.querySelectorAll('li')), li = 0;
        (function nextLine() { if (li >= lis.length || curTab !== k) return; typeInto(lis[li], c.lines[li], function () { li++; later(nextLine, 120); }); })();
      } else if (c.chips) {
        paneB.innerHTML = '<div class="nx-chips">' + c.chips.map(function (ch, i) { return '<span style="--i:' + i + ';--r:' + ((i * 37 % 9) - 4) + 'deg">' + esc(ch) + '</span>'; }).join('') + '</div>';
        requestAnimationFrame(function () { paneB.classList.add('go'); });
      } else if (c.chat) {
        paneB.innerHTML = '<div class="nx-ai"><p class="me">' + esc(c.chat[0]) + '</p><p class="bot"><span class="nx-ai-ic">' + pix('ai') + '</span><span class="nx-ai-t"></span></p></div>';
        later(function () { if (curTab === k) typeInto(paneB.querySelector('.nx-ai-t'), c.chat[1]); }, reduce ? 0 : 500);
      } else {
        paneB.innerHTML = (c.tools ? '<div class="nx-tb"><b>B</b><i>I</i><u>U</u><span>H1</span><span>H2</span><span>• List</span><span>“ Quote</span></div>' : '') + '<p class="nx-txt"></p>';
        typeInto(paneB.querySelector('.nx-txt'), c.text);
      }
      clearTimeout(cycleT);
      if (!userPicked && !reduce) cycleT = later(function () { if (!userPicked && writeVisible) selectTab(TABS[(TABS.indexOf(k) + 1) % TABS.length]); }, 6500);
    }
    tabs.forEach(function (t) { t.addEventListener('click', function () { selectTab(t.getAttribute('data-tab'), true); }); });
    var writeVisible = false;
    var wio = new IntersectionObserver(function (es) { es.forEach(function (e) { var was = writeVisible; writeVisible = e.isIntersecting; if (writeVisible && !was && !userPicked) selectTab(curTab); }); }, { threshold: .3 });
    wio.observe(q('.nx-wwrap')); ctx.cleanup(function () { wio.disconnect(); });
    selectTab('notes');

    /* ---- calculator ---- */
    var dv = q('.nx-disp-v'), dh = q('.nx-disp-h'), cur = '0', prev = null, op = null, fresh = false;
    function fmt(n) { if (!isFinite(n)) return 'Error'; var s2 = String(+n.toPrecision(12)); if (s2.length > 12) s2 = n.toExponential(6).replace(/\.?0+e/, 'e'); return s2; }
    function compute() { var a = prev, b = parseFloat(cur), r = op === '+' ? a + b : op === '−' ? a - b : op === '×' ? a * b : b === 0 ? NaN : a / b; return fmt(r); }
    function show() { dv.textContent = cur; dh.innerHTML = prev !== null && op ? esc(fmt(prev) + ' ' + op) : '&nbsp;'; dv.classList.toggle('small', cur.length > 9); }
    function press(k) {
      if (cur === 'Error' && k !== 'C') { cur = '0'; prev = null; op = null; }
      if (/^[0-9]$/.test(k)) { if (fresh || cur === '0') { cur = k; fresh = false; } else if (cur.replace(/[-.]/g, '').length < 12) cur += k; }
      else if (k === '.') { if (fresh) { cur = '0.'; fresh = false; } else if (cur.indexOf('.') < 0) cur += '.'; }
      else if (k === 'C') { cur = '0'; prev = null; op = null; fresh = false; }
      else if (k === '±') { if (cur !== '0') cur = cur[0] === '-' ? cur.slice(1) : '-' + cur; }
      else if (k === '%') { cur = fmt(parseFloat(cur) / 100); }
      else if (k === '=') { if (op !== null && prev !== null) { cur = compute(); prev = null; op = null; fresh = true; } }
      else { if (op !== null && prev !== null && !fresh) cur = compute(); prev = parseFloat(cur); op = k; fresh = true; if (cur === 'Error') { prev = null; op = null; } }
      show();
    }
    qa('.nx-key').forEach(function (b) { b.addEventListener('click', function () { press(b.getAttribute('data-k')); b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit'); }); });
    var calcEl = q('.nx-calc');
    calcEl.setAttribute('tabindex', '0');
    calcEl.addEventListener('keydown', function (e) {
      var map = { '*': '×', 'x': '×', '/': '÷', '-': '−', '+': '+', 'Enter': '=', '=': '=', 'Escape': 'C', 'c': 'C', '.': '.', '%': '%' }, k = /^[0-9]$/.test(e.key) ? e.key : map[e.key];
      if (k) { e.preventDefault(); press(k); var b = calcEl.querySelector('[data-k="' + k + '"]'); if (b) { b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit'); } }
    });

    /* ---- flashcards ---- */
    var card = q('.nx-card'), fi = 0;
    card.addEventListener('click', function () { card.classList.toggle('flip'); });
    q('.nx-fc-next').addEventListener('click', function () {
      fi = (fi + 1) % FC.length; card.classList.remove('flip');
      later(function () { card.querySelector('.nx-card-f b').textContent = FC[fi][0]; card.querySelector('.nx-card-b b').textContent = FC[fi][1]; q('.nx-fc-n').textContent = (fi + 1) + ' / ' + FC.length; }, reduce ? 0 : 250);
    });

    /* ---- games + XP windows ---- */
    var game = q('.nx-game');
    game.addEventListener('click', function () { game.classList.toggle('play'); q('.nx-press').textContent = game.classList.contains('play') ? 'Click to pause' : 'Press start'; });
    var xpN = 0, xpBar = q('.nx-xpbar i'), lvl = 1, lvlN = q('.nx-lvl-n');
    function setXP() { xpBar.style.transform = 'scaleX(' + (xpN / 5).toFixed(3) + ')'; lvlN.textContent = lvl; }
    q('.nx-xp-add').addEventListener('click', function (e) {
      xpN++; var b = e.currentTarget.getBoundingClientRect(); pop('+XP', b.left + b.width / 2 - 20, b.top - 4);
      if (xpN >= 5) { xpN = 0; lvl++; q('.nx-lvl').classList.remove('lv'); void q('.nx-lvl').offsetWidth; q('.nx-lvl').classList.add('lv'); var r = q('.nx-lvl').getBoundingClientRect(); kit.burst(r.left + r.width / 2, r.top + r.height / 2, 18, st.concat(['#fff'])); }
      setXP();
    });
    ctx.inView(q('.t-xp'), function () { xpN = 3; setXP(); }, .4);

    /* ---- the existing dashboard widget ---- */
    ctx.demo('dash', q('.nx-dash-demo'));

    /* ---- scroll choreography ---- */
    if (reduce || !window.gsap || !window.ScrollTrigger) {
      body.classList.add('nx-static');
      setPlan(1); setHud(0);
      qa('.nx-tile').forEach(function (t) { t.classList.add('in'); });
      if (window.gsap && window.ScrollTrigger) ctx.gsap(function () { qa('.odo').forEach(kit.odometer); }, body);
      if (window.ScrollTrigger) ctx.gsap(function () { ScrollTrigger.create({ start: 0, end: 'max', onUpdate: function (s2) { setHud(s2.progress); } }); }, body);
      return;
    }
    setPlan(0);
    ctx.gsap(function () {
      var ST = window.ScrollTrigger;
      qa('.nx-h').forEach(function (h) { gsap.from(kit.splitReveal(h), { yPercent: 115, duration: 1, stagger: .08, ease: 'steps(6)', scrollTrigger: { trigger: h, start: 'top 88%' } }); });
      qa('.nx-eb').forEach(function (el) { ST.create({ trigger: el, start: 'top 92%', once: true, onEnter: function () { kit.scramble(el); } }); });
      qa('.nx-head .p2-sub').forEach(function (el) { gsap.from(el, { opacity: 0, y: 24, duration: .9, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 90%' } }); });

      // XP HUD follows the whole page
      ST.create({ start: 0, end: 'max', onUpdate: function (s2) { setHud(s2.progress); } });
      qa('[data-sec]').forEach(function (sec) { ST.create({ trigger: sec, start: 'top 60%', once: true, onEnter: hudXP }); });

      // hero: the desktop drifts away
      gsap.to('.nx-hero-in', { y: -70, opacity: 0, ease: 'none', scrollTrigger: { trigger: '.nx-hero', start: 'top top', end: 'bottom top', scrub: true } });
      gsap.to('.nx-icons, .nx-clockw', { y: -120, opacity: 0, ease: 'none', scrollTrigger: { trigger: '.nx-hero', start: 'top top', end: '80% top', scrub: true } });

      // plan windows
      ST.create({ trigger: '.nx-plan', start: 'top top', end: 'bottom bottom', onUpdate: function (s2) { setPlan(s2.progress); } });

      // focus ring draws in
      gsap.from('.nx-ring-fg', { attr: { 'stroke-dashoffset': CIRC }, duration: 1.6, ease: 'power3.out', scrollTrigger: { trigger: '.nx-ringwrap', start: 'top 80%' } });
      gsap.from('.nx-ringwrap', { scale: .8, opacity: 0, duration: 1, ease: 'steps(8)', scrollTrigger: { trigger: '.nx-ringwrap', start: 'top 85%' } });
      gsap.from('.nx-ticks rect', { opacity: 0, stagger: .012, duration: .2, scrollTrigger: { trigger: '.nx-ringwrap', start: 'top 80%' } });

      // write window boots up
      gsap.from('.nx-wwrap .nx-win', { scaleY: .04, scaleX: .6, opacity: 0, duration: .9, ease: 'steps(7)', scrollTrigger: { trigger: '.nx-wwrap', start: 'top 82%' } });

      // toolbox windows pop open one by one
      gsap.from('.nx-tgrid .nx-win', { scale: .3, opacity: 0, duration: .6, stagger: .12, ease: 'steps(6)', scrollTrigger: { trigger: '.nx-tgrid', start: 'top 82%' } });

      // widgets drop onto the wallpaper, then drift at different depths
      gsap.from('.nx-wd', { y: -60, opacity: 0, duration: .7, stagger: .1, ease: 'steps(7)', scrollTrigger: { trigger: '.nx-wp', start: 'top 78%' } });
      if (innerWidth > 900) qa('.nx-wd').forEach(function (w, i) { gsap.to(w, { yPercent: [-14, 10, -8, 14, -4][i] || 0, ease: 'none', scrollTrigger: { trigger: '.nx-wp', start: 'top bottom', end: 'bottom top', scrub: true } }); });
      gsap.to('.nx-wp-hills', { yPercent: -12, ease: 'none', scrollTrigger: { trigger: '.nx-wp', start: 'top bottom', end: 'bottom top', scrub: true } });

      // bento tiles wipe in, pixel style
      ST.batch(qa('.nx-tile'), { start: 'top 92%', once: true, onEnter: function (els) { els.forEach(function (el, i) { el.style.animationDelay = (i * .05) + 's'; el.classList.add('in'); }); } });

      // CTA
      qa('.nx-cta .odo').forEach(kit.odometer);
      gsap.fromTo('.nx-cta-star', { scale: .3, opacity: 0 }, { scale: 1, opacity: 1, ease: 'steps(8)', scrollTrigger: { trigger: '.nx-cta', start: 'top 80%', end: 'center 60%', scrub: true } });
      gsap.from('.nx-cta-row, .nx-cta .p2-plat, .nx-cta .p2-count, .nx-cta .p2-note', { opacity: 0, y: 30, stagger: .1, duration: .9, ease: 'power3.out', scrollTrigger: { trigger: '.nx-cta-h', start: 'top 92%' } });
    }, body);
  }

  window.BLApps.nexus = { intro: intro, render: render };
})();
