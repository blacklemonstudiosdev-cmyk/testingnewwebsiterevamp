/* lemon-studio: bespoke product page. Registered as window.BLApps['lemon-studio']. See assets/apps/README.md.
   Concept: "modular studio". Modules slide in on black and snap together into one workspace; the page itself
   is built from modules that dock together, with a studio dock that follows you down the page. */
(function () {
  'use strict';
  window.BLApps = window.BLApps || {};

  /* ---------------- expanded feature list (owner's items only, split where directly implied) ---------------- */
  var FEATS = [
    { g: 'Create', items: [
      ['Video editing', 'Cut and arrange video on a timeline, right inside the studio.'],
      ['Photo editing', 'Edit photos in the same place as your video, without switching apps.'],
      ['Music composing', 'Compose music in the studio, note by note.']
    ] },
    { g: 'Code', items: [
      ['Coding', 'Write code in a built-in code editor.'],
      ['Terminal', 'A terminal sits alongside the editor, so you can run commands without leaving the studio.'],
      ['Custom coding language', 'Lemon Studio has its own custom coding language.']
    ] },
    { g: 'Build', items: [
      ['Drag-and-drop app building', 'Build apps by dragging parts into place and dropping them where they belong.'],
      ['Drag-and-drop website building', 'Lay out websites the same way, by dragging and dropping.'],
      ['Preview window', 'See what you are making in a preview window as you build.']
    ] },
    { g: 'Shape', items: [
      ['Modular', 'The studio is made of modules, so the workspace can be arranged around the work in front of you.'],
      ['Multi-language export', 'Export your work in multiple languages.']
    ] }
  ];
  var DOCK = [['ls-media', 'Video & photo', 6], ['ls-music', 'Music', 2], ['ls-code', 'Code', 1], ['ls-build', 'Build', 5], ['ls-modular', 'Modular', 0], ['ls-export', 'Export', 3]];

  /* ---------------- helpers ---------------- */
  function seg(p, a, b) { return p <= a ? 0 : p >= b ? 1 : (p - a) / (b - a); }
  function eio(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function backOut(t) { var c1 = 1.5, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function em(s) { return esc(s).replace(/\*(.+?)\*/g, '<em>$1</em>'); }
  function timers(ctx) {
    var list = [];
    var t = { set: function (fn, ms) { var id = setTimeout(fn, ms); list.push(id); return id; }, clear: function () { list.forEach(clearTimeout); list = []; } };
    ctx.cleanup(t.clear); return t;
  }
  function watch(ctx, el, onShow, onHide, threshold) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) onShow(); else if (onHide) onHide(); }); }, { threshold: threshold == null ? .2 : threshold });
    io.observe(el); ctx.cleanup(function () { io.disconnect(); });
  }
  function onSize(ctx, el, fn) {
    if (!window.ResizeObserver) { ctx.on(window, 'resize', fn); return; }
    var w = -1, h = -1, ro = new ResizeObserver(function () { var nw = el.clientWidth, nh = el.clientHeight; if (nw && nh && (nw !== w || nh !== h)) { w = nw; h = nh; fn(); } });
    ro.observe(el); ctx.cleanup(function () { ro.disconnect(); });
  }
  function featsFor(n) { for (var i = 0; i < FEATS.length; i++) for (var j = 0; j < FEATS[i].items.length; j++) if (FEATS[i].items[j][0] === n) return FEATS[i].items[j]; return [n, '']; }
  function notes(names) { return '<div class="ls-notes ls-rv">' + names.map(function (n) { var f = featsFor(n); return '<div class="ls-note"><span class="ls-port"></span><h3>' + esc(f[0]) + '</h3><p>' + esc(f[1]) + '</p></div>'; }).join('') + '</div>'; }
  function mod(cls, title, inner, extra) {
    return '<div class="ls-mod ' + cls + '"' + (extra || '') + '><div class="ls-mbar"><span class="grip"><i></i><i></i><i></i></span><b>' + esc(title) + '</b><span class="ports"><i></i><i></i></span></div><div class="ls-mbody">' + inner + '</div></div>';
  }
  function head(num, k, h, sub, cls) {
    return '<header class="ls-head ' + (cls || '') + '"><p class="ls-k"><span class="tag">' + esc(num) + '</span>' + esc(k) + '</p><h2 class="ls-h ls-split">' + em(h) + '</h2>' + (sub ? '<p class="ls-sub ls-rv">' + esc(sub) + '</p>' : '') + '</header>';
  }

  /* little shared visuals (intro + page) */
  var PIANO_INTRO = [[1, 0, 2], [3, 2, 2], [5, 4, 2], [2, 6, 3], [4, 9, 2], [6, 11, 2], [0, 13, 3], [3, 4, 4], [5, 12, 4]];
  function pianoMini() {
    var k = ''; for (var i = 0; i < 8; i++) k += '<i class="' + ([1, 3, 6].indexOf(i) >= 0 ? 'b' : '') + '"></i>';
    return '<div class="ls-i-piano"><div class="keys">' + k + '</div><div class="roll">' + PIANO_INTRO.map(function (n) {
      return '<span style="top:' + (n[0] / 8 * 100) + '%;left:' + (n[1] / 16 * 100) + '%;width:' + (n[2] / 16 * 100) + '%;--x:' + (n[1] / 16).toFixed(3) + '"></span>'; }).join('') + '<b class="ph"></b></div></div>';
  }
  function timelineMini() {
    var C = [[0, 22, 's0'], [23, 30, 's1'], [54, 18, 's2'], [73, 27, 's3']];
    return '<div class="ls-i-tl"><div class="ruler"></div><div class="trk v">' + C.map(function (c) { return '<span class="clip ' + c[2] + '" style="left:' + c[0] + '%;width:' + c[1] + '%"></span>'; }).join('') + '</div>'
      + '<div class="trk t"><span class="clip ttl" style="left:8%;width:20%"></span><span class="clip ttl" style="left:60%;width:16%"></span></div>'
      + '<div class="trk a">' + Array.apply(null, Array(40)).map(function (_, i) { return '<i style="height:' + (20 + Math.abs(Math.sin(i * .9) * 60 + Math.sin(i * .37) * 20)).toFixed(0) + '%"></i>'; }).join('') + '</div><b class="ph"></b></div>';
  }
  function codeMini() {
    var L = [[2, 9, 0, 5], [4, 6, 12, 0], [4, 14, 0, 0], [2, 3, 0, 0], [0, 0, 0, 0], [2, 8, 6, 0], [4, 11, 4, 0], [2, 3, 0, 0]];
    return '<div class="ls-i-code">' + L.map(function (l, i) { return '<p style="--i:' + i + '"><i class="n">' + (i + 1) + '</i><span style="margin-left:' + l[0] + 'ch"></span>' + (l[1] ? '<b class="k" style="width:' + l[1] + 'ch"></b>' : '') + (l[2] ? '<b class="s" style="width:' + l[2] + 'ch"></b>' : '') + (l[3] ? '<b class="f" style="width:' + l[3] + 'ch"></b>' : '') + '</p>'; }).join('') + '</div>';
  }
  function termMini() {
    return '<div class="ls-i-term"><p style="--i:0"><b>~/studio $</b> build</p><p style="--i:1" class="o">modules snapped</p><p style="--i:2" class="o ok">ready</p><p style="--i:3"><b>~/studio $</b> <i class="car"></i></p></div>';
  }
  function previewMini(p, api) {
    return '<div class="ls-i-pv"><div class="pvnav"><i></i><i></i><i></i></div><p class="t" style="' + api.nstyle(p) + '">Lemon Studio.</p><p class="l"></p><p class="l s"></p><div class="btns"><i></i><i></i></div><div class="img"></div></div>';
  }

  /* ======================================================================
     INTRO: modules slide in and snap into one workspace, then we dive into the preview
     ====================================================================== */
  function intro(host, onReveal, kit, p, api) {
    return kit.scrollIntro(host, { vh: 680, flash: '#f6c33d', hint: 'Scroll to assemble', className: 'intro-lemon-studio', build: function (stage) {
      stage.classList.add('ls-intro');
      var M = [
        ['tl', 'Video timeline', timelineMini(), [0, 1.2]], ['code', 'Code editor', codeMini(), [-1.3, 0]], ['piano', 'Piano roll', pianoMini(), [1.3, -.2]],
        ['term', 'Terminal', termMini(), [1.1, 1.1]], ['pv', 'Preview', previewMini(p, api), [0, -1.3]]
      ];
      stage.innerHTML = '<div class="ls-i-grid"></div>'
        + '<div class="ls-i-word"><span style="' + api.nstyle(p) + '">Lemon Studio.</span><small>Modules, snapping together</small></div>'
        + '<div class="ls-i-desk"><div class="ls-i-frame"><span class="ttl" style="' + api.nstyle(p) + '">Lemon Studio.</span><span class="tabs"><i>Edit</i><i>Compose</i><i>Code</i><i>Build</i></span></div>'
        + M.map(function (m) { return '<div class="ls-i-m m-' + m[0] + '"><div class="ls-i-bar"><i></i><b>' + esc(m[1]) + '</b><em></em></div><div class="ls-i-body">' + m[2] + '</div></div>'; }).join('')
        + '</div><p class="ls-i-cap">Video, music, code, terminal and preview. <b>One studio.</b></p>';
      var desk = stage.querySelector('.ls-i-desk'), frame = stage.querySelector('.ls-i-frame'), word = stage.querySelector('.ls-i-word'), cap = stage.querySelector('.ls-i-cap');
      var mods = [].slice.call(stage.querySelectorAll('.ls-i-m')), W = 0, H = 0, DW = 0, DH = 0, DX = 0, DY = 0, rects = [];
      var LD = { tl: [0, .59, .64, .41], code: [0, 0, .33, .56], piano: [.73, 0, .27, .56], term: [.655, .59, .345, .41], pv: [.345, 0, .37, .56] };
      var LM = { pv: [0, 0, 1, .3], code: [0, .32, .56, .25], term: [.58, .32, .42, .25], piano: [0, .59, 1, .19], tl: [0, .8, 1, .2] };
      function layout() {
        W = stage.clientWidth || innerWidth; H = stage.clientHeight || innerHeight;
        var mob = W / H < .8;
        DW = mob ? W * .9 : Math.min(W * .88, 1240, H * 1.95); DH = mob ? H * .7 : Math.min(H * .66, DW * .56);
        DX = (W - DW) / 2; DY = (H - DH) / 2 + (mob ? 12 : 20);
        desk.style.cssText = 'left:' + DX + 'px;top:' + DY + 'px;width:' + DW + 'px;height:' + DH + 'px';
        var L = mob ? LM : LD;
        rects = M.map(function (m, i) { var r = L[m[0]], st = mods[i].style; st.left = 'calc(' + (r[0] * 100) + '% + 4px)'; st.top = 'calc(' + (r[1] * 100) + '% + 4px)'; st.width = 'calc(' + (r[2] * 100) + '% - 8px)'; st.height = 'calc(' + (r[3] * 100) + '% - 8px)'; return r; });
        stage.classList.toggle('mob', mob);
      }
      layout();
      var live = false;
      return {
        resize: layout,
        update: function (prog) {
          var wd = 1 - seg(prog, .06, .16);
          word.style.opacity = wd.toFixed(3); word.style.transform = 'translate(-50%,-50%) scale(' + (1 + (1 - wd) * .08).toFixed(3) + ')';
          var landed = 0;
          for (var i = 0; i < M.length; i++) {
            var a = .08 + i * .11, t = seg(prog, a, a + .13), e = backOut(t), d = M[i][3];
            var snap = seg(prog, a + .13, a + .15) * (1 - seg(prog, a + .15, a + .22));
            var dx = d[0] * W * (1 - e), dy = d[1] * H * (1 - e), r = (1 - e) * (i % 2 ? -14 : 12), s = .82 + .18 * Math.min(1, e);
            mods[i].style.transform = 'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px) rotate(' + r.toFixed(2) + 'deg) scale(' + s.toFixed(3) + ')';
            mods[i].style.opacity = Math.min(1, t * 4).toFixed(3);
            mods[i].style.setProperty('--g', snap.toFixed(3));
            if (t >= 1) landed++;
          }
          var fr = seg(prog, .64, .72); frame.style.opacity = fr.toFixed(3);
          if (!live && landed === M.length) { live = true; stage.classList.add('live'); }
          if (live && landed < M.length) { live = false; stage.classList.remove('live'); }
          var c = seg(prog, .68, .74) * (1 - seg(prog, .8, .84)); cap.style.opacity = c.toFixed(3); cap.style.transform = 'translate(-50%,' + ((1 - c) * 12).toFixed(1) + 'px)';
          // dive into the preview window
          var z = eio(seg(prog, .8, .95)), pr = rects[4];
          if (pr) {
            var pw = pr[2] * DW, ph = pr[3] * DH, pcx = (pr[0] + pr[2] / 2) * DW, pcy = (pr[1] + pr[3] / 2) * DH, sMax = Math.max(W / pw, H / ph) * 1.04, S = 1 + (sMax - 1) * z;
            var tx = z * (W / 2 - DX - pcx * S), ty = z * (H / 2 - DY - pcy * S);
            desk.style.transform = 'translate(' + tx.toFixed(1) + 'px,' + ty.toFixed(1) + 'px) scale(' + S.toFixed(4) + ')';
            for (var j = 0; j < 4; j++) mods[j].style.opacity = (1 - z * .9).toFixed(3);
            frame.style.opacity = (fr * (1 - z)).toFixed(3);
          }
        },
        destroy: function () {}
      };
    } }, onReveal);
  }

  /* ======================================================================
     PAGE
     ====================================================================== */
  function heroHTML(p, api, kit) {
    var chips = ['Video', 'Photo', 'Music', 'Code', 'Terminal', 'Language', 'Builder', 'Preview', 'Export'];
    return '<section class="ls-hero" id="ls-hero"><div class="ls-grid-bg" aria-hidden="true"></div><div class="ls-blocks" aria-hidden="true">' + [0, 1, 2, 3, 4, 5].map(function (i) { return '<i class="b' + i + '"></i>'; }).join('') + '</div>'
      + '<div class="ls-hero-in">'
      + '<div class="ls-hero-top p2-rise" style="--d:.05s">' + api.iconSlot(p, 'px-badge ls-badge') + '<p class="ls-status"><i></i>Coming soon</p></div>'
      + '<h1 class="ls-title p2-rise" style="--d:.15s;' + api.nstyle(p) + '">Lemon<br>Studio<span class="ls-pd">.</span></h1>'
      + '<p class="ls-tag p2-rise" style="--d:.28s">' + esc(p.tagline || '') + '</p>'
      + '<div class="ls-cta-row p2-rise" style="--d:.4s">' + api.dlPill(p) + '<button class="cta cta-ghost" data-nav="home"><svg viewBox="0 0 24 24" style="transform:scaleX(-1)"><use href="#i-arr"/></svg><span>Return home</span></button></div>'
      + '<div class="ls-plugs p2-rise" style="--d:.55s">' + chips.map(function (c, i) { return '<span style="--i:' + i + '">' + esc(c) + '</span>'; }).join('') + '</div>'
      + '</div></section>';
  }
  function rackHTML(kit) {
    var T = [['ls-media', 'Video', 'Timeline editing', 6, 'w2'], ['ls-media', 'Photo', 'Edit stills', 4, ''], ['ls-music', 'Music', 'Compose', 2, ''], ['ls-code', 'Code', 'Built-in editor', 1, 'h2'],
      ['ls-code', 'Terminal', 'Run commands', 7, ''], ['ls-code', 'Language', 'Its own', 0, ''], ['ls-build', 'Builder', 'Drag and drop', 5, 'w2'], ['ls-build', 'Preview', 'Watch it live', 3, ''], ['ls-export', 'Export', 'Multiple languages', 1, '']];
    return '<section class="ls-sec ls-rack" id="ls-rack"><div class="ls-wrap">'
      + head('00', 'The rack', 'Every module, *docked together.*', 'Lemon Studio is built from modules: editing, music, code, building and more, snapped into one workspace.')
      + '<div class="ls-bento">' + T.map(function (t, i) { return '<button type="button" class="ls-tile ' + t[4] + '" data-go="' + t[0] + '" style="--i:' + i + '"><span class="ic">' + kit.glyph(t[3]) + '</span><b>' + esc(t[1]) + '</b><em>' + esc(t[2]) + '</em><span class="studs"><i></i><i></i></span></button>'; }).join('') + '</div>'
      + '</div></section>';
  }
  function mediaHTML() {
    var C = [[0, 24, 's0'], [25, 26, 's1'], [52, 22, 's2'], [75, 25, 's3']];
    var sl = [['Exposure', 'ex'], ['Contrast', 'co'], ['Saturation', 'sa'], ['Warmth', 'wa']];
    var vid = '<div class="ls-monitor"><div class="scene s0 on"><i class="sun"></i></div><div class="scene s1"><i></i><i></i><i></i><i></i><i></i></div><div class="scene s2"><i class="w1"></i><i class="w2"></i></div><div class="scene s3"><i class="ring0"></i></div><span class="tc">00:00:00:00</span><span class="rec"><i></i>Preview</span></div>'
      + '<div class="ls-tl"><div class="ruler">' + Array.apply(null, Array(25)).map(function (_, i) { return '<i' + (i % 4 === 0 ? ' class="m"' : '') + '></i>'; }).join('') + '</div>'
      + '<div class="trk"><span class="lab">T1</span><div class="lane"><span class="clip ttl" style="left:4%;width:18%">Title</span><span class="clip ttl" style="left:58%;width:14%">Caption</span></div></div>'
      + '<div class="trk"><span class="lab">V1</span><div class="lane">' + C.map(function (c, i) { return '<span class="clip ' + c[2] + '" data-i="' + i + '" style="left:' + c[0] + '%;width:' + c[1] + '%"></span>'; }).join('') + '</div></div>'
      + '<div class="trk"><span class="lab">A1</span><div class="lane wave">' + Array.apply(null, Array(64)).map(function (_, i) { return '<i style="height:' + (18 + Math.abs(Math.sin(i * .7) * 55 + Math.sin(i * .23) * 25)).toFixed(0) + '%"></i>'; }).join('') + '</div></div>'
      + '<b class="ph"><i></i></b></div>';
    var ph = '<div class="ls-ph"><div class="img before"><i class="sun"></i><i class="hill h1"></i><i class="hill h2"></i></div><div class="img after"><i class="sun"></i><i class="hill h1"></i><i class="hill h2"></i></div><span class="split"><i></i></span><span class="lbl l">Before</span><span class="lbl r">After</span></div>'
      + '<div class="ls-sliders">' + sl.map(function (s) { return '<div class="ls-sl ' + s[1] + '"><span>' + s[0] + '</span><div class="tr"><i></i><b></b></div></div>'; }).join('') + '</div>';
    return '<section class="ls-sec ls-media" id="ls-media"><div class="ls-wrap">'
      + head('01', 'Video & photo editing', 'Cut the film. *Grade the frame.*', 'Video editing and photo editing live side by side, docked into the same studio. Scroll to scrub.')
      + '<div class="ls-dock2">' + mod('ls-vid', 'Video editing', vid) + '<span class="ls-seam" aria-hidden="true"></span>' + mod('ls-photo', 'Photo editing', ph) + '</div>'
      + '<p class="ls-ill">Illustration</p>' + notes(['Video editing', 'Photo editing'])
      + '</div></section>';
  }
  function musicHTML() {
    var keys = ''; for (var i = 0; i < 12; i++) { var nm = ['B', 'A#', 'A', 'G#', 'G', 'F#', 'F', 'E', 'D#', 'D', 'C#', 'C'][i]; keys += '<i class="' + (nm.length > 1 ? 'b' : '') + '" data-r="' + i + '">' + (nm === 'C' ? 'C' : '') + '</i>'; }
    var body = '<div class="ls-transport"><button type="button" class="play on" aria-label="Pause"><i></i></button><span class="pos">1.1</span><span class="hint">Click the grid to add or remove notes</span><span class="vis">Visual only</span></div>'
      + '<div class="ls-roll"><div class="keys">' + keys + '</div><div class="grid" aria-label="Piano roll"><div class="cols">' + Array.apply(null, Array(32)).map(function (_, i) { return '<i class="' + (i % 4 === 0 ? 'bar' : '') + '"></i>'; }).join('') + '</div><b class="ph"></b></div></div>';
    return '<section class="ls-sec ls-music" id="ls-music"><div class="ls-wrap">'
      + head('02', 'Music composing', 'Write it in light. *Note by note.*', 'Compose music in the studio. Watch the notes light up as they play.', 'right')
      + mod('ls-pr', 'Music composing', body)
      + '<p class="ls-ill">Illustration · no sound</p>' + notes(['Music composing'])
      + '</div></section>';
  }
  function codeHTML() {
    var SRC = [
      ['c', '# Illustrative sample, not final'],
      ['', '<i class="k">module</i> <i class="t">Greeting</i>'],
      ['', '  text   <i class="o">=</i> <i class="s">"Hello, studio"</i>'],
      ['', '  colour <i class="o">=</i> <i class="v">lemon</i>'],
      ['', ''],
      ['', '  <i class="k">when</i> <i class="v">tapped</i>'],
      ['', '    <i class="f">show</i> text'],
      ['', '<i class="k">end</i>']
    ];
    var plain = function (h) { return h.replace(/<[^>]+>/g, ''); };
    var ed = '<div class="ls-tabs"><span class="on">greeting <em>custom language</em></span><span>untitled</span></div><div class="ls-ed">'
      + SRC.map(function (l, i) { var n = Math.max(1, plain(l[1]).length); return '<p class="' + l[0] + '"><i class="ln">' + (i + 1) + '</i><span class="tx" style="--n:' + n + '">' + (l[1] || '&nbsp;') + '</span></p>'; }).join('') + '<i class="car"></i></div>';
    var T = [['p', 'run greeting'], ['o', 'building module Greeting'], ['ok', 'done'], ['p', 'preview'], ['o', 'opening preview window'], ['p', '']];
    var term = '<div class="ls-term">' + T.map(function (l, i) { return '<p class="' + l[0] + '" style="--i:' + i + '">' + (l[0] === 'p' ? '<b>~/studio $</b> ' : l[0] === 'ok' ? '<b class="ok">✓</b> ' : '<b class="ar">▸</b> ') + esc(l[1]) + (i === T.length - 1 ? '<i class="car"></i>' : '') + '</p>'; }).join('') + '</div>';
    return '<section class="ls-sec ls-code" id="ls-code"><div class="ls-wrap ls-code-grid">'
      + '<div>' + head('03', 'Code, terminal & language', 'A studio that *speaks code.*', 'A built-in code editor, a terminal alongside it, and Lemon Studio’s own custom coding language.')
      + notes(['Coding', 'Terminal', 'Custom coding language']) + '</div>'
      + '<div class="ls-stack">' + mod('ls-edm', 'Code editor', ed) + '<span class="ls-seam h" aria-hidden="true"></span>' + mod('ls-tm', 'Terminal', term)
      + '<p class="ls-ill">Sample code and session are illustrative</p></div>'
      + '</div></section>';
  }
  function buildHTML() {
    var P = [['Header', 'hd'], ['Text', 'tx'], ['Image', 'im'], ['Button', 'bt'], ['Gallery', 'gl'], ['Form', 'fm']];
    var pal = '<div class="ls-pal">' + P.map(function (b) { return '<button type="button" class="ls-blk" data-b="' + b[1] + '"><i class="g ' + b[1] + '"></i>' + b[0] + '</button>'; }).join('') + '</div><p class="ls-mini hint">Drag a block, or tap to add</p>';
    var can = '<div class="ls-canvas"><p class="empty">Drop blocks here</p></div>';
    var pv = '<div class="ls-pvbar"><div class="seg" role="group" aria-label="Preview as"><button type="button" class="on" data-m="web">Website</button><button type="button" data-m="app">App</button></div><button type="button" class="ls-reset">Reset</button></div>'
      + '<div class="ls-pvwrap"><div class="ls-frame web"><div class="chrome"><i></i><i></i><i></i><span></span></div><div class="ls-site"></div></div></div>';
    return '<section class="ls-sec ls-build" id="ls-build"><div class="ls-wrap">'
      + head('04', 'Drag-and-drop building & preview', 'Drop it in. *See it live.*', 'Build apps and websites by dragging blocks into place, and watch them come together in the preview window.', 'center')
      + '<div class="ls-builder">' + mod('ls-bpal', 'Blocks', pal) + mod('ls-bcan', 'Canvas', can) + mod('ls-bpv', 'Preview window', pv)
      + '<span class="ls-ghost" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 2l15 9-6.5 1.6L16 20l-3 1.4-3.4-7.4L4 18z"/></svg><b></b></span></div>'
      + '<p class="ls-ill">Interactive illustration</p>' + notes(['Drag-and-drop app building', 'Drag-and-drop website building', 'Preview window'])
      + '</div></section>';
  }
  function modularHTML(kit) {
    var K = [['vid', 'Video', 6], ['mus', 'Music', 2], ['code', 'Code', 1], ['term', 'Terminal', 7], ['pv', 'Preview', 3]];
    return '<section class="ls-sec ls-modular" id="ls-modular"><div class="ls-wrap">'
      + head('05', 'Modular', 'Your studio, *your shape.*', 'Lemon Studio is modular. Arrange the workspace around what you are making right now.', 'right')
      + '<div class="ls-presets" role="group" aria-label="Workspace layouts">' + ['Edit', 'Compose', 'Code', 'Build'].map(function (n, i) { return '<button type="button" data-l="' + n.toLowerCase() + '"' + (i === 0 ? ' class="on"' : '') + '>' + n + '</button>'; }).join('') + '</div>'
      + '<div class="ls-ws" data-l="edit">' + K.map(function (k) { return '<div class="ls-wp p-' + k[0] + '"><div class="bar"><i></i><b>' + k[1] + '</b></div><div class="viz">' + kit.glyph(k[2]) + '<span></span><span></span><span></span></div></div>'; }).join('') + '</div>'
      + '<p class="ls-ill">Illustrative layouts</p>' + notes(['Modular'])
      + '</div></section>';
  }
  function exportHTML() {
    var G = ['{ }', '&lt;/&gt;', '( )', '[ ]', '&lambda;', '#'];
    return '<section class="ls-sec ls-export" id="ls-export"><div class="ls-wrap">'
      + head('06', 'Multi-language export', 'One project. *Many languages.*', 'When it is ready, export your work in multiple languages.')
      + '<div class="ls-exp"><svg class="ls-ewires" aria-hidden="true"></svg>'
      + '<div class="ls-proj"><span class="ic"><i></i><i></i><i></i></span><b>Your project</b><em>Export</em></div>'
      + '<div class="ls-outs">' + G.map(function (g, i) { return '<div class="ls-out" style="--i:' + i + '"><span class="gl">' + g + '</span><span class="bar"><i></i></span><span class="ck">✓</span></div>'; }).join('') + '</div>'
      + '</div><p class="ls-ill">Symbols are illustrative and stand for multiple languages</p>' + notes(['Multi-language export'])
      + '</div></section>';
  }
  function indexHTML() {
    return '<section class="ls-sec ls-index" id="ls-index"><div class="ls-wrap">'
      + head('07', 'Spec sheet', 'Everything in *Lemon Studio.*', null, 'center')
      + '<div class="ls-idx">' + FEATS.map(function (g) {
        return '<div class="ls-grp ls-rv"><div class="ls-grp-h"><b>' + esc(g.g) + '</b><span class="ports"><i></i><i></i></span></div>' + g.items.map(function (f) { return '<div class="ls-it"><h3>' + esc(f[0]) + '</h3><p>' + esc(f[1]) + '</p></div>'; }).join('') + '</div>';
      }).join('') + '</div></div></section>';
  }
  function ctaHTML(p, api) {
    return '<section class="ls-sec ls-end" id="ls-end"><div class="ls-grid-bg" aria-hidden="true"></div>'
      + '<div class="ls-end-in"><div class="ls-end-mark">' + [0, 1, 2, 3, 4, 5].map(function (i) { return '<i class="q' + i + '"></i>'; }).join('') + '<div class="ls-end-badge">' + api.iconSlot(p, 'pcta-badge') + '</div></div>'
      + '<p class="ls-status"><i></i>Coming soon</p>'
      + '<h2 class="ls-end-h ls-split" style="' + api.nstyle(p) + '">Lemon Studio<span class="ls-pd">.</span></h2>'
      + '<p class="ls-end-t ls-rv">' + esc(p.tagline || '') + '</p>'
      + '<div class="ls-cta-row ls-rv">' + api.dlPill(p) + '<button class="cta cta-ghost" data-nav="home"><svg viewBox="0 0 24 24" style="transform:scaleX(-1)"><use href="#i-arr"/></svg><span>Return home</span></button></div>'
      + '</div></section>';
  }
  function dockHTML(kit) {
    return '<nav class="ls-dock" aria-label="Studio modules">' + DOCK.map(function (d) { return '<button type="button" data-go="' + d[0] + '" title="' + esc(d[1]) + '"><span class="ic">' + kit.glyph(d[2]) + '</span><b>' + esc(d[1]) + '</b></button>'; }).join('') + '</nav>';
  }

  /* ---------------- behaviours ---------------- */
  function mediaFx(body, kit, ctx) {
    var row = body.querySelector('.ls-dock2'); if (!row) return;
    var ph = row.querySelector('.ls-tl .ph'), tc = row.querySelector('.tc'), scenes = [].slice.call(row.querySelectorAll('.scene')), clips = [].slice.call(row.querySelectorAll('.clip[data-i]'));
    var img = row.querySelector('.img.after'), split = row.querySelector('.split'), sl = [].slice.call(row.querySelectorAll('.ls-sl'));
    var bounds = [0, .25, .52, .75, 1.01], cur = -1;
    function pad(n) { return (n < 10 ? '0' : '') + n; }
    function apply(p) {
      ph.style.left = 'calc(30px + (100% - 30px) * ' + p.toFixed(4) + ')';
      var s = Math.floor(p * 24 * 24), sec = Math.floor(s / 24), fr = s % 24; tc.textContent = '00:00:' + pad(sec) + ':' + pad(fr);
      var k = 0; while (k < 3 && p >= bounds[k + 1]) k++;
      if (k !== cur) { cur = k; scenes.forEach(function (sc, i) { sc.classList.toggle('on', i === k); }); clips.forEach(function (c, i) { c.classList.toggle('on', i === k); }); }
      var v = [.5 + Math.sin(p * 3.2) * .3, .4 + p * .45, .3 + Math.sin(p * 2.2 + .5) * .35 + .2, .2 + p * .6];
      sl.forEach(function (el, i) { var x = Math.max(.04, Math.min(.96, v[i])); el.querySelector('i').style.width = (x * 100) + '%'; el.querySelector('b').style.left = (x * 100) + '%'; });
      img.style.filter = 'brightness(' + (.75 + v[0] * .6).toFixed(2) + ') contrast(' + (.8 + v[1] * .6).toFixed(2) + ') saturate(' + (.5 + v[2] * 1.3).toFixed(2) + ') sepia(' + (v[3] * .35).toFixed(2) + ')';
      var sp = 30 + p * 45; img.style.clipPath = 'inset(0 0 0 ' + sp.toFixed(1) + '%)'; split.style.left = sp.toFixed(1) + '%';
    }
    apply(kit.reduce ? .62 : 0);
    if (kit.reduce) return;
    ctx.gsap(function () {
      ScrollTrigger.create({ trigger: row, start: 'top 85%', end: 'bottom 20%', scrub: .5, onUpdate: function (s) { apply(s.progress); } });
      var seam = row.querySelector('.ls-seam'), mods = row.querySelectorAll('.ls-mod');
      gsap.fromTo(mods[0], { x: -60, rotate: -2 }, { x: 0, rotate: 0, ease: 'back.out(1.6)', duration: 1, scrollTrigger: { trigger: row, start: 'top 85%' } });
      gsap.fromTo(mods[1], { x: 60, rotate: 2 }, { x: 0, rotate: 0, ease: 'back.out(1.6)', duration: 1, scrollTrigger: { trigger: row, start: 'top 85%', onEnter: function () { setTimeout(function () { seam.classList.add('lit'); }, 700); } } });
    }, row);
  }

  function musicFx(body, kit, ctx) {
    var pr = body.querySelector('.ls-pr'); if (!pr) return;
    var grid = pr.querySelector('.grid'), ph = pr.querySelector('.ph'), keys = [].slice.call(pr.querySelectorAll('.keys i')), pos = pr.querySelector('.pos'), btn = pr.querySelector('.play');
    var ROWS = 12, STEPS = 32, LOOP = 6400, N = [];
    // a gentle, made-up phrase (rows: 0 = top)
    [[11, 0, 2], [7, 2, 2], [4, 4, 2], [7, 6, 2], [9, 8, 3], [7, 11, 1], [4, 12, 4], [11, 16, 2], [7, 18, 2], [2, 20, 3], [4, 23, 1], [7, 24, 4], [9, 28, 2], [11, 30, 2],
      [11, 0, 8], [9, 8, 8], [7, 16, 8], [9, 24, 8]].forEach(function (n, i) { add(n[0], n[1], n[2], i >= 14); });
    function add(r, s, l, chord) {
      var el = document.createElement('span'); el.className = 'nt' + (chord ? ' lo' : '');
      el.style.top = (r / ROWS * 100) + '%'; el.style.left = (s / STEPS * 100) + '%'; el.style.width = (l / STEPS * 100) + '%'; el.style.height = (100 / ROWS) + '%';
      grid.appendChild(el); N.push({ r: r, s: s, l: l, el: el }); return el;
    }
    grid.addEventListener('click', function (e) {
      var b = grid.getBoundingClientRect(), st = Math.floor((e.clientX - b.left) / b.width * STEPS), r = Math.floor((e.clientY - b.top) / b.height * ROWS);
      if (st < 0 || r < 0 || st >= STEPS || r >= ROWS) return;
      for (var i = N.length - 1; i >= 0; i--) { var n = N[i]; if (n.r === r && st >= n.s && st < n.s + n.l) { n.el.remove(); N.splice(i, 1); return; } }
      var el = add(r, st, Math.min(2, STEPS - st), false); el.classList.add('new');
    });
    var playing = !kit.reduce, vis = false, t0 = performance.now(), off = 0;
    btn.classList.toggle('on', playing); btn.setAttribute('aria-label', playing ? 'Pause' : 'Play');
    btn.addEventListener('click', function () { playing = !playing; btn.classList.toggle('on', playing); btn.setAttribute('aria-label', playing ? 'Pause' : 'Play'); if (playing) t0 = performance.now() - off * LOOP; });
    function frame(x) {
      ph.style.left = (x * 100).toFixed(2) + '%';
      var step = x * STEPS, lit = {};
      N.forEach(function (n) { var on = step >= n.s && step < n.s + n.l; if (on) lit[n.r] = 1; if (n.on !== on) { n.on = on; n.el.classList.toggle('on', on); } });
      keys.forEach(function (k, i) { var on = !!lit[i]; if (k._on !== on) { k._on = on; k.classList.toggle('on', on); } });
      pos.textContent = (Math.floor(step / 8) + 1) + '.' + (Math.floor(step / 2) % 4 + 1);
    }
    frame(kit.reduce ? .2 : 0);
    if (kit.reduce) return;
    watch(ctx, pr, function () { vis = true; }, function () { vis = false; }, 0);
    ctx.raf(function (t) { if (!vis || !playing) return; off = ((t - t0) % LOOP) / LOOP; frame(off); });
  }

  function codeFx(body, kit, ctx) {
    var st = body.querySelector('.ls-stack'); if (!st) return;
    var ed = st.querySelector('.ls-ed'), lines = [].slice.call(ed.querySelectorAll('.tx')), term = st.querySelector('.ls-term'), seam = st.querySelector('.ls-seam'), tm = timers(ctx);
    if (kit.reduce) { st.classList.add('typed', 'ran'); seam.classList.add('lit'); return; }
    var d = 200; lines.forEach(function (l) { var n = +l.style.getPropertyValue('--n') || 0; l.style.setProperty('--d', d + 'ms'); l.style.setProperty('--t', Math.max(1, n) * 28 + 'ms'); d += Math.max(1, n) * 28 + 160; });
    var total = d;
    ctx.inView(ed, function () {
      st.classList.add('typed');
      tm.set(function () { st.classList.add('ran'); }, total + 300);
    }, .35);
    ctx.gsap(function () {
      gsap.fromTo(st.querySelector('.ls-tm'), { y: 90, rotate: -2.5, opacity: .4 }, { y: 0, rotate: 0, opacity: 1, ease: 'none',
        scrollTrigger: { trigger: st, start: 'top 75%', end: 'center 55%', scrub: .6, onLeave: function () { seam.classList.add('lit'); }, onEnterBack: function () { seam.classList.remove('lit'); } } });
    }, st);
  }

  function buildFx(body, kit, ctx) {
    var b = body.querySelector('.ls-builder'); if (!b) return;
    var can = b.querySelector('.ls-canvas'), site = b.querySelector('.ls-site'), frame = b.querySelector('.ls-frame'), ghost = b.querySelector('.ls-ghost'), gl = ghost.querySelector('b');
    var pal = [].slice.call(b.querySelectorAll('.ls-blk')), modeBtns = [].slice.call(b.querySelectorAll('.seg button')), tm = timers(ctx), auto = !kit.reduce, vis = false, running = false, count = 0;
    var LAB = { hd: 'Header', tx: 'Text', im: 'Image', bt: 'Button', gl: 'Gallery', fm: 'Form' };
    var R = {
      hd: '<div class="r-hd"><i class="logo"></i><span></span><span></span><span></span></div>',
      tx: '<div class="r-tx"><p class="h"></p><p></p><p class="s"></p></div>',
      im: '<div class="r-im"><i></i></div>',
      bt: '<div class="r-bt"><span>Get started</span></div>',
      gl: '<div class="r-gl"><i></i><i></i><i></i></div>',
      fm: '<div class="r-fm"><span></span><b></b></div>'
    };
    function addBlock(k) {
      if (count >= 6) return;
      count++; can.classList.add('has');
      var w = document.createElement('div'); w.className = 'ls-wire'; w.innerHTML = '<i class="g ' + k + '"></i>' + LAB[k] + '<span class="h"></span>'; can.appendChild(w);
      var r = document.createElement('div'); r.className = 'ls-r'; r.innerHTML = R[k]; site.appendChild(r);
      requestAnimationFrame(function () { w.classList.add('in'); r.classList.add('in'); });
    }
    function reset() { count = 0; can.classList.remove('has'); [].slice.call(can.querySelectorAll('.ls-wire')).forEach(function (n) { n.remove(); }); site.innerHTML = ''; }
    function mode(m) { frame.classList.toggle('web', m === 'web'); frame.classList.toggle('app', m === 'app'); modeBtns.forEach(function (x) { x.classList.toggle('on', x.getAttribute('data-m') === m); }); }
    function stopAuto() { if (!auto) return; auto = false; running = false; tm.clear(); ghost.classList.remove('show'); }
    modeBtns.forEach(function (x) { x.addEventListener('click', function () { stopAuto(); mode(x.getAttribute('data-m')); }); });
    b.querySelector('.ls-reset').addEventListener('click', function () { stopAuto(); reset(); });
    // drag or tap from the palette
    var drag = null;
    pal.forEach(function (el) {
      el.addEventListener('pointerdown', function (e) {
        stopAuto(); e.preventDefault();
        drag = { k: el.getAttribute('data-b'), x: e.clientX, y: e.clientY, moved: false, node: null };
      });
    });
    ctx.on(window, 'pointermove', function (e) {
      if (!drag) return;
      if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 6) {
        drag.moved = true; var n = document.createElement('div'); n.className = 'ls-dragging'; n.textContent = LAB[drag.k]; body.appendChild(n); drag.node = n;
      }
      if (drag.node) drag.node.style.transform = 'translate(' + (e.clientX + 8) + 'px,' + (e.clientY + 8) + 'px)';
    });
    function endDrag(e) {
      if (!drag) return;
      var d = drag; drag = null;
      if (d.node) d.node.remove();
      if (!d.moved) { addBlock(d.k); return; }
      var t = document.elementFromPoint(e.clientX, e.clientY);
      if (t && (t.closest('.ls-bcan') || t.closest('.ls-bpv'))) addBlock(d.k);
    }
    ctx.on(window, 'pointerup', endDrag); ctx.on(window, 'pointercancel', function () { if (drag && drag.node) drag.node.remove(); drag = null; });
    ctx.cleanup(function () { body.querySelectorAll('.ls-dragging').forEach(function (n) { n.remove(); }); });
    if (kit.reduce) { ['hd', 'tx', 'im', 'bt'].forEach(addBlock); return; }
    // automatic demo: a ghost cursor drags blocks in
    var SEQ = ['hd', 'tx', 'im', 'bt', 'gl'], m = 'web';
    function pt(el, fx, fy) { var a = b.getBoundingClientRect(), r = el.getBoundingClientRect(); return [r.left - a.left + r.width * fx, r.top - a.top + r.height * fy]; }
    function go(p2, instant) { ghost.style.transition = instant ? 'none' : ''; ghost.style.transform = 'translate(' + p2[0].toFixed(0) + 'px,' + p2[1].toFixed(0) + 'px)'; }
    function run() {
      if (running || !auto) return; running = true; tm.clear();
      var t = 300;
      SEQ.forEach(function (k) {
        var src = b.querySelector('.ls-blk[data-b="' + k + '"]');
        tm.set(function () { if (!auto) return; ghost.classList.add('show'); ghost.classList.remove('carry'); go(pt(src, .5, .5)); }, t); t += 700;
        tm.set(function () { if (!auto) return; gl.textContent = LAB[k]; ghost.classList.add('carry'); src.classList.add('pick'); }, t); t += 250;
        tm.set(function () { if (!auto) return; src.classList.remove('pick'); var tgt = can.offsetParent && getComputedStyle(b.querySelector('.ls-bcan')).display !== 'none' ? can : site; go(pt(tgt, .5, .3 + Math.min(count, 4) * .12)); }, t); t += 750;
        tm.set(function () { if (!auto) return; ghost.classList.remove('carry'); addBlock(k); }, t); t += 450;
      });
      tm.set(function () { if (!auto) return; ghost.classList.remove('show'); }, t); t += 2600;
      tm.set(function () { if (!auto) return; reset(); m = m === 'web' ? 'app' : 'web'; mode(m); running = false; run(); }, t);
    }
    watch(ctx, b, function () { vis = true; if (auto && !running) { if (count) reset(); run(); } }, function () { vis = false; if (auto) { running = false; tm.clear(); ghost.classList.remove('show'); } }, .3);
  }

  function modularFx(body, kit, ctx) {
    var ws = body.querySelector('.ls-ws'); if (!ws) return;
    var panels = [].slice.call(ws.querySelectorAll('.ls-wp')), btns = [].slice.call(body.querySelectorAll('.ls-presets button')), L = ['edit', 'compose', 'code', 'build'], idx = 0, tm = timers(ctx), vis = false, hold = 0;
    function set(l, animate) {
      var first = panels.map(function (p) { return p.getBoundingClientRect(); });
      ws.setAttribute('data-l', l); idx = L.indexOf(l);
      btns.forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-l') === l); });
      if (!animate || kit.reduce || !panels[0].animate) return;
      panels.forEach(function (p, i) {
        var a = first[i], z = p.getBoundingClientRect(); if (!z.width || !z.height) return;
        var dx = a.left - z.left, dy = a.top - z.top, sx = a.width / z.width, sy = a.height / z.height;
        p.animate([{ transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + sx + ',' + sy + ')', transformOrigin: '0 0' }, { transform: 'none', transformOrigin: '0 0' }], { duration: 750, easing: 'cubic-bezier(.3,1.3,.4,1)' });
      });
      ws.classList.remove('snap'); void ws.offsetWidth; ws.classList.add('snap');
    }
    btns.forEach(function (b) { b.addEventListener('click', function () { hold = performance.now() + 9000; set(b.getAttribute('data-l'), true); }); });
    if (kit.reduce) return;
    function loop() { tm.set(function () { if (vis && performance.now() > hold) set(L[(idx + 1) % L.length], true); loop(); }, 3200); }
    watch(ctx, ws, function () { vis = true; }, function () { vis = false; }, .3);
    loop();
  }

  function exportFx(body, kit, ctx) {
    var ex = body.querySelector('.ls-exp'); if (!ex) return;
    var svg = ex.querySelector('.ls-ewires'), proj = ex.querySelector('.ls-proj'), outs = [].slice.call(ex.querySelectorAll('.ls-out')), NS = 'http://www.w3.org/2000/svg', paths = [], lens = [], prog = kit.reduce ? 1 : 0;
    outs.forEach(function () { var p = document.createElementNS(NS, 'path'); svg.appendChild(p); paths.push(p); });
    function geom() {
      var fr = ex.getBoundingClientRect(); if (!fr.width) return;
      svg.setAttribute('viewBox', '0 0 ' + fr.width.toFixed(0) + ' ' + fr.height.toFixed(0));
      var a = proj.getBoundingClientRect();
      outs.forEach(function (o, i) {
        var b = o.getBoundingClientRect(), d;
        if (b.left > a.right - 4) { var x1 = a.right - fr.left, y1 = a.top + a.height / 2 - fr.top, x2 = b.left - fr.left, y2 = b.top + b.height / 2 - fr.top, mx = (x2 - x1) / 2; d = 'M' + x1 + ' ' + y1 + ' C' + (x1 + mx) + ' ' + y1 + ' ' + (x2 - mx) + ' ' + y2 + ' ' + x2 + ' ' + y2; }
        else { var X1 = a.left + 26 - fr.left, Y1 = a.bottom - fr.top, X2 = b.left - fr.left, Y2 = b.top + b.height / 2 - fr.top, rr = Math.min(16, (X2 - X1) / 2); d = 'M' + X1 + ' ' + Y1 + ' V' + (Y2 - rr) + ' Q' + X1 + ' ' + Y2 + ' ' + (X1 + rr) + ' ' + Y2 + ' H' + X2; }
        paths[i].setAttribute('d', d); lens[i] = paths[i].getTotalLength(); paths[i].style.strokeDasharray = lens[i] + ' ' + lens[i];
      });
      apply();
    }
    function apply() {
      outs.forEach(function (o, i) {
        var a = .05 + i * .07, k = seg(prog, a, a + .3), f = seg(prog, a + .25, a + .55);
        paths[i].style.strokeDashoffset = ((lens[i] || 0) * (1 - k)).toFixed(1);
        o.classList.toggle('on', k > .95); o.style.setProperty('--f', f.toFixed(3)); o.classList.toggle('done', f >= 1);
      });
      proj.classList.toggle('on', prog > .02);
    }
    onSize(ctx, ex, geom);
    if (window.ScrollTrigger) { ScrollTrigger.addEventListener('refresh', geom); ctx.cleanup(function () { ScrollTrigger.removeEventListener('refresh', geom); }); }
    if (!kit.reduce) ctx.gsap(function () { ScrollTrigger.create({ trigger: ex, start: 'top 80%', end: 'bottom 45%', scrub: .6, onUpdate: function (s) { prog = s.progress; apply(); } }); }, ex);
  }

  function dockFx(body, kit, ctx) {
    var dock = body.querySelector('.ls-dock'); if (!dock) return;
    var btns = [].slice.call(dock.querySelectorAll('button'));
    body.querySelectorAll('[data-go]').forEach(function (b) {
      b.addEventListener('click', function () { var el = document.getElementById(b.getAttribute('data-go')); if (el) el.scrollIntoView({ behavior: kit.reduce ? 'auto' : 'smooth', block: 'start' }); });
    });
    ctx.gsap(function () {
      ScrollTrigger.create({ trigger: body.querySelector('#ls-media'), endTrigger: body.querySelector('#ls-index'), start: 'top 70%', end: 'top 60%', toggleClass: { targets: dock, className: 'show' } });
      DOCK.forEach(function (d, i) {
        var sec = body.querySelector('#' + d[0]); if (!sec) return;
        ScrollTrigger.create({ trigger: sec, start: 'top 55%', end: 'bottom 55%', onToggle: function (s) { btns[i].classList.toggle('on', s.isActive); } });
      });
    }, body);
  }

  function scrollFx(body, kit, ctx) {
    if (kit.reduce) return;
    ctx.gsap(function () {
      body.querySelectorAll('.ls-split').forEach(function (h) { gsap.from(kit.splitReveal(h), { yPercent: 110, duration: .9, stagger: .05, ease: 'back.out(1.4)', scrollTrigger: { trigger: h, start: 'top 88%' } }); });
      gsap.set(body.querySelectorAll('.ls-rv'), { opacity: 0, y: 30 });
      ScrollTrigger.batch(body.querySelectorAll('.ls-rv'), { start: 'top 92%', once: true, onEnter: function (els) { gsap.to(els, { opacity: 1, y: 0, duration: .9, stagger: .08, ease: 'power3.out', overwrite: true }); } });
      // rack tiles slide in from alternating sides and snap
      var tiles = body.querySelectorAll('.ls-tile');
      tiles.forEach(function (t, i) { var dir = [[-80, 0], [0, 70], [80, 0], [0, -70]][i % 4]; gsap.set(t, { x: dir[0], y: dir[1], opacity: 0, rotate: i % 2 ? 4 : -4 }); });
      ScrollTrigger.batch(tiles, { start: 'top 90%', once: true, onEnter: function (els) { gsap.to(els, { x: 0, y: 0, opacity: 1, rotate: 0, duration: .8, stagger: .07, ease: 'back.out(1.7)', overwrite: true, onComplete: function () { this.targets().forEach(function (el) { el.classList.add('snapped'); }); } }); } });
      body.querySelectorAll('.ls-mod').forEach(function (m) { if (m.closest('.ls-dock2') || m.closest('.ls-stack')) return; gsap.from(m, { y: 60, opacity: 0, duration: 1, ease: 'back.out(1.3)', scrollTrigger: { trigger: m, start: 'top 90%' } }); });
      body.querySelectorAll('.ls-stack .ls-edm').forEach(function (m) { gsap.from(m, { y: 60, opacity: 0, duration: 1, ease: 'back.out(1.3)', scrollTrigger: { trigger: m, start: 'top 90%' } }); });
      var hero = body.querySelector('.ls-hero');
      gsap.to(body.querySelector('.ls-hero-in'), { y: -70, opacity: .15, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
      gsap.to(body.querySelector('.ls-blocks'), { y: 120, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
      var end = body.querySelector('.ls-end'), q = end.querySelectorAll('.ls-end-mark > i');
      var from = [[-260, -120, -40], [240, -150, 30], [-300, 80, 25], [280, 110, -35], [-120, 200, 60], [140, -230, -50]];
      q.forEach(function (el, i) { gsap.fromTo(el, { x: from[i][0], y: from[i][1], rotate: from[i][2], opacity: 0 }, { x: 0, y: 0, rotate: 0, opacity: 1, ease: 'none', scrollTrigger: { trigger: end, start: 'top 95%', end: 'top 25%', scrub: .6 } }); });
    }, body);
  }

  window.BLApps['lemon-studio'] = {
    intro: intro,
    render: function (body, p, api, kit, ctx) {
      body.innerHTML = heroHTML(p, api, kit) + rackHTML(kit) + mediaHTML() + musicHTML() + codeHTML() + buildHTML() + modularHTML(kit) + exportHTML() + indexHTML() + ctaHTML(p, api) + dockHTML(kit);
      if (kit.reduce) body.classList.add('ls-reduce');
      mediaFx(body, kit, ctx);
      musicFx(body, kit, ctx);
      codeFx(body, kit, ctx);
      buildFx(body, kit, ctx);
      modularFx(body, kit, ctx);
      exportFx(body, kit, ctx);
      dockFx(body, kit, ctx);
      scrollFx(body, kit, ctx);
    }
  };
})();
