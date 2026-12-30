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
  /* footer toggle on the home page ("Skip Intro Animations"); read live so it applies to the next product opened */
  function skipIntros() { try { return localStorage.getItem('bls_skip_intro_v1') === '1'; } catch (e) { return false; } }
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
      mid: [{ t: 'gallery' }],
      feats: [['Timetable', 'Your week, blocked and colour-coded.'], ['Goal rings', 'Targets that fill as you move.'], ['Focus timer', 'Deep-work sessions, logged.'], ['Task bars', 'See what is due before it is late.'], ['Streaks', 'Momentum you will not break.'], ['Offline-first', 'Your dashboard, on your machine.']],
      stmt: 'Your timetable, your goals and your focus, *in one calm place.* Open it and the day *makes sense.*', closer: 'Make today count.' },

    mosaic: { eyebrow: 'Browse, lighter', hl: 'A browser that <span class="gradx">gets out of the way.</span>', demo: 'browser',
      a: ['Fast', 'Tabs that stay snappy.', 'Switch tabs and pages are already there — try clicking between them. A hundred open, still instant.', ['Click a tab', 'Live']],
      mid: [{ t: 'carousel' }],
      feats: [['Instant tabs', 'New tabs open in no time.'], ['Tab tiling', 'Snap pages side by side.'], ['Session save', 'Reopen everything later.'], ['Private by default', 'Trackers blocked, prints blurred.'], ['Sync', 'Your tabs across devices.'], ['Light on memory', 'Dozens of tabs, no fans.']],
      stmt: 'A browser should be *invisible.* Mosaic loads, tiles and remembers, then *gets out of your way.*', closer: 'Open the web.' },

    waveform: { eyebrow: 'Calls in the browser', hl: 'Call anyone, <span class="gradx">no app.</span>', demo: 'wave',
      a: ['Connect', 'Calls, right in your browser.', 'Voice, video, group chats and screen sharing, all in a website. Mute and end are right there.', ['Mute', 'Hang up']],
      mid: [{ t: 'gallery' }],
      feats: [['Never saved to servers', 'Your chats and calls are never saved to servers.'], ['Group chats', 'Bring everyone into one conversation.'], ['Video and voice calls', 'Call with your camera on or just your voice.'], ['Screen sharing', 'Show everyone exactly what you see.'], ['Image sharing', 'Drop images into the conversation.'], ['All in a website', 'Nothing to download or install.']],
      stmt: 'Send a link and *you are talking.* No app, no account — just *a clear line* in the browser.', closer: 'Start a call.' },

    outpost: { eyebrow: 'Uptime, watched', hl: 'Know the second it <span class="gradx">goes down.</span>', demo: 'mon',
      a: ['Watch', 'Live, from everywhere.', 'Point Outpost at a repo or a URL and it checks from many regions, drawing latency and status in real time.', ['Multi-region', 'Realtime']],
      mid: [{ t: 'carousel' }],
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
      feats: [['Multi-Layer Cascade', 'Encryption stacked in layers.'], ['Multiple models', 'Choose the model that fits.'], ['Optional password', 'Add a password when you want one.'], ['Downloadable encryption', 'Download the result as a file.'], ['Incognito mode', 'Work out of sight.'], ['Encryption history', 'Look back over what you encrypted.']],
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
      mid: [{ t: 'carousel' }],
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

  /* ======================================================================
     v2 page — the Eminence landing-page treatment, themed per product.
     Long, scroll-driven chapters built from the content above:
       hero (star field) → app window tilts upright (signature demo)
       → "Meet" artwork zoom → sideways feature tiles → second demo / stats
       → statement lights up word by word → feature marquee → porthole CTA.
     Sticky sections (no GSAP pinning) keep the SPA scroll stable. Everything
     is created inside a gsap.context and torn down on leave.
     Eminence itself has its own full page at /eminence/.
     ====================================================================== */
  var ctx = null, listeners = [], rafs = [], ios2 = [], refreshFns = [], introCtl = null, photoIntroPlayed = false, cleanups = [], gctxs = [], introPlayed = {};
  function on(t, ev, fn, opt) { t.addEventListener(ev, fn, opt); listeners.push([t, ev, fn, opt]); }
  var fine = false; try { fine = matchMedia('(hover: hover) and (pointer: fine)').matches; } catch (e) {}
  var clamp01 = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };

  function stmtHTML(s) { return String(s).split('*').map(function (seg, idx) { var em = idx % 2 === 1; return seg.split(/(\s+)/).map(function (tok) { return /^\s+$/.test(tok) || tok === '' ? tok : '<span class="w' + (em ? ' em' : '') + '">' + esc(tok) + '</span>'; }).join(''); }).join(''); }
  function animWords(s) { return String(s || '').split(/\s+/).map(function (w, i) { return '<span class="w" style="--i:' + i + '">' + esc(w) + '</span>'; }).join(' '); }
  function glyph(i) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + GLYPH[i % GLYPH.length] + '</svg>'; }
  function plainName(p) { return String(p.name || 'Product').replace(/\.$/, ''); }

  /* ---------- section builders ---------- */
  function heroHTML(p, c, api, soon, ns) {
    return '<section class="p2-hero"><div class="aurora" aria-hidden="true"><i class="a1"></i><i class="a2"></i><i class="a3"></i><i class="a4"></i></div>'
      + '<canvas class="p2-stars" aria-hidden="true"></canvas>'
      + '<div class="p2-hero-in">' + api.iconSlot(p, 'px-badge p2-badge')
      + '<p class="p2-status p2-rise" style="--d:.1s"><span class="dot' + (soon ? ' soon' : '') + '"></span>' + esc(p.status) + '</p>'
      + '<h1 class="p2-title p2-rise" style="--d:.2s;' + ns + '">' + String(c.hl).replace('class="gradx"', 'class="gradx shine"') + '</h1>'
      + '<p class="p2-lede">' + animWords(p.tagline || c.eyebrow) + '</p>'
      + '<div class="p2-cta p2-rise" style="--d:.55s">' + api.dlControls(p) + '</div>'
      + '</div><div class="p2-cue" aria-hidden="true"><i></i></div></section>';
  }
  function showHTML(p, c) {
    var mini = c.a[3] || [];
    return '<section class="p2-show"><div class="p2-head center">'
      + '<p class="p2-eyebrow">' + esc(c.a[0]) + '</p><h2 class="p2-reveal">' + esc(c.a[1]) + '</h2>'
      + '<p class="p2-sub">' + esc(c.a[2]) + '</p>'
      + (mini.length ? '<div class="p2-chips">' + mini.map(function (m) { return '<span>' + esc(m) + '</span>'; }).join('') + '</div>' : '')
      + '</div><div class="p2-win-stage"><div class="p2-win pf-stage win" data-demo="d0">'
      + '<div class="winbar"><span class="tl r"></span><span class="tl y"></span><span class="tl g"></span><b>' + esc(c.win || p.name) + '</b></div><div class="demo"></div></div>'
      + '<div class="p2-win-glow" aria-hidden="true"></div></div></section>';
  }
  function meetHTML(p, ns, c) {
    if (!p.header) return '';
    return '<section class="p2-meet"><div class="p2-meet-sticky"><div class="p2-meet-frame"><img src="' + esc(p.header) + '" alt="' + esc(plainName(p)) + ' artwork"><div class="p2-meet-shade"></div></div>'
      + '<div class="p2-meet-copy"><p class="p2-eyebrow">Meet ' + esc(plainName(p)) + '</p><h2 class="p2-reveal">' + esc(c.eyebrow) + '<span class="gradx">.</span></h2><p class="p2-sub">' + esc(p.tagline || '') + '</p></div></div></section>';
  }
  function featsHTML(p, c) {
    var cards = c.feats.map(function (f, i) {
      return '<article class="p2-card" style="--k:' + (i / Math.max(1, c.feats.length - 1)).toFixed(3) + '"><span class="p2-card-n">0' + (i + 1) + '</span>'
        + '<span class="p2-card-ic">' + glyph(i) + '</span><div class="p2-card-copy"><h3>' + esc(f[0]) + '</h3><p>' + esc(f[1]) + '</p></div></article>';
    }).join('');
    return '<section class="p2-feats"><div class="p2-feats-sticky"><div class="p2-head"><p class="p2-eyebrow">What\'s inside</p>'
      + '<h2 class="p2-reveal">Everything in <span class="gradx">' + esc(plainName(p)) + '.</span></h2></div>'
      + '<div class="p2-track">' + cards + '</div><div class="p2-feats-bar" aria-hidden="true"><i></i></div></div></section>';
  }
  function secondHTML(p, m) {
    if (!m) return '';
    return '<section class="p2-split' + (m.flip ? ' flip' : '') + '"><div class="p2-split-in"><div class="p2-split-copy">'
      + '<p class="p2-eyebrow">' + esc(m.k) + '</p><h2 class="p2-reveal">' + esc(m.h) + '</h2><p class="p2-sub">' + esc(m.b) + '</p></div>'
      + '<div class="p2-split-stage pf-stage" data-demo="d1"><div class="demo"></div></div></div></section>';
  }
  function statsHTML(m) {
    if (!m) return '';
    return '<section class="p2-stats"><div class="p2-stats-in">' + m.items.map(function (it) {
      var lab = String(it[1]), mm = /^([^\sA-Za-z]+)\s*(.*)$/.exec(lab), suf = mm ? mm[1] : '', rest = mm ? mm[2] : lab;
      return '<div class="p2-stat"><div class="odo" data-to="' + esc(it[0]) + '"' + (suf ? ' data-suffix="' + esc(suf) + '"' : '') + '></div><p>' + esc(rest) + '</p></div>';
    }).join('') + '</div></section>';
  }
  function stmtSection(c) { return '<section class="p2-stmt"><p class="p2-stmt-t">' + stmtHTML(c.stmt) + '</p></section>'; }
  function marqueeHTML(c) {
    var pill = function (f, i) { return '<span class="p2-pill"><i>' + glyph(i) + '</i><b>' + esc(f[0]) + '</b><em>' + esc(f[1]) + '</em></span>'; };
    var a = c.feats.map(pill).join(''), half = Math.ceil(c.feats.length / 2);
    var b = c.feats.slice(half).concat(c.feats.slice(0, half)).map(function (f, i) { return pill(f, i + half); }).join('');
    return '<section class="p2-more"><div class="p2-head center"><p class="p2-eyebrow">And so much more</p><h2 class="p2-reveal">Small things, <span class="gradx">done right.</span></h2></div>'
      + '<div class="p2-mq"><div class="p2-mq-row">' + a + a + a + '</div></div><div class="p2-mq rev"><div class="p2-mq-row">' + b + b + b + '</div></div></section>';
  }
  function platformsHTML(p, soon) {
    var chips = [];
    if (soon) chips.push('In the works at BlackLemon');
    else if (p.type === 'app') {
      if (p.mac && p.mac.silicon) chips.push('Apple Silicon');
      if (p.mac && p.mac.intel) chips.push('Apple Intel');
      if (p.windows) chips.push('Windows');
      if (p.android) chips.push('Android');
    } else chips.push('Runs in your browser', 'Nothing to install');
    return '<p class="p2-plat">' + chips.map(esc).join('<i>·</i>') + '</p>';
  }
  function ctaHTML(p, c, api, soon, ns) {
    var orbit = [0, 1, 2].map(function (i) { return '<div class="p2-orbit o' + (i + 1) + '"><span>' + glyph(i * 3 + 1) + '</span></div>'; }).join('');
    return '<section class="p2-cta-sec"><div class="aurora" aria-hidden="true"><i class="a1"></i><i class="a2"></i><i class="a3"></i></div>'
      + '<div class="p2-cta-star"><div class="p2-cta-glow"></div>' + api.iconSlot(p, 'pcta-badge p2-cta-badge') + orbit + '</div>'
      + '<h2 class="p2-cta-h p2-reveal" style="' + ns + '">' + esc(c.closer) + '</h2>'
      + '<div class="pcta-row p2-cta-row">' + api.dlPill(p) + '<button class="cta cta-ghost" data-nav="home"><svg viewBox="0 0 24 24" style="transform:scaleX(-1)"><use href="#i-arr"/></svg><span>Return home</span></button></div>'
      + platformsHTML(p, soon)
      + (p.counter ? '<div class="p2-count"><div class="odo" data-to="' + esc(p.counter.downloads) + '"></div><p>downloads and counting</p></div>' : '')
      + (!soon && (p.disc || p.disclaimer) ? '<p class="p2-note">' + esc(p.disc || p.disclaimer) + '</p>' : '')
      + '</section>';
  }

  /* the dark stage needs a little more light in very dark ramps (e.g. graphite accents) */
  function lift(c) { return String(c).replace(/hsl\((\d+),(\d+)%,(\d+)%\)/, function (m, h, sat, l) { return 'hsl(' + h + ',' + sat + '%,' + Math.max(+l, 46) + '%)'; }); }
  function stageVars(st) {
    st = st.map(lift);
    return '--c1:' + st[0] + ';--c2:' + st[1] + ';--c3:' + st[2] + ';--accent:' + st[1] + ';--glow:color-mix(in srgb,' + st[2] + ' 55%,transparent);--grad:linear-gradient(100deg,' + st[0] + ' 0%,' + st[1] + ' 50%,' + st[2] + ' 100%)';
  }

  /* ---------- render ---------- */
  function render(p, host, api) {
    API = api; teardown();
    if (p.slug === 'eminence') { location.replace('/eminence'); return; }   // Eminence has its own full page
    if (!scrollFixed) { try { if ('scrollRestoration' in history) history.scrollRestoration = 'manual'; } catch (e) {} scrollFixed = true; }
    var mod = window.BLApps && window.BLApps[p.slug];
    if (mod && typeof mod.render === 'function') return renderApp(mod, p, host, api);   // bespoke page (assets/apps/<slug>.js)
    if (p.available !== 'yes') return renderSoon(p, host, api);                          // coming soon, no feature list yet
    return renderTemplate(p, host, api);                                                  // shared fallback template
  }

  /* ---------- coming soon, no feature list yet: just the name and "Coming soon" ---------- */
  function renderSoon(p, host, api) {
    host.innerHTML = '<div class="prod p2 p2-soon" style="' + stageVars(api.stopsFor(p)) + '">'
      + '<section class="p2-hero"><div class="aurora" aria-hidden="true"><i class="a1"></i><i class="a2"></i><i class="a3"></i><i class="a4"></i></div>'
      + '<canvas class="p2-stars" aria-hidden="true"></canvas><div class="p2-hero-in">' + api.iconSlot(p, 'px-badge p2-badge')
      + '<p class="p2-status p2-rise" style="--d:.1s"><span class="dot soon"></span>Coming soon</p>'
      + '<h1 class="p2-title p2-rise" style="--d:.2s;' + api.nstyle(p) + '"><span class="gradx shine">' + esc(plainName(p)) + '.</span></h1>'
      + '<p class="p2-soon-line p2-rise" style="--d:.35s">Coming soon.</p>'
      + '<div class="p2-cta-row p2-rise" style="--d:.5s"><button class="cta cta-ghost" data-nav="home"><svg viewBox="0 0 24 24" style="transform:scaleX(-1)"><use href="#i-arr"/></svg><span>Return home</span></button></div>'
      + '</div></section></div>';
    document.body.classList.add('p2-on');
    api.registerIcons(host);
    var root = host.querySelector('.p2');
    requestAnimationFrame(function () { root.classList.add('in'); });
    initStars(root, api.stopsFor(p).map(lift)); initCursor(root);
    window.scrollTo(0, 0);
  }

  /* ---------- bespoke app page: the module builds its own layout; this wires the shared parts ---------- */
  function makeCtx() {
    return {
      on: on,                                                     // on(target, event, fn, opts): removed on leave
      cleanup: function (fn) { cleanups.push(fn); },              // run on leave
      gsap: function (fn, scope) {                                // GSAP/ScrollTrigger setup, reverted on leave
        if (!(window.gsap && window.ScrollTrigger)) return null;
        gsap.registerPlugin(ScrollTrigger); var c = gsap.context(fn, scope); gctxs.push(c); return c;
      },
      raf: function (fn) { var id = { r: 0 }; (function loop(t) { id.r = requestAnimationFrame(loop); fn(t); })(performance.now()); rafs.push(id); return id; },
      demo: function (name, el) {                                 // mount an existing demo widget (DEMO table) into el
        if (!DEMO[name] || !el) return null;
        var inst = DEMO[name](el); inst._stage = el; demos.push(inst);
        var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting && inst.reveal && !inst._revealed) { inst._revealed = true; inst.reveal(); io.disconnect(); } }); }, { threshold: .3 });
        io.observe(el); ios2.push(io); return inst;
      },
      inView: function (el, fn, threshold) {                     // fn() once when el scrolls into view
        var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { io.disconnect(); fn(e.target); } }); }, { threshold: threshold == null ? .3 : threshold });
        io.observe(el); ios2.push(io);
      }
    };
  }
  function renderApp(mod, p, host, api) {
    var soon = p.available !== 'yes', stops = api.stopsFor(p).map(lift);
    host.innerHTML = '<div class="prod p2 app-' + esc(p.slug) + '" style="' + stageVars(api.stopsFor(p)) + '">'
      + '<div class="p2-progress" aria-hidden="true"></div><div class="p2-glow" aria-hidden="true"></div><div class="app-body"></div></div>';
    document.body.classList.add('p2-on');
    var root = host.querySelector('.p2'), body = root.querySelector('.app-body'), actx = makeCtx();

    // opening animation first, so its scroll track is in place before any ScrollTrigger is measured
    var played = introPlayed[p.slug], intro = !!(mod.intro && !reduce && !played && !skipIntros());
    function revealed() {
      root.classList.add('in');
      if (mod.onReveal) { try { mod.onReveal(body, p, api, BLKit, actx); } catch (e) { console.error('[app ' + p.slug + '] onReveal', e); } }
      if (window.ScrollTrigger) requestAnimationFrame(function () { ScrollTrigger.refresh(); });
    }
    if (intro) {
      introPlayed[p.slug] = true;
      try { introCtl = mod.intro(host, revealed, BLKit, p, api); } catch (e) { console.error('[app ' + p.slug + '] intro', e); introCtl = null; }
      if (!introCtl) intro = false;
    }

    try { mod.render(body, p, api, BLKit, actx); } catch (e) { console.error('[app ' + p.slug + '] render', e); }
    api.registerIcons(host);
    if (window.BLDownloads) BLDownloads.enhance(host);   // latest release, right file for this computer, dropdown
    initCursor(root); initSparkles(root, stops);
    if (window.gsap && window.ScrollTrigger) {
      gsap.registerPlugin(ScrollTrigger);
      ctx = gsap.context(function () {
        var bar = root.querySelector('.p2-progress');
        ScrollTrigger.create({ start: 0, end: 'max', onUpdate: function (s) { bar.style.transform = 'scaleX(' + s.progress.toFixed(4) + ')'; } });
      }, root);
    }
    if (!reduce) startLoop();
    if (!intro) requestAnimationFrame(revealed);
    window.scrollTo(0, 0);
    requestAnimationFrame(function () { window.scrollTo(0, 0); });
    setTimeout(function () { if (!introCtl) window.scrollTo(0, 0); if (window.ScrollTrigger) ScrollTrigger.refresh(); }, 80);
    if (!intro) pinTop();   // no intro (toggle on / reload): keep the page at its header, even if the browser restores an old scroll position
    root.querySelectorAll('img').forEach(function (im) { if (!im.complete) im.addEventListener('load', function () { if (window.ScrollTrigger) ScrollTrigger.refresh(); }, { once: true }); });
  }

  /* ---------- shared fallback template ---------- */
  function renderTemplate(p, host, api) {
    var c = content(p), soon = p.available !== 'yes', ns = api.nstyle(p);
    var second = (c.mid || []).filter(function (m) { return m.t === 'feature'; })[0];
    var stats = (c.mid || []).filter(function (m) { return m.t === 'stats'; })[0];

    host.innerHTML = '<div class="prod p2" style="' + stageVars(api.stopsFor(p)) + '">'
      + '<div class="p2-progress" aria-hidden="true"></div><div class="p2-glow" aria-hidden="true"></div>'
      + heroHTML(p, c, api, soon, ns) + showHTML(p, c) + meetHTML(p, ns, c) + featsHTML(p, c)
      + secondHTML(p, second) + statsHTML(stats) + stmtSection(c) + marqueeHTML(c) + ctaHTML(p, c, api, soon, ns)
      + '</div>';
    document.body.classList.add('p2-on');
    api.registerIcons(host);

    // demos
    var specs = [{ id: 'd0', name: demoName(p) }];
    if (second) specs.push({ id: 'd1', name: DEMO[second.demo] ? second.demo : 'orb' });
    specs.forEach(function (s) {
      var stage = host.querySelector('[data-demo="' + s.id + '"]'); if (!stage) return;
      var inst = DEMO[s.name](stage.querySelector('.demo')); inst._stage = stage; demos.push(inst);
    });
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (!e.isIntersecting) return;
      demos.forEach(function (d) { if (d._stage === e.target && d.reveal && !d._revealed) { d._revealed = true; d.reveal(); } }); io.unobserve(e.target); }); }, { threshold: .3 });
    host.querySelectorAll('[data-demo]').forEach(function (s) { io.observe(s); }); ios2.push(io);

    // app download menus open on click (as on the original product page)
    if (window.BLDownloads) BLDownloads.enhance(host);   // latest release, right file for this computer, dropdown

    var root = host.querySelector('.p2');
    // BlackLemon Photography opens with its phone-to-camera animation (once per visit to the site)
    var intro = p.slug === 'photography' && !reduce && !skipIntros() && !photoIntroPlayed && window.BLPhotoIntro && window.THREE;
    if (intro) {
      photoIntroPlayed = true;
      introCtl = window.BLPhotoIntro.start(host, function () {
        root.classList.add('in');
        if (window.ScrollTrigger) requestAnimationFrame(function () { ScrollTrigger.refresh(); });
      });
      if (!introCtl) intro = false;
    }
    if (!intro) requestAnimationFrame(function () { root.classList.add('in'); });
    initStars(root, api.stopsFor(p).map(lift));
    initCursor(root);
    initSparkles(root, api.stopsFor(p).map(lift));
    initCards(root);
    if (window.gsap && window.ScrollTrigger) {
      gsap.registerPlugin(ScrollTrigger);
      ctx = gsap.context(function () { initScroll(root); }, root);
    } else root.classList.add('p2-static');
    if (!reduce) startLoop();

    window.scrollTo(0, 0);
    requestAnimationFrame(function () { window.scrollTo(0, 0); });
    setTimeout(function () { window.scrollTo(0, 0); if (window.ScrollTrigger) ScrollTrigger.refresh(); }, 80);
    if (!intro) pinTop();
    root.querySelectorAll('img').forEach(function (im) { if (!im.complete) im.addEventListener('load', function () { if (window.ScrollTrigger) ScrollTrigger.refresh(); }, { once: true }); });
  }

  /* ---------- scroll choreography ---------- */
  function splitReveal(el) {
    var inners = [];
    [].slice.call(el.childNodes).forEach(function (n) {
      if (n.nodeType === 3) {
        var frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(function (part) {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
          var o = document.createElement('span'); o.className = 'rw'; var i = document.createElement('span'); i.className = 'rw-i'; i.textContent = part;
          o.appendChild(i); frag.appendChild(o); inners.push(i);
        });
        el.replaceChild(frag, n);
      } else if (n.nodeType === 1 && n.tagName !== 'BR') {
        var o2 = document.createElement('span'); o2.className = 'rw'; n.parentNode.insertBefore(o2, n); o2.appendChild(n); n.classList.add('rw-i'); inners.push(n);
      }
    });
    return inners;
  }
  var GL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ+·*';
  function scramble(el) {
    var final = el.textContent, q = [], fr = 0;
    for (var i = 0; i < final.length; i++) { var s0 = Math.floor(Math.random() * 12); q.push([final[i], s0, s0 + 8 + Math.floor(Math.random() * 14)]); }
    (function tick() { var out = '', done = 0;
      for (var i = 0; i < q.length; i++) { var ch = q[i][0]; if (fr >= q[i][2] || ch === ' ') { out += ch; done++; } else if (fr >= q[i][1]) out += GL[Math.floor(Math.random() * GL.length)]; else out += ' '; }
      el.textContent = out; fr++; if (done < q.length) requestAnimationFrame(tick); else el.textContent = final; })();
  }
  function odometer(o) {
    var to = String(o.getAttribute('data-to')).replace(/[^\d]/g, '') || '0', cols = [];
    o.innerHTML = '';
    to.split('').forEach(function (d) {
      var col = document.createElement('span'); col.className = 'col';
      for (var r = 0; r < 2; r++) for (var n = 0; n < 10; n++) { var s = document.createElement('span'); s.textContent = n; col.appendChild(s); }
      col.dataset.d = d; o.appendChild(col); cols.push(col);
    });
    var sx = o.getAttribute('data-suffix'); if (sx) { var su = document.createElement('span'); su.className = 'suf gradx'; su.textContent = sx; o.appendChild(su); }
    o.setAttribute('aria-label', to + (sx || ''));
    ScrollTrigger.create({ trigger: o, start: 'top 88%', once: true, onEnter: function () {
      cols.forEach(function (c, i) { gsap.to(c, { yPercent: -(10 + +c.dataset.d) / 20 * 100, duration: reduce ? 0 : 2 + i * .25, ease: 'power4.out', delay: i * .08 }); });
    } });
  }
  function initScroll(root) {
    var bar = root.querySelector('.p2-progress');
    ScrollTrigger.create({ start: 0, end: 'max', onUpdate: function (s) { bar.style.transform = 'scaleX(' + s.progress.toFixed(4) + ')'; } });

    // hero drifts away as you leave it
    gsap.to(root.querySelector('.p2-hero-in'), { y: -90, opacity: 0, ease: 'none', scrollTrigger: { trigger: root.querySelector('.p2-hero'), start: 'top top', end: 'bottom top', scrub: true } });
    gsap.to(root.querySelector('.p2-hero .aurora'), { yPercent: 22, ease: 'none', scrollTrigger: { trigger: root.querySelector('.p2-hero'), start: 'top top', end: 'bottom top', scrub: true } });

    // headings: masked word rise; eyebrows: scramble in
    root.querySelectorAll('.p2-reveal').forEach(function (h) {
      gsap.from(splitReveal(h), { yPercent: 115, rotate: 4, duration: 1.1, stagger: .07, ease: 'power4.out', scrollTrigger: { trigger: h, start: 'top 86%' } });
    });
    if (!reduce) root.querySelectorAll('.p2-eyebrow').forEach(function (el) { ScrollTrigger.create({ trigger: el, start: 'top 90%', once: true, onEnter: function () { scramble(el); } }); });
    root.querySelectorAll('.p2-head .p2-sub, .p2-chips, .p2-split-copy .p2-sub').forEach(function (el) {
      gsap.from(el, { opacity: 0, y: 30, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 88%' } });
    });

    // app window tilts upright
    var win = root.querySelector('.p2-win');
    gsap.fromTo(win, { rotateX: 30, scale: .82, y: 70, opacity: .4 }, { rotateX: 0, scale: 1, y: 0, opacity: 1, ease: 'none',
      scrollTrigger: { trigger: root.querySelector('.p2-win-stage'), start: 'top 95%', end: 'center 60%', scrub: 1 } });
    gsap.fromTo(root.querySelector('.p2-win-glow'), { opacity: 0, scale: .6 }, { opacity: .55, scale: 1, ease: 'none',
      scrollTrigger: { trigger: root.querySelector('.p2-win-stage'), start: 'top 85%', end: 'center center', scrub: 1 } });

    // Meet: artwork grows from a card to full-bleed
    var meet = root.querySelector('.p2-meet');
    if (meet) {
      var tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: meet, start: 'top top', end: 'bottom bottom', scrub: 1 } });
      tl.fromTo(meet.querySelector('.p2-meet-frame'), { scale: .5, borderRadius: 40 }, { scale: 1, borderRadius: 0, duration: 1 }, 0)
        .fromTo(meet.querySelector('.p2-meet-frame img'), { scale: 1.3 }, { scale: 1, duration: 1 }, 0)
        .fromTo(meet.querySelector('.p2-meet-shade'), { opacity: 0 }, { opacity: 1, duration: .5 }, .55)
        .fromTo(meet.querySelector('.p2-meet-copy'), { opacity: 0, y: 50 }, { opacity: 1, y: 0, duration: .45 }, .7)
        .to({}, { duration: .25 });
    }

    // features: vertical scroll drives a sideways track (sticky, not pinned)
    var fs = root.querySelector('.p2-feats'), track = fs.querySelector('.p2-track'), fbar = fs.querySelector('.p2-feats-bar i');
    function dist() { return Math.max(0, track.scrollWidth - innerWidth); }
    function sizeFeats() { fs.style.height = (dist() + innerHeight * 1.15) + 'px'; }
    sizeFeats(); ScrollTrigger.addEventListener('refreshInit', sizeFeats); refreshFns.push(sizeFeats);
    gsap.to(track, { x: function () { return -dist(); }, ease: 'none',
      scrollTrigger: { trigger: fs, start: 'top top', end: 'bottom bottom', scrub: 1, invalidateOnRefresh: true,
        onUpdate: function (s) { fbar.style.transform = 'scaleX(' + s.progress.toFixed(4) + ')'; } } });
    gsap.from(track.children, { opacity: 0, y: 90, rotate: 3, stagger: .08, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: fs, start: 'top 70%' } });

    // second demo stage
    var split = root.querySelector('.p2-split-stage');
    if (split) gsap.fromTo(split, { opacity: 0, y: 70, rotateY: -14 }, { opacity: 1, y: 0, rotateY: 0, duration: 1.2, ease: 'power3.out', scrollTrigger: { trigger: split, start: 'top 85%' } });

    // odometers
    root.querySelectorAll('.odo').forEach(odometer);
    ScrollTrigger.batch(root.querySelectorAll('.p2-stat'), { start: 'top 88%', once: true,
      onEnter: function (els) { gsap.fromTo(els, { opacity: 0, y: 50 }, { opacity: 1, y: 0, stagger: .1, duration: 1, ease: 'power3.out' }); } });

    // statement lights up word by word
    var words = root.querySelectorAll('.p2-stmt-t .w');
    gsap.to(words, { opacity: 1, ease: 'none', stagger: .1, scrollTrigger: { trigger: root.querySelector('.p2-stmt'), start: 'top 75%', end: 'bottom 55%', scrub: 1 } });

    // CTA: porthole reveal + badge spins in
    var cta = root.querySelector('.p2-cta-sec');
    if (!reduce) gsap.fromTo(cta, { clipPath: 'circle(16% at 50% 50%)' }, { clipPath: 'circle(75% at 50% 50%)', ease: 'none', scrollTrigger: { trigger: cta, start: 'top bottom', end: 'top 10%', scrub: 1 } });
    gsap.fromTo(root.querySelector('.p2-cta-star'), { scale: .4, rotate: -80, opacity: 0 }, { scale: 1, rotate: 0, opacity: 1, ease: 'none', scrollTrigger: { trigger: cta, start: 'top 85%', end: 'center 60%', scrub: 1 } });
    gsap.from(root.querySelectorAll('.p2-cta-row, .p2-plat, .p2-count, .p2-note'), { opacity: 0, y: 36, stagger: .1, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: cta, start: 'top 40%' } });
  }

  /* ---------- hero star field in the product's colours ---------- */
  function initStars(root, stops) {
    var c = root.querySelector('.p2-stars'); if (!c || reduce) return;
    var g = c.getContext('2d'), hero = root.querySelector('.p2-hero'), dpr = Math.min(devicePixelRatio || 1, 2), W = 0, H = 0;
    var cols = stops.concat(['#ffffff']), n = innerWidth < 700 ? 36 : 80, ps = [], mx = 0, my = 0, smx = 0, smy = 0, vis = true, id = { r: 0 };
    for (var i = 0; i < n; i++) { var z = .25 + Math.random() * .75; ps.push({ x: Math.random(), y: Math.random(), z: z, s: (Math.random() < .2 ? 3.5 + Math.random() * 4 : .8 + Math.random() * 1.4) * z, c: cols[i % cols.length], ph: Math.random() * 6.28, sp: .004 + Math.random() * .012 }); }
    function size() { var r = c.getBoundingClientRect(); W = r.width; H = r.height; c.width = W * dpr; c.height = H * dpr; }
    function star(x, y, r) { g.beginPath(); g.moveTo(x, y - r); g.quadraticCurveTo(x, y, x + r, y); g.quadraticCurveTo(x, y, x, y + r); g.quadraticCurveTo(x, y, x - r, y); g.quadraticCurveTo(x, y, x, y - r); g.fill(); }
    function draw(t) {
      id.r = vis ? requestAnimationFrame(draw) : 0;
      smx += (mx - smx) * .05; smy += (my - smy) * .05;
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
      for (var i = 0; i < ps.length; i++) { var p = ps[i]; p.y -= p.sp * p.z * .06; if (p.y < -.05) { p.y = 1.05; p.x = Math.random(); }
        var x = p.x * W + smx * 40 * p.z, y = p.y * H + smy * 30 * p.z, tw = .45 + .55 * Math.sin(t / 1000 * (1.2 + p.z) + p.ph);
        g.globalAlpha = tw * (.35 + p.z * .6); g.fillStyle = p.c;
        if (p.s > 3) { g.shadowColor = p.c; g.shadowBlur = 12; star(x, y, p.s * (.8 + tw * .3)); g.shadowBlur = 0; } else { g.beginPath(); g.arc(x, y, p.s, 0, 6.283); g.fill(); } }
      g.globalAlpha = 1;
    }
    size(); on(window, 'resize', size);
    if (fine) on(hero, 'pointermove', function (e) { var r = hero.getBoundingClientRect(); mx = (e.clientX - r.left) / r.width - .5; my = (e.clientY - r.top) / r.height - .5; });
    var o = new IntersectionObserver(function (es) { vis = es[0].isIntersecting; if (vis && !id.r) id.r = requestAnimationFrame(draw); }); o.observe(hero); ios2.push(o); rafs.push(id);
  }
  /* ---------- cursor light, magnetic buttons, sparkles, card light + tilt ---------- */
  function initCursor(root) {
    var gl = root.querySelector('.p2-glow'); if (!gl || !fine || reduce) return;
    var x = innerWidth / 2, y = innerHeight / 2, tx = x, ty = y, id = { r: 0 };
    function tick() { x += (tx - x) * .12; y += (ty - y) * .12; gl.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0)'; id.r = (Math.abs(tx - x) + Math.abs(ty - y) > .3) ? requestAnimationFrame(tick) : 0; }
    on(window, 'pointermove', function (e) { tx = e.clientX; ty = e.clientY; gl.classList.add('on'); if (!id.r) id.r = requestAnimationFrame(tick); }, { passive: true });
    rafs.push(id);
    root.querySelectorAll('.dlpill, .cta, .counter').forEach(function (b) {
      b.addEventListener('pointermove', function (e) { var r = b.getBoundingClientRect(); b.style.translate = ((e.clientX - r.left - r.width / 2) * .18).toFixed(1) + 'px ' + ((e.clientY - r.top - r.height / 2) * .28).toFixed(1) + 'px'; });
      b.addEventListener('pointerleave', function () { b.style.translate = '0px 0px'; });
    });
  }
  function burst(cx, cy, n, cols) {
    if (reduce) return;
    for (var i = 0; i < n; i++) {
      var s = document.createElement('i'); s.className = 'p2-spark'; var size = 6 + Math.random() * 10, col = cols[i % cols.length];
      s.style.cssText = 'width:' + size + 'px;height:' + size + 'px;background:' + col + ';box-shadow:0 0 10px ' + col;
      document.body.appendChild(s);
      var a = Math.random() * 6.283, d = 40 + Math.random() * 90, dx = Math.cos(a) * d, dy = Math.sin(a) * d - 20, r = (Math.random() - .5) * 360, base = 'translate(' + (cx - size / 2) + 'px,' + (cy - size / 2) + 'px)';
      s.animate([{ transform: base + ' scale(0) rotate(45deg)', opacity: 1 }, { transform: base + ' translate(' + dx * .8 + 'px,' + dy * .8 + 'px) scale(1) rotate(' + r * .6 + 'deg)', opacity: 1, offset: .55 },
        { transform: base + ' translate(' + dx + 'px,' + (dy + 30) + 'px) scale(0) rotate(' + r + 'deg)', opacity: 0 }], { duration: 800 + Math.random() * 500, easing: 'cubic-bezier(.2,.7,.2,1)' }).onfinish = (function (el) { return function () { el.remove(); }; })(s);
    }
  }
  function initSparkles(root, cols) {
    root.querySelectorAll('.dlpill').forEach(function (b) {
      var last = 0;
      b.addEventListener('pointerenter', function (e) { var t = Date.now(); if (t - last > 900) { last = t; burst(e.clientX, e.clientY, 8, cols); } });
      b.addEventListener('click', function (e) { burst(e.clientX, e.clientY, 16, cols); });
    });
  }
  function initCards(root) {
    if (!fine) return;
    root.querySelectorAll('.p2-card, .p2-stat, .p2-pill').forEach(function (c) {
      var gl = document.createElement('i'); gl.className = 'p2-glare'; c.appendChild(gl);
      var tilt = !reduce && c.classList.contains('p2-card');
      c.addEventListener('pointermove', function (e) {
        var r = c.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        c.style.setProperty('--mx', (px * 100).toFixed(1) + '%'); c.style.setProperty('--my', (py * 100).toFixed(1) + '%');
        if (tilt) { var ax = -(py - .5), ay = px - .5, m = Math.hypot(ax, ay); c.classList.add('tilting'); c.style.rotate = m < .01 ? 'none' : (ax / m).toFixed(3) + ' ' + (ay / m).toFixed(3) + ' 0 ' + (m * 12).toFixed(2) + 'deg'; }
      });
      c.addEventListener('pointerleave', function () { c.classList.remove('tilting'); if (tilt) c.style.rotate = 'none'; });
    });
  }

  /* ---------- generic scroll-driven opening animation ----------
     kit.scrollIntro(host, opts, onReveal) -> { stop }
       opts.vh      height of the scroll track in vh (default 700)
       opts.build   function (stageEl, kit) -> { update(p, timeMs), resize?(), destroy?() }
                    p runs 0 -> 1 as the visitor scrolls (smoothed). Draw anything: DOM, canvas, Three.js.
       opts.flash   colour of the reveal flash (default '#fff'); opts.revealAt (default .96)
       opts.hint    hint text (default 'Scroll'); opts.bg overlay background (default '#000')
       opts.className extra class on the overlay (e.g. 'intro-nexus'), so app CSS can style DOM-based intros
     When p reaches revealAt (or Skip is pressed) the track is removed, the page jumps to its top,
     onReveal() runs and the flash fades. Everything is removed afterwards. */
  /* reloading a long page makes the browser restore the old scroll position AFTER our first scrollTo,
     which left visitors mid-page with the hero already faded out. Re-pin to the top for the first
     couple of seconds, until the visitor scrolls themselves. */
  function pinTop() {
    var stop = false, evs = ['wheel', 'touchstart', 'keydown', 'mousedown'];
    function off() { stop = true; evs.forEach(function (e) { window.removeEventListener(e, off); }); }
    function go() { if (!stop) { jumpTop(); if (window.ScrollTrigger) ScrollTrigger.update(); } }
    evs.forEach(function (e) { window.addEventListener(e, off, { passive: true }); });
    [0, 80, 250, 600, 1200, 2200].forEach(function (t) { setTimeout(go, t); });
    window.addEventListener('load', go, { once: true });
    setTimeout(off, 2600);
  }
  function jumpTop() { var h = document.documentElement, pr = h.style.scrollBehavior; h.style.scrollBehavior = 'auto'; window.scrollTo(0, 0); document.body.scrollTop = 0; h.scrollTop = 0; h.style.scrollBehavior = pr; }
  function scrollIntro(host, o, onReveal) {
    o = o || {};
    var ov = document.createElement('div'); ov.className = 'blx-intro' + (o.className ? ' ' + o.className : ''); ov.setAttribute('aria-hidden', 'true'); if (o.bg) ov.style.background = o.bg;
    ov.innerHTML = '<div class="blx-stage"></div><div class="blx-hint">' + esc(o.hint || 'Scroll') + '</div><button class="blx-skip" type="button">Skip intro</button>';
    var fl = document.createElement('div'); fl.className = 'blx-flash'; fl.style.background = o.flash || '#fff';
    var tr = document.createElement('div'); tr.className = 'blx-track'; tr.style.height = (o.vh || 700) + 'vh';
    document.body.appendChild(ov); document.body.appendChild(fl); host.insertBefore(tr, host.firstChild);
    var stage = ov.querySelector('.blx-stage'), hint = ov.querySelector('.blx-hint'), scene = null;
    try { scene = o.build(stage, BLKit) || {}; } catch (e) { console.error('[intro] build', e); [ov, fl, tr].forEach(function (n) { if (n.parentNode) n.parentNode.removeChild(n); }); return null; }
    var on2 = true, revealed = false, target = 0, ps = 0, last = performance.now(), hideT = 0, RV = o.revealAt || .96, rid = 0, root = document.documentElement;
    function maxS() { return Math.max(1, tr.offsetHeight - innerHeight); }
    function read() { if (on2 && !revealed) target = clamp01(scrollY / maxS()); }
    function resize() { if (scene.resize) try { scene.resize(); } catch (e) {} read(); }
    function finish() {
      if (!on2 && !ov.parentNode) return;
      on2 = false; cancelAnimationFrame(rid); clearTimeout(hideT); root.style.overflow = '';
      [ov, fl, tr].forEach(function (n) { if (n && n.parentNode) n.parentNode.removeChild(n); });
      if (scene.destroy) try { scene.destroy(); } catch (e) {}
      removeEventListener('scroll', read); removeEventListener('resize', resize);
    }
    function reveal() {
      revealed = true; root.style.overflow = 'hidden';
      if (tr.parentNode) tr.parentNode.removeChild(tr);
      jumpTop(); if (onReveal) onReveal();
      ov.style.transition = 'opacity .5s ease'; ov.style.opacity = '0';
      fl.style.transition = 'none'; fl.style.opacity = 1; void fl.offsetWidth;
      fl.style.transition = 'opacity 1.2s ease .1s'; fl.style.opacity = 0;
      hideT = setTimeout(finish, 1500);
    }
    function frame(now) {
      if (!on2) return;
      var dt = Math.min(.1, (now - last) / 1000); last = now;
      if (!revealed) {
        ps += (target - ps) * (1 - Math.exp(-dt * 5.5)); if (Math.abs(target - ps) < 1e-5) ps = target;
        try { if (scene.update) scene.update(ps, now); } catch (e) {}
        hint.style.opacity = ps > .01 ? 0 : 1;
        if (ps >= RV) reveal();
      }
      rid = requestAnimationFrame(frame);
    }
    ov.querySelector('.blx-skip').addEventListener('click', function () { finish(); jumpTop(); if (onReveal) onReveal(); });
    addEventListener('scroll', read, { passive: true }); addEventListener('resize', resize);
    jumpTop(); read(); ps = target; rid = requestAnimationFrame(frame);
    return { stop: finish };
  }

  function startLoop() { if (raf) return; (function loop(t) { raf = requestAnimationFrame(loop); for (var i = 0; i < demos.length; i++) { if (demos[i].tick) demos[i].tick(t); } })(performance.now()); }

  function teardown() {
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    demos.forEach(function (d) { if (d.stop) { try { d.stop(); } catch (e) {} } }); demos = [];
    ios.concat(ios2).forEach(function (o) { try { o.disconnect(); } catch (e) {} }); ios = []; ios2 = [];
    rafs.forEach(function (id) { if (id.r) cancelAnimationFrame(id.r); }); rafs = [];
    listeners.forEach(function (l) { l[0].removeEventListener(l[1], l[2], l[3]); }); listeners = [];
    if (window.ScrollTrigger) refreshFns.forEach(function (f) { ScrollTrigger.removeEventListener('refreshInit', f); }); refreshFns = [];
    if (ctx) { try { ctx.revert(); } catch (e) {} ctx = null; }
    if (introCtl) { try { introCtl.stop(); } catch (e) {} introCtl = null; }
    cleanups.forEach(function (f) { try { f(); } catch (e) {} }); cleanups = [];
    gctxs.forEach(function (c) { try { c.revert(); } catch (e) {} }); gctxs = [];
    document.body.classList.remove('p2-on');
  }

  /* toolkit shared with the per-app modules in assets/apps/ (see assets/apps/README.md) */
  window.BLKit = {
    esc: esc, glyph: glyph, GLYPH: GLYPH, DEMO: DEMO, content: content, plainName: plainName,
    stageVars: stageVars, lift: lift, clamp01: clamp01, reduce: reduce, fine: fine,
    animWords: animWords, stmtHTML: stmtHTML, splitReveal: splitReveal, scramble: scramble, odometer: odometer,
    initStars: initStars, initCards: initCards, burst: burst, scrollIntro: scrollIntro, jumpTop: jumpTop
  };
  window.BLApps = window.BLApps || {};
  window.BLProduct = { render: render, teardown: teardown };
})();
