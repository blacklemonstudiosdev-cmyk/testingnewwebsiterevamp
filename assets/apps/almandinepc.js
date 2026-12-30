/* almandinepc: bespoke product page. Registered as window.BLApps['almandinepc']. See assets/apps/README.md.
   Concept: "editorial luxury". A garnet crystal forms facet by facet, light refracts through it and the
   facets unfold into the panels of an interface; the page then reads like a magazine in garnet tones. */
(function () {
  'use strict';
  window.BLApps = window.BLApps || {};

  /* ---------------- expanded feature list (from the owner's list + tagline only) ---------------- */
  var FEATS = [
    { g: 'Intelligence', items: [
      ['Powerful on-device AI', 'The AI runs on your own computer, so your requests are handled on the machine in front of you rather than in the cloud.'],
      ['Private by design', 'Because everything runs locally, your conversations and files stay on your machine. No cloud, no compromise.']
    ] },
    { g: 'Control', items: [
      ['App control', 'Ask Almandine to work with the apps on your computer for you, in plain words.'],
      ['File modification', 'Have it change files on your machine for you, from renaming a file to editing what is inside it.']
    ] },
    { g: 'Agents & automations', items: [
      ['Agents', 'Hand a task to an AI agent and let it carry the work through on your computer.'],
      ['Automations', 'Turn work you repeat into automations, so it happens without you stepping in each time.']
    ] },
    { g: 'Making', items: [
      ['Design', 'Design capability is built in, for the moments a task calls for visuals.'],
      ['Coding', 'Write, read and fix code with help from the on-device AI.'],
      ['Maths', 'Work through maths, from a quick sum to a longer problem.'],
      ['And more', 'Design, coding and maths are a start. Almandine is made to help across much more of your work.']
    ] },
    { g: 'Organisation', items: [
      ['Project folders', 'Keep related work together in project folders, so each project has its own place.'],
      ['Ergonomic UI', 'An interface made to be comfortable to use, with what you need kept within easy reach.']
    ] },
    { g: 'Insight', items: [
      ['Detailed analytics', 'Detailed analytics laid out in clear charts you can read at a glance.'],
      ['System information', 'Almandine collects detailed information about your system and gathers it in one place.'],
      ['Tuned to each laptop', 'Tuned to the laptop it runs on, rather than one setting for every machine.']
    ] }
  ];
  var CHAPTERS = [
    ['I', 'On-device AI', 'al-ai'], ['II', 'App control & files', 'al-control'], ['III', 'Agents & automations', 'al-agents'],
    ['IV', 'Project folders', 'al-projects'], ['V', 'Design, coding & maths', 'al-craft'], ['VI', 'Analytics & system', 'al-insight'],
    ['VII', 'Tuned to each laptop', 'al-tuned'], ['VIII', 'Ergonomic UI', 'al-ergo'], ['IX', 'The full index', 'al-index']
  ];

  /* ---------------- helpers ---------------- */
  function seg(p, a, b) { return p <= a ? 0 : p >= b ? 1 : (p - a) / (b - a); }
  function eo3(t) { return 1 - Math.pow(1 - t, 3); }
  function eio(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function em(s) { return esc(s).replace(/\*(.+?)\*/g, '<em class="al-gx">$1</em>'); }
  function timers(ctx) {
    var list = [];
    var t = { set: function (fn, ms) { var id = setTimeout(fn, ms); list.push(id); return id; }, clear: function () { list.forEach(clearTimeout); list = []; } };
    ctx.cleanup(t.clear); return t;
  }
  function watch(ctx, el, onShow, onHide, threshold) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) onShow(); else if (onHide) onHide(); }); }, { threshold: threshold == null ? .25 : threshold });
    io.observe(el); ctx.cleanup(function () { io.disconnect(); });
  }

  function onSize(ctx, el, fn) {
    if (!window.ResizeObserver) { ctx.on(window, 'resize', fn); return; }
    var w = -1, h = -1, ro = new ResizeObserver(function () { var nw = el.clientWidth, nh = el.clientHeight; if (nw && nh && (nw !== w || nh !== h)) { w = nw; h = nh; fn(); } });
    ro.observe(el); ctx.cleanup(function () { ro.disconnect(); });
  }

  /* rhombic dodecahedron (the classic garnet habit): 12 rhombic faces, radius 1 */
  function rhombicFaces() {
    var O = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], F = [];
    for (var i = 0; i < 6; i++) for (var j = i + 1; j < 6; j++) {
      var a = O[i], b = O[j]; if (a[0] * b[0] + a[1] * b[1] + a[2] * b[2] !== 0) continue;
      var m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], k = a[0] === 0 && b[0] === 0 ? 0 : a[1] === 0 && b[1] === 0 ? 1 : 2;
      var c1 = m.slice(), c2 = m.slice(); c1[k] = .5; c2[k] = -.5;
      F.push([a, c1, b, c2]);
    }
    return F;
  }

  /* one Three.js garnet, shared by the intro and the hero. Each facet is its own quad so it can fly and unfold. */
  function Gem(canvas) {
    var T = window.THREE;
    var renderer = new T.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.setClearColor(0x000000, 0);
    var scene = new T.Scene(), cam = new T.PerspectiveCamera(35, 1, .1, 100); cam.position.set(0, 0, 8);
    scene.add(new T.AmbientLight(0x2a0610, .9));
    var key = new T.DirectionalLight(0xffd3de, .85); key.position.set(3, 4, 6); scene.add(key);
    var rose = new T.PointLight(0xff6f98, 1.5, 30); rose.position.set(-4, -1.5, 4); scene.add(rose);
    var rim = new T.PointLight(0xff1f4f, 2.6, 30); rim.position.set(2, 1, -5); scene.add(rim);
    var orbit = new T.PointLight(0xffe0e8, 1.3, 20); scene.add(orbit);
    var C0 = new T.Color(0x6a0c28), C1 = new T.Color(0x2a0812), E0 = new T.Color(0x22020c), E1 = new T.Color(0x3d0a1c);
    var parts = rhombicFaces().map(function (f) {
      var g = new T.BufferGeometry(), pos = new Float32Array(12); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
      var m = new T.MeshStandardMaterial({ color: C0.clone(), emissive: E0.clone(), roughness: .28, metalness: .45, flatShading: true, transparent: true, opacity: .92, side: T.DoubleSide });
      var mesh = new T.Mesh(g, m);
      var lg = new T.BufferGeometry(), lp = new Float32Array(15); lg.setAttribute('position', new T.BufferAttribute(lp, 3));
      var lm = new T.LineBasicMaterial({ color: 0xffc4d4, transparent: true, opacity: .55, blending: T.AdditiveBlending, depthWrite: false });
      var line = new T.Line(lg, lm);
      scene.add(mesh); scene.add(line);
      var base = f.map(function (v) { return new T.Vector3(v[0], v[1], v[2]); });
      var n = new T.Vector3().add(base[0]).add(base[1]).add(base[2]).add(base[3]).multiplyScalar(.25);
      return { base: base, center: n, g: g, pos: pos, m: m, lg: lg, lp: lp, lm: lm, mesh: mesh, line: line };
    });
    var W = 1, H = 1;
    return {
      T: T, parts: parts,
      halfH: function () { return cam.position.z * Math.tan(cam.fov * Math.PI / 360); },
      aspect: function () { return W / H; },
      resize: function (w, h) { W = Math.max(1, w); H = Math.max(1, h); renderer.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); },
      place: function (i, v, op, lop, tone) {
        var P = parts[i], a = P.pos, l = P.lp;
        for (var k = 0; k < 4; k++) { a[k * 3] = v[k].x; a[k * 3 + 1] = v[k].y; a[k * 3 + 2] = v[k].z; l[k * 3] = v[k].x; l[k * 3 + 1] = v[k].y; l[k * 3 + 2] = v[k].z; }
        l[12] = v[0].x; l[13] = v[0].y; l[14] = v[0].z;
        P.g.attributes.position.needsUpdate = true; P.g.computeVertexNormals(); P.g.computeBoundingSphere();
        P.lg.attributes.position.needsUpdate = true; P.lg.computeBoundingSphere();
        P.m.opacity = op; P.lm.opacity = lop; P.mesh.visible = op > .003; P.line.visible = lop > .003;
        var t = tone || 0; P.m.color.copy(C0).lerp(C1, t); P.m.emissive.copy(E0).lerp(E1, t);
      },
      light: function (t, k) { orbit.position.set(Math.cos(t) * 4, Math.sin(t * .7) * 2.5, 3.5); orbit.intensity = 1.3 * (k == null ? 1 : k); rose.intensity = 1.5 * (k == null ? 1 : .25 + .75 * k); key.intensity = .85 * (k == null ? 1 : .5 + .5 * k); },
      render: function () { renderer.render(scene, cam); },
      dispose: function () {
        parts.forEach(function (P) { P.g.dispose(); P.m.dispose(); P.lg.dispose(); P.lm.dispose(); });
        try { renderer.dispose(); if (renderer.forceContextLoss) renderer.forceContextLoss(); } catch (e) {}
      }
    };
  }

  /* interface the facets unfold into: 12 panels, unit box (x, y, w, h), y downwards */
  var PANELS = [
    [0, 0, .2, .085, 'Almandine'], [.22, 0, .78, .085, 'Ask anything, on this machine'],
    [0, .11, .2, .27, 'Projects'], [0, .405, .2, .27, 'Agents'], [0, .7, .2, .3, 'Files'],
    [.22, .11, .5, .6, 'On-device AI'], [.22, .735, .5, .11, 'Message Almandine'], [.22, .87, .5, .13, 'Automations'],
    [.74, .11, .26, .205, 'Analytics'], [.74, .34, .26, .205, 'System'], [.74, .57, .26, .205, 'Design · Code · Maths'], [.74, .8, .26, .2, 'Tuned to this laptop']
  ];
  var ORDER = [5, 0, 8, 2, 10, 4, 7, 1, 11, 3, 9, 6];

  /* ======================================================================
     INTRO: crystal forms facet by facet, light refracts, facets unfold into UI
     ====================================================================== */
  function intro(host, onReveal, kit, p, api) {
    if (!window.THREE) return null;
    return kit.scrollIntro(host, { vh: 720, flash: '#f3d6df', hint: 'Scroll', className: 'intro-almandinepc', build: function (stage) {
      stage.classList.add('al-intro');
      stage.innerHTML = '<canvas class="al-i-bg"></canvas><canvas class="al-i-gl"></canvas>'
        + '<div class="al-i-ui"></div>'
        + '<p class="al-i-cap c1"><span>BlackLemon Studios</span>Facet by facet.</p>'
        + '<p class="al-i-cap c2"><span>Almandine PC</span>A private AI that runs entirely on your machine.</p>'
        + '<p class="al-i-title" style="' + api.nstyle(p) + '">Almandine <i>PC</i></p>';
      var bg = stage.querySelector('.al-i-bg'), gl = stage.querySelector('.al-i-gl'), ui = stage.querySelector('.al-i-ui');
      var cap1 = stage.querySelector('.c1'), cap2 = stage.querySelector('.c2'), title = stage.querySelector('.al-i-title');
      var gem = Gem(gl), T = gem.T, g2 = bg.getContext('2d'), W = 0, H = 0, dpr = Math.min(window.devicePixelRatio || 1, 2);
      ui.innerHTML = PANELS.map(function (r, i) { return '<div class="al-i-p' + (i === 5 ? ' main' : '') + '"><b>' + esc(r[4]) + '</b>' + (i === 5 ? '<i></i><i></i><i class="s"></i>' : i > 1 ? '<i></i>' : '') + '</div>'; }).join('');
      var labels = [].slice.call(ui.children), rects = [], box = null;
      var dust = []; for (var d = 0; d < 70; d++) dust.push({ x: Math.random(), y: Math.random(), z: .3 + Math.random() * .7, ph: Math.random() * 6.28 });
      var v4 = [new T.Vector3(), new T.Vector3(), new T.Vector3(), new T.Vector3()], tmp = new T.Vector3(), eul = new T.Euler(), q = new T.Quaternion();
      var spin = gem.parts.map(function (P, i) { return { ax: new T.Vector3(Math.sin(i * 2.1), Math.cos(i * 1.3), Math.sin(i * .7 + 1)).normalize(), ang: 2 + (i % 4) }; });
      function layout() {
        var hh = gem.halfH(), hw = hh * gem.aspect(), mob = W < 760 || W / H < .9;
        var bw = mob ? hw * 2 * .9 : Math.min(hw * 2 * .8, hh * 2 * .64 * 1.75), bh = mob ? hh * 2 * .56 : hh * 2 * .64;
        var cx = 0, cy = mob ? -hh * .06 : -hh * .07;
        box = { x0: cx - bw / 2, y0: cy + bh / 2, bw: bw, bh: bh, hw: hw, hh: hh };
        rects = PANELS.map(function (r) {
          var x0 = box.x0 + r[0] * bw, y0 = box.y0 - r[1] * bh, x1 = x0 + r[2] * bw, y1 = y0 - r[3] * bh;
          return [new T.Vector3(x0, y0, 0), new T.Vector3(x1, y0, 0), new T.Vector3(x1, y1, 0), new T.Vector3(x0, y1, 0)];
        });
        labels.forEach(function (el, i) {
          var r = rects[i], L = (r[0].x / hw * .5 + .5) * W, Tp = (.5 - r[0].y / hh * .5) * H, R = (r[2].x / hw * .5 + .5) * W, B = (.5 - r[2].y / hh * .5) * H;
          el.style.left = L.toFixed(1) + 'px'; el.style.top = Tp.toFixed(1) + 'px'; el.style.width = (R - L).toFixed(1) + 'px'; el.style.height = (B - Tp).toFixed(1) + 'px';
        });
        title.style.top = Math.max(70, ((.5 - box.y0 / hh * .5) * H) - (mob ? 64 : 92)) + 'px';
      }
      function resize() {
        W = stage.clientWidth || innerWidth; H = stage.clientHeight || innerHeight;
        gem.resize(W, H); bg.width = W * dpr; bg.height = H * dpr; bg.style.width = W + 'px'; bg.style.height = H + 'px'; layout();
      }
      resize();
      function drawBg(prog, t, sc, glow) {
        var g = g2; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
        var cx = W / 2, cy = H / 2, R = Math.min(W, H) * sc;
        g.globalCompositeOperation = 'lighter';
        var dA = .55 * (1 - seg(prog, .8, .95));
        for (var i = 0; i < dust.length; i++) { var s = dust[i], x = s.x * W, y = ((s.y - t * .00002 * s.z) % 1 + 1) % 1 * H, a = (.25 + .5 * Math.sin(t * .001 * (1 + s.z) + s.ph) * .5 + .25) * dA * s.z;
          g.fillStyle = 'rgba(255,170,195,' + a.toFixed(3) + ')'; g.beginPath(); g.arc(x, y, s.z * 1.4, 0, 6.283); g.fill(); }
        var b = seg(prog, .34, .46) * (1 - seg(prog, .6, .7));
        if (b > 0) {
          var sx = -W * .05, sy = cy + H * .16, reach = seg(prog, .34, .42);
          var ex = sx + (cx - sx) * reach, ey = sy + (cy - sy) * reach;
          g.lineCap = 'round';
          g.strokeStyle = 'rgba(255,245,248,' + (.85 * b).toFixed(3) + ')'; g.lineWidth = 2.2; g.shadowColor = '#fff'; g.shadowBlur = 18;
          g.beginPath(); g.moveTo(sx, sy); g.lineTo(ex, ey); g.stroke();
          var fan = seg(prog, .41, .52), cols = ['255,214,226', '255,150,182', '255,92,134', '232,40,86', '190,22,62', '140,12,44'];
          for (var k = 0; k < cols.length; k++) {
            var ang = -.2 + k * .085 + Math.sin(t * .0007 + k) * .01, len = Math.hypot(W, H) * fan;
            g.strokeStyle = 'rgba(' + cols[k] + ',' + (.75 * b).toFixed(3) + ')'; g.shadowColor = 'rgb(' + cols[k] + ')'; g.lineWidth = 3.4 - k * .25;
            g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(ang) * len, cy + Math.sin(ang) * len); g.stroke();
          }
          g.shadowBlur = 0;
        }
        if (glow > 0) {
          var gr = g.createRadialGradient(cx, cy, 0, cx, cy, R * 1.5);
          gr.addColorStop(0, 'rgba(255,120,160,' + (.55 * glow).toFixed(3) + ')'); gr.addColorStop(.35, 'rgba(200,30,80,' + (.3 * glow).toFixed(3) + ')'); gr.addColorStop(1, 'rgba(80,0,30,0)');
          g.fillStyle = gr; g.fillRect(cx - R * 1.6, cy - R * 1.6, R * 3.2, R * 3.2);
        }
        g.globalCompositeOperation = 'source-over';
      }
      return {
        resize: resize,
        update: function (prog, t) {
          var mob = W / H < .9, sc = (mob ? .3 : .27) * Math.min(1.2, Math.max(.55, (W / H) / (mob ? .62 : 1.1)));
          var size = gem.halfH() * 2 * (mob ? Math.min(.36, .44 * W / H) : .3);
          var ry = t * .00022 + prog * 5.2, rx = .45 + Math.sin(prog * 3.1) * .25;
          eul.set(rx, ry, .12);
          var lit = 0;
          for (var oi = 0; oi < 12; oi++) {
            var i = ORDER[oi], P = gem.parts[i];
            var a0 = .04 + oi * .024, ft = eo3(seg(prog, a0, a0 + .1));
            var u = eio(seg(prog, .6 + oi * .011, .76 + oi * .011));
            var lock = seg(prog, a0 + .1, a0 + .13) * (1 - seg(prog, a0 + .13, a0 + .2));
            if (ft >= 1) lit++;
            var c = P.center, sp = spin[i];
            q.setFromAxisAngle(sp.ax, (1 - ft) * sp.ang);
            for (var k = 0; k < 4; k++) {
              tmp.copy(P.base[k]).sub(c).multiplyScalar(.35 + .65 * ft).applyQuaternion(q).add(c).addScaledVector(c, (1 - ft) * 5.5);
              tmp.applyEuler(eul).multiplyScalar(size / 2);
              v4[k].copy(tmp).lerp(rects[i][k], u);
            }
            var op = ft * (.92 - .5 * u), lop = Math.min(1, ft * .55 + lock * .6 + u * .35);
            gem.place(i, v4, op, lop, u);
          }
          gem.light(t * .0011 + prog * 6, 1 - seg(prog, .6, .8));
          gem.render();
          var glow = (lit / 12) * .5 * (1 - seg(prog, .6, .7)) + seg(prog, .38, .5) * (1 - seg(prog, .6, .7)) * .6;
          drawBg(prog, t, sc, glow);
          var c1 = seg(prog, .06, .12) * (1 - seg(prog, .3, .36)), c2 = seg(prog, .44, .5) * (1 - seg(prog, .6, .65));
          cap1.style.opacity = c1.toFixed(3); cap1.style.transform = 'translateY(' + ((1 - c1) * 16).toFixed(1) + 'px)';
          cap2.style.opacity = c2.toFixed(3); cap2.style.transform = 'translateY(' + ((1 - c2) * 16).toFixed(1) + 'px)';
          var la = seg(prog, .8, .88); ui.style.opacity = la.toFixed(3);
          var ta = seg(prog, .83, .9); title.style.opacity = ta.toFixed(3); title.style.transform = 'translate(-50%,' + ((1 - ta) * 20).toFixed(1) + 'px)';
        },
        destroy: function () { gem.dispose(); }
      };
    } }, onReveal);
  }

  /* ======================================================================
     PAGE
     ====================================================================== */
  function chapHead(n, k, h, sub, cls) {
    return '<header class="al-ch ' + (cls || '') + '"><span class="al-num" aria-hidden="true">' + n + '</span>'
      + '<p class="al-kick">Chapter ' + n + ' <i></i> ' + esc(k) + '</p>'
      + '<h2 class="al-h al-split">' + em(h) + '</h2>' + (sub ? '<p class="al-lead al-rv">' + esc(sub) + '</p>' : '') + '</header>';
  }
  var STATUS = 'Available now';   // set from p.status on render
  function folio(n) { return '<p class="al-folio" aria-hidden="true"><span>Almandine PC</span><span>' + STATUS + '</span><span>p. ' + (n < 10 ? '0' : '') + n + '</span></p>'; }
  function featsFor(name) { for (var i = 0; i < FEATS.length; i++) for (var j = 0; j < FEATS[i].items.length; j++) if (FEATS[i].items[j][0] === name) return FEATS[i].items[j]; return [name, '']; }
  function featNote(names) { return '<dl class="al-notes al-rv">' + names.map(function (n) { var f = featsFor(n); return '<div><dt>' + esc(f[0]) + '</dt><dd>' + esc(f[1]) + '</dd></div>'; }).join('') + '</dl>'; }

  function heroHTML(p, api) {
    return '<section class="al-hero" id="al-hero">'
      + '<div class="al-mast p2-rise" style="--d:.05s"><span>BlackLemon Studios</span><span class="mid">On-device AI</span><span class="stat"><i></i>' + STATUS + '</span></div>'
      + '<div class="al-hero-grid">'
      + '<div class="al-hero-copy">'
      + '<div class="al-hero-badge p2-rise" style="--d:.1s">' + api.iconSlot(p, 'px-badge al-badge') + '</div>'
      + '<h1 class="al-title p2-rise" style="--d:.18s;' + api.nstyle(p) + '"><span class="al-gx">Almandine</span><small>PC</small></h1>'
      + '<p class="al-tag p2-rise" style="--d:.3s">' + esc(p.tagline || '') + '</p>'
      + '<div class="al-cta-row p2-rise" style="--d:.42s">' + api.dlPill(p) + (p.counter ? '<span class="counter"><svg viewBox="0 0 24 24"><path d="M12 4v10M8 11l4 3 4-3M5 19h14"/></svg><b>' + esc(p.counter.downloads) + '</b></span>' : '') + '<button class="cta cta-ghost" data-nav="home"><svg viewBox="0 0 24 24" style="transform:scaleX(-1)"><use href="#i-arr"/></svg><span>Return home</span></button></div>'
      + '</div>'
      + '<div class="al-hero-gem p2-rise" style="--d:.2s"><canvas class="al-gem" aria-hidden="true"></canvas><div class="al-gem-halo" aria-hidden="true"></div>'
      + '<p class="al-gem-cap">Almandine, a garnet: deep red, cut into facets.</p></div>'
      + '</div>'
      + '<div class="al-cue" aria-hidden="true"><span>Read on</span><i></i></div></section>';
  }
  function contentsHTML(p) {
    return '<section class="al-sec al-contents" id="al-contents"><div class="al-wrap al-contents-grid">'
      + '<div class="al-toc"><p class="al-kick">In this issue</p><h2 class="al-h al-split">Contents<em class="al-gx">.</em></h2><ol>'
      + CHAPTERS.map(function (c, i) { return '<li class="al-rv"><button type="button" data-go="' + c[2] + '"><span class="n">' + c[0] + '</span><span class="t">' + esc(c[1]) + '</span><span class="dots"></span><span class="pg">p. ' + (i + 3 < 10 ? '0' : '') + (i + 3) + '</span></button></li>'; }).join('')
      + '</ol></div>'
      + '<blockquote class="al-quote al-rv"><span class="mk" aria-hidden="true">&ldquo;</span><p>' + esc(p.tagline || '') + '</p><cite>Almandine PC</cite></blockquote>'
      + '</div>' + folio(2) + '</section>';
  }
  function aiHTML() {
    return '<section class="al-sec al-ai" id="al-ai"><div class="al-wrap">'
      + chapHead('I', 'On-device AI', 'A mind that *stays home.*', 'Almandine’s AI runs on your own computer. Ask, and it answers from the machine in front of you.')
      + '<div class="al-ai-grid">'
      + '<div class="al-chatwin al-rv"><div class="al-wbar"><i></i><i></i><i></i><b>Almandine</b><span class="al-chip-dev">On this machine</span></div>'
      + '<div class="al-chat" aria-label="Illustrative conversation"></div><div class="al-compose"><span class="ph">Message Almandine</span><span class="go"></span></div></div>'
      + '<div class="al-ai-side">'
      + '<figure class="al-device al-rv"><svg viewBox="0 0 320 220" aria-hidden="true">'
      + '<g class="cloud"><path d="M232 46a16 16 0 0 1 31-5 13 13 0 0 1 9 25h-41a11 11 0 0 1 1-20z"/><path class="x" d="M236 34 272 72"/></g>'
      + '<rect class="scr" x="52" y="62" width="196" height="122" rx="10"/><path class="base" d="M30 192h240l-14 14H44z"/>'
      + '<circle class="core" cx="150" cy="123" r="16"/></svg><canvas class="al-orbit"></canvas>'
      + '<figcaption>Everything happens inside the machine. Nothing is sent to the cloud.</figcaption></figure>'
      + featNote(['Powerful on-device AI', 'Private by design'])
      + '</div></div></div>' + folio(3) + '</section>';
  }
  function controlHTML() {
    var files = [['brief.txt', 'doc'], ['IMG_2041.jpg', 'img'], ['budget.csv', 'sheet'], ['notes.md', 'doc']];
    return '<section class="al-sec al-control" id="al-control"><div class="al-wrap">'
      + chapHead('II', 'App control & file modification', 'Your apps, *in good hands.*', 'Tell Almandine what you need and it works across your apps and files for you: renaming, editing, tidying.', 'right')
      + '<div class="al-desk al-rv" aria-label="Illustration: Almandine renaming a file and editing a document">'
      + '<div class="al-prompt"><span class="dot"></span><span class="tx"></span><span class="car"></span></div>'
      + '<div class="al-app files"><div class="al-wbar"><i></i><i></i><i></i><b>Files</b></div><ul>'
      + files.map(function (f, i) { return '<li data-i="' + i + '"><span class="ic ' + f[1] + '"></span><span class="nm">' + esc(f[0]) + '</span><span class="ok">Renamed</span></li>'; }).join('')
      + '</ul></div>'
      + '<div class="al-app doc"><div class="al-wbar"><i></i><i></i><i></i><b>brief.txt</b></div><div class="al-doc">'
      + '<p class="h"><span class="w">Atlas</span> <span class="w fix">brife</span></p><p class="ln"></p><p class="ln"></p><p class="ln s"></p><p class="ln"></p><p class="ln s2"></p></div></div>'
      + '<div class="al-done"><i></i>Done, on this machine</div>'
      + '<svg class="al-cursor" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 2l15 9-6.5 1.6L16 20l-3 1.4-3.4-7.4L4 18z"/></svg><span class="al-click"></span>'
      + '</div><p class="al-ill">Illustration</p>'
      + featNote(['App control', 'File modification'])
      + '</div>' + folio(4) + '</section>';
  }
  function agentsHTML() {
    var N = [['When', 'A new file lands in a folder'], ['Agent', 'Reads it and works out what it is'], ['Do', 'Gives it a clear name'], ['Do', 'Files it in the right project'], ['Then', 'Lets you know it’s done']];
    return '<section class="al-sec al-agents" id="al-agents"><div class="al-wrap">'
      + chapHead('III', 'Agents & automations', 'Set it once. *Let it run.*', 'Agents take on tasks for you. Automations turn the work you repeat into something that simply happens.')
      + '<div class="al-flow al-rv"><svg class="al-wires" aria-hidden="true"></svg>'
      + N.map(function (n, i) { return '<div class="al-node n' + i + '"><span class="k">' + esc(n[0]) + '</span><span class="t">' + esc(n[1]) + '</span><span class="port in"></span><span class="port out"></span></div>'; }).join('')
      + '</div><p class="al-ill">Illustrative automation</p>'
      + featNote(['Agents', 'Automations'])
      + '</div>' + folio(5) + '</section>';
  }
  function projectsHTML() {
    var F = [['Thesis', ['chapter-1.docx', 'sources.pdf', 'outline.md']], ['Website', ['homepage.html', 'logo.svg', 'copy.txt']], ['Artwork', ['cover.png', 'palette.ase', 'tracklist.txt']], ['Home', ['budget.csv', 'receipts', 'plans.pdf']]];
    return '<section class="al-sec al-projects" id="al-projects"><div class="al-wrap al-proj-grid">'
      + '<div>' + chapHead('IV', 'Project folders', 'Every project, *beautifully filed.*', 'Keep related work together in project folders, so each project has a place of its own.') + featNote(['Project folders']) + '</div>'
      + '<div class="al-folders" aria-label="Illustration: project folders">'
      + F.map(function (f, i) { return '<div class="al-folder f' + i + '"><span class="tab">' + esc(f[0]) + '</span><div class="sheets">' + f[1].map(function (s) { return '<span>' + esc(s) + '</span>'; }).join('') + '</div><div class="front"><b>' + esc(f[0]) + '</b><i></i></div></div>'; }).join('')
      + '</div></div>' + folio(6) + '</section>';
  }
  function craftHTML() {
    var code = ['<i class="k">function</i> <i class="f">tidy</i>(folder) {', '  <i class="k">for</i> (<i class="k">const</i> file <i class="k">of</i> folder.files) {', '    file.rename(<i class="f">clearName</i>(file));', '  }', '  <i class="k">return</i> folder;', '}'];
    return '<section class="al-sec al-craft" id="al-craft"><div class="al-wrap">'
      + chapHead('V', 'Design, coding, maths and more', 'Three crafts. *One desk.*', 'Design capability, coding and maths sit side by side, and that is only the start.', 'center')
      + '<div class="al-gate">'
      + '<article class="al-leaf l0"><p class="al-leaf-k">Design</p><div class="al-art"><span class="sh c"></span><span class="sh r"></span><span class="sh t"></span><span class="sel"><i></i><i></i><i></i><i></i></span></div>'
      + '<div class="al-sw"><i></i><i></i><i></i><i></i><i></i></div><p class="al-leaf-d">' + esc(featsFor('Design')[1]) + '</p></article>'
      + '<article class="al-leaf l1"><p class="al-leaf-k">Coding</p><pre class="al-code">' + code.map(function (l, i) { return '<span class="cl" style="--i:' + i + '">' + l + '</span>'; }).join('') + '</pre>'
      + '<p class="al-leaf-d">' + esc(featsFor('Coding')[1]) + '</p></article>'
      + '<article class="al-leaf l2"><p class="al-leaf-k">Maths</p><div class="al-math"><p style="--i:0">2x + 6 = 14</p><p style="--i:1">2x = 8</p><p class="ans" style="--i:2">x = 4</p></div>'
      + '<svg class="al-plot" viewBox="0 0 200 80" aria-hidden="true"><path class="ax" d="M0 40H200M100 0V80"/><path class="cv" pathLength="1" d="M0 40 C 25 0, 50 0, 75 40 S 125 80, 150 40 S 190 4, 200 14"/></svg>'
      + '<p class="al-leaf-d">' + esc(featsFor('Maths')[1]) + '</p></article>'
      + '</div><p class="al-more al-rv"><span>&amp;</span> more. ' + esc(featsFor('And more')[1]) + '</p>'
      + '</div>' + folio(7) + '</section>';
  }
  function insightHTML() {
    var bars = [62, 40, 78, 52, 88, 46, 70];
    return '<section class="al-sec al-insight" id="al-insight"><div class="al-wrap">'
      + chapHead('VI', 'Detailed analytics & system information', 'Know your machine, *in detail.*', 'Detailed analytics in clear charts, and detailed information about your system, collected in one place.', 'right')
      + '<div class="al-dash" aria-label="Illustrative charts">'
      + '<figure class="al-card wide al-rv"><figcaption>Activity</figcaption><svg viewBox="0 0 400 140" preserveAspectRatio="none"><path class="grid" d="M0 35H400M0 70H400M0 105H400"/>'
      + '<path class="area" d="M0 120 C40 96 70 104 100 80 S160 30 200 52 S270 98 300 60 S370 24 400 34 V140 H0Z"/><path class="ln" pathLength="1" d="M0 120 C40 96 70 104 100 80 S160 30 200 52 S270 98 300 60 S370 24 400 34"/></svg></figure>'
      + '<figure class="al-card al-rv"><figcaption>Usage by area</figcaption><div class="al-bars">' + bars.map(function (b, i) { return '<i style="--h:' + b + '%;--i:' + i + '"></i>'; }).join('') + '</div></figure>'
      + '<figure class="al-card al-rv"><figcaption>Storage</figcaption><svg class="al-ring" viewBox="0 0 120 120"><circle class="bgc" cx="60" cy="60" r="46"/><circle class="fg" pathLength="1" cx="60" cy="60" r="46"/><circle class="fg2" pathLength="1" cx="60" cy="60" r="34"/></svg></figure>'
      + '<figure class="al-card list al-rv"><figcaption>System</figcaption><ul>'
      + ['Processor', 'Memory', 'Graphics', 'Storage', 'Display', 'Battery'].map(function (s, i) { return '<li style="--i:' + i + '"><span>' + s + '</span><b><i></i></b></li>'; }).join('')
      + '</ul></figure></div><p class="al-ill">Illustrative data</p>'
      + featNote(['Detailed analytics', 'System information'])
      + '</div>' + folio(8) + '</section>';
  }
  function tunedHTML() {
    var R = ['Processor', 'Memory', 'Graphics', 'Storage', 'Display', 'Battery'];
    return '<section class="al-sec al-tuned" id="al-tuned"><div class="al-wrap al-tuned-grid">'
      + '<div>' + chapHead('VII', 'Tuned to each laptop', 'Made to measure, *like tailoring.*', 'Almandine is tuned to the laptop it runs on, rather than one setting for every machine.') + '</div>'
      + '<div class="al-readout al-rv" aria-label="Illustration: hardware readout">'
      + '<svg class="al-lap" viewBox="0 0 300 180" aria-hidden="true"><rect class="shell" x="40" y="14" width="220" height="136" rx="10"/><path class="shell" d="M14 158h272l-12 12H26z"/>'
      + '<rect class="pt p0" x="128" y="58" width="44" height="44" rx="5"/><rect class="pt p1" x="70" y="40" width="40" height="12" rx="3"/><rect class="pt p1" x="70" y="58" width="40" height="12" rx="3"/>'
      + '<rect class="pt p2" x="190" y="40" width="44" height="30" rx="4"/><rect class="pt p3" x="190" y="82" width="44" height="18" rx="3"/><rect class="pt p4" x="52" y="26" width="196" height="112" rx="6"/><rect class="pt p5" x="70" y="96" width="44" height="30" rx="4"/>'
      + '<rect class="scan" x="40" y="14" width="3" height="136"/></svg>'
      + '<ol class="al-rows">' + R.map(function (r, i) { return '<li data-i="' + i + '"><span>' + r + '</span><span class="lead"></span><span class="res"><b class="rd">reading</b><b class="ok">read</b></span></li>'; }).join('')
      + '<li class="fin"><span>Profile</span><span class="lead"></span><span class="res"><b class="ok">tuned to this laptop</b></span></li></ol></div>'
      + '</div>' + folio(9) + '</section>';
  }
  function ergoHTML(kit) {
    var T = [['Chat', 1], ['Files', 5], ['Agents', 7], ['Projects', 3], ['Analytics', 6], ['System', 2]];
    return '<section class="al-sec al-ergo" id="al-ergo"><div class="al-wrap">'
      + chapHead('VIII', 'Ergonomic UI', 'Everything, *within easy reach.*', 'An interface made to be comfortable to use. Move across it and what you need comes to meet you.', 'center')
      + '<div class="al-reach al-rv" aria-label="Illustration: interface tiles that grow toward the pointer"><span class="al-pt"></span><div class="al-tiles">'
      + T.map(function (t) { return '<div class="al-tile"><span class="ic">' + kit.glyph(t[1]) + '</span><b>' + t[0] + '</b></div>'; }).join('')
      + '</div></div><p class="al-ill">Illustration</p>'
      + featNote(['Ergonomic UI'])
      + '</div>' + folio(10) + '</section>';
  }
  function indexHTML() {
    var n = 0;
    return '<section class="al-sec al-index" id="al-index"><div class="al-wrap">'
      + '<header class="al-ch center"><span class="al-num" aria-hidden="true">IX</span><p class="al-kick">The full index</p><h2 class="al-h al-split">Everything in <em class="al-gx">Almandine PC.</em></h2></header>'
      + '<div class="al-idx">' + FEATS.map(function (g) {
        return '<div class="al-grp al-rv"><h3>' + esc(g.g) + '</h3>' + g.items.map(function (f) { n++; return '<div class="al-it"><span class="n">' + (n < 10 ? '0' : '') + n + '</span><div><h4>' + esc(f[0]) + '</h4><p>' + esc(f[1]) + '</p></div></div>'; }).join('') + '</div>';
      }).join('') + '</div></div>' + folio(11) + '</section>';
  }
  function ctaHTML(p, api) {
    return '<section class="al-sec al-end" id="al-end"><div class="al-shards" aria-hidden="true">' + [0, 1, 2, 3, 4, 5, 6, 7].map(function (i) { return '<i style="--i:' + i + '"></i>'; }).join('') + '</div>'
      + '<div class="al-end-in"><div class="al-end-badge">' + api.iconSlot(p, 'pcta-badge') + '</div>'
      + '<p class="al-kick">' + STATUS + '</p><h2 class="al-end-h al-split" style="' + api.nstyle(p) + '">Almandine <em class="al-gx">PC.</em></h2>'
      + '<p class="al-end-t al-rv">' + esc(p.tagline || '') + '</p>'
      + '<div class="al-cta-row al-rv">' + api.dlPill(p) + (p.counter ? '<span class="counter"><svg viewBox="0 0 24 24"><path d="M12 4v10M8 11l4 3 4-3M5 19h14"/></svg><b>' + esc(p.counter.downloads) + '</b></span>' : '') + '<button class="cta cta-ghost" data-nav="home"><svg viewBox="0 0 24 24" style="transform:scaleX(-1)"><use href="#i-arr"/></svg><span>Return home</span></button></div>'
      + (p.counter ? '<div class="al-end-count al-rv p2-count"><div class="odo" data-to="' + esc(p.counter.downloads) + '"></div><p>downloads and counting</p></div>' : '')
      + '<p class="al-end-note al-rv">In the works at BlackLemon Studios.</p></div></section>';
  }

  /* ---------------- behaviours ---------------- */
  function heroGem(body, kit, ctx) {
    var cv = body.querySelector('.al-gem'); if (!cv || !window.THREE) return;
    var gem; try { gem = Gem(cv); } catch (e) { cv.style.display = 'none'; return; }
    ctx.cleanup(function () { gem.dispose(); });
    var T = gem.T, v4 = [new T.Vector3(), new T.Vector3(), new T.Vector3(), new T.Vector3()], eul = new T.Euler(), vis = true, mx = 0, my = 0, smx = 0, smy = 0;
    function size() { var r = cv.getBoundingClientRect(); gem.resize(r.width, r.height); }
    function draw(t) {
      smx += (mx - smx) * .05; smy += (my - smy) * .05;
      eul.set(.42 + smy * .4, t * .00025 + smx * .8, .1);
      var s = gem.halfH() * .72 * Math.min(1, gem.aspect());
      for (var i = 0; i < 12; i++) { var P = gem.parts[i]; for (var k = 0; k < 4; k++) v4[k].copy(P.base[k]).applyEuler(eul).multiplyScalar(s); gem.place(i, v4, .92, .5, 0); }
      gem.light(t * .0008); gem.render();
    }
    onSize(ctx, cv, function () { size(); if (kit.reduce) draw(1800); });
    if (kit.reduce) return;
    if (kit.fine) ctx.on(window, 'pointermove', function (e) { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; }, { passive: true });
    watch(ctx, cv, function () { vis = true; }, function () { vis = false; }, 0);
    ctx.raf(function (t) { if (vis) draw(t); });
  }

  function chatDemo(body, kit, ctx) {
    var box = body.querySelector('.al-chat'); if (!box) return;
    var M = [['me', 'Summarise the notes in my Thesis folder.'],
      ['ai', 'Here’s a short summary of your Thesis notes. Written on this machine; nothing left it.', 'Thesis · project folder'],
      ['me', 'Turn that into a checklist for this week.'],
      ['ai', '<ul><li>Finish the chapter outline</li><li>Check the sources list</li><li>Tidy the figures folder</li></ul>', 'On-device']];
    box.innerHTML = M.map(function (m) { return '<div class="al-msg ' + m[0] + '"><div class="b">' + (m[0] === 'ai' && m[1].charAt(0) === '<' ? m[1] : esc(m[1])) + '</div>' + (m[2] ? '<span class="tag">' + esc(m[2]) + '</span>' : '') + '</div>'; }).join('')
      + '<div class="al-typing"><i></i><i></i><i></i></div>';
    var msgs = [].slice.call(box.querySelectorAll('.al-msg')), typing = box.querySelector('.al-typing'), tm = timers(ctx), running = false;
    if (kit.reduce) { msgs.forEach(function (m) { m.classList.add('show'); }); return; }
    function run() {
      if (running) return; running = true; tm.clear();
      msgs.forEach(function (m) { m.classList.remove('show'); }); typing.classList.remove('show');
      var t = 300;
      msgs.forEach(function (m, i) {
        if (i % 2 === 1) { tm.set(function () { typing.classList.add('show'); }, t); t += 1100; tm.set(function () { typing.classList.remove('show'); m.classList.add('show'); }, t); t += 1500; }
        else { tm.set(function () { m.classList.add('show'); }, t); t += 900; }
      });
      tm.set(function () { running = false; run(); }, t + 5200);
    }
    watch(ctx, box, run, function () { running = false; tm.clear(); }, .3);
  }

  function orbitDots(body, kit, ctx) {
    var cv = body.querySelector('.al-orbit'); if (!cv) return;
    var g = cv.getContext('2d'), vis = false, dpr = Math.min(window.devicePixelRatio || 1, 2), W = 0, H = 0, pts = [];
    for (var i = 0; i < 26; i++) pts.push({ a: Math.random() * 6.28, r: .25 + Math.random() * .7, s: (.4 + Math.random()) * (Math.random() < .5 ? -1 : 1), z: Math.random() });
    function size() { var r = cv.getBoundingClientRect(); W = r.width; H = r.height; cv.width = Math.max(1, W * dpr); cv.height = Math.max(1, H * dpr); }
    function draw(t) {
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
      var sx = W / 320, sy = H / 220, cx = 150 * sx, cy = 123 * sy, rx = 88 * sx, ry = 50 * sy;
      for (var i = 0; i < pts.length; i++) { var p = pts[i], a = p.a + t * .0004 * p.s, x = cx + Math.cos(a) * rx * p.r, y = cy + Math.sin(a) * ry * p.r;
        g.fillStyle = 'rgba(255,' + (140 + p.z * 80 | 0) + ',' + (170 + p.z * 50 | 0) + ',' + (.5 + p.z * .5).toFixed(2) + ')'; g.beginPath(); g.arc(x, y, 1.4 + p.z * 1.8, 0, 6.283); g.fill(); }
    }
    onSize(ctx, cv, function () { size(); if (kit.reduce) draw(0); });
    if (kit.reduce) return;
    watch(ctx, cv, function () { vis = true; }, function () { vis = false; }, 0);
    ctx.raf(function (t) { if (vis) draw(t); });
  }

  function controlDemo(body, kit, ctx) {
    var desk = body.querySelector('.al-desk'); if (!desk) return;
    var tx = desk.querySelector('.al-prompt .tx'), cur = desk.querySelector('.al-cursor'), clk = desk.querySelector('.al-click'), done = desk.querySelector('.al-done');
    var row = desk.querySelector('.files li[data-i="1"]'), nm = row.querySelector('.nm'), fix = desk.querySelector('.al-doc .fix'), tm = timers(ctx), running = false, cp = [0, 0];
    var PROMPT = 'Rename the cover photo, then fix the typo in brief.txt';
    function finalState() { tx.textContent = PROMPT; nm.textContent = 'atlas-cover.jpg'; row.classList.add('renamed'); fix.textContent = 'brief'; fix.classList.add('fixed'); done.classList.add('show'); cur.style.opacity = 0; }
    if (kit.reduce) { finalState(); return; }
    function at(el, dx, dy) { var a = desk.getBoundingClientRect(), b = el.getBoundingClientRect(); return [b.left - a.left + (dx == null ? b.width * .5 : dx), b.top - a.top + (dy == null ? b.height * .55 : dy)]; }
    function move(pt) { cp = pt; cur.style.transform = 'translate(' + pt[0].toFixed(0) + 'px,' + pt[1].toFixed(0) + 'px)'; }
    function click() { clk.style.left = cp[0] + 'px'; clk.style.top = cp[1] + 'px'; clk.classList.remove('go'); void clk.offsetWidth; clk.classList.add('go'); }
    function type(el, s, speed, t0) { for (var i = 1; i <= s.length; i++) (function (k) { tm.set(function () { el.textContent = s.slice(0, k); }, t0 + k * speed); })(i); return t0 + s.length * speed; }
    function erase(el, s, speed, t0) { for (var i = s.length - 1; i >= 0; i--) (function (k) { tm.set(function () { el.textContent = s.slice(0, k); }, t0 + (s.length - k) * speed); })(i); return t0 + s.length * speed; }
    function reset() {
      tx.textContent = ''; nm.textContent = 'IMG_2041.jpg'; row.classList.remove('renamed', 'sel', 'edit'); fix.textContent = 'brife'; fix.classList.remove('fixed', 'sel');
      done.classList.remove('show'); cur.style.transition = 'none'; cur.style.opacity = 1; move([desk.clientWidth * .55, desk.clientHeight * .92]); void cur.offsetWidth; cur.style.transition = '';
    }
    function run() {
      if (running) return; running = true; tm.clear(); reset();
      var t = type(tx, PROMPT, 34, 300) + 400;
      tm.set(function () { move(at(nm, 14)); }, t); t += 1000;
      tm.set(function () { click(); row.classList.add('sel'); }, t); t += 450;
      tm.set(function () { row.classList.add('edit'); }, t); t += 250;
      t = erase(nm, 'IMG_2041.jpg', 40, t) + 120;
      t = type(nm, 'atlas-cover.jpg', 55, t) + 300;
      tm.set(function () { row.classList.remove('edit'); row.classList.add('renamed'); }, t); t += 900;
      tm.set(function () { move(at(fix, 8)); }, t); t += 1000;
      tm.set(function () { click(); fix.classList.add('sel'); }, t); t += 600;
      tm.set(function () { fix.classList.remove('sel'); }, t);
      t = erase(fix, 'brife', 60, t) + 100;
      t = type(fix, 'brief', 70, t) + 200;
      tm.set(function () { fix.classList.add('fixed'); }, t); t += 500;
      tm.set(function () { done.classList.add('show'); move([desk.clientWidth * .55, desk.clientHeight * .92]); }, t); t += 3600;
      tm.set(function () { running = false; run(); }, t);
    }
    watch(ctx, desk, run, function () { running = false; tm.clear(); }, .35);
  }

  function flowDemo(body, kit, ctx) {
    var flow = body.querySelector('.al-flow'); if (!flow) return;
    var svg = flow.querySelector('.al-wires'), nodes = [].slice.call(flow.querySelectorAll('.al-node')), E = [[0, 1], [1, 2], [1, 3], [2, 4], [3, 4]];
    var NS = 'http://www.w3.org/2000/svg', paths = [], lens = [], pulses = [], prog = kit.reduce ? 1 : 0, vis = false;
    E.forEach(function () {
      var bgp = document.createElementNS(NS, 'path'); bgp.setAttribute('class', 'bgw'); svg.appendChild(bgp);
      var pth = document.createElementNS(NS, 'path'); pth.setAttribute('class', 'w'); svg.appendChild(pth); paths.push([bgp, pth]);
      var c = document.createElementNS(NS, 'circle'); c.setAttribute('r', '4'); c.setAttribute('class', 'pulse'); svg.appendChild(c); pulses.push(c);
    });
    function geom() {
      var fr = flow.getBoundingClientRect(); if (!fr.width) return;
      svg.setAttribute('viewBox', '0 0 ' + fr.width.toFixed(0) + ' ' + fr.height.toFixed(0));
      E.forEach(function (e, i) {
        var a = nodes[e[0]].getBoundingClientRect(), b = nodes[e[1]].getBoundingClientRect(), d;
        if (b.left < a.right - 4) {
          var x1 = a.left + a.width / 2 - fr.left, y1 = a.bottom - fr.top, x2 = b.left + b.width / 2 - fr.left, y2 = b.top - fr.top, my = (y2 - y1) / 2;
          d = 'M' + x1 + ' ' + y1 + ' C' + x1 + ' ' + (y1 + my) + ' ' + x2 + ' ' + (y2 - my) + ' ' + x2 + ' ' + y2;
        } else {
          var X1 = a.right - fr.left, Y1 = a.top + a.height / 2 - fr.top, X2 = b.left - fr.left, Y2 = b.top + b.height / 2 - fr.top, mx = (X2 - X1) / 2;
          d = 'M' + X1 + ' ' + Y1 + ' C' + (X1 + mx) + ' ' + Y1 + ' ' + (X2 - mx) + ' ' + Y2 + ' ' + X2 + ' ' + Y2;
        }
        paths[i][0].setAttribute('d', d); paths[i][1].setAttribute('d', d);
        lens[i] = paths[i][1].getTotalLength(); paths[i][1].style.strokeDasharray = lens[i] + ' ' + lens[i];
      });
      apply();
    }
    function apply() {
      var order = [0, 1, 1, 2, 2];
      E.forEach(function (e, i) { var k = seg(prog, .1 + order[i] * .26, .34 + order[i] * .26); paths[i][1].style.strokeDashoffset = ((lens[i] || 0) * (1 - k)).toFixed(1); });
      nodes.forEach(function (n, i) { var th = [0, .3, .56, .56, .86][i]; n.classList.toggle('on', prog >= th); });
      flow.classList.toggle('live', prog >= .98);
    }
    onSize(ctx, flow, geom);
    if (window.ScrollTrigger) { ScrollTrigger.addEventListener('refresh', geom); ctx.cleanup(function () { ScrollTrigger.removeEventListener('refresh', geom); }); }
    if (!kit.reduce) ctx.gsap(function () {
      ScrollTrigger.create({ trigger: flow, start: 'top 80%', end: 'bottom 55%', scrub: .6, onUpdate: function (s) { prog = s.progress; apply(); } });
    }, flow);
    watch(ctx, flow, function () { vis = true; }, function () { vis = false; }, 0);
    ctx.raf(function (t) {
      if (!vis || prog < .98 || kit.reduce) { if (pulses[0].style.opacity !== '0') pulses.forEach(function (c) { c.style.opacity = 0; }); return; }
      pulses.forEach(function (c, i) { var L = lens[i] || 0; if (!L) return; var k = ((t / 1600) + i * .23) % 1, pt = paths[i][1].getPointAtLength(L * k); c.setAttribute('cx', pt.x.toFixed(1)); c.setAttribute('cy', pt.y.toFixed(1)); c.style.opacity = Math.sin(k * Math.PI).toFixed(2); });
    });
  }

  function foldersDemo(body, kit, ctx) {
    var stage = body.querySelector('.al-folders'); if (!stage) return;
    var F = [].slice.call(stage.querySelectorAll('.al-folder')), fp = kit.reduce ? 1 : 0;
    function apply() {
      var w = stage.clientWidth, mob = w < 560;
      F.forEach(function (f, i) {
        var k = i - 1.5, x = (mob ? k * w * .06 : k * w * .18) * fp, y = (mob ? i * 46 * fp : Math.abs(k) * 16 * fp) + (1 - fp) * i * -8, r = (mob ? k * 2.5 : k * 7) * fp;
        f.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) rotate(' + r.toFixed(2) + 'deg)';
        f.classList.toggle('open', fp > .7);
      });
    }
    apply(); onSize(ctx, stage, apply);
    if (!kit.reduce) ctx.gsap(function () {
      ScrollTrigger.create({ trigger: stage, start: 'top 85%', end: 'center 45%', scrub: .7, onUpdate: function (s) { fp = eo3(s.progress); apply(); } });
    }, stage);
  }

  function gateDemo(body, kit, ctx) {
    var gate = body.querySelector('.al-gate'); if (!gate) return;
    watch(ctx, gate, function () { gate.classList.add('live'); }, function () { gate.classList.remove('live'); }, .1);
    if (kit.reduce) return;
    ctx.gsap(function () {
      var mm = gsap.matchMedia();
      mm.add('(min-width: 861px)', function () {
        var L = gate.querySelectorAll('.al-leaf');
        var tl = gsap.timeline({ scrollTrigger: { trigger: gate, start: 'top 90%', end: 'center 55%', scrub: .8 } });
        tl.fromTo(L[0], { rotateY: 78, opacity: .35 }, { rotateY: 0, opacity: 1, ease: 'none' }, 0)
          .fromTo(L[2], { rotateY: -78, opacity: .35 }, { rotateY: 0, opacity: 1, ease: 'none' }, 0)
          .fromTo(L[1], { scale: .9, y: 30 }, { scale: 1, y: 0, ease: 'none' }, 0);
      });
      mm.add('(max-width: 860px)', function () {
        gate.querySelectorAll('.al-leaf').forEach(function (l) {
          gsap.fromTo(l, { rotateX: 35, opacity: 0, y: 40 }, { rotateX: 0, opacity: 1, y: 0, duration: 1.1, ease: 'power3.out', scrollTrigger: { trigger: l, start: 'top 88%' } });
        });
      });
    }, gate);
  }

  function readoutDemo(body, kit, ctx) {
    var ro = body.querySelector('.al-readout'); if (!ro) return;
    var rows = [].slice.call(ro.querySelectorAll('.al-rows li')), tm = timers(ctx);
    function all() { rows.forEach(function (r) { r.classList.add('ok'); }); ro.classList.add('done'); }
    if (kit.reduce) { all(); return; }
    ctx.inView(ro, function () {
      ro.classList.add('scan');
      rows.forEach(function (r, i) {
        tm.set(function () { r.classList.add('rd'); ro.setAttribute('data-pt', String(i)); }, 300 + i * 650);
        tm.set(function () { r.classList.remove('rd'); r.classList.add('ok'); }, 300 + i * 650 + 520);
      });
      tm.set(function () { ro.classList.add('done'); ro.removeAttribute('data-pt'); }, 300 + rows.length * 650 + 200);
    }, .35);
  }

  function reachDemo(body, kit, ctx) {
    var area = body.querySelector('.al-reach'); if (!area) return;
    var tiles = [].slice.call(area.querySelectorAll('.al-tile')), dot = area.querySelector('.al-pt'), vis = false, user = 0, px = .5, py = .5;
    if (kit.reduce) return;
    function apply(x, y) {
      var a = area.getBoundingClientRect(), R = Math.max(150, a.width * .22);
      dot.style.transform = 'translate(' + x.toFixed(0) + 'px,' + y.toFixed(0) + 'px)';
      tiles.forEach(function (t) { var cx = t.offsetLeft + t.offsetWidth / 2 + t.parentNode.offsetLeft, cy = t.offsetTop + t.offsetHeight / 2 + t.parentNode.offsetTop, d = Math.hypot(cx - x, cy - y), k = Math.max(0, 1 - d / R);
        t.style.transform = 'scale(' + (1 + .22 * k * k).toFixed(3) + ')'; t.style.setProperty('--k', k.toFixed(3)); });
    }
    if (kit.fine) {
      area.addEventListener('pointermove', function (e) { var a = area.getBoundingClientRect(); px = (e.clientX - a.left) / a.width; py = (e.clientY - a.top) / a.height; user = 1; area.classList.add('user'); });
      area.addEventListener('pointerleave', function () { user = 0; area.classList.remove('user'); });
    }
    watch(ctx, area, function () { vis = true; }, function () { vis = false; }, 0);
    ctx.raf(function (t) {
      if (!vis) return;
      var w = area.clientWidth, h = area.clientHeight, x, y;
      if (user) { x = px * w; y = py * h; }
      else { x = (.5 + Math.sin(t * .00055) * .4) * w; y = (.5 + Math.sin(t * .0009 + 1) * .32) * h; }
      apply(x, y);
    });
  }

  function insightDemo(body, kit, ctx) {
    var d = body.querySelector('.al-dash'); if (!d) return;
    if (kit.reduce) { d.classList.add('drawn'); return; }
    ctx.inView(d, function () { d.classList.add('drawn'); }, .2);
  }

  function scrollFx(body, kit, ctx) {
    body.querySelectorAll('[data-go]').forEach(function (b) {
      b.addEventListener('click', function () { var el = document.getElementById(b.getAttribute('data-go')); if (el) el.scrollIntoView({ behavior: kit.reduce ? 'auto' : 'smooth', block: 'start' }); });
    });
    if (kit.reduce) return;
    ctx.gsap(function () {
      body.querySelectorAll('.al-split').forEach(function (h) {
        gsap.from(kit.splitReveal(h), { yPercent: 115, duration: 1.2, stagger: .06, ease: 'power4.out', scrollTrigger: { trigger: h, start: 'top 88%' } });
      });
      gsap.set(body.querySelectorAll('.al-rv'), { opacity: 0, y: 36 });
      ScrollTrigger.batch(body.querySelectorAll('.al-rv'), { start: 'top 92%', once: true,
        onEnter: function (els) { gsap.to(els, { opacity: 1, y: 0, duration: 1.1, stagger: .08, ease: 'power3.out', overwrite: true }); } });
      body.querySelectorAll('.al-num').forEach(function (n) {
        gsap.fromTo(n, { yPercent: 18 }, { yPercent: -18, ease: 'none', scrollTrigger: { trigger: n.parentNode, start: 'top bottom', end: 'bottom top', scrub: true } });
      });
      body.querySelectorAll('.al-kick').forEach(function (k) { ScrollTrigger.create({ trigger: k, start: 'top 92%', once: true, onEnter: function () { k.classList.add('lit'); } }); });
      var hero = body.querySelector('.al-hero');
      gsap.to(body.querySelector('.al-hero-copy'), { y: -80, opacity: .1, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
      gsap.to(body.querySelector('.al-hero-gem'), { y: 90, scale: .92, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
      var end = body.querySelector('.al-end');
      gsap.fromTo(end.querySelector('.al-shards'), { scale: .7, rotate: -20, opacity: 0 }, { scale: 1, rotate: 0, opacity: 1, ease: 'none', scrollTrigger: { trigger: end, start: 'top bottom', end: 'center center', scrub: true } });
    }, body);
  }

  window.BLApps['almandinepc'] = {
    intro: intro,
    render: function (body, p, api, kit, ctx) {
      STATUS = kit.esc(p.available === 'yes' ? 'Available now' : 'Coming soon');
      body.innerHTML = heroHTML(p, api) + contentsHTML(p) + aiHTML() + controlHTML() + agentsHTML() + projectsHTML()
        + craftHTML() + insightHTML() + tunedHTML() + ergoHTML(kit) + indexHTML() + ctaHTML(p, api);
      if (kit.reduce) body.classList.add('al-reduce');
      heroGem(body, kit, ctx);
      chatDemo(body, kit, ctx);
      orbitDots(body, kit, ctx);
      controlDemo(body, kit, ctx);
      flowDemo(body, kit, ctx);
      foldersDemo(body, kit, ctx);
      gateDemo(body, kit, ctx);
      insightDemo(body, kit, ctx);
      readoutDemo(body, kit, ctx);
      reachDemo(body, kit, ctx);
      scrollFx(body, kit, ctx);
      if (window.gsap && window.ScrollTrigger) ctx.gsap(function () { body.querySelectorAll('.al-end-count .odo').forEach(kit.odometer); }, body);
    }
  };
})();
