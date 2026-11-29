/* ======================================================================
   BlackLemon — product pages. No scroll-pinning: reveals use
   IntersectionObserver + CSS transitions (so nothing snaps or overlaps
   and the page always starts at the top). Each product has its own
   interactive demo and its own mix of sections.
   window.BLProduct = { render, teardown }
   ====================================================================== */
(function () {
  'use strict';
  var API = null, raf = 0, demos = [], ios = [], scrollFixed = false, reduce = false;
  try { reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function rep(n, s) { var o = ''; for (var i = 0; i < n; i++) o += s; return o; }

  var GLYPH = ['<path d="M12 3v18M3 12h18"/>', '<path d="M4 7h16M4 12h16M4 17h10"/>', '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>',
    '<path d="M5 12l5 5L20 7"/>', '<path d="M12 3l2.5 6L21 9l-5 4 2 7-6-4-6 4 2-7-5-4 6.5 0z"/>', '<rect x="4" y="5" width="16" height="14" rx="2"/><path d="M4 9h16"/>',
    '<path d="M4 17V7l4 4 4-6 4 8 4-4v8z"/>', '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3"/>'];

  /* ===================== per-product content ===================== */
  var C = {
    soundly: { eyebrow: 'Sound, by feel', hl: 'Volume you can <span class="gradx">feel.</span>', demo: 'dial',
      a: ['Turn it', 'A dial, not a slider.', 'Grab the wheel and turn — drag it with your mouse. Every notch lights as it passes, so you feel exactly where the level sits.', ['Drag me', 'Click + turn']],
      mid: [{ t: 'feature', demo: 'levels', flip: true, k: 'Everywhere', h: 'One dial for every app.', b: 'Per-app and per-output levels, remembered. Soundly keeps each one right where you left it.' }, { t: 'carousel' }],
      feats: [['Menu-bar dial', 'A real dial in your menu bar — click and turn.'], ['Keyboard + scroll', 'Nudge up and down from anywhere.'], ['Per-app levels', 'Set each app once; it stays.'], ['Per-output memory', 'Headphones, speakers, display — each its own.'], ['Smooth ramps', 'Levels glide between notches.'], ['Tiny footprint', 'Native, quiet, out of your way.']],
      stmt: 'Turn the wheel and *every notch lights* as it passes. Volume becomes something you *feel.*', closer: 'Turn it up.' },

    nexus: { eyebrow: 'Your day, together', hl: 'Your day, <span class="gradx">in focus.</span>', demo: 'dash',
      a: ['Today', 'Everything, the moment you open.', 'Your timetable, what is due and where your focus went — one calm glance, no digging.', ['Live', 'On-device']],
      mid: [{ t: 'stats', items: [['6', 'classes today'], ['25', 'min focus blocks'], ['14', 'tasks done'], ['92', '% on track']] }, { t: 'gallery' }],
      feats: [['Timetable', 'Your week, blocked and colour-coded.'], ['Goal rings', 'Targets that fill as you move.'], ['Focus timer', 'Deep-work sessions, logged.'], ['Task bars', 'See what is due before it is late.'], ['Streaks', 'Momentum you will not break.'], ['Offline-first', 'Your dashboard, on your machine.']],
      stmt: 'Your timetable, your goals and your focus, *in one calm place.* Open it and the day *makes sense.*', closer: 'Make today count.' },

    mosaic: { eyebrow: 'Browse, lighter', hl: 'A browser that <span class="gradx">gets out of the way.</span>', demo: 'browser',
      a: ['Fast', 'Tabs that stay snappy.', 'Switch tabs and pages are already there — try clicking between them. A hundred open, still instant.', ['Click a tab', 'Live']],
      mid: [{ t: 'carousel' }],
      feats: [['Instant tabs', 'New tabs open in no time.'], ['Tab tiling', 'Snap pages side by side.'], ['Session save', 'Reopen everything later.'], ['Private by default', 'Trackers blocked, prints blurred.'], ['Sync', 'Your tabs across devices.'], ['Light on memory', 'Dozens of tabs, no fans.']],
      stmt: 'A browser should be *invisible.* Mosaic loads, tiles and remembers, then *gets out of your way.*', closer: 'Open the web.' },

    waveform: { eyebrow: 'Calls in the browser', hl: 'Call anyone, <span class="gradx">no app.</span>', demo: 'wave',
      a: ['Connect', 'A link is all it takes.', 'Send a link, they click it, you are talking — mute and end are right there. No installs, no accounts.', ['Mute', 'Hang up']],
      mid: [{ t: 'stats', items: [['40', 'ms latency'], ['0', 'installs'], ['12', 'in a call']] }, { t: 'gallery' }],
      feats: [['Peer-to-peer', 'Direct, encrypted, low-latency.'], ['No install', 'Any modern browser.'], ['Screen share', 'Show, don’t tell.'], ['Group calls', 'Bring everyone in.'], ['Live chat', 'Messages alongside the call.'], ['File drop', 'Send a file mid-call.']],
      stmt: 'Send a link and *you are talking.* No app, no account — just *a clear line* in the browser.', closer: 'Start a call.' },

    outpost: { eyebrow: 'Uptime, watched', hl: 'Know the second it <span class="gradx">goes down.</span>', demo: 'mon',
      a: ['Watch', 'Live, from everywhere.', 'Point Outpost at a repo or a URL and it checks from many regions, drawing latency and status in real time.', ['Multi-region', 'Realtime']],
      mid: [{ t: 'stats', items: [['99', '.98% uptime'], ['6', 'regions'], ['24', '/7 watch']] }, { t: 'carousel' }],
      feats: [['Repo + URL checks', 'Watch GitHub repos and endpoints.'], ['Multi-region', 'Probes from around the world.'], ['Live sparklines', 'Status drawn as it happens.'], ['Incidents', 'A clean timeline of every blip.'], ['Alerts', 'Email, webhook or push.'], ['Status page', 'Share uptime with users.']],
      stmt: 'Point Outpost at a repo and *watch it breathe.* The alert lands *before the outage does.*', closer: 'Start watching.' },

    'image-tailor': { eyebrow: 'Edit, precisely', hl: 'Every pixel, <span class="gradx">yours.</span>', demo: 'edit',
      a: ['Adjust', 'Sliders that respond.', 'Drag the sliders and the image answers instantly — exposure, colour, the reveal line, all live.', ['Drag a slider', 'Live']],
      mid: [{ t: 'gallery' }],
      feats: [['Live adjustments', 'Every slider updates in real time.'], ['Masks & layers', 'Precise, non-destructive.'], ['Curves', 'Full tonal control.'], ['Batch export', 'Hundreds at once.'], ['Presets', 'Save a look, apply anywhere.'], ['No upload', 'All on your machine.']],
      stmt: 'Move a slider and *the image answers.* Mask, tune and export — *every pixel under your hand.*', closer: 'Start editing.' },

    photography: { eyebrow: 'Through the lens', hl: 'Photography, <span class="gradx">captured.</span>', demo: 'view',
      a: ['Shoot', 'See it before you shoot.', 'A viewfinder that focuses with you — press the shutter and catch the frame.', ['Press the shutter']],
      mid: [{ t: 'carousel' }],
      feats: [['Viewfinder', 'Focus pull, guides, live read-out.'], ['Manual controls', 'Shutter, aperture, ISO.'], ['Collections', 'Curated sets, beautifully shown.'], ['RAW ready', 'Every detail preserved.'], ['Fast cull', 'Pick keepers in seconds.'], ['Share', 'Export a gallery in a click.']],
      stmt: 'Frame it, hold the moment, *bring the best forward.* Photography the way it *should feel.*', closer: 'Start shooting.' },

    'bl-encrypt': { eyebrow: 'Encryption, unbreakable', hl: 'Locked so tight <span class="gradx">even AI can’t.</span>', demo: 'cipher',
      a: ['Seal', 'Type it, watch it vanish.', 'Type a message and it turns to noise in real time. Only your key can read it back.', ['Type below', 'Live']],
      mid: [{ t: 'gallery' }],
      feats: [['Modern ciphers', 'AES-GCM and beyond.'], ['Keys stay local', 'Nothing is uploaded.'], ['AI-proof', 'No pattern to guess.'], ['Share safely', 'Ciphertext travels in the open.'], ['Files too', 'Encrypt documents.'], ['Open about how', 'No black boxes.']],
      stmt: 'Type it in the clear and *watch it vanish* into noise. Strong enough that *not even AI can read it.*', closer: 'Lock it down.' },

    revisionary: { eyebrow: 'Revision that sticks', hl: 'Turn notes into <span class="gradx">recall.</span>', demo: 'flash',
      a: ['Review', 'Flip it, grade it.', 'Click the card to flip, then grade how you did — the schedule bends to what you struggle with.', ['Click to flip', 'Grade it']],
      mid: [{ t: 'carousel' }],
      feats: [['Auto decks', 'Cards built from your material.'], ['Spaced repetition', 'SM-2 scheduling that works.'], ['Grading', 'Again, Hard, Good, Easy.'], ['Flip animations', 'Cards that feel good.'], ['Progress', 'See recall climb.'], ['On the web', 'Nothing to install.']],
      stmt: 'Paste your notes and *get a deck.* Review right before you forget, and *it finally sticks.*', closer: 'Start revising.' },

    thebigqolapp: { eyebrow: 'Quality of life', hl: 'Every little fix, <span class="gradx">in one place.</span>', demo: 'tog',
      a: ['Toggle', 'Flip what bugs you.', 'A long list of small fixes, each a switch away — click them on and off and feel the difference.', ['Click a toggle']],
      mid: [{ t: 'gallery' }],
      feats: [['Dozens of tweaks', 'Little fixes, all in one app.'], ['One-tap toggles', 'On means on, instantly.'], ['Fine controls', 'Dial each one in.'], ['Profiles', 'Work, home, focus.'], ['Lightweight', 'Quiet in the background.'], ['Always growing', 'New fixes over time.']],
      stmt: 'Every little annoyance, *a switch away.* Flip it once and *never think about it again.*', closer: 'Fix the little things.' },

    almandinepc: { eyebrow: 'On-device AI', hl: 'A private AI <span class="gradx">on your machine.</span>', demo: 'chat',
      a: ['Ask', 'In your own words.', 'Chat, search and command. The model runs on your own hardware — private, fast, always there.', ['On-device', 'Offline']],
      mid: [{ t: 'stats', items: [['100', '% on-device'], ['0', 'data sent'], ['24', '/7 offline']] }, { t: 'carousel' }],
      feats: [['Runs locally', 'Your Mac or PC, no cloud.'], ['Private', 'Your data never leaves.'], ['File-aware', 'Grounded in your documents.'], ['Voice', 'Talk to it naturally.'], ['Offline', 'Works with no connection.'], ['Your keys', 'Bring a cloud engine if you want.']],
      stmt: 'A real assistant that *runs on your own machine.* Private, fast, and *always there* — even offline.', closer: 'Make it yours.' },

    eminence: { eyebrow: 'Study, illuminated', hl: 'Study, <span class="gradx">illuminated.</span>', demo: 'chat',
      a: ['Ask', 'Answers that cite the page.', 'Ask in your own words; every answer draws on your own files and points to exactly where it came from.', ['Grounded', 'On your Mac']],
      mid: [{ t: 'gallery' }],
      feats: [['On-device AI', 'Runs on your Mac by default.'], ['Grounded answers', 'Cited to your files.'], ['Flashcards', 'Made from your notes.'], ['Lectures', 'Live, on-device transcription.'], ['Mind maps', 'Driven from the keyboard.'], ['Private', 'Nothing leaves your Mac.']],
      stmt: 'Link a folder and Eminence reads *all of it,* then answers with *the page it came from.*', closer: 'Your best semester starts here.' },

    'lemon-studio': { eyebrow: 'The studio', hl: 'Where BlackLemon <span class="gradx">is made.</span>', demo: 'orb',
      a: ['Craft', 'Every pixel, considered.', 'The studio where each BlackLemon app and site is designed, built and shipped.', ['Design', 'Build', 'Ship']],
      mid: [{ t: 'carousel' }],
      feats: [['Design', 'Interfaces that feel right.'], ['Build', 'Apps and sites, start to finish.'], ['Craft', 'Details nobody asked for.'], ['Ship', 'Real products, released.'], ['Free & paid', 'Great features for everyone.'], ['BlackLemon', 'Made with spite and care.']],
      stmt: 'The place where every BlackLemon idea is *designed, built and shipped.* Made *with care.*', closer: 'See what we make.' },

    thelastkeeping: { eyebrow: 'Coming soon', hl: 'Something new is <span class="gradx">coming.</span>', demo: 'orb',
      a: ['Soon', 'Worth the wait.', 'A new experience from BlackLemon, taking shape now and built with our usual care.', ['In development']],
      mid: [{ t: 'gallery' }],
      feats: [['In development', 'Being built right now.'], ['BlackLemon-made', 'Our care, start to finish.'], ['More soon', 'Details on the way.'], ['Follow along', 'Updates as they come.']],
      stmt: 'Something new from BlackLemon is *taking shape.* Built with care, and *coming soon.*', closer: 'Watch this space.' }
  };
  function content(p) {
    return C[p.slug] || { eyebrow: (p.type === 'app' ? 'App' : 'On the web'), hl: esc((p.name || 'Product').replace(/\.$/, '')) + ' <span class="gradx">is here.</span>', demo: 'orb',
      a: ['Meet it', p.name, p.tagline || 'A new product from BlackLemon.', []], mid: [{ t: 'gallery' }],
      feats: [['Designed well', 'Thoughtful end to end.'], ['Fast', 'Quick and responsive.'], ['Yours', 'Made for how you work.'], ['BlackLemon', 'Built with care.']],
      stmt: (p.tagline || p.name) + ' *Made with care* by BlackLemon.', closer: 'Give it a try.' };
  }

  /* ===================== interactive demos ===================== */
  var DEMO = {
    /* Soundly: draggable spinning dial, notches glow as the grip passes */
    dial: function (host) {
      var N = 40, h = '<div class="demo-box d-dial"><div class="dial"><div class="dial-ring">';
      for (var i = 0; i < N; i++) h += '<span class="dn' + (i % 5 === 0 ? ' major' : '') + '" style="--a:' + (i / N * 360).toFixed(1) + 'deg"></span>';
      h += '</div><div class="dial-disc"><div class="dial-grip"></div></div><div class="dial-hub"><span class="dial-val">0</span><span class="dial-lab">Volume</span></div></div><span class="cap">Drag to turn</span></div>';
      host.innerHTML = h;
      var dial = host.querySelector('.dial'), disc = host.querySelector('.dial-disc'), notches = [].slice.call(host.querySelectorAll('.dn')), val = host.querySelector('.dial-val');
      var ang = 40, shown = -1, dragging = false, grabOff = 0, vel = 0.9;
      function ptAngle(e) { var r = dial.getBoundingClientRect(); return Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180 / Math.PI; }
      dial.addEventListener('pointerdown', function (e) { dragging = true; dial.classList.add('grab'); dial.setPointerCapture(e.pointerId); grabOff = ang - ptAngle(e); e.preventDefault(); });
      dial.addEventListener('pointermove', function (e) { if (!dragging) return; var prev = ang; ang = ptAngle(e) + grabOff; vel = Math.max(-18, Math.min(18, ang - prev)); });
      function end() { if (!dragging) return; dragging = false; dial.classList.remove('grab'); }
      dial.addEventListener('pointerup', end); dial.addEventListener('pointercancel', end);
      return { tick: function () {
          if (!dragging) { ang += vel; vel += (0.9 - vel) * 0.03; } // ease back to idle spin speed
          disc.style.transform = 'rotate(' + ang.toFixed(2) + 'deg)';
          var grip = ((ang % 360) + 360) % 360;
          for (var i = 0; i < N; i++) { var d = ((grip - i / N * 360) % 360 + 360) % 360, g = d < 60 ? 1 - d / 60 : (d > 300 ? (d - 300) / 60 * 0.45 : 0); notches[i].style.setProperty('--g', g.toFixed(3)); }
          var v = Math.round(((grip + 90) % 360) / 360 * 100); if (v !== shown) { shown = v; val.textContent = v; }
        }, stop: end };
    },
    /* Soundly secondary: per-app level bars */
    levels: function (host) {
      var apps = [['Music', 72], ['Browser', 45], ['Calls', 88], ['System', 30]];
      host.innerHTML = '<div class="demo-box d-levels">' + apps.map(function (a) { return '<div class="lv"><div class="ic"></div><div class="track"><i data-b="' + a[1] + '"></i></div><div class="v">' + a[1] + '</div></div>'; }).join('') + '</div>';
      var bars = [].slice.call(host.querySelectorAll('.track i'));
      return { reveal: function () { bars.forEach(function (b) { b.style.width = '6%'; requestAnimationFrame(function () { b.style.transition = 'width 1s cubic-bezier(.2,.7,.2,1)'; b.style.width = b.getAttribute('data-b') + '%'; }); }); } };
    },
    /* Waveform: live canvas + mute/end */
    wave: function (host) {
      host.innerHTML = '<div class="demo-box d-wave"><div class="av"></div><canvas></canvas><div class="ctrls"><button class="mute" aria-label="Mute">●</button><button class="end" aria-label="End">✕</button></div></div>';
      var c = host.querySelector('canvas'), g = c.getContext('2d'), grad = null, muted = false;
      function size() { var r = c.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2); c.width = Math.max(2, r.width * d); c.height = Math.max(2, r.height * d); grad = null; }
      size(); var onR = size; addEventListener('resize', onR);
      host.querySelector('.mute').addEventListener('click', function () { muted = !muted; this.classList.toggle('off', muted); });
      function col() { var cs = getComputedStyle(host); return [cs.getPropertyValue('--c1').trim() || '#6cf', cs.getPropertyValue('--c2').trim() || '#39f', cs.getPropertyValue('--c3').trim() || '#9cf']; }
      return { stop: function () { removeEventListener('resize', onR); }, tick: function (t) {
          if (c.width < 10) size(); var w = c.width, hh = c.height, n = Math.max(32, Math.floor(w / 10)), bw = w / n, ts = t / 1000, e = muted ? 0.08 : (0.34 + Math.sin(ts * 2) * 0.06 + 0.06);
          if (!grad) { var k = col(); grad = g.createLinearGradient(0, 0, w, 0); grad.addColorStop(0, k[0]); grad.addColorStop(.5, k[1]); grad.addColorStop(1, k[2]); }
          g.clearRect(0, 0, w, hh); g.fillStyle = grad;
          for (var i = 0; i < n; i++) { var a = Math.abs(Math.sin(i * .37 + ts * 3.1) * .5 + Math.sin(i * .11 - ts * 1.7) * .35 + Math.sin(i * .9 + ts * 5.3) * .15), env = Math.sin(Math.PI * (i / n)) * .7 + .3, bh = Math.min(hh * 0.82, Math.max(3, a * env * e * hh)), r = Math.min(bw * .3, 3);
            g.beginPath(); if (g.roundRect) g.roundRect(i * bw + bw * .2, (hh - bh) / 2, bw * .6, bh, r); else g.rect(i * bw + bw * .2, (hh - bh) / 2, bw * .6, bh); g.fill(); }
        } };
    },
    /* Nexus: dashboard that assembles on reveal */
    dash: function (host) {
      host.innerHTML = '<div class="demo-box"><div class="d-dash">'
        + '<div class="w"><span class="k">Today</span><span class="big" data-n="6">0</span><div class="bar"><i data-w="72"></i></div></div>'
        + '<div class="w"><span class="k">Timetable</span><div class="ln"></div><div class="ln"></div><div class="ln"></div><div class="ln"></div></div>'
        + '<div class="w"><span class="k">Goals</span><div class="ring" data-p="268"></div></div>'
        + '<div class="w"><span class="k">Focus</span><span class="big" data-n="25">0</span></div>'
        + '<div class="w"><span class="k">Tasks</span><span class="big" data-n="14">0</span><div class="bar"><i data-w="58"></i></div></div></div></div>';
      var done = false;
      return { reveal: function () { if (done) return; done = true;
          host.querySelectorAll('.bar i').forEach(function (b) { requestAnimationFrame(function () { b.style.width = b.getAttribute('data-w') + '%'; }); });
          host.querySelectorAll('.ring').forEach(function (r) { r.style.setProperty('--p', r.getAttribute('data-p') + 'deg'); });
          host.querySelectorAll('.big').forEach(function (el) { var to = +el.getAttribute('data-n'), t0 = performance.now(); (function s(t) { var k = Math.min(1, (t - t0) / 900); el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(s); })(t0); });
        } };
    },
    /* BIG QoL: clickable toggles */
    tog: function (host) {
      host.innerHTML = '<div class="demo-box"><div class="d-tog">' + rep(6, '<div class="row"><div class="l"><b></b><i></i></div><div class="sw"></div></div>') + '</div></div>';
      var rows = [].slice.call(host.querySelectorAll('.row'));
      rows.forEach(function (r, i) { if (i % 2 === 0) r.classList.add('on'); r.addEventListener('click', function () { r.classList.toggle('on'); }); });
      return {};
    },
    /* Almandine / Eminence: streaming chat on reveal */
    chat: function (host) {
      host.innerHTML = '<div class="demo-box"><div class="d-chat">'
        + '<div class="msg me"><p>Explain osmosis using my notes</p></div>'
        + '<div class="msg"><p>Water moves across a partially permeable membrane toward the more concentrated side.</p><span class="cite">Cells &amp; Transport · p.14</span></div>'
        + '<div class="msg me"><p>Make flashcards from that</p></div>'
        + '<div class="msg"><p>Done — 18 cards from your material.</p><span class="cite">Open deck</span></div>'
        + '<div class="bar"><span class="ph"></span><span class="go"></span></div></div></div>';
      var msgs = [].slice.call(host.querySelectorAll('.msg')), tmo = [], done = false;
      return { stop: function () { tmo.forEach(clearTimeout); }, reveal: function () { if (done) return; done = true; msgs.forEach(function (m, i) { tmo.push(setTimeout(function () { m.classList.add('show'); }, 250 + i * 750)); }); } };
    },
    /* Mosaic: clickable tabs */
    browser: function (host) {
      host.innerHTML = '<div class="demo-box"><div class="d-browser"><div class="bar"><div class="tabs"><button class="act"></button><button></button><button></button></div><div class="addr"></div></div><div class="load"></div><div class="body">' + rep(6, '<div class="t"></div>') + '</div></div></div>';
      var load = host.querySelector('.load'), tiles = [].slice.call(host.querySelectorAll('.t')), tabs = [].slice.call(host.querySelectorAll('.tabs button')), iv = 0;
      function go(idx) { tabs.forEach(function (x, i) { x.classList.toggle('act', i === idx); });
        load.style.transition = 'none'; load.style.width = '0'; tiles.forEach(function (t) { t.classList.remove('in'); });
        requestAnimationFrame(function () { load.style.transition = 'width 1s ease'; load.style.width = '100%'; tiles.forEach(function (t, i) { setTimeout(function () { t.classList.add('in'); }, 240 + i * 110); }); }); }
      tabs.forEach(function (b, i) { b.addEventListener('click', function () { go(i); }); });
      var cur = 0; return { stop: function () { clearInterval(iv); }, reveal: function () { go(0); iv = setInterval(function () { cur = (cur + 1) % tabs.length; go(cur); }, 3200); } };
    },
    /* BL Encrypt: type to encrypt */
    cipher: function (host) {
      host.innerHTML = '<div class="demo-box"><div class="d-cipher"><div class="col in"><span class="h">Message</span><input type="text" value="Meet me at the library at six." aria-label="Message to encrypt"></div><div class="swap">↓</div><div class="col out"><span class="h">Encrypted</span><div class="tx"></div></div></div></div>';
      var inp = host.querySelector('input'), out = host.querySelector('.tx'), ch = 'ABCDEF0123456789+/x!@#$%&', iv = 0;
      function enc() { var s = inp.value, o = ''; for (var i = 0; i < s.length; i++) { o += s[i] === ' ' ? ' ' : ch[(s.charCodeAt(i) * 7 + i * 13 + Math.floor(Date.now() / 90)) % ch.length]; } out.textContent = o || '—'; }
      inp.addEventListener('input', enc);
      return { stop: function () { clearInterval(iv); }, reveal: function () { enc(); iv = setInterval(enc, 90); } };
    },
    /* Image Tailor: draggable sliders alter the canvas */
    edit: function (host) {
      var labels = ['Exposure', 'Colour', 'Reveal'];
      host.innerHTML = '<div class="demo-box d-edit"><div class="cv"><div class="after"></div></div><div class="panel">' + labels.map(function (l) { return '<div class="sl"><label>' + l + '</label><div class="track"><i></i><b></b></div></div>'; }).join('') + '</div></div>';
      var cv = host.querySelector('.cv'), after = host.querySelector('.after'), sls = [].slice.call(host.querySelectorAll('.sl')), vals = [0.5, 0.5, 0.5];
      sls.forEach(function (sl, idx) { var track = sl.querySelector('.track'), fill = sl.querySelector('i'), knob = sl.querySelector('b'), dragging = false;
        function set(e) { var r = track.getBoundingClientRect(), v = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)); vals[idx] = v; fill.style.width = (v * 100) + '%'; knob.style.left = (v * 100) + '%'; apply(); }
        track.addEventListener('pointerdown', function (e) { dragging = true; track.setPointerCapture(e.pointerId); set(e); });
        track.addEventListener('pointermove', function (e) { if (dragging) set(e); });
        track.addEventListener('pointerup', function () { dragging = false; }); track.addEventListener('pointercancel', function () { dragging = false; }); });
      function apply() { cv.style.filter = 'brightness(' + (0.7 + vals[0] * 0.8).toFixed(2) + ') saturate(' + (0.4 + vals[1] * 1.6).toFixed(2) + ')'; after.style.clipPath = 'inset(0 0 0 ' + (vals[2] * 100).toFixed(0) + '%)'; }
      apply(); return {};
    },
    /* Photography: viewfinder + shutter */
    view: function (host) {
      host.innerHTML = '<div class="demo-box d-view"><div class="fr"><span class="c tl"></span><span class="c tr"></span><span class="c bl"></span><span class="c br"></span><div class="focus"></div><div class="read"><span>1/250</span><span>F2.8</span><span class="iso">ISO 100</span></div><div class="flash"></div></div><button class="shutter" aria-label="Shutter"></button></div>';
      var flash = host.querySelector('.flash'), iso = host.querySelector('.iso'), n = 0;
      host.querySelector('.shutter').addEventListener('click', function () { flash.style.transition = 'none'; flash.style.opacity = '.85'; requestAnimationFrame(function () { flash.style.transition = 'opacity .5s'; flash.style.opacity = '0'; }); n = (n + 1) % 4; iso.textContent = 'ISO ' + [100, 200, 400, 800][n]; });
      return {};
    },
    /* Outpost: live sparklines */
    mon: function (host) {
      var NAMES = ['api.service', 'web.app', 'edge.cdn', 'status.io'];
      host.innerHTML = '<div class="demo-box"><div class="d-mon">' + NAMES.map(function (nm) { return '<div class="r"><div class="nm">' + nm + '</div><canvas></canvas><div class="up">99.9%</div></div>'; }).join('') + '</div></div>';
      var rows = [].slice.call(host.querySelectorAll('.r')), seeds = rows.map(function (_, i) { return i * 2.3; });
      rows.forEach(function (r) { r.querySelector('canvas')._g = r.querySelector('canvas').getContext('2d'); });
      function size() { rows.forEach(function (r) { var c = r.querySelector('canvas'), b = c.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2); c.width = Math.max(2, b.width * d); c.height = Math.max(2, b.height * d); }); }
      size(); var onR = size; addEventListener('resize', onR);
      return { stop: function () { removeEventListener('resize', onR); }, tick: function (t) { var ts = t / 1000;
          rows.forEach(function (r, ri) { var c = r.querySelector('canvas'); if (c.width < 10) size(); var g = c._g, w = c.width, h = c.height, down = (ri === 2 && Math.sin(ts * 0.5) > 0.78);
            r.classList.toggle('down', down); r.querySelector('.up').textContent = down ? '— down' : (99.2 + (Math.sin(ts + ri) * 0.4 + 0.4)).toFixed(2) + '%';
            g.clearRect(0, 0, w, h); g.strokeStyle = down ? '#e5484d' : '#3fb871'; g.lineWidth = Math.max(2, h / 11); g.lineJoin = 'round'; g.beginPath();
            for (var x = 0; x <= w; x += 3) { var pr = x / w, y = h / 2 - Math.sin(pr * 9 + ts * 3 + seeds[ri]) * (down ? h * 0.05 : h * 0.3) * (Math.sin(pr * 2) * 0.4 + 0.7); if (x === 0) g.moveTo(x, y); else g.lineTo(x, y); } g.stroke(); });
        } };
    },
    /* Revisionary: click to flip + grade */
    flash: function (host) {
      var deck = [['Where does the Krebs cycle take place?', 'In the mitochondrial matrix.'], ['What is osmosis?', 'Water moving across a membrane to the concentrated side.'], ['Final electron acceptor?', 'Oxygen.']];
      var i = 0;
      host.innerHTML = '<div class="demo-box d-flash"><div class="card"><div class="face front"></div><div class="face back"></div></div><div class="grades"><button>Again</button><button>Hard</button><button>Good</button><button>Easy</button></div></div>';
      var card = host.querySelector('.card'), front = host.querySelector('.front'), back = host.querySelector('.back');
      function load() { front.textContent = deck[i][0]; back.textContent = deck[i][1]; card.classList.remove('flip'); }
      load(); card.addEventListener('click', function () { card.classList.toggle('flip'); });
      [].forEach.call(host.querySelectorAll('.grades button'), function (b) { b.addEventListener('click', function () { i = (i + 1) % deck.length; card.classList.remove('flip'); setTimeout(load, 180); }); });
      return {};
    },
    orb: function (host) { host.innerHTML = '<div class="demo-box d-orb"><div class="orb"></div></div>'; return {}; }
  };
  function demoName(p) { var c = content(p); return DEMO[c.demo] ? c.demo : 'orb'; }

  /* ===================== statement words ===================== */
  function stmtHTML(s) { return String(s).split('*').map(function (seg, idx) { var em = idx % 2 === 1; return seg.split(/(\s+)/).map(function (tok) { return /^\s+$/.test(tok) || tok === '' ? tok : '<span class="w' + (em ? ' em' : '') + '">' + esc(tok) + '</span>'; }).join(''); }).join(''); }
  function animWords(s) { return String(s || '').split(/\s+/).map(function (w, i) { return '<span class="w" style="--i:' + i + '">' + esc(w) + '</span>'; }).join(' '); }

  /* ===================== block builders ===================== */
  function featureBlock(p, spec, demoId, isWin, idx) {
    var side = spec.flip ? ' flip' : '', mini = (spec.mini || spec[3] || []);
    var k = spec.k || spec[0], hh = spec.h || spec[1], bb = spec.b || spec[2];
    var winbar = isWin ? '<div class="winbar"><span class="tl r"></span><span class="tl y"></span><span class="tl g"></span><b>' + esc(content(p).win || p.name) + '</b></div>' : '';
    return '<section class="pf' + side + '"><div class="pf-in">'
      + '<div class="pf-copy pr"><span class="eyebrowx">' + esc(k) + '</span><h3>' + esc(hh) + '</h3><p>' + esc(bb) + '</p>'
      + (mini.length ? '<div class="mini">' + mini.map(function (m) { return '<span>' + esc(m) + '</span>'; }).join('') + '</div>' : '') + '</div>'
      + '<div class="pf-stage pr-tilt' + (isWin ? ' win' : '') + '" data-demo="' + demoId + '">' + winbar + '<div class="demo"></div></div>'
      + '</div></section>';
  }
  function carouselBlock(p) {
    var cards = content(p).feats.map(function (f, i) { return '<article class="pcar-card"><span class="pcar-ic"><svg viewBox="0 0 24 24">' + GLYPH[i % GLYPH.length] + '</svg></span><h3>' + esc(f[0]) + '</h3><p>' + esc(f[1]) + '</p><span class="n">0' + (i + 1) + '</span></article>'; }).join('');
    return '<section class="pcar"><div class="pcar-head pr"><h2>Everything in <span class="gradx">' + esc(p.name) + '.</span></h2><div class="pcar-nav"><button class="prev" aria-label="Previous">‹</button><button class="next" aria-label="Next">›</button></div></div><div class="pcar-view"><div class="pcar-track">' + cards + '</div></div></section>';
  }
  function galleryBlock(p) {
    var cards = content(p).feats.map(function (f, i) { return '<article class="pgal2-card pr" style="--d:' + (i % 3 * 0.08) + 's"><span class="pcar-ic"><svg viewBox="0 0 24 24">' + GLYPH[i % GLYPH.length] + '</svg></span><h3>' + esc(f[0]) + '</h3><p>' + esc(f[1]) + '</p></article>'; }).join('');
    return '<section class="pgal2"><div class="pgal2-in"><h2 class="pr">Everything in <span class="gradx">' + esc(p.name) + '.</span></h2><div class="pgal2-grid">' + cards + '</div></div></section>';
  }
  function statsBlock(p, items) {
    return '<section class="pstat"><div class="pstat-in">' + items.map(function (it, i) { return '<div class="pstat-item pr" style="--d:' + (i * 0.07) + 's"><div class="num" data-n="' + esc(it[0]) + '">' + esc(it[0]) + '</div><div class="lab">' + esc(it[1]) + '</div></div>'; }).join('') + '</div></section>';
  }

  /* ===================== render ===================== */
  function render(p, host, api) {
    API = api; teardown();
    if (!scrollFixed) { try { if ('scrollRestoration' in history) history.scrollRestoration = 'manual'; } catch (e) {} scrollFixed = true; }
    var c = content(p), soon = p.available !== 'yes', theme = api.themeVars(p), ns = api.nstyle(p);
    var mainDemo = demoName(p), demoSpecs = [];

    var mid = '', winUsed = false;
    // main feature (signature demo) — rendered as an app window
    mid += featureBlock(p, c.a, 'd0', true); demoSpecs.push({ id: 'd0', name: mainDemo }); winUsed = true;
    // mid blocks
    (c.mid || []).forEach(function (m, i) {
      if (m.t === 'feature') { var id = 'd' + (demoSpecs.length); mid += featureBlock(p, m, id, false); demoSpecs.push({ id: id, name: DEMO[m.demo] ? m.demo : 'orb' }); }
      else if (m.t === 'carousel') mid += carouselBlock(p);
      else if (m.t === 'stats') mid += statsBlock(p, m.items);
      else mid += galleryBlock(p);
    });

    var h = '<div class="prod" style="' + theme + '">'
      + '<section class="px"><div class="aurora" aria-hidden="true"><i class="a1"></i><i class="a2"></i><i class="a3"></i><i class="a4"></i></div>'
        + '<div class="px-in">' + api.iconSlot(p, 'px-badge')
          + '<div class="px-eyebrow pr"><span class="dot' + (soon ? ' soon' : '') + '"></span>' + esc(p.status) + '</div>'
          + '<h1 class="px-title pr" style="' + ns + '">' + c.hl + '</h1>'
          + '<p class="px-lede">' + animWords(p.tagline || c.eyebrow) + '</p>'
          + '<div class="px-cta pr">' + api.dlControls(p) + '</div></div>'
        + '<div class="px-cue" aria-hidden="true"></div></section>'
      + mid
      + '<section class="pquote"><p class="pquote-t">' + stmtHTML(c.stmt) + '</p></section>'
      + '<section class="pcta"><div class="aurora" aria-hidden="true"><i class="a1"></i><i class="a2"></i><i class="a3"></i></div>'
        + api.iconSlot(p, 'pcta-badge')
        + '<h2 class="pcta-h pr" style="' + ns + '">' + esc(c.closer) + '</h2>'
        + '<div class="pcta-row pr">' + api.dlPill(p) + '<button class="cta cta-ghost" data-nav="home"><svg viewBox="0 0 24 24" style="transform:scaleX(-1)"><use href="#i-arr"/></svg><span>Return home</span></button></div>'
        + (p.counter ? '<p class="pcta-foot">' + p.counter.downloads + ' downloads and counting</p>' : '')
      + '</section></div>';

    host.innerHTML = h;
    api.registerIcons(host);

    // instantiate demos
    demoSpecs.forEach(function (spec) { var stage = host.querySelector('.pf-stage[data-demo="' + spec.id + '"] .demo'); if (!stage) return;
      var inst = DEMO[spec.name](stage); inst._stage = host.querySelector('.pf-stage[data-demo="' + spec.id + '"]'); demos.push(inst); });

    initReveals(host);
    initCarousels(host);

    // start demo loop
    if (!reduce) startLoop();

    // hard reset scroll to the top (no pinning now, so this holds)
    window.scrollTo(0, 0);
    requestAnimationFrame(function () { window.scrollTo(0, 0); });
    setTimeout(function () { window.scrollTo(0, 0); }, 60);
  }

  function initReveals(root) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (!e.isIntersecting) return; e.target.classList.add('in'); io.unobserve(e.target); }); }, { threshold: 0.16, rootMargin: '0px 0px -8% 0px' });
    root.querySelectorAll('.pr, .pr-tilt, .pquote-t').forEach(function (n) { io.observe(n); });
    ios.push(io);
    // hero reveal (words)
    var hx = root.querySelector('.px'); if (hx) { var io2 = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io2.unobserve(e.target); } }); }, { threshold: 0.25 }); io2.observe(hx); ios.push(io2); }
    // demo reveal → call demo.reveal()
    var io3 = new IntersectionObserver(function (es) { es.forEach(function (e) { if (!e.isIntersecting) return;
      demos.forEach(function (d) { if (d._stage === e.target && d.reveal && !d._revealed) { d._revealed = true; d.reveal(); } }); io3.unobserve(e.target); }); }, { threshold: 0.25 });
    root.querySelectorAll('.pf-stage').forEach(function (s) { io3.observe(s); }); ios.push(io3);
    // animate numeric stats on reveal
    var io4 = new IntersectionObserver(function (es) { es.forEach(function (e) { if (!e.isIntersecting) return; var el = e.target.querySelector('.num'); if (el && !el._done) { el._done = true; countNum(el); } io4.unobserve(e.target); }); }, { threshold: 0.4 });
    root.querySelectorAll('.pstat-item').forEach(function (s) { io4.observe(s); }); ios.push(io4);
  }
  function countNum(el) { var raw = el.getAttribute('data-n') || el.textContent, m = /^(\d+)/.exec(raw.trim()); if (!m) return; var to = +m[1], rest = raw.trim().slice(m[1].length), t0 = performance.now();
    (function s(t) { var k = Math.min(1, (t - t0) / 1000); el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))) + rest; if (k < 1) requestAnimationFrame(s); })(t0); }

  function initCarousels(root) {
    root.querySelectorAll('.pcar').forEach(function (car) {
      var view = car.querySelector('.pcar-view'), track = car.querySelector('.pcar-track'), prev = car.querySelector('.prev'), next = car.querySelector('.next');
      var x = 0, cardW = 0;
      function maxX() { return Math.min(0, view.clientWidth - track.scrollWidth); }
      function measure() { var card = track.querySelector('.pcar-card'); cardW = card ? card.offsetWidth + 20 : 300; clampSet(x); }
      function clampSet(nx) { x = Math.max(maxX(), Math.min(0, nx)); track.style.transform = 'translateX(' + x + 'px)'; prev.disabled = x >= 0; next.disabled = x <= maxX() + 1; }
      prev.addEventListener('click', function () { track.classList.remove('nodrag-anim'); clampSet(x + cardW); });
      next.addEventListener('click', function () { track.classList.remove('nodrag-anim'); clampSet(x - cardW); });
      // drag
      var dragging = false, sx = 0, sxx = 0, moved = false;
      view.addEventListener('pointerdown', function (e) { dragging = true; moved = false; sx = e.clientX; sxx = x; view.classList.add('drag'); track.classList.add('nodrag-anim'); view.setPointerCapture(e.pointerId); });
      view.addEventListener('pointermove', function (e) { if (!dragging) return; var dx = e.clientX - sx; if (Math.abs(dx) > 4) moved = true; clampSet(sxx + dx); });
      function up() { if (!dragging) return; dragging = false; view.classList.remove('drag'); track.classList.remove('nodrag-anim'); clampSet(x); }
      view.addEventListener('pointerup', up); view.addEventListener('pointercancel', up);
      view.addEventListener('click', function (e) { if (moved) { e.preventDefault(); e.stopPropagation(); } }, true);
      var ro = window.ResizeObserver ? new ResizeObserver(measure) : null; if (ro) { ro.observe(view); car._ro = ro; }
      requestAnimationFrame(measure); setTimeout(measure, 120);
    });
  }

  function startLoop() { if (raf) return; (function loop(t) { raf = requestAnimationFrame(loop); for (var i = 0; i < demos.length; i++) { if (demos[i].tick) demos[i].tick(t); } })(performance.now()); }

  function teardown() {
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    demos.forEach(function (d) { if (d.stop) { try { d.stop(); } catch (e) {} } }); demos = [];
    ios.forEach(function (o) { try { o.disconnect(); } catch (e) {} }); ios = [];
  }

  window.BLProduct = { render: render, teardown: teardown };
})();
