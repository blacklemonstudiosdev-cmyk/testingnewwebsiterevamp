/* photography: bespoke product page. Registered as window.BLApps['photography']. See assets/apps/README.md.
   Concept: "exhibition / contact sheet". Keeps the phone-to-camera opening (assets/photo-intro.js) and carries
   its monochrome viewfinder look (black, white, red) into a quiet, gallery-like page.
   The only pricing facts: completely free for personal use; $9.99 one-time purchase licence for commercial use. */
(function () {
  'use strict';
  /* Payment for the commercial licence runs through Lemon Squeezy (see legal/terms.md). These are the
     same checkout and licence-receive links the BlackLemon Photography site uses. */
  var LS_CHECKOUT = 'https://dodo.pe/blphotography';
  var LICENSE_PAGE = 'https://photography.blacklemonstudios.com.au/#license';
  window.BLApps = window.BLApps || {};

  function ss(a, b, x) { var t = (x - a) / (b - a); t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function homeBtn() { return '<button class="cta cta-ghost" data-nav="home"><svg viewBox="0 0 24 24" style="transform:scaleX(-1)"><use href="#i-arr"/></svg><span>Return home</span></button>'; }

  var IMG_H = '/Inside/products/photography/header.jpg', IMG_G = '/Inside/products/photography/grid.jpg';
  /* crops of the two real photos; every window avoids the lettering baked into the artwork
     [image, background-size %, position x %, position y %] */
  var FR = [['H', 225, 35.6, 2.4], ['G', 115, 50, 55.3], ['G', 220, 28, 73.3], ['H', 300, 24.5, 19], ['G', 300, 98, 37.4], ['H', 240, 26, 8.6],
            ['G', 160, 0, 84.8], ['G', 260, 50, 40.1], ['H', 500, 28.8, 22], ['G', 240, 87.7, 95.4], ['G', 320, .5, 37], ['G', 140, 32.5, 68.6]];
  function frameStyle(f, src) { return 'background-image:url(\'' + (f[0] === 'H' ? src.h : src.g) + '\');background-size:' + f[1] + '% auto;background-position:' + f[2] + '% ' + f[3] + '%'; }

  window.BLApps['photography'] = {
    /* the existing phone -> camera opening */
    intro: function (host, onReveal) { return (window.BLPhotoIntro && window.THREE) ? window.BLPhotoIntro.start(host, onReveal) : null; },

    render: function (body, p, api, kit, ctx) {
      var R = kit.reduce, esc = kit.esc, ns = api.nstyle(p);
      var src = { h: p.header || IMG_H, g: IMG_G };

      var sheet = FR.map(function (f, i) {
        var n = i + 1;
        return '<figure class="ph-fr' + (n === 6 ? ' pick' : '') + (n === 3 || n === 10 ? ' x' : '') + '" data-i="' + i + '"><div class="ph-img" style="' + frameStyle(f, src) + '"></div>'
          + (n === 6 ? '<svg class="ph-pen" viewBox="0 0 120 84" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M60 5 C 98 3, 117 22, 115 44 C 113 70, 84 81, 54 79 C 22 77, 4 62, 6 40 C 8 18, 30 6, 66 7"/></svg>' : '')
          + (n === 3 || n === 10 ? '<svg class="ph-pen ph-x" viewBox="0 0 120 84" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M18 14 L 102 72"/><path pathLength="1" d="M100 12 L 20 70"/></svg>' : '')
          + '<figcaption><span>' + n + '</span><span>' + n + 'A</span></figcaption></figure>';
      }).join('');
      var strip = FR.concat(FR.slice(0, 4)).map(function (f, i) { return '<div class="ph-sf"><div class="ph-img" style="' + frameStyle(f, src) + '"></div><span>' + (i + 1) + '</span></div>'; }).join('');

      body.innerHTML =
        /* ---------- hero: the viewfinder from the opening stays on ---------- */
        '<section class="ph-hero"><div class="ph-vf" aria-hidden="true"><i></i><i></i><i></i><i></i>'
      + '<span class="ro">1/250 &nbsp; F2.8 &nbsp; ISO 100</span><span class="fr">[ 36 ]</span><span class="af"><b></b>AF</span>'
      + '<div class="ph-thirds"><i></i><i></i><i></i><i></i></div>'
      + '<div class="ph-ev"><span>-2</span><i></i><i></i><i></i><i class="z"></i><i></i><i></i><i></i><span>+2</span></div></div>'
      + '<div class="ph-hero-in">' + api.iconSlot(p, 'px-badge ph-badge')
      + '<p class="ph-kicker p2-rise" style="--d:.1s"><span class="dot"></span>' + esc(p.status || 'Available now') + '</p>'
      + '<h1 class="ph-title p2-rise" style="--d:.2s;' + ns + '"><span>BlackLemon</span>Photography</h1>'
      + '<p class="p2-lede">' + kit.animWords(p.tagline || '') + '</p>'
      + '<div class="p2-cta p2-rise ph-hero-cta" style="--d:.55s">' + api.dlControls(p) + '</div></div></section>'

        /* ---------- darkroom: the print develops under the safelight ---------- */
      + '<section class="ph-dark"><div class="ph-pin"><div class="ph-safe" aria-hidden="true"></div><div class="ph-in ph-dark-in">'
      + '<div class="ph-dark-copy"><p class="ph-eye">Plate 01 <span class="ph-timer">00:00</span></p>'
      + '<h2 class="ph-big"><span class="w1">Captured</span><span class="w2">and curated.</span></h2>'
      + '<p class="p2-sub">The lens behind BlackLemon, one frame at a time.</p></div>'
      + '<div class="ph-tray"><div class="ph-print"><div class="ph-print-img" style="background-image:url(\'' + src.h + '\')"></div></div><span class="ph-dev">Developing</span></div>'
      + '</div></div></section>'

        /* ---------- contact sheet ---------- */
      + '<section class="ph-sheet-sec"><div class="ph-in">'
      + '<header class="ph-hd"><p class="ph-eye">Contact sheet</p><h2 class="ph-h">Every frame, <span class="red">considered.</span></h2>'
      + '<p class="p2-sub">Curating means choosing. The circled frame is the keeper.' + (kit.fine ? ' Hover any frame to look closer.' : '') + '</p></header>'
      + '<div class="ph-sheet"><div class="ph-edge">BLACKLEMON &#9656; 36 EXP</div><div class="ph-grid">' + sheet + '</div><div class="ph-edge r">&#9666; PHOTOGRAPHY</div>'
      + (kit.fine ? '<div class="ph-loupe" aria-hidden="true"><div class="ph-loupe-in"></div></div>' : '') + '</div>'
      + '</div></section>'

        /* ---------- film strip ---------- */
      + '<section class="ph-strip" aria-hidden="true"><div class="ph-film"><div class="ph-film-row">' + strip + '</div></div>'
      + '<p class="ph-strip-t"><span>Captured</span><i></i><span>Curated</span><i></i><span>BlackLemon</span></p></section>'

        /* ---------- viewfinder ---------- */
      + '<section class="ph-look"><div class="ph-in ph-look-in">'
      + '<header class="ph-hd"><p class="ph-eye">Through the lens</p><h2 class="ph-h">Look <span class="red">closer.</span></h2>'
      + '<p class="p2-sub">Find the frame, then press the shutter.</p></header>'
      + '<div class="ph-cam"><div class="ph-cam-img" style="background-image:url(\'' + src.h + '\')"></div><div class="ph-cam-demo"></div></div>'
      + '</div></section>'

        /* ---------- licensing (payment: Lemon Squeezy checkout, same link as blacklemonphotography.vercel.app) ---------- */
      + '<section class="ph-lic"><div class="ph-in">'
      + '<header class="ph-hd center"><p class="ph-eye">Licensing</p><h2 class="ph-h">Free for personal use. <span class="red">$9.99 for commercial.</span></h2>'
      + '<p class="p2-sub">Two licences, nothing complicated.</p></header>'
      + '<div class="ph-plans">'
      + '<article class="ph-plan"><header><span class="no">No. 1</span><span>Personal</span></header><p class="ph-price">Free</p>'
      + '<ul><li><b>Free for personal use</b><span>Completely free when you are using it for personal use.</span></li></ul><footer>Personal licence</footer>' + (p.url ? '<a class="ph-buy ghost" href="' + kit.esc(p.url) + '" target="_blank" rel="noopener">Open BlackLemon Photography <span aria-hidden="true">↗</span></a>' : '') + '</article>'
      + '<article class="ph-plan com"><header><span class="no">No. 2</span><span>Commercial</span><em>One-time</em></header><p class="ph-price"><sup>$</sup>9.99</p>'
      + '<ul><li><b>Commercial licence</b><span>For commercial use, the licence costs $9.99.</span></li><li><b>One-time purchase</b><span>You buy the commercial licence once. It is a one-time purchase.</span></li></ul><footer>Commercial licence</footer>'
      + '<a class="ph-buy" href="' + LS_CHECKOUT + '" target="_blank" rel="noopener">Buy licence · $9.99 <span aria-hidden="true">→</span></a>'
      + '<a class="ph-receive" href="' + LICENSE_PAGE + '" target="_blank" rel="noopener">Already bought? Receive your licence ↗</a></article>'
      + '</div></div></section>'

        /* ---------- how licensing works ---------- */
      + '<section class="ph-how"><div class="ph-in">'
      + '<header class="ph-hd center"><p class="ph-eye">How licensing works</p><h2 class="ph-h">One question.</h2><p class="p2-sub">Pick an answer to see which licence you need.</p></header>'
      + '<div class="ph-flow" data-k="">'
      + '<div class="ph-q">Will you use it commercially?</div>'
      + '<div class="ph-branches" role="group" aria-label="Will you use it commercially?"><button type="button" class="ph-b" data-k="personal" aria-pressed="false">No, personal use</button><button type="button" class="ph-b" data-k="commercial" aria-pressed="false">Yes, commercial use</button></div>'
      + '<div class="ph-results" aria-live="polite"><div class="ph-r" data-k="personal"><b>Free</b><p>Personal use is completely free.</p></div>'
      + '<div class="ph-r" data-k="commercial"><b>$9.99</b><p>Get the commercial licence, a one-time purchase.</p><a class="ph-buy" href="' + LS_CHECKOUT + '" target="_blank" rel="noopener">Buy licence <span aria-hidden="true">→</span></a></div></div>'
      + '</div></div></section>'

        /* ---------- CTA: the shutter opens ---------- */
      + '<section class="ph-cta"><svg class="ph-iris" viewBox="0 0 1000 1000" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path class="hole"/><g class="blades"></g></svg>'
      + '<div class="ph-cta-in">' + api.iconSlot(p, 'pcta-badge ph-cta-badge')
      + '<p class="ph-eye">Frame 36 of 36</p><h2 class="ph-cta-h" style="' + ns + '">Step into <span class="red">the frame.</span></h2>'
      + '<div class="p2-cta-row">' + api.dlPill(p) + homeBtn() + '</div></div></section>';

      /* ---------- viewfinder demo ---------- */
      ctx.demo('view', body.querySelector('.ph-cam-demo'));

      /* ---------- contact sheet loupe (mouse only) ---------- */
      (function () {
        var sh = body.querySelector('.ph-sheet'), lp = body.querySelector('.ph-loupe'); if (!lp) return;
        var inner = lp.querySelector('.ph-loupe-in'), Z = 2.6, L = 170, cur = null;
        [].forEach.call(sh.querySelectorAll('.ph-fr'), function (fr) {
          var img = fr.querySelector('.ph-img');
          fr.addEventListener('pointerenter', function () { cur = img; inner.setAttribute('style', img.getAttribute('style')); lp.classList.add('on'); });
          fr.addEventListener('pointerleave', function () { lp.classList.remove('on'); cur = null; });
          fr.addEventListener('pointermove', function (e) {
            if (cur !== img) return;
            var r = img.getBoundingClientRect(), sr = sh.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top;
            lp.style.transform = 'translate(' + (e.clientX - sr.left - L / 2) + 'px,' + (e.clientY - sr.top - L / 2) + 'px)';
            inner.style.width = r.width + 'px'; inner.style.height = r.height + 'px';
            inner.style.transform = 'translate(' + (L / 2 - mx * Z) + 'px,' + (L / 2 - my * Z) + 'px) scale(' + Z + ')';
          });
        });
      })();

      /* ---------- licence chooser ---------- */
      (function () {
        var flow = body.querySelector('.ph-flow'), bs = [].slice.call(flow.querySelectorAll('.ph-b'));
        bs.forEach(function (b) { b.addEventListener('click', function () { var k = b.getAttribute('data-k'); flow.setAttribute('data-k', k); bs.forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); }); });
      })();

      /* ---------- the shutter (iris) for the CTA ---------- */
      var iris = (function () {
        var svg = body.querySelector('.ph-iris'), hole = svg.querySelector('.hole'), blades = svg.querySelector('.blades'), n = 6, lines = [];
        for (var i = 0; i < n; i++) { var l = document.createElementNS('http://www.w3.org/2000/svg', 'path'); blades.appendChild(l); lines.push(l); }
        return function (open) { // open 0 (closed) -> 1 (wide)
          var r = lerp(8, 760, open), rot = lerp(70, 0, open) * Math.PI / 180, c = 500, pts = [], d = 'M-200 -200H1200V1200H-200Z';
          for (var k = 0; k < n; k++) { var a = rot + k / n * Math.PI * 2; pts.push([c + Math.cos(a) * r, c + Math.sin(a) * r]); }
          d += 'M' + pts.map(function (q) { return q[0].toFixed(1) + ' ' + q[1].toFixed(1); }).join('L') + 'Z';
          hole.setAttribute('d', d);
          lines.forEach(function (l, k) { var q = pts[k], a = rot + k / n * Math.PI * 2 + Math.PI / 2 + .55; l.setAttribute('d', 'M' + q[0].toFixed(1) + ' ' + q[1].toFixed(1) + 'L' + (q[0] + Math.cos(a) * 1400).toFixed(1) + ' ' + (q[1] + Math.sin(a) * 1400).toFixed(1)); });
          svg.style.opacity = open > .98 ? 0 : 1;
        };
      })();
      iris(R ? 1 : 0);

      /* ---------- scroll choreography ---------- */
      var dark = body.querySelector('.ph-dark'), print = body.querySelector('.ph-print'), pimg = body.querySelector('.ph-print-img'), timer = body.querySelector('.ph-timer'),
        devL = body.querySelector('.ph-dev'), w2 = body.querySelector('.ph-big .w2'), safe = body.querySelector('.ph-safe'), tray = body.querySelector('.ph-tray');
      function develop(k) {
        var dev = ss(.06, .58, k), lift = ss(.62, .9, k);
        pimg.style.filter = 'grayscale(1) contrast(' + lerp(.12, 1.12, dev).toFixed(3) + ') brightness(' + lerp(2.6, .98, dev).toFixed(3) + ')';
        pimg.style.opacity = lerp(.04, 1, dev).toFixed(3);
        print.style.transform = 'translateY(' + (-lift * 7).toFixed(2) + '%) rotate(' + lerp(-2.5, 0, lift).toFixed(2) + 'deg) scale(' + (1 + lift * .05).toFixed(3) + ')';
        tray.style.setProperty('--lift', lift.toFixed(3));
        var s = Math.round(dev * 60); timer.textContent = '00:' + (s < 10 ? '0' : '') + s;
        devL.textContent = dev >= .999 ? 'Developed' : 'Developing';
        w2.style.opacity = lift.toFixed(3); w2.style.transform = 'translateY(' + ((1 - lift) * 30).toFixed(1) + 'px)';
        safe.style.opacity = lerp(1, .35, lift).toFixed(3);
      }
      develop(R ? 1 : 0);

      ctx.gsap(function () {
        var gsap = window.gsap, ST = window.ScrollTrigger;
        if (R) return;
        ST.create({ trigger: dark, start: 'top top', end: 'bottom bottom', scrub: true, onUpdate: function (s) { develop(s.progress); }, onRefresh: function (s) { develop(s.progress); } });
        body.querySelectorAll('.ph-h, .ph-cta-h').forEach(function (h) { gsap.from(kit.splitReveal(h), { yPercent: 115, duration: 1.05, stagger: .07, ease: 'power4.out', scrollTrigger: { trigger: h, start: 'top 88%' } }); });
        body.querySelectorAll('.ph-eye').forEach(function (el) { if (el.querySelector('.ph-timer')) return; ST.create({ trigger: el, start: 'top 92%', once: true, onEnter: function () { kit.scramble(el); } }); });
        gsap.to(body.querySelector('.ph-hero-in'), { y: -70, opacity: 0, ease: 'none', scrollTrigger: { trigger: body.querySelector('.ph-hero'), start: 'top top', end: 'bottom top', scrub: true } });
        gsap.to(body.querySelector('.ph-vf'), { scale: 1.08, opacity: .2, ease: 'none', scrollTrigger: { trigger: body.querySelector('.ph-hero'), start: 'top top', end: 'bottom top', scrub: true } });
        // contact sheet: frames print in, then the grease pencil marks the keeper and crosses out two
        var frs = body.querySelectorAll('.ph-fr'); gsap.set(frs, { opacity: 0 });
        ST.batch(frs, { start: 'top 92%', once: true, onEnter: function (els) { gsap.fromTo(els, { opacity: 0, y: 24 }, { opacity: 1, y: 0, stagger: .05, duration: .8, ease: 'power3.out' }); } });
        var sheetEl = body.querySelector('.ph-sheet');
        gsap.fromTo(body.querySelectorAll('.ph-pen:not(.ph-x) path'), { strokeDashoffset: 1 }, { strokeDashoffset: 0, ease: 'none', scrollTrigger: { trigger: sheetEl, start: 'top 65%', end: 'top 15%', scrub: true } });
        gsap.fromTo(body.querySelectorAll('.ph-x path'), { strokeDashoffset: 1 }, { strokeDashoffset: 0, ease: 'none', stagger: .2, scrollTrigger: { trigger: sheetEl, start: 'top 35%', end: 'center 25%', scrub: true } });
        gsap.fromTo(body.querySelector('.ph-film-row'), { xPercent: 0 }, { xPercent: -45, ease: 'none', scrollTrigger: { trigger: body.querySelector('.ph-strip'), start: 'top bottom', end: 'bottom top', scrub: true } });
        gsap.fromTo(body.querySelector('.ph-strip-t'), { xPercent: 10 }, { xPercent: -20, ease: 'none', scrollTrigger: { trigger: body.querySelector('.ph-strip'), start: 'top bottom', end: 'bottom top', scrub: true } });
        gsap.from(body.querySelector('.ph-cam'), { y: 60, opacity: 0, duration: 1.1, ease: 'power3.out', scrollTrigger: { trigger: body.querySelector('.ph-cam'), start: 'top 88%' } });
        var plans = body.querySelectorAll('.ph-plan'); gsap.set(plans, { opacity: 0 });
        ST.batch(plans, { start: 'top 90%', once: true, onEnter: function (els) { gsap.fromTo(els, { opacity: 0, y: 50 }, { opacity: 1, y: 0, stagger: .14, duration: 1, ease: 'power3.out' }); } });
        var cta = body.querySelector('.ph-cta'), st = { o: 0 };
        gsap.to(st, { o: 1, ease: 'none', onUpdate: function () { iris(st.o); }, scrollTrigger: { trigger: cta, start: 'top 85%', end: 'top 5%', scrub: true } });
      }, body);
    }
  };
})();
