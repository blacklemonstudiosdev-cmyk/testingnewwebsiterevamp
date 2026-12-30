/* image-tailor: bespoke product page. Registered as window.BLApps['image-tailor']. See assets/apps/README.md.
   Concept: "editor workspace". The page behaves like the editor itself: a tool bar follows you and each
   section switches on one tool (grade, crop + upscale, canvas, layers, background removal, type, collaborate, export).
   Every image is generated (canvas), there are no photos. */
(function () {
  'use strict';
  window.BLApps = window.BLApps || {};

  /* ------------------------------------------------------------------ helpers */
  function ss(a, b, x) { var t = (x - a) / (b - a); t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function fit(c, max) {
    var r = c.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, max || 2);
    var w = Math.max(2, Math.round(r.width * d)), h = Math.max(2, Math.round(r.height * d));
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    return { w: w, h: h, d: d };
  }
  function homeBtn() { return '<button class="cta cta-ghost" data-nav="home"><svg viewBox="0 0 24 24" style="transform:scaleX(-1)"><use href="#i-arr"/></svg><span>Return home</span></button>'; }

  /* ------------------------------------------------------------------ the generated image */
  var PAL = {
    graded: { sky: ['#121845', '#57287a', '#d84a7c', '#ffb469'], sun: '#fff2c9', glow: '255,186,120', far: '#8b4b8f', mid: '#4b2a6c', near: '#1e1538', tree: '#0c0818', text: '#ffffff' },
    flat:   { sky: ['#33363c', '#43464c', '#5a5d63', '#74777c'], sun: '#c3c5c8', glow: '200,202,206', far: '#55585e', mid: '#45474d', near: '#2d2f33', tree: '#1b1c1f', text: '#d6d7d9' }
  };
  function ridgeY(x, W, H, base, amp, f, ph) { var u = x / W; return H * base - amp * H * (0.62 * Math.sin(u * f + ph) + 0.38 * Math.sin(u * f * 2.3 + ph * 1.7)); }
  function ridge(g, W, H, base, amp, f, ph, col) {
    g.fillStyle = col; g.beginPath(); g.moveTo(0, H);
    for (var i = 0; i <= 80; i++) { var x = W * i / 80; g.lineTo(x, ridgeY(x, W, H, base, amp, f, ph)); }
    g.lineTo(W, H); g.closePath(); g.fill();
  }
  function drawSky(g, W, H, P) {
    var gr = g.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, P.sky[0]); gr.addColorStop(.42, P.sky[1]); gr.addColorStop(.74, P.sky[2]); gr.addColorStop(1, P.sky[3]);
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
  }
  function drawSun(g, W, H, P) {
    var x = W * .64, y = H * .5, gl = g.createRadialGradient(x, y, H * .02, x, y, H * .42);
    gl.addColorStop(0, 'rgba(' + P.glow + ',.75)'); gl.addColorStop(.35, 'rgba(' + P.glow + ',.22)'); gl.addColorStop(1, 'rgba(' + P.glow + ',0)');
    g.fillStyle = gl; g.fillRect(0, 0, W, H);
    g.fillStyle = P.sun; g.beginPath(); g.arc(x, y, H * .085, 0, 6.2832); g.fill();
  }
  function drawHills(g, W, H, P) { ridge(g, W, H, .66, .06, 5.2, 1.1, P.far); ridge(g, W, H, .74, .05, 7.5, 2.6, P.mid); }
  function drawFore(g, W, H, P) {
    ridge(g, W, H, .87, .04, 3.4, 4.2, P.near);
    var x = W * .4, by = ridgeY(x, W, H, .87, .04, 3.4, 4.2) + H * .01;
    g.fillStyle = P.tree; g.fillRect(x - H * .009, by - H * .2, H * .018, H * .2);
    [[0, -.25, .085], [-.065, -.2, .062], [.068, -.19, .058], [.02, -.31, .055]].forEach(function (c) { g.beginPath(); g.arc(x + c[0] * H, by + c[1] * H, c[2] * H, 0, 6.2832); g.fill(); });
  }
  function drawText(g, W, H, P) {
    g.fillStyle = P.text; g.textBaseline = 'top';
    g.font = '700 ' + Math.round(H * .062) + 'px Panchang, "Space Grotesk", sans-serif';
    try { g.letterSpacing = Math.round(H * .012) + 'px'; } catch (e) {}
    g.fillText('GOLDEN HOUR', W * .06, H * .08);
    g.font = '500 ' + Math.round(H * .026) + 'px "Space Grotesk", sans-serif';
    try { g.letterSpacing = Math.round(H * .006) + 'px'; } catch (e) {}
    g.globalAlpha = .7; g.fillText('A STUDY IN LIGHT', W * .06, H * .17); g.globalAlpha = 1;
    try { g.letterSpacing = '0px'; } catch (e) {}
  }
  var LAYERS = [{ n: 'Background', f: drawSky }, { n: 'Sun', f: drawSun }, { n: 'Hills', f: drawHills }, { n: 'Foreground', f: drawFore }, { n: 'Title', f: drawText }];
  function drawScene(g, W, H, P, withText) { drawSky(g, W, H, P); drawSun(g, W, H, P); drawHills(g, W, H, P); drawFore(g, W, H, P); if (withText) drawText(g, W, H, P); }

  /* cached full-resolution renders of the image (3:2) */
  var CACHE = {};
  function sceneCanvas(key) {
    if (CACHE[key]) return CACHE[key];
    var c = document.createElement('canvas'); c.width = 2100; c.height = 1400;
    drawScene(c.getContext('2d'), c.width, c.height, PAL.graded, key === 'text');
    CACHE[key] = c; return c;
  }
  function refreshCache() { CACHE = {}; }
  /* draw a cached scene into g so it covers (W,H) */
  function cover(g, src, W, H, fx, fy) {
    var s = Math.max(W / src.width, H / src.height), w = src.width * s, h = src.height * s;
    g.drawImage(src, (W - w) * (fx == null ? .5 : fx), (H - h) * (fy == null ? .5 : fy), w, h);
  }
  /* a chrome ball that reflects the sunset (the "subject" for background removal) */
  function drawOrb(g, cx, cy, r) {
    var gr = g.createRadialGradient(cx - r * .35, cy - r * .42, r * .04, cx, cy, r);
    gr.addColorStop(0, '#ffffff'); gr.addColorStop(.22, '#e3e8f0'); gr.addColorStop(.58, '#8f98a8'); gr.addColorStop(1, '#262b36');
    g.save(); g.beginPath(); g.arc(cx, cy, r, 0, 6.2832); g.fillStyle = gr; g.fill(); g.clip();
    var rg = g.createLinearGradient(0, cy, 0, cy + r);
    rg.addColorStop(0, 'rgba(255,180,110,0)'); rg.addColorStop(.12, 'rgba(255,150,120,.7)'); rg.addColorStop(.45, 'rgba(150,64,140,.7)'); rg.addColorStop(1, 'rgba(18,12,40,.92)');
    g.fillStyle = rg; g.beginPath(); g.ellipse(cx, cy + r * .58, r * 1.15, r * .64, 0, 0, 6.2832); g.fill();
    g.fillStyle = 'rgba(255,240,210,.85)'; g.beginPath(); g.ellipse(cx + r * .22, cy + r * .02, r * .09, r * .035, 0, 0, 6.2832); g.fill();
    var hl = g.createRadialGradient(cx - r * .4, cy - r * .45, 0, cx - r * .4, cy - r * .45, r * .32);
    hl.addColorStop(0, 'rgba(255,255,255,.95)'); hl.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = hl; g.fillRect(cx - r, cy - r, r * 2, r * 2);
    g.restore();
    g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = Math.max(1, r * .012); g.beginPath(); g.arc(cx, cy, r - g.lineWidth / 2, 0, 6.2832); g.stroke();
  }

  /* ------------------------------------------------------------------ tool icons */
  var ICON = {
    grade: '<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor" stroke="none"/>',
    crop: '<path d="M6 2v16h16M2 6h16v16"/>',
    canvas: '<rect x="3.5" y="3.5" width="17" height="17" rx="1.5"/><path d="M14 20.5l6.5-6.5M17.5 20.5l3-3"/>',
    layers: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 12.5l9 5 9-5"/><path d="M3 16.5l9 5 9-5" opacity=".5"/>',
    cutout: '<path d="M4 20L15 9"/><path d="M17 3v4M15 5h4M20 10v3M18.5 11.5h3M9.5 3v2.5M8.25 4.25h2.5"/>',
    type: '<path d="M5 7V4h14v3M12 4v16M9 20h6"/>',
    collab: '<path d="M5 3l14 7-6.2 1.8L11 18z"/>',
    export: '<path d="M12 15V3M7 8l5-5 5 5M5 13v7h14v-7"/>'
  };
  function ico(k) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICON[k] + '</svg>'; }
  var TOOLS = [['grade', 'Grade'], ['crop', 'Crop + upscale'], ['canvas', 'Canvas'], ['layers', 'Layers'], ['cutout', 'Remove background'], ['type', 'Fonts'], ['collab', 'Collaborate'], ['export', 'Export']];

  /* the owner's feature list, expanded (see report) */
  var FEATS = [
    ['Colour', [['grade', 'Colour grading', 'Shape the colour and mood of an image yourself, from a gentle correction to a full grade.'],
                ['grade', 'Filters', 'Apply a filter to give an image a finished look in one step, then keep refining it.']]],
    ['Frame', [['crop', 'Cropping', 'Trim and reframe an image so the composition lands on what matters.'],
               ['crop', 'Upscaling', 'Scale an image up when your project needs it bigger.'],
               ['canvas', 'Resizable canvas', 'Set the canvas to whatever size the project needs, and resize it as the idea changes.']]],
    ['Compose', [['layers', 'Layers', 'Build a composition from separate layers and work on each one without touching the rest.'],
                 ['cutout', 'Background removal', 'Remove the background from an image and keep just the subject.'],
                 ['type', 'Font upload', 'Upload your own fonts and set text in exactly the typeface your design calls for.']]],
    ['Deliver', [['collab', 'Project collaboration', 'Work on a project together with other people.'],
                 ['export', 'Export in multiple formats', 'Export finished work in the format the job calls for.']]]
  ];

  /* ------------------------------------------------------------------ module */
  window.BLApps['image-tailor'] = {

    /* opening: blank canvas, crop marks, colour grade sweep, layers explode into 3D and snap back */
    intro: function (host, onReveal, kit, p, api) {
      return kit.scrollIntro(host, { vh: 720, flash: '#e9edf3', className: 'intro-image-tailor', build: function (stage) {
        var wrap = document.createElement('div');
        wrap.className = 'app-image-tailor iti';
        wrap.setAttribute('style', kit.stageVars(api.stopsFor(p)));
        wrap.innerHTML = '<div class="iti-cap"><span class="iti-dot"></span><b>Untitled project</b><span class="iti-step">New canvas</span></div>'
          + '<div class="iti-board"><div class="iti-paper"></div><div class="iti-stack">'
          + LAYERS.map(function (l, i) { return '<div class="iti-l" style="--i:' + i + '"><canvas></canvas><em>' + l.n + '</em></div>'; }).join('')
          + '</div><i class="iti-sweep"></i><i class="iti-cm tl"></i><i class="iti-cm tr"></i><i class="iti-cm bl"></i><i class="iti-cm br"></i></div>'
          + '<p class="iti-title" style="' + api.nstyle(p) + '">Image <span>Tailor</span></p>';
        stage.appendChild(wrap);
        var board = wrap.querySelector('.iti-board'), stack = wrap.querySelector('.iti-stack'), sweep = wrap.querySelector('.iti-sweep'),
          step = wrap.querySelector('.iti-step'), title = wrap.querySelector('.iti-title'),
          ls = [].slice.call(wrap.querySelectorAll('.iti-l')), cvs = ls.map(function (l) { return l.querySelector('canvas'); }),
          W = 0, H = 0, lastSw = -1, gap = 0, lastStep = '';
        function size() {
          var bw = Math.min(780, innerWidth * .84, innerHeight * .52 * 1.5);
          W = Math.round(bw); H = Math.round(bw / 1.5); gap = W * .15;
          wrap.style.setProperty('--bw', W + 'px'); wrap.style.setProperty('--bh', H + 'px');
          cvs.forEach(function (c) { fit(c, 2); }); lastSw = -1;
        }
        function paint(sw) {
          cvs.forEach(function (c, i) {
            var g = c.getContext('2d'), w = c.width, h = c.height;
            g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h);
            LAYERS[i].f(g, w, h, PAL.flat);
            if (sw > 0) { g.save(); g.beginPath(); g.rect(0, 0, w * sw, h); g.clip(); LAYERS[i].f(g, w, h, PAL.graded); g.restore(); }
          });
          lastSw = sw;
        }
        size();
        var fontsOk = true;
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (fontsOk) lastSw = -1; });
        return {
          resize: size,
          destroy: function () { fontsOk = false; },
          update: function (pr, t) {
            var a = ss(0, .1, pr), img = ss(.07, .17, pr), sw = ss(.2, .42, pr), sIn = ss(.46, .6, pr), sOut = ss(.74, .84, pr), e = sIn * (1 - sOut), ti = ss(.85, .93, pr);
            wrap.style.setProperty('--a', a.toFixed(3));
            stack.style.opacity = img.toFixed(3); wrap.style.setProperty('--img', img.toFixed(3));
            if (lastSw < 0 || Math.abs(sw - lastSw) > .0015) paint(sw);
            sweep.style.left = (sw * 100).toFixed(2) + '%'; sweep.style.opacity = sw > .002 && sw < .998 ? 1 : 0;
            var wob = Math.sin(t / 1600) * 3 * e, snap = .045 * Math.sin(Math.PI * ss(.82, .9, pr));
            stack.style.transform = 'rotateX(' + (56 * e).toFixed(2) + 'deg) rotateZ(' + (-32 * e + wob).toFixed(2) + 'deg) scale(' + (1 - .2 * e + snap).toFixed(4) + ')';
            ls.forEach(function (l, i) { l.style.transform = 'translateZ(' + ((i - 2) * gap * e).toFixed(1) + 'px)'; l.style.setProperty('--e', e.toFixed(3)); });
            board.style.transform = 'translateY(' + (-ti * H * .12).toFixed(1) + 'px) scale(' + (1 - ti * .08).toFixed(3) + ')';
            title.style.opacity = ti.toFixed(3); title.style.transform = 'translateY(' + ((1 - ti) * 30).toFixed(1) + 'px)';
            var s = pr < .19 ? (pr < .08 ? 'New canvas' : 'Crop') : pr < .44 ? 'Colour grade' : pr < .84 ? 'Layers' : 'Ready';
            if (s !== lastStep) { lastStep = s; step.textContent = s; }
          }
        };
      } }, onReveal);
    },

    render: function (body, p, api, kit, ctx) {
      var R = kit.reduce, esc = kit.esc, ns = api.nstyle(p), root = body.closest('.p2') || body;
      var alive = true; ctx.cleanup(function () { alive = false; root.classList.remove('it-tools-on'); refreshCache(); });
      function visible(el, fn) { // keep a flag in sync with visibility (for render loops)
        if (!('IntersectionObserver' in window)) { fn(true); return; }
        var io = new IntersectionObserver(function (es) { fn(es[0].isIntersecting); }, { rootMargin: '120px 0px' });
        io.observe(el); ctx.cleanup(function () { io.disconnect(); });
      }
      function tag(n, k, label) { return '<p class="it-tag"><i>' + n + '</i>' + ico(k) + '<span>' + label + '</span></p>'; }

      var featCards = FEATS.map(function (grp, gi) {
        return '<div class="it-fgroup"><h3 class="it-fg-h"><i>0' + (gi + 1) + '</i>' + grp[0] + '</h3><div class="it-fg-list">'
          + grp[1].map(function (f) { return '<article class="it-feat"><span class="it-feat-ic">' + ico(f[0]) + '</span><div><h4>' + esc(f[1]) + '</h4><p>' + esc(f[2]) + '</p></div></article>'; }).join('')
          + '</div></div>';
      }).join('');

      body.innerHTML =
        /* ---------- hero: an empty project, the canvas waiting below ---------- */
        '<section class="it-hero">'
      + '<div class="it-paste" aria-hidden="true"></div>'
      + '<div class="it-hero-in">' + api.iconSlot(p, 'px-badge it-badge')
      + '<p class="p2-status p2-rise" style="--d:.1s"><span class="dot"></span>' + esc(p.status || 'Available now') + '</p>'
      + '<h1 class="it-title p2-rise" style="--d:.2s;' + ns + '">Image <span class="gradx shine">Tailor</span></h1>'
      + '<p class="p2-lede">' + kit.animWords(p.tagline || '') + '</p>'
      + '<div class="p2-cta p2-rise" style="--d:.55s">' + api.dlControls(p) + '</div></div>'
      + '<div class="it-hero-art p2-rise" style="--d:.7s" aria-hidden="true"><div class="it-art"><canvas></canvas>'
      + '<i class="h nw"></i><i class="h n"></i><i class="h ne"></i><i class="h e"></i><i class="h se"></i><i class="h s"></i><i class="h sw"></i><i class="h w"></i>'
      + '<span class="it-art-lab">Canvas</span></div></div>'
      + '</section>'

        /* ---------- the workspace: one tool per section ---------- */
      + '<div class="it-work">'
      + '<nav class="it-tools" aria-label="Image Tailor tools">' + TOOLS.map(function (t) { return '<button type="button" data-go="' + t[0] + '" aria-label="' + t[1] + '">' + ico(t[0]) + '<span>' + t[1] + '</span></button>'; }).join('') + '</nav>'

        /* 01 grade */
      + '<section class="it-sec it-grade" data-tool="grade"><div class="it-in it-split">'
      + '<header class="it-hd">' + tag('01', 'grade', 'Colour grading &amp; filters') + '<h2 class="it-h">Grade the light. <span class="gradx">Set the mood.</span></h2>'
      + '<p class="p2-sub">Colour-grade by hand or start from a filter, then refine it until the image feels right. Try it: drag a slider, pick a filter.</p></header>'
      + '<div class="it-win"><div class="it-winbar"><i></i><i></i><i></i><b>Adjust</b></div><div class="it-grade-body">'
      + '<div class="it-grade-cv"><canvas></canvas><button type="button" class="it-hold">Hold to compare</button></div>'
      + '<div class="it-grade-side">'
      + [['warm', 'Warmth'], ['sat', 'Saturation'], ['con', 'Contrast'], ['lum', 'Brightness']].map(function (s) { return '<label class="it-sl"><span>' + s[1] + '<b>0</b></span><input type="range" min="-100" max="100" value="0" data-k="' + s[0] + '"></label>'; }).join('')
      + '<p class="it-mini">Filters</p><div class="it-filters">'
      + [['none', 'Original'], ['mono', 'Mono'], ['warm', 'Ember'], ['cool', 'Frost'], ['fade', 'Fade'], ['punch', 'Punch']].map(function (f, i) { return '<button type="button" data-f="' + f[0] + '"' + (i === 0 ? ' class="on"' : '') + '><canvas></canvas><span>' + f[1] + '</span></button>'; }).join('')
      + '</div></div></div></div></div></section>'

        /* 02 crop + upscale (scroll-driven) */
      + '<section class="it-sec it-crop" data-tool="crop"><div class="it-sticky"><div class="it-in it-crop-in">'
      + '<header class="it-hd">' + tag('02', 'crop', 'Cropping &amp; upscaling') + '<h2 class="it-h">Crop in close. <span class="gradx">Scale it up.</span></h2>'
      + '<p class="p2-sub">Reframe an image around what matters, then upscale the crop when you need it bigger. Keep scrolling: first the crop, then the upscale.</p>'
      + '<div class="it-steps"><span class="on">' + ico('crop') + 'Crop</span><i></i><span>' + ico('canvas') + 'Upscale</span></div></header>'
      + '<div class="it-crop-stage"><canvas></canvas><div class="it-cropbox"><i class="g1"></i><i class="g2"></i><i class="g3"></i><i class="g4"></i><b class="c1"></b><b class="c2"></b><b class="c3"></b><b class="c4"></b></div></div>'
      + '</div></div></section>'

        /* 03 resizable canvas (drag the handles) */
      + '<section class="it-sec it-canvas" data-tool="canvas"><div class="it-in">'
      + '<header class="it-hd center">' + tag('03', 'canvas', 'Resizable canvas') + '<h2 class="it-h">A canvas that <span class="gradx">fits the idea.</span></h2>'
      + '<p class="p2-sub">Make the canvas the size your project needs, and change it whenever the idea does. Drag a handle, or pick a shape.</p></header>'
      + '<div class="it-rs"><div class="it-rs-stage"><div class="it-rs-board"><canvas></canvas>'
      + ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'].map(function (h) { return '<i class="h ' + h + '" data-h="' + h + '"></i>'; }).join('')
      + '<span class="it-rs-dim"></span></div></div>'
      + '<div class="it-rs-presets">' + [['1', '1', 'Square'], ['4', '5', 'Portrait'], ['3', '2', 'Landscape'], ['16', '9', 'Wide']].map(function (r) { return '<button type="button" data-r="' + r[0] / r[1] + '"><i style="aspect-ratio:' + r[0] + '/' + r[1] + '"></i>' + r[2] + '</button>'; }).join('') + '</div></div>'
      + '</div></section>'

        /* 04 layers (scroll-driven 3D stack) */
      + '<section class="it-sec it-layers" data-tool="layers"><div class="it-sticky"><div class="it-in it-layers-in">'
      + '<header class="it-hd">' + tag('04', 'layers', 'Layers') + '<h2 class="it-h">Build it <span class="gradx">in layers.</span></h2>'
      + '<p class="p2-sub">Every part of a composition sits on its own layer, so you can work on one without disturbing the rest.</p>'
      + '<ol class="it-lpanel">' + LAYERS.slice().reverse().map(function (l, i) { return '<li data-i="' + (LAYERS.length - 1 - i) + '"><span class="eye"></span><canvas></canvas><b>' + l.n + '</b></li>'; }).join('') + '</ol></header>'
      + '<div class="it-lstage"><div class="it-lstack">' + LAYERS.map(function (l, i) { return '<div class="it-ll" style="--i:' + i + '"><canvas></canvas><em>' + l.n + '</em></div>'; }).join('') + '</div></div>'
      + '</div></div></section>'

        /* 05 background removal (drag the wipe) */
      + '<section class="it-sec it-cut" data-tool="cutout"><div class="it-in it-split rev">'
      + '<header class="it-hd">' + tag('05', 'cutout', 'Background removal') + '<h2 class="it-h">Lose the <span class="gradx">background.</span></h2>'
      + '<p class="p2-sub">Remove the background and keep just the subject, ready for whatever comes next. Drag the line to see it go.</p></header>'
      + '<div class="it-cut-stage"><canvas class="bg"></canvas><canvas class="fg"></canvas><svg class="ants" aria-hidden="true"><circle/></svg>'
      + '<div class="it-cut-line" role="slider" tabindex="0" aria-label="Background removal preview" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><span></span></div></div>'
      + '</div></section>'

        /* 06 font upload (type specimens) */
      + '<section class="it-sec it-type" data-tool="type"><div class="it-in">'
      + '<header class="it-hd center">' + tag('06', 'type', 'Font upload') + '<h2 class="it-h">Bring <span class="gradx">your own type.</span></h2>'
      + '<p class="p2-sub">Upload your own fonts and set text in exactly the typeface your design calls for.</p></header>'
      + '<div class="it-type-bar"><label class="it-sample"><span>Sample</span><input type="text" value="Every pixel, tailored." maxlength="40" aria-label="Sample text"></label>'
      + '<label class="it-drop"><input type="file" accept=".ttf,.otf,.woff,.woff2,font/ttf,font/otf,font/woff,font/woff2">' + ico('export') + '<span><b>Try a font file</b><em>Preview only. It stays in your browser.</em></span></label></div>'
      + '<div class="it-specs"></div>'
      + '</div><div class="it-glyphs" aria-hidden="true"><div class="it-glyph-row">' + 'Aa Bb Cc Gg Qq Rr &amp; 01'.split(' ').map(function (s, i) { return '<span style="font-family:' + ['Panchang', 'Boska', 'Satoshi', 'Chillax', 'Space Grotesk'][i % 5] + '">' + s + '</span>'; }).join('') + '</div></div></section>'

        /* 07 collaborate (live cursors) */
      + '<section class="it-sec it-collab" data-tool="collab"><div class="it-in it-split">'
      + '<header class="it-hd">' + tag('07', 'collab', 'Project collaboration') + '<h2 class="it-h">Better <span class="gradx">together.</span></h2>'
      + '<p class="p2-sub">Open a project with other people and work on it together, side by side on the same canvas.</p></header>'
      + '<div class="it-win"><div class="it-winbar"><i></i><i></i><i></i><b>Golden hour</b><span class="it-faces"><em style="--k:#8ab4ff">A</em><em style="--k:#ffb08a">S</em><em style="--k:var(--c3)">Y</em></span></div>'
      + '<div class="it-co-stage"><canvas></canvas><div class="it-sel"></div><div class="it-sel b"></div>'
      + [['Ava', '#8ab4ff'], ['Sam', '#ffb08a'], ['You', 'var(--c3)']].map(function (c, i) { return '<div class="it-cur' + (i === 2 ? ' me' : '') + '" style="--k:' + c[1] + '"><svg viewBox="0 0 24 24"><path d="M4 2l16 8-7 2-3 7z"/></svg><span>' + c[0] + '</span></div>'; }).join('')
      + '</div></div></div></section>'

        /* 08 export */
      + '<section class="it-sec it-export" data-tool="export"><div class="it-in">'
      + '<header class="it-hd center">' + tag('08', 'export', 'Export') + '<h2 class="it-h">Done? <span class="gradx">Export it.</span></h2>'
      + '<p class="p2-sub">Export finished work in multiple formats, so one project can go wherever it needs to.</p></header>'
      + '<div class="it-ex"><div class="it-ex-art"><canvas></canvas></div><div class="it-ex-files">'
      + [0, 1, 2, 3].map(function (i) { return '<div class="it-file" style="--i:' + i + '"><canvas></canvas><span><i></i><i></i></span></div>'; }).join('')
      + '</div><button type="button" class="it-ex-btn">' + ico('export') + 'Export</button></div>'
      + '</div></section>'
      + '</div>'

        /* ---------- the whole toolbox ---------- */
      + '<section class="it-index"><div class="it-in">'
      + '<header class="it-hd center"><p class="p2-eyebrow">The toolbox</p><h2 class="it-h">Everything in <span class="gradx">Image Tailor.</span></h2></header>'
      + '<div class="it-fgroups">' + featCards + '</div></div></section>'

        /* ---------- CTA ---------- */
      + '<section class="it-cta"><div class="it-paste" aria-hidden="true"></div><div class="it-cta-box">'
      + '<i class="iti-cm tl"></i><i class="iti-cm tr"></i><i class="iti-cm bl"></i><i class="iti-cm br"></i>'
      + api.iconSlot(p, 'pcta-badge it-cta-badge')
      + '<h2 class="it-cta-h" style="' + ns + '">Bend every <span class="gradx">pixel.</span></h2>'
      + '<p class="p2-sub">Image Tailor runs in your browser, ready when you are.</p>'
      + '<div class="p2-cta-row">' + api.dlPill(p) + homeBtn() + '</div></div></section>';

      var big = sceneCanvas('plain'), bigT = sceneCanvas('text');
      var redraws = []; // things to repaint when web fonts arrive or the window resizes
      function onResize(fn) { redraws.push(fn); }
      function redrawAll() { redraws.forEach(function (f) { try { f(); } catch (e) {} }); }
      ctx.on(window, 'resize', redrawAll);
      // the page can be built before it is visible (canvases measure 0 x 0): repaint once it has a real size
      if (window.ResizeObserver) { var roT = 0, roW = body.clientWidth, ro = new ResizeObserver(function () { var w = body.clientWidth; if (w === roW) return; roW = w; cancelAnimationFrame(roT); roT = requestAnimationFrame(redrawAll); }); ro.observe(body); ctx.cleanup(function () { ro.disconnect(); cancelAnimationFrame(roT); }); }
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (!alive) return; refreshCache(); big = sceneCanvas('plain'); bigT = sceneCanvas('text'); redraws.forEach(function (f) { try { f(true); } catch (e) {} }); });

      /* ---------- hero artboard ---------- */
      (function () {
        var c = body.querySelector('.it-art canvas');
        function draw() { var s = fit(c, 2); cover(c.getContext('2d'), bigT, s.w, s.h); }
        draw(); onResize(draw);
      })();

      /* ---------- tool bar: shows over the workspace, lights the current tool ---------- */
      var work = body.querySelector('.it-work'), tools = body.querySelector('.it-tools'), toolBtns = [].slice.call(tools.querySelectorAll('button'));
      function setTool(k) { toolBtns.forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-go') === k); }); }
      toolBtns.forEach(function (b) {
        b.addEventListener('click', function () {
          var sec = body.querySelector('.it-sec[data-tool="' + b.getAttribute('data-go') + '"]'); if (!sec) return;
          var y = sec.getBoundingClientRect().top + scrollY - 70;
          window.scrollTo({ top: y, behavior: R ? 'auto' : 'smooth' });
        });
      });
      (function () {
        var secs = [].slice.call(body.querySelectorAll('.it-sec'));
        function check() {
          var wr = work.getBoundingClientRect(), mid = innerHeight * .5, on = wr.top < innerHeight * .6 && wr.bottom > innerHeight * .4;
          root.classList.toggle('it-tools-on', on);
          if (!on) return;
          var cur = null; secs.forEach(function (s) { var r = s.getBoundingClientRect(); if (r.top <= mid && r.bottom > mid) cur = s.getAttribute('data-tool'); });
          if (cur) setTool(cur);
        }
        ctx.on(window, 'scroll', check, { passive: true }); ctx.on(window, 'resize', check); check();
      })();

      /* ---------- 01 grade: sliders + filters on a live canvas ---------- */
      (function () {
        var cv = body.querySelector('.it-grade-cv canvas'), wrap = body.querySelector('.it-grade-cv'), sl = [].slice.call(body.querySelectorAll('.it-sl input')),
          fbs = [].slice.call(body.querySelectorAll('.it-filters button')), hold = body.querySelector('.it-hold'), v = { warm: 0, sat: 0, con: 0, lum: 0 }, preset = 'none';
        var FIL = { none: '', mono: 'grayscale(1) contrast(1.15)', warm: 'sepia(.35) saturate(1.3) hue-rotate(-8deg)', cool: 'hue-rotate(28deg) saturate(.85) brightness(1.05)', fade: 'contrast(.78) brightness(1.12) saturate(.7)', punch: 'contrast(1.3) saturate(1.45)' };
        function draw() { var s = fit(cv, 2); cover(cv.getContext('2d'), big, s.w, s.h, .55, .6); }
        function apply() {
          var w = v.warm / 100, f = FIL[preset] + ' saturate(' + (1 + v.sat / 100).toFixed(2) + ') contrast(' + (1 + v.con / 200).toFixed(2) + ') brightness(' + (1 + v.lum / 250).toFixed(2) + ')';
          f += w >= 0 ? ' sepia(' + (w * .45).toFixed(2) + ')' : ' hue-rotate(' + (-w * 30).toFixed(0) + 'deg) saturate(' + (1 + w * .2).toFixed(2) + ')';
          cv.style.filter = f;
        }
        sl.forEach(function (i) {
          i.addEventListener('input', function () { v[i.getAttribute('data-k')] = +i.value; i.parentNode.querySelector('b').textContent = (+i.value > 0 ? '+' : '') + i.value; i.style.setProperty('--v', ((+i.value + 100) / 2) + '%'); apply(); });
          i.style.setProperty('--v', '50%');
        });
        fbs.forEach(function (b) {
          var t = b.querySelector('canvas'); t.style.filter = FIL[b.getAttribute('data-f')];
          b.addEventListener('click', function () { preset = b.getAttribute('data-f'); fbs.forEach(function (x) { x.classList.toggle('on', x === b); }); apply(); });
        });
        function thumbs() { fbs.forEach(function (b) { var t = b.querySelector('canvas'), s = fit(t, 2); cover(t.getContext('2d'), big, s.w, s.h, .6, .6); }); }
        function press(on) { wrap.classList.toggle('orig', on); }
        hold.addEventListener('pointerdown', function (e) { hold.setPointerCapture(e.pointerId); press(true); });
        ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) { hold.addEventListener(ev, function () { press(false); }); });
        hold.addEventListener('keydown', function (e) { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); press(true); } });
        hold.addEventListener('keyup', function () { press(false); });
        draw(); thumbs(); onResize(function () { draw(); thumbs(); });
        // a gentle demo nudge the first time it is seen, so it reads as interactive
        var touched = false;
        sl.forEach(function (i) { i.addEventListener('pointerdown', function () { touched = true; }); });
        if (!R) ctx.inView(wrap, function () {
          var i = sl[0], t0 = performance.now();
          (function step(t) { if (!alive || touched) return; var k = Math.min(1, (t - t0) / 1400), val = Math.round(Math.sin(k * Math.PI) * 45);
            i.value = val; i.dispatchEvent(new Event('input')); if (k < 1) requestAnimationFrame(step); })(t0);
        }, .5);
      })();

      /* ---------- 02 crop then upscale, driven by scroll ---------- */
      var cropUpdate = (function () {
        var sec = body.querySelector('.it-crop'), cv = body.querySelector('.it-crop-stage canvas'), box = body.querySelector('.it-cropbox'),
          steps = [].slice.call(body.querySelectorAll('.it-steps span')), bar = body.querySelector('.it-steps i'), tiny = document.createElement('canvas'), last = -1, sz = null;
        var T = { x: .3, y: .27, w: .45, h: .45 };   // the crop, in image units (keeps the 3:2 shape)
        function draw(pr) {
          if (!sz) sz = fit(cv, 2);
          var W = sz.w, H = sz.h, g = cv.getContext('2d'), a = ss(.05, .42, pr), z = ss(.48, .62, pr), up = ss(.64, .95, pr);
          var cx = lerp(0, T.x, a), cy = lerp(0, T.y, a), cw = lerp(1, T.w, a), ch = lerp(1, T.h, a);
          g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = true; g.clearRect(0, 0, W, H);
          if (z <= 0) {
            g.drawImage(big, 0, 0, W, H);
            g.fillStyle = 'rgba(5,6,9,' + (.62 * a).toFixed(3) + ')';
            g.beginPath(); g.rect(0, 0, W, H); g.rect(cx * W + cw * W, cy * H, -cw * W, ch * H); g.fill('evenodd');
            box.style.cssText = 'left:' + (cx * 100) + '%;top:' + (cy * 100) + '%;width:' + (cw * 100) + '%;height:' + (ch * 100) + '%;opacity:' + Math.min(1, a * 4);
          } else {
            // zoom the crop out to fill the frame, at low resolution first, then sharpen (upscale)
            var fx = lerp(T.x * W, 0, z), fy = lerp(T.y * H, 0, z), fw = lerp(T.w * W, W, z), fh = lerp(T.h * H, H, z);
            var res = up >= .999 ? 1 : lerp(.03, .55, up * up);
            var tw = Math.max(8, Math.round(W * res)), th = Math.max(5, Math.round(H * res));
            if (tiny.width !== tw || tiny.height !== th) { tiny.width = tw; tiny.height = th; }
            var tg = tiny.getContext('2d'); tg.imageSmoothingEnabled = true;
            tg.drawImage(big, T.x * big.width, T.y * big.height, T.w * big.width, T.h * big.height, 0, 0, tw, th);
            g.fillStyle = 'rgba(5,6,9,.62)'; g.fillRect(0, 0, W, H);
            g.imageSmoothingEnabled = up >= .999;
            if (up >= .999) g.drawImage(big, T.x * big.width, T.y * big.height, T.w * big.width, T.h * big.height, fx, fy, fw, fh);
            else g.drawImage(tiny, 0, 0, tw, th, fx, fy, fw, fh);
            box.style.cssText = 'left:' + (fx / W * 100) + '%;top:' + (fy / H * 100) + '%;width:' + (fw / W * 100) + '%;height:' + (fh / H * 100) + '%;opacity:' + (1 - z).toFixed(3);
          }
          var upOn = pr > .5;
          steps[0].classList.toggle('on', !upOn); steps[1].classList.toggle('on', upOn);
          bar.style.setProperty('--k', ss(.05, .95, pr).toFixed(3));
        }
        var target = R ? 1 : 0, cur = target;
        onResize(function () { sz = null; last = -1; });
        if (R) { draw(1); onResize(function () { sz = null; draw(1); }); return null; }
        var vis = false; visible(sec, function (v) { vis = v; });
        ctx.raf(function () {
          if (!vis) return;
          cur += (target - cur) * .16; if (Math.abs(target - cur) < .0005) cur = target;
          if (Math.abs(cur - last) > .0004 || last < 0) { last = cur; draw(cur); }
        });
        return function (v) { target = v; };
      })();

      /* ---------- 03 resizable canvas ---------- */
      (function () {
        var stage = body.querySelector('.it-rs-stage'), board = body.querySelector('.it-rs-board'), cv = board.querySelector('canvas'), dim = board.querySelector('.it-rs-dim'),
          pres = [].slice.call(body.querySelectorAll('.it-rs-presets button')), w = 0, h = 0, pend = 0;
        function lim() { var r = stage.getBoundingClientRect(); return { W: r.width - 28, H: r.height - 28 }; }
        function paint() { pend = 0; var s = fit(cv, 2); cover(cv.getContext('2d'), big, s.w, s.h, .55, .7); }
        function set(nw, nh, anim) {
          var L = lim(); w = clamp(nw, 72, L.W); h = clamp(nh, 72, L.H);
          board.classList.toggle('anim', !!anim);
          board.style.width = w + 'px'; board.style.height = h + 'px';
          dim.textContent = Math.round(w * 2) + ' × ' + Math.round(h * 2);
          if (anim) setTimeout(function () { if (alive) paint(); }, 470); else if (!pend) pend = requestAnimationFrame(paint);
        }
        function preset(r, anim) { var L = lim(), ww = L.W * .86, hh = ww / r; if (hh > L.H * .86) { hh = L.H * .86; ww = hh * r; } set(ww, hh, anim); }
        pres.forEach(function (b) { b.addEventListener('click', function () { pres.forEach(function (x) { x.classList.toggle('on', x === b); }); preset(+b.getAttribute('data-r'), !R); }); });
        var dragged = false;
        [].forEach.call(board.querySelectorAll('.h'), function (hd) {
          var k = hd.getAttribute('data-h'), sx = 0, sy = 0, sw = 0, sh = 0, on = false;
          hd.addEventListener('pointerdown', function (e) { on = true; dragged = true; hd.setPointerCapture(e.pointerId); sx = e.clientX; sy = e.clientY; sw = w; sh = h; board.classList.add('drag'); pres.forEach(function (x) { x.classList.remove('on'); }); e.preventDefault(); });
          hd.addEventListener('pointermove', function (e) {
            if (!on) return; var dx = e.clientX - sx, dy = e.clientY - sy;
            var nw = sw + (k.indexOf('e') >= 0 ? 2 * dx : k.indexOf('w') >= 0 ? -2 * dx : 0), nh = sh + (k.indexOf('s') >= 0 ? 2 * dy : k.indexOf('n') >= 0 ? -2 * dy : 0);
            set(nw, nh, false);
          });
          function end() { on = false; board.classList.remove('drag'); }
          hd.addEventListener('pointerup', end); hd.addEventListener('pointercancel', end);
        });
        pres[2].classList.add('on'); preset(1.5, false);
        onResize(function () { var on = pres.filter(function (b) { return b.classList.contains('on'); })[0]; preset(on ? +on.getAttribute('data-r') : w / Math.max(1, h), false); });
        function auto(i, r) { if (!alive || dragged) return; pres.forEach(function (x, j) { x.classList.toggle('on', j === i); }); preset(r, true); }
        if (!R) ctx.inView(stage, function () { var t1 = setTimeout(function () { auto(0, 1); }, 500), t2 = setTimeout(function () { auto(3, 16 / 9); }, 1900); ctx.cleanup(function () { clearTimeout(t1); clearTimeout(t2); }); }, .5);
      })();

      /* ---------- 04 layers: explode into a 3D stack, one layer lifts at a time ---------- */
      var layersUpdate = (function () {
        var sec = body.querySelector('.it-layers'), stack = body.querySelector('.it-lstack'), ll = [].slice.call(body.querySelectorAll('.it-ll')),
          rows = [].slice.call(body.querySelectorAll('.it-lpanel li')), stageEl = body.querySelector('.it-lstage');
        function paint() {
          ll.forEach(function (l, i) { var c = l.querySelector('canvas'), s = fit(c, 2), g = c.getContext('2d'); g.clearRect(0, 0, s.w, s.h); LAYERS[i].f(g, s.w, s.h, PAL.graded); });
          rows.forEach(function (r) { var i = +r.getAttribute('data-i'), c = r.querySelector('canvas'), s = fit(c, 2), g = c.getContext('2d'); g.clearRect(0, 0, s.w, s.h); if (i > 0) { g.fillStyle = '#2a2d35'; g.fillRect(0, 0, s.w, s.h); } LAYERS[i].f(g, s.w, s.h, PAL.graded); });
        }
        function draw(pr) {
          var e = ss(.04, .3, pr) * (1 - ss(.86, .98, pr)), W = stageEl.clientWidth, gap = Math.min(110, W * .13);
          var act = Math.floor(clamp((pr - .32) / .52, 0, .999) * LAYERS.length), showAct = pr > .32 && pr < .86;
          stack.style.transform = 'rotateX(' + (55 * e).toFixed(2) + 'deg) rotateZ(' + (-30 * e).toFixed(2) + 'deg) scale(' + (1 - .14 * e).toFixed(3) + ')';
          ll.forEach(function (l, i) {
            var lift = showAct && i === act ? 1 : 0;
            l.style.transform = 'translateZ(' + ((i - 2) * gap * e + lift * gap * .45 * e).toFixed(1) + 'px)';
            l.classList.toggle('act', !!lift); l.style.setProperty('--e', e.toFixed(3));
          });
          rows.forEach(function (r) { r.classList.toggle('act', showAct && +r.getAttribute('data-i') === act); });
        }
        paint(); onResize(function () { paint(); });
        if (R) { draw(.5); return null; }
        var target = 0, cur = 0, last = -1, vis = false; visible(sec, function (v) { vis = v; });
        ctx.raf(function () { if (!vis) return; cur += (target - cur) * .14; if (Math.abs(target - cur) < .0005) cur = target; if (Math.abs(cur - last) > .0004) { last = cur; draw(cur); } });
        draw(0);
        return function (v) { target = v; };
      })();

      /* ---------- 05 background removal ---------- */
      (function () {
        var st = body.querySelector('.it-cut-stage'), bg = st.querySelector('.bg'), fg = st.querySelector('.fg'), line = st.querySelector('.it-cut-line'),
          ants = st.querySelector('.ants'), circ = ants.querySelector('circle'), k = 0, user = false;
        function paint() {
          var s = fit(bg, 2), g = bg.getContext('2d'); cover(g, big, s.w, s.h, .5, .55);
          var cx = s.w * .5, cy = s.h * .5, r = s.h * .25;
          var sh = g.createRadialGradient(cx, cy + r * 1.02, 0, cx, cy + r * 1.02, r * 1.1); sh.addColorStop(0, 'rgba(0,0,0,.55)'); sh.addColorStop(1, 'rgba(0,0,0,0)');
          g.save(); g.translate(cx, cy + r * 1.02); g.scale(1, .22); g.translate(-cx, -(cy + r * 1.02)); g.fillStyle = sh; g.beginPath(); g.arc(cx, cy + r * 1.02, r * 1.1, 0, 6.2832); g.fill(); g.restore();
          var s2 = fit(fg, 2), g2 = fg.getContext('2d'); g2.clearRect(0, 0, s2.w, s2.h); drawOrb(g2, s2.w * .5, s2.h * .5, s2.h * .25);
          var rr = st.getBoundingClientRect(); ants.setAttribute('viewBox', '0 0 ' + rr.width + ' ' + rr.height);
          circ.setAttribute('cx', rr.width / 2); circ.setAttribute('cy', rr.height / 2); circ.setAttribute('r', rr.height * .25 + 4);
        }
        function set(v) { k = clamp(v, 0, 1); bg.style.clipPath = 'inset(0 0 0 ' + (k * 100).toFixed(2) + '%)'; line.style.left = (k * 100).toFixed(2) + '%'; line.setAttribute('aria-valuenow', Math.round(k * 100)); st.style.setProperty('--k', k.toFixed(3)); }
        function fromX(x) { var r = st.getBoundingClientRect(); set((x - r.left) / r.width); }
        var drag = false;
        st.addEventListener('pointerdown', function (e) { drag = true; user = true; st.setPointerCapture(e.pointerId); fromX(e.clientX); });
        st.addEventListener('pointermove', function (e) { if (drag) fromX(e.clientX); });
        st.addEventListener('pointerup', function () { drag = false; }); st.addEventListener('pointercancel', function () { drag = false; });
        line.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); user = true; set(k + (e.key === 'ArrowRight' ? .05 : -.05)); } });
        paint(); onResize(paint); set(R ? .55 : 0);
        if (!R) ctx.inView(st, function () {
          var t0 = performance.now();
          (function step(t) { if (!alive || user) return; var q = Math.min(1, (t - t0) / 2600), v = q < .6 ? ss(0, .6, q) : 1 - .45 * ss(.6, 1, q); set(v); if (q < 1) requestAnimationFrame(step); })(t0);
        }, .45);
      })();

      /* ---------- 06 font upload: specimens + try your own file ---------- */
      (function () {
        var specs = body.querySelector('.it-specs'), inp = body.querySelector('.it-sample input'), file = body.querySelector('.it-drop input'), drop = body.querySelector('.it-drop'),
          FONTS = [['Panchang', 'Panchang'], ['Satoshi', 'Satoshi'], ['Boska', 'Boska'], ['Chillax', 'Chillax'], ['Space Grotesk', '\'Space Grotesk\'']], faces = [], n = 0;
        function card(name, fam, mine) {
          return '<article class="it-spec' + (mine ? ' mine' : '') + '" style="font-family:' + fam + ', sans-serif"><header><span>' + esc(name) + '</span>' + (mine ? '<em>Your font</em>' : '') + '</header>'
            + '<p class="aa">Aa</p><p class="txt">' + esc(inp.value) + '</p><p class="abc">ABCDEFGHIJKLM<br>abcdefghijklm 0123456789</p></article>';
        }
        specs.innerHTML = FONTS.map(function (f) { return card(f[0], f[1]); }).join('');
        inp.addEventListener('input', function () { [].forEach.call(specs.querySelectorAll('.txt'), function (t) { t.textContent = inp.value || ' '; }); });
        function msg(t) { var em = drop.querySelector('em'); em.textContent = t; }
        function load(f) {
          if (!f || !window.FontFace) return;
          if (f.size > 15 * 1024 * 1024) { msg('That file is too big for a preview.'); return; }
          var fam = 'ITPreview' + (++n);
          f.arrayBuffer().then(function (buf) { var ff = new FontFace(fam, buf); return ff.load(); }).then(function (ff) {
            if (!alive) return; document.fonts.add(ff); faces.push(ff);
            specs.insertAdjacentHTML('afterbegin', card(f.name.replace(/\.(ttf|otf|woff2?)$/i, ''), fam, true));
            msg('Loaded. Try another?');
          }).catch(function () { msg('Could not read that file as a font.'); });
        }
        file.addEventListener('change', function () { load(file.files && file.files[0]); file.value = ''; });
        drop.addEventListener('dragover', function (e) { e.preventDefault(); drop.classList.add('over'); });
        drop.addEventListener('dragleave', function () { drop.classList.remove('over'); });
        drop.addEventListener('drop', function (e) { e.preventDefault(); drop.classList.remove('over'); load(e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]); });
        ctx.cleanup(function () { faces.forEach(function (ff) { try { document.fonts.delete(ff); } catch (e) {} }); });
      })();

      /* ---------- 07 collaborate: live cursors with name tags ---------- */
      (function () {
        var st = body.querySelector('.it-co-stage'), cv = st.querySelector('canvas'), curs = [].slice.call(st.querySelectorAll('.it-cur')), sels = [].slice.call(st.querySelectorAll('.it-sel')),
          W = 0, H = 0, me = { x: .78, y: .74, on: false };
        function paint() { var s = fit(cv, 2); cover(cv.getContext('2d'), bigT, s.w, s.h); var r = st.getBoundingClientRect(); W = r.width; H = r.height; }
        paint(); onResize(paint);
        if (kit.fine) {
          st.addEventListener('pointermove', function (e) { var r = st.getBoundingClientRect(); me.x = (e.clientX - r.left) / r.width; me.y = (e.clientY - r.top) / r.height; me.on = true; });
          st.addEventListener('pointerleave', function () { me.on = false; });
        }
        var targets = [[.05, .06, .5, .2], [.3, .42, .2, .44], [.52, .3, .24, .38]];
        function place(t) {
          var s = t / 1000;
          var a = { x: .3 + .22 * Math.sin(s * .55) + .06 * Math.sin(s * 1.7), y: .38 + .2 * Math.sin(s * .8 + 1) };
          var b = { x: .62 + .2 * Math.sin(s * .42 + 2), y: .55 + .2 * Math.cos(s * .63) };
          var m = me.on ? me : { x: .8 + .04 * Math.sin(s * .9), y: .78 + .04 * Math.cos(s * 1.1) };
          [a, b, m].forEach(function (c, i) { curs[i].style.transform = 'translate(' + (c.x * W).toFixed(1) + 'px,' + (c.y * H).toFixed(1) + 'px)'; });
          var phA = Math.floor(s / 3.2) % targets.length, phB = (Math.floor(s / 4.1) + 1) % targets.length;
          [[sels[0], targets[phA], (s % 3.2) / 3.2], [sels[1], targets[phB], (s % 4.1) / 4.1]].forEach(function (q) {
            var T = q[1], k = ss(0, .25, q[2]) * (1 - ss(.8, 1, q[2]));
            q[0].style.cssText = 'left:' + T[0] * 100 + '%;top:' + T[1] * 100 + '%;width:' + T[2] * 100 + '%;height:' + T[3] * 100 + '%;opacity:' + k.toFixed(3);
          });
        }
        if (R) { place(4000); return; }
        var vis = false; visible(st, function (v) { vis = v; });
        ctx.raf(function (t) { if (vis) place(t); });
      })();

      /* ---------- 08 export: the artwork fans out into files ---------- */
      (function () {
        var ex = body.querySelector('.it-ex'), art = ex.querySelector('.it-ex-art canvas'), files = [].slice.call(ex.querySelectorAll('.it-file canvas')), btn = ex.querySelector('.it-ex-btn');
        function paint() { var s = fit(art, 2); cover(art.getContext('2d'), bigT, s.w, s.h); files.forEach(function (c) { var q = fit(c, 2); cover(c.getContext('2d'), bigT, q.w, q.h); }); }
        paint(); onResize(paint);
        function go() { ex.classList.remove('go'); void ex.offsetWidth; ex.classList.add('go'); }
        btn.addEventListener('click', go);
        if (R) ex.classList.add('go'); else ctx.inView(ex, go, .45);
      })();

      /* ---------- scroll choreography ---------- */
      ctx.gsap(function () {
        var gsap = window.gsap, ST = window.ScrollTrigger;
        if (cropUpdate) ST.create({ trigger: body.querySelector('.it-crop'), start: 'top top', end: 'bottom bottom', onUpdate: function (s) { cropUpdate(s.progress); }, onRefresh: function (s) { cropUpdate(s.progress); } });
        if (layersUpdate) ST.create({ trigger: body.querySelector('.it-layers'), start: 'top top', end: 'bottom bottom', onUpdate: function (s) { layersUpdate(s.progress); }, onRefresh: function (s) { layersUpdate(s.progress); } });
        if (R) return;
        body.querySelectorAll('.it-h, .it-cta-h').forEach(function (h) {
          gsap.from(kit.splitReveal(h), { yPercent: 115, rotate: 3, duration: 1.05, stagger: .07, ease: 'power4.out', scrollTrigger: { trigger: h, start: 'top 88%' } });
        });
        body.querySelectorAll('.p2-eyebrow, .it-tag span').forEach(function (el) { ST.create({ trigger: el, start: 'top 92%', once: true, onEnter: function () { kit.scramble(el); } }); });
        gsap.to(body.querySelector('.it-hero-in'), { y: -80, opacity: 0, ease: 'none', scrollTrigger: { trigger: body.querySelector('.it-hero'), start: 'top top', end: 'bottom top', scrub: true } });
        gsap.fromTo(body.querySelector('.it-art'), { rotateX: 18, y: 40 }, { rotateX: 0, y: -40, ease: 'none', scrollTrigger: { trigger: body.querySelector('.it-hero-art'), start: 'top bottom', end: 'bottom 40%', scrub: true } });
        body.querySelectorAll('.it-win, .it-rs, .it-cut-stage, .it-ex, .it-specs').forEach(function (w) {
          gsap.from(w, { y: 70, opacity: 0, duration: 1.1, ease: 'power3.out', scrollTrigger: { trigger: w, start: 'top 88%' } });
        });
        gsap.set(body.querySelectorAll('.it-feat'), { opacity: 0 });
        ST.batch(body.querySelectorAll('.it-feat'), { start: 'top 90%', once: true, onEnter: function (els) { gsap.fromTo(els, { opacity: 0, y: 40 }, { opacity: 1, y: 0, stagger: .07, duration: .9, ease: 'power3.out' }); } });
        gsap.fromTo(body.querySelector('.it-glyph-row'), { xPercent: 4 }, { xPercent: -38, ease: 'none', scrollTrigger: { trigger: body.querySelector('.it-glyphs'), start: 'top bottom', end: 'bottom top', scrub: true } });
        var box = body.querySelector('.it-cta-box');
        gsap.fromTo(box, { '--a': 0 }, { '--a': 1, ease: 'none', scrollTrigger: { trigger: box, start: 'top 85%', end: 'top 35%', scrub: true } });
      }, body);
    }
  };
})();
