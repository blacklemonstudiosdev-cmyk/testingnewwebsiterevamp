/* revisionary: bespoke product page. Registered as window.BLApps['revisionary']. See assets/apps/README.md.
   Concept: a "game lobby" on the dark stage. Opening animation: a deck of flashcards fans out, flips,
   shuffles and collapses into one card that flips to reveal the name, with an XP / streak burst. */
(function () {
  'use strict';
  window.BLApps = window.BLApps || {};

  /* ---------- small helpers ---------- */
  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function sm(a, b, x) { var t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function famOf(api, p) { return String(api.nstyle(p)).split(';')[0].replace(/^font-family:/, ''); }

  var IC = {
    tutor: '<path d="M4 5h16v10H9l-5 4z"/><path d="M8 9h8M8 12h5"/>',
    match: '<path d="M5 4l9 9M4 9l5-5M14 13l-3 3M13 19l6-6M19 19l-4-4"/>',
    friends: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.5 2.7-6 6-6s6 2.5 6 6"/><circle cx="17" cy="9" r="2.6"/><path d="M15.5 14.2c3 .2 5.5 2.4 5.5 5.8"/>',
    board: '<path d="M4 20V12h4v8M10 20V6h4v14M16 20v-6h4v6"/>',
    avatar: '<rect x="5" y="6" width="14" height="13" rx="3"/><path d="M9 6V3M13 6V4"/><rect x="8" y="10" width="2.5" height="2.5"/><rect x="13.5" y="10" width="2.5" height="2.5"/><path d="M10.5 15h3"/>',
    cosmetic: '<path d="M8.5 4 3 7l2 4.5 2.2-1V20h9.6v-9.5l2.2 1L21 7l-5.5-3c-.6 1.6-1.9 2.6-3.5 2.6S9.1 5.6 8.5 4z"/>',
    streak: '<path d="M12 2.5c.8 3.8 5.5 6 5.5 11a5.5 5.5 0 0 1-11 0c0-2.3 1.2-4 2.4-5 0 2 1 3.2 2.3 3.2 0-4-1.1-6.2.8-9.2z"/>',
    boost: '<path d="M13 2L5 13h6l-1 9 8-11h-6z"/>',
    decks: '<rect x="3" y="7" width="13" height="13" rx="2"/><path d="M7 4h12a2 2 0 0 1 2 2v11"/>',
    free: '<path d="M20 12l-8 8-9-9V3h8z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
    play: '<path d="M7 4l13 8-13 8z"/>',
    star: '<path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z"/>',
    rocket: '<path d="M12 3c3.5 2 5 5.5 5 9l-2.5 3h-5L7 12c0-3.5 1.5-7 5-9z"/><circle cx="12" cy="9.5" r="1.6"/><path d="M9.5 15l-2.5 4 3-1M14.5 15l2.5 4-3-1"/>',
    bolt: '<path d="M13 2L5 13h6l-1 9 8-11h-6z"/>'
  };
  function ic(n) { return '<svg class="rv-i" viewBox="0 0 24 24" aria-hidden="true">' + (IC[n] || IC.star) + '</svg>'; }

  /* the voxel bird: the Revisionary mascot as a blocky avatar (hats / eyewear optional) */
  var HATS = {
    none: '',
    cap: '<path d="M44 60 Q44 32 80 32 Q116 32 116 60 Z" style="fill:var(--c1)"/><rect x="98" y="53" width="38" height="9" rx="4.5" style="fill:var(--c1)"/><rect x="74" y="27" width="12" height="8" rx="3" fill="#fff"/>',
    crown: '<path d="M48 60 V28 L63 44 L80 22 L97 44 L112 28 V60 Z" fill="#ffcf4a" stroke="#e5a91f" stroke-width="3" stroke-linejoin="round"/><rect x="74" y="44" width="12" height="10" rx="2" style="fill:var(--c2)"/>',
    beanie: '<path d="M42 60 Q42 24 80 24 Q118 24 118 60 Z" fill="#5ec2b7"/><rect x="38" y="51" width="84" height="13" rx="5" fill="#3a9c92"/><rect x="72" y="12" width="16" height="16" rx="5" fill="#e9fffb"/>',
    party: '<path d="M60 60 L80 6 L100 60 Z" fill="#a98bff"/><path d="M65.5 44 H94.5 M71.2 30 H88.8" stroke="#ffd34d" stroke-width="5"/><rect x="74" y="0" width="12" height="12" rx="4" fill="#ffd34d"/>'
  };
  var EYES = {
    none: '',
    round: '<g fill="rgba(255,255,255,.12)" stroke="#1b1b22" stroke-width="3.5"><circle cx="63" cy="79" r="12.5"/><circle cx="97" cy="79" r="12.5"/><path d="M75.5 79 H84.5" fill="none"/></g>',
    shades: '<rect x="48" y="70" width="29" height="17" rx="4" fill="#111"/><rect x="83" y="70" width="29" height="17" rx="4" fill="#111"/><rect x="76" y="75" width="8" height="4" fill="#111"/><rect x="52" y="73" width="9" height="3" fill="#fff" opacity=".55"/><rect x="87" y="73" width="9" height="3" fill="#fff" opacity=".55"/>',
    visor: '<rect x="45" y="70" width="70" height="18" rx="9" style="fill:var(--c3)" opacity=".88"/><rect x="51" y="73.5" width="32" height="3.5" rx="1.75" fill="#fff" opacity=".75"/>'
  };
  function birdInner(hat, eye) {
    return '<g class="bd-feet"><rect x="60" y="128" width="14" height="12" rx="2" fill="#f2a33a"/><rect x="86" y="128" width="14" height="12" rx="2" fill="#f2a33a"/></g>'
      + '<rect x="72" y="40" width="9" height="18" rx="2" class="bd-b"/><rect x="83" y="46" width="9" height="12" rx="2" class="bd-b"/>'
      + '<rect x="27" y="84" width="17" height="32" rx="4" class="bd-w"/><rect x="116" y="84" width="17" height="32" rx="4" class="bd-w"/>'
      + '<rect x="40" y="54" width="80" height="78" rx="12" class="bd-b"/>'
      + '<rect x="54" y="94" width="52" height="34" rx="8" class="bd-l"/>'
      + '<rect x="54" y="70" width="18" height="18" rx="3" fill="#fff"/><rect x="62" y="74" width="7" height="10" rx="1" fill="#15151c"/>'
      + '<rect x="88" y="70" width="18" height="18" rx="3" fill="#fff"/><rect x="96" y="74" width="7" height="10" rx="1" fill="#15151c"/>'
      + '<rect x="70" y="89" width="20" height="10" rx="2" fill="#f6a83b"/><rect x="74" y="98" width="12" height="6" rx="2" fill="#d9822b"/>'
      + '<rect x="45" y="91" width="9" height="6" rx="2" fill="#ff8f9f" opacity=".75"/><rect x="106" y="91" width="9" height="6" rx="2" fill="#ff8f9f" opacity=".75"/>'
      + '<g class="bd-eye">' + (EYES[eye] || '') + '</g><g class="bd-hat">' + (HATS[hat] || '') + '</g>';
  }
  function bird(cls, color, hat, eye) {
    return '<svg class="rv-bird ' + (cls || '') + '" viewBox="0 0 160 160" aria-hidden="true"' + (color ? ' style="--body:' + color + '"' : '') + '>' + birdInner(hat || 'none', eye || 'none') + '</svg>';
  }

  /* ---------- the owner's features, expanded (only what was listed) ---------- */
  var FEATS = [
    { g: 'Learn', items: [
      ['AI Tutor', 'Stuck on a card? Ask the AI Tutor and it explains the idea in plain words, right where you are studying.', 'tutor'],
      ['Community decks', 'Browse decks that other learners have made and shared, then pick one up and start studying.', 'decks']] },
    { g: 'Play together', items: [
      ['Friends', 'Add your friends so revision stops being a solo grind.', 'friends'],
      ['Leaderboard', 'See how you stack up against your friends and climb the ranks.', 'board'],
      ['Multiplayer matches', 'Go head to head with other players in a match and see who comes out on top.', 'match']] },
    { g: 'Make it yours', items: [
      ['Custom avatars', 'Build an avatar that represents you around Revisionary.', 'avatar'],
      ['Cosmetics', 'Style your avatar with cosmetics and show off your look.', 'cosmetic']] },
    { g: 'Keep it going', items: [
      ['Streaks', 'Study every day to keep your streak alive and watch the flame grow.', 'streak'],
      ['Boosts', 'Power-ups that give your study sessions an extra push when you want one.', 'boost']] },
    { g: 'For everyone', items: [
      ['Completely free', 'Every feature on this page costs nothing. No subscription, no paywall.', 'free']] }
  ];

  /* illustrative card content (demo only) */
  var QA = [['Powerhouse of the cell?', 'Mitochondria'], ['Capital of Japan?', 'Tokyo'], ['7 × 8 = ?', '56'], ['“Apple” in French?', 'la pomme'],
    ['H₂O is…', 'Water'], ['Largest planet?', 'Jupiter'], ['Speed = ?', 'distance ÷ time'], ['Opposite of “ancient”?', 'Modern'], ['Berlin Wall fell in…', '1989']];

  /* =====================================================================
     Opening animation: the deck
     ===================================================================== */
  function intro(host, onReveal, kit, p, api) {
    var st = api.stopsFor(p).map(kit.lift), F = famOf(api, p), esc = kit.esc;
    return kit.scrollIntro(host, { vh: 720, flash: st[2], hint: 'Scroll to shuffle', build: function (stage) {
      stage.classList.add('app-revisionary', 'rvx-stage');
      stage.setAttribute('style', kit.stageVars(api.stopsFor(p)) + ';--tf:' + F);
      var N = QA.length, h = '<div class="rvx-glow"></div><div class="rvx-caps">'
        + ['Anything you study…', '…becomes a flashcard.', 'Flip it. Shuffle it.', 'Remember it.'].map(function (t) { return '<p>' + esc(t) + '</p>'; }).join('')
        + '</div><div class="rvx-deck">';
      for (var i = 0; i < N; i++) {
        h += '<div class="rvx-card"><div class="rvx-in"><div class="rvx-f"><span class="rvx-q">Q</span><b>' + esc(QA[i][0]) + '</b><i></i></div>'
          + '<div class="rvx-b"><span class="rvx-q">A</span><b>' + esc(QA[i][1]) + '</b><svg viewBox="0 0 24 24"><path d="M5 12l5 5L20 7"/></svg></div></div></div>';
      }
      h += '<div class="rvx-card rvx-hero"><div class="rvx-in"><div class="rvx-f rvx-pat">' + bird('rvx-pat-bird') + '</div>'
        + '<div class="rvx-b rvx-name"><span class="gradx">' + esc(kit.plainName(p)) + '</span><small>Turn anything into flashcards.</small></div></div></div>';
      h += '</div><div class="rvx-burst"><i class="rvx-ring"></i>';
      var XP = ['+XP', 'xp'], FL = ['Streak!', 'fl'], SP = ['', 'sp'];
      var chips = [XP, SP, FL, SP, XP, SP, XP, SP, FL, SP, XP, SP];
      chips.forEach(function (c) { h += '<span class="rvx-chip ' + c[1] + '">' + (c[1] === 'fl' ? ic('streak') : c[1] === 'sp' ? ic('star') : '') + (c[0] ? '<b>' + c[0] + '</b>' : '') + '</span>'; });
      h += '</div>';
      stage.innerHTML = h;

      var cards = [].slice.call(stage.querySelectorAll('.rvx-card:not(.rvx-hero)')), hero = stage.querySelector('.rvx-hero');
      var deck = stage.querySelector('.rvx-deck'), caps = [].slice.call(stage.querySelectorAll('.rvx-caps p'));
      var chipEls = [].slice.call(stage.querySelectorAll('.rvx-chip')), ring = stage.querySelector('.rvx-ring'), glow = stage.querySelector('.rvx-glow');
      var W = 0, H = 0, cw = 200, R = 300, HK = 1.55;
      var ang = chipEls.map(function (c, j) { return -Math.PI / 2 + (j / chipEls.length) * Math.PI * 2 + (j % 2 ? .25 : -.1); });
      var dist = chipEls.map(function (c, j) { return .75 + (j * 37 % 10) / 22; });
      function resize() {
        W = innerWidth; H = innerHeight;
        cw = Math.round(Math.max(118, Math.min(210, W * .32, H * .24)));
        deck.style.setProperty('--cw', cw + 'px');
        HK = W < 600 ? 1.42 : 1.55; hero.style.setProperty('--cw', Math.round(cw * HK) + 'px');   // the reveal card is drawn at full size, so it stays crisp
        var dth = 8 * Math.PI / 180;
        R = Math.min(H * .55, Math.max(110, (W * (W < 600 ? .4 : .46) - cw * .62) / Math.sin(4 * dth)));
      }
      resize();
      function frame(pr, t) {
        var fan = sm(.03, .2, pr) * (1 - sm(.44, .56, pr));
        var shuf = sm(.5, .7, pr), col = sm(.7, .8, pr);
        var heroIn = sm(.79, .83, pr), heroFlip = sm(.83, .91, pr), burst = sm(.885, .95, pr);
        var bob = Math.sin(t / 700) * 4 * (1 - sm(0, .05, pr));
        var swing = Math.sin(Math.PI * shuf), mid = (N - 1) / 2, dth = 8;
        for (var i = 0; i < N; i++) {
          var c = i - mid, th = c * dth * fan, rad = th * Math.PI / 180;
          var x = Math.sin(rad) * R, y = (1 - Math.cos(rad)) * R - fan * cw * .2;
          var side = i % 2 ? 1 : -1;
          x += side * W * .19 * swing * (1 - col);
          y += Math.sin(i * 1.7 + shuf * 6) * 22 * swing;
          var r = th + side * 9 * swing;
          // stacked rest position (before the fan and after the collapse)
          var sx = 0, sy = -i * 2.2 + bob, sr = ((i * 5) % 7 - 3) * .9;
          var spread = Math.max(fan, swing);
          x = lerp(sx, x, spread); y = lerp(sy, y, spread); r = lerp(sr, r, spread);
          var flip = sm(.2 + i * .022, .3 + i * .022, pr) * 180 - sm(.62 + i * .01, .74 + i * .01, pr) * 180;
          var sc = 1 - heroFlip * .12, op = 1 - sm(.86, .93, pr);
          var el = cards[i];
          el.style.transform = 'translate(-50%,-50%) translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0) rotate(' + r.toFixed(2) + 'deg) scale(' + sc.toFixed(3) + ')';
          el.style.opacity = op.toFixed(3);
          el.style.zIndex = shuf > .5 && shuf < 1 ? ((i * 4) % N) + 1 : i + 1;
          el.firstChild.style.transform = 'rotateY(' + flip.toFixed(1) + 'deg)';
        }
        var hs = 1 + heroFlip * (HK - 1);
        hero.style.opacity = heroIn.toFixed(3);
        hero.style.transform = 'translate(-50%,-50%) translate3d(0,' + (-N * 2.2 - heroIn * 14 + heroFlip * 10).toFixed(1) + 'px,0) scale(' + (hs / HK).toFixed(4) + ')';
        hero.firstChild.style.transform = 'rotateY(' + (heroFlip * 180).toFixed(1) + 'deg)';
        glow.style.opacity = (.35 + heroFlip * .65).toFixed(3);
        glow.style.transform = 'translate(-50%,-50%) scale(' + (.6 + heroFlip * .7).toFixed(3) + ')';
        // XP / streak burst
        var bo = sm(0, .25, burst), base = cw * hs * .8;
        chipEls.forEach(function (ch, j) {
          var d = base * (.4 + burst * dist[j] * 1.25), a = ang[j];
          ch.style.opacity = bo.toFixed(3);
          ch.style.transform = 'translate(-50%,-50%) translate3d(' + (Math.cos(a) * d * (W < 600 ? .78 : 1.25)).toFixed(1) + 'px,' + (Math.sin(a) * d).toFixed(1) + 'px,0) scale(' + (.4 + burst * .8).toFixed(3) + ') rotate(' + ((j % 3 - 1) * 12 * burst).toFixed(1) + 'deg)';
        });
        ring.style.opacity = (bo * (1 - burst * .7)).toFixed(3);
        ring.style.transform = 'translate(-50%,-50%) scale(' + (.3 + burst * 2.2).toFixed(3) + ')';
        // captions
        var cr = [[0, .2], [.18, .44], [.44, .7], [.7, .82]];
        caps.forEach(function (cp, j) { var o = sm(cr[j][0], cr[j][0] + .05, pr) * (1 - sm(cr[j][1] - .04, cr[j][1], pr)); if (j === 0) o = 1 - sm(cr[0][1] - .04, cr[0][1], pr); cp.style.opacity = o.toFixed(3); cp.style.transform = 'translateY(' + ((1 - o) * 14).toFixed(1) + 'px)'; });
      }
      frame(0, performance.now());
      return { update: frame, resize: resize, destroy: function () { stage.innerHTML = ''; } };
    } }, onReveal);
  }

  /* =====================================================================
     Page
     ===================================================================== */
  function render(body, p, api, kit, ctx) {
    var esc = kit.esc, ns = api.nstyle(p), F = famOf(api, p), reduce = kit.reduce, name = kit.plainName(p);
    var st = api.stopsFor(p).map(kit.lift);
    body.style.setProperty('--tf', F);

    function head(eb, h2, sub, center) {
      return '<div class="rv-head' + (center ? ' center' : '') + '"><p class="p2-eyebrow">' + eb + '</p><h2 class="rv-h">' + h2 + '</h2>' + (sub ? '<p class="p2-sub">' + sub + '</p>' : '') + '</div>';
    }

    /* ---- hero: the lobby ---- */
    var menu = [['tutor', 'AI Tutor', 'tutor'], ['match', 'Match', 'match'], ['board', 'Friends', 'friends'], ['locker', 'Locker', 'avatar'], ['streak', 'Streaks', 'streak'], ['boosts', 'Boosts', 'boost'], ['decks', 'Decks', 'decks']];
    var floaters = '';
    for (var fi = 0; fi < 7; fi++) floaters += '<div class="rv-fl f' + fi + '"><span>' + esc(QA[fi][0]) + '</span></div>';
    var hero = '<section class="rv-hero"><div class="aurora" aria-hidden="true"><i class="a1"></i><i class="a2"></i><i class="a3"></i><i class="a4"></i></div>'
      + '<div class="rv-floaters" aria-hidden="true">' + floaters + '</div>'
      + '<div class="rv-hero-in">' + api.iconSlot(p, 'px-badge rv-badge')
      + '<p class="p2-status p2-rise" style="--d:.1s"><span class="dot"></span>' + esc(p.status || 'Available Now') + '</p>'
      + '<h1 class="rv-title p2-rise" style="--d:.2s;' + ns + '"><span class="gradx shine">' + esc(name) + '</span></h1>'
      + '<p class="p2-lede">' + kit.animWords(p.tagline || '') + '</p>'
      + '<div class="p2-cta p2-rise" style="--d:.55s">' + api.dlControls(p) + '</div>'
      + '<div class="rv-lobby p2-rise" style="--d:.75s"><p class="rv-lobby-k">Choose your mode</p><div class="rv-menu">'
      + menu.map(function (m) { return '<button type="button" class="rv-mode" data-go="' + m[0] + '">' + ic(m[2]) + '<span>' + m[1] + '</span></button>'; }).join('')
      + '</div></div></div><div class="p2-cue" aria-hidden="true"><i></i></div></section>';

    /* ---- AI Tutor ---- */
    var tutor = '<section class="rv-sec rv-tutor" data-sec="tutor">'
      + head('AI Tutor', 'Stuck on a card? <span class="gradx">Ask the tutor.</span>', 'The AI Tutor explains a card in plain words, then keeps going until it clicks. Ask for a simpler version or an example.')
      + '<div class="rv-tutor-stage"><div class="rv-fc-wrap"><button type="button" class="rv-fc" aria-label="Flip the card"><span class="rv-fc-in">'
      + '<span class="rv-fc-f"><em>Biology · Q</em><b>Why do most leaves look green?</b><small>Tap to flip</small></span>'
      + '<span class="rv-fc-b"><em>A</em><b>Chlorophyll reflects green light.</b><small>Tap to flip back</small></span></span></button>'
      + '<p class="rv-fc-note">' + ic('tutor') + 'Ask about any card</p></div>'
      + '<div class="rv-chat"><div class="rv-chat-top"><span class="rv-chat-av">' + bird('', null, 'cap') + '</span><div><b>AI Tutor</b><span><i></i>Explaining your card</span></div></div>'
      + '<div class="rv-msgs" aria-live="polite"></div>'
      + '<div class="rv-chips"><button type="button" data-q="simple">Explain it simpler</button><button type="button" data-q="example">Give me an example</button></div></div></div></section>';

    /* ---- Multiplayer match (scroll drives the race) ---- */
    var match = '<section class="rv-match" data-sec="match"><div class="rv-match-sticky">'
      + head('Multiplayer matches', 'Head to head. <span class="gradx">Race to the finish.</span>', 'Take on other players in a match. Keep scrolling to play this one out.', true)
      + '<div class="rv-arena"><div class="rv-qcard"><em>Round <b class="rv-round">1</b></em><span class="rv-qtext">' + esc(QA[0][0]) + '</span></div>'
      + ['me', 'op'].map(function (k) {
        var b = k === 'me' ? bird('', null, 'crown') : bird('', '#a98bff', 'beanie');
        return '<div class="rv-lane ' + k + '"><div class="rv-pl">' + b + '<b>' + (k === 'me' ? 'You' : 'Maya') + '</b></div>'
          + '<div class="rv-track"><i class="rv-fill"></i><span class="rv-runner">' + b + '</span><span class="rv-flag">' + ic('star') + '</span></div>'
          + '<span class="rv-score"><b>0</b>/10</span></div>';
      }).join('<div class="rv-vs">VS</div>')
      + '<div class="rv-win" aria-hidden="true"><span>Victory!</span></div></div></div></section>';

    /* ---- Friends + leaderboard ---- */
    var LB = [['Maya', 2480, '#a98bff', 'beanie'], ['You', 2315, null, 'crown'], ['Leo', 2190, '#6fb8ff', 'cap'], ['Priya', 1960, '#6fe0b0', 'party'], ['Sam', 1720, '#ffd25e', 'none'], ['Noah', 1505, '#ff9f6e', 'none']];
    var START = [3, 4, 5, 0, 2, 1];
    var board = '<section class="rv-sec rv-board" data-sec="board"><div class="rv-board-in">'
      + head('Friends and leaderboard', 'Bring your friends. <span class="gradx">Climb the board.</span>', 'Add friends, then see who is on top. Every session is a chance to move up a place.')
      + '<div class="rv-lb"><div class="rv-lb-top"><b>' + ic('friends') + 'Friends</b><button type="button" class="rv-lb-re">' + ic('board') + 'Shuffle</button></div><div class="rv-lb-rows" style="--n:' + LB.length + '">'
      + LB.map(function (r, i) {
        return '<div class="rv-row' + (r[0] === 'You' ? ' me' : '') + '" data-final="' + i + '" style="--pos:' + START[i] + '"><span class="rv-rank">' + (START[i] + 1) + '</span>'
          + bird('', r[2], r[3]) + '<b>' + r[0] + '</b><span class="rv-xpbar"><i style="--w:' + Math.round(r[1] / 2480 * 100) + '%"></i></span><span class="rv-pts">' + r[1].toLocaleString('en-GB') + ' XP</span>'
          + (r[0] === 'You' ? '<span class="rv-up">▲ 3</span>' : '') + '</div>';
      }).join('') + '</div></div></div></section>';

    /* ---- Locker: custom avatars + cosmetics ---- */
    var COLORS = [['Coral', 'var(--c2)'], ['Sky', '#6fb8ff'], ['Mint', '#5fdcae'], ['Lemon', '#ffd25e'], ['Violet', '#a98bff']];
    var BDS = ['Glow', 'Night', 'Sunset', 'Grid'];
    function optRow(label, key, items) {
      return '<div class="rv-opt"><p>' + label + '</p><div class="rv-opt-btns" data-key="' + key + '">' + items + '</div></div>';
    }
    function cap1(k) { return k[0].toUpperCase() + k.slice(1); }
    var locker = '<section class="rv-sec rv-locker" data-sec="locker">'
      + head('Custom avatars and cosmetics', 'Make it <span class="gradx">look like you.</span>', 'Build your avatar, then style it with cosmetics. Try it: tap anything below.')
      + '<div class="rv-locker-in"><div class="rv-stage bd-0"><div class="rv-spot"></div><div class="rv-av-wrap">' + bird('rv-av', 'var(--c2)', 'cap', 'none') + '</div><div class="rv-pedestal"></div>'
      + '<p class="rv-tag"><b>You</b><span class="rv-tag-look">Coral · Cap</span></p></div>'
      + '<div class="rv-picker">'
      + optRow('Colour', 'color', COLORS.map(function (c, i) { return '<button type="button" class="rv-sw' + (i === 0 ? ' on' : '') + '" data-v="' + c[1] + '" data-n="' + c[0] + '" style="--s:' + c[1] + '" aria-label="' + c[0] + '"></button>'; }).join(''))
      + optRow('Hat', 'hat', Object.keys(HATS).map(function (k) { return '<button type="button" class="rv-it' + (k === 'cap' ? ' on' : '') + '" data-v="' + k + '" data-n="' + (k === 'none' ? '' : cap1(k)) + '">' + (k === 'none' ? '<span class="rv-none"></span>' : '<svg viewBox="36 0 104 66" aria-hidden="true">' + HATS[k] + '</svg>') + '<span>' + (k === 'none' ? 'None' : cap1(k)) + '</span></button>'; }).join(''))
      + optRow('Eyewear', 'eye', Object.keys(EYES).map(function (k) { return '<button type="button" class="rv-it' + (k === 'none' ? ' on' : '') + '" data-v="' + k + '" data-n="' + (k === 'none' ? '' : cap1(k)) + '">' + (k === 'none' ? '<span class="rv-none"></span>' : '<svg viewBox="42 62 76 32" aria-hidden="true"><rect x="44" y="64" width="72" height="28" rx="9" style="fill:var(--c2)"/>' + EYES[k] + '</svg>') + '<span>' + (k === 'none' ? 'None' : cap1(k)) + '</span></button>'; }).join(''))
      + optRow('Backdrop', 'bd', BDS.map(function (b, i) { return '<button type="button" class="rv-bd bd-' + i + (i === 0 ? ' on' : '') + '" data-v="' + i + '" aria-label="' + b + ' backdrop"><span>' + b + '</span></button>'; }).join(''))
      + '</div></div></section>';

    /* ---- Streaks ---- */
    var cells = '', DAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
    DAYS.forEach(function (d) { cells += '<span class="rv-dow">' + d + '</span>'; });
    for (var ci = 0; ci < 35; ci++) cells += '<span class="rv-day' + (ci === 29 ? ' today' : '') + (ci > 29 ? ' future' : '') + '">' + ic('streak') + '</span>';
    var streak = '<section class="rv-sec rv-streak" data-sec="streak"><div class="rv-streak-in">'
      + '<div class="rv-streak-copy">' + head('Streaks', 'Show up daily. <span class="gradx">Keep the flame.</span>', 'Study every day and your streak grows. Keep coming back to keep it lit.')
      + '<div class="rv-streak-count"><span class="rv-flame">' + ic('streak') + '</span><b class="rv-sn">0</b><span>day streak</span></div></div>'
      + '<div class="rv-cal"><div class="rv-cal-top"><b>This month</b><span>' + ic('streak') + ' Keep it going</span></div><div class="rv-cal-grid">' + cells + '</div></div></div></section>';

    /* ---- Boosts ---- */
    var BO = ['bolt', 'rocket', 'star'];
    var boosts = '<section class="rv-sec rv-boosts" data-sec="boosts">'
      + head('Boosts', 'Power-ups for <span class="gradx">when you need a push.</span>', 'Boosts give a study session an extra lift. Pick a card to play it.', true)
      + '<div class="rv-hand">' + BO.map(function (b, i) {
        return '<button type="button" class="rv-boost b' + i + '" aria-label="Play boost card ' + (i + 1) + '"><span class="rv-boost-in"><span class="rv-boost-f"><span class="rv-boost-ic">' + ic(b) + '</span><b>Boost</b><small>Tap to play</small></span>'
          + '<span class="rv-boost-b"><span class="rv-boost-ic">' + ic(b) + '</span><b>Boost on!</b><small>Session powered up</small></span></span></button>';
      }).join('') + '</div></section>';

    /* ---- Community decks ---- */
    var DECKS = [['Cell biology', 6], ['French verbs', 200], ['World capitals', 140], ['Algebra basics', 260], ['The periodic table', 320], ['Key dates in history', 30], ['Spanish food', 20], ['Physics formulas', 220],
      ['Art movements', 300], ['Coding terms', 170], ['Human anatomy', 350], ['Shakespeare quotes', 280]];
    function deck(d) { return '<div class="rv-deck" style="--h:' + d[1] + '"><div class="rv-deck-st"><i></i><i></i><span><em>Community</em><b>' + esc(d[0]) + '</b></span></div><span class="rv-deck-go">' + ic('play') + 'Study</span></div>'; }
    var half = DECKS.length / 2;
    var decks = '<section class="rv-sec rv-decks" data-sec="decks">'
      + head('Community decks', 'Made by learners. <span class="gradx">Shared with you.</span>', 'Browse decks the community has built and shared, then start studying one straight away.', true)
      + '<div class="rv-shelf"><div class="rv-shelf-row r1">' + DECKS.slice(0, half).concat(DECKS.slice(0, half)).map(deck).join('') + '</div>'
      + '<div class="rv-shelf-row r2">' + DECKS.slice(half).concat(DECKS.slice(half)).map(deck).join('') + '</div></div></section>';

    /* ---- Completely free ---- */
    var free = '<section class="rv-free" data-sec="free"><div class="rv-free-sticky"><div class="rv-confetti" aria-hidden="true">' + new Array(15).join('<i></i>') + '</div>'
      + '<p class="rv-free-k">And the best part?</p><h2 class="rv-free-h" style="' + ns + '"><span class="rv-free-a">Completely</span><span class="rv-free-b gradx">free.</span></h2>'
      + '<div class="rv-stickers"><span class="s1">No subscription</span><span class="s2">No paywall</span><span class="s3">Every feature</span></div></div></section>';

    /* ---- everything unlocked (the feature list) ---- */
    var all = '<section class="rv-sec rv-all" data-sec="all">'
      + head('Everything in ' + esc(name), 'Your lobby, <span class="gradx">fully unlocked.</span>', 'Every feature in one place, and every one of them free.', true)
      + '<div class="rv-groups">' + FEATS.map(function (g) {
        return '<div class="rv-group"><p class="rv-group-k">' + esc(g.g) + '</p><div class="rv-badges">' + g.items.map(function (it) {
          return '<article class="rv-badge-c"><span class="rv-badge-ic">' + ic(it[2]) + '</span><div><h3>' + esc(it[0]) + '</h3><p>' + esc(it[1]) + '</p><span class="rv-unl">Unlocked</span></div></article>';
        }).join('') + '</div></div>';
      }).join('') + '</div></section>';

    /* ---- CTA ---- */
    var cta = '<section class="rv-cta"><div class="aurora" aria-hidden="true"><i class="a1"></i><i class="a2"></i><i class="a3"></i></div>'
      + '<div class="rv-cta-star"><div class="rv-cta-glow"></div>' + api.iconSlot(p, 'pcta-badge rv-cta-badge') + '</div>'
      + '<p class="rv-cta-k">Player one, ready?</p><h2 class="rv-cta-h" style="' + ns + '">Start <span class="gradx">revising.</span></h2>'
      + '<div class="rv-cta-row">' + api.dlPill(p) + '<button class="cta cta-ghost" data-nav="home"><svg viewBox="0 0 24 24" style="transform:scaleX(-1)"><use href="#i-arr"/></svg><span>Return home</span></button></div>'
      + '<p class="p2-plat">Runs in your browser<i>·</i>Nothing to install<i>·</i>Completely free</p></section>';

    body.innerHTML = hero + tutor + match + board + locker + streak + boosts + decks + free + all + cta;

    var q = function (s) { return body.querySelector(s); }, qa = function (s) { return [].slice.call(body.querySelectorAll(s)); };
    var timers = [];
    function later(fn, ms) { var t = setTimeout(fn, ms); timers.push(t); return t; }
    ctx.cleanup(function () { timers.forEach(clearTimeout); timers = []; });

    /* lobby menu jumps to a section */
    qa('.rv-mode').forEach(function (b) {
      b.addEventListener('click', function () {
        var t = q('[data-sec="' + b.getAttribute('data-go') + '"]'); if (!t) return;
        var y = t.getBoundingClientRect().top + scrollY - (t.classList.contains('rv-match') ? 0 : 60);
        window.scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
      });
    });

    /* ---- tutor chat ---- */
    var msgs = q('.rv-msgs'), busy = false;
    function addMsg(text, me) {
      var m = document.createElement('div'); m.className = 'rv-msg' + (me ? ' me' : ''); m.innerHTML = '<p>' + esc(text) + '</p>';
      msgs.appendChild(m); requestAnimationFrame(function () { m.classList.add('show'); });
      while (msgs.children.length > 5) msgs.removeChild(msgs.firstChild);
      return m;
    }
    function tutorSays(lines) {
      var i = 0;
      (function next() {
        if (i >= lines.length) { busy = false; return; }
        var ty = document.createElement('div'); ty.className = 'rv-msg typing show'; ty.innerHTML = '<p><i></i><i></i><i></i></p>'; msgs.appendChild(ty);
        later(function () { if (ty.parentNode) ty.parentNode.removeChild(ty); addMsg(lines[i++], false); later(next, 500); }, reduce ? 50 : 1000);
      })();
    }
    var REPLIES = {
      simple: ['Explain it simpler', ['Leaves soak up red and blue light and bounce the green away. The green that bounces off is what you see.']],
      example: ['Give me an example', ['Think of a red T-shirt: it looks red because it reflects red light and absorbs the rest. Leaves do the same thing with green.']]
    };
    busy = true;
    ctx.inView(q('.rv-chat'), function () {
      later(function () {
        addMsg('I keep getting this card wrong. Why green?', true);
        later(function () { tutorSays(['Sunlight is a mix of every colour. Leaves contain chlorophyll, which absorbs red and blue light to power photosynthesis.', 'Green light is not absorbed much, so it is reflected. That reflected green is what reaches your eyes.']); }, 500);
      }, 300);
    }, .35);
    qa('.rv-chips button').forEach(function (b) {
      b.addEventListener('click', function () {
        if (busy) return; busy = true; var r = REPLIES[b.getAttribute('data-q')];
        addMsg(r[0], true); later(function () { tutorSays(r[1]); }, 350);
      });
    });
    var fc = q('.rv-fc'); fc.addEventListener('click', function () { fc.classList.toggle('flip'); });

    /* ---- leaderboard shuffle ---- */
    var rows = qa('.rv-row');
    function settle() {
      rows.forEach(function (r, i) {
        var f = +r.getAttribute('data-final'); r.style.transitionDelay = (reduce ? 0 : i * 70) + 'ms'; r.style.setProperty('--pos', f);
        later(function () { r.querySelector('.rv-rank').textContent = f + 1; }, reduce ? 0 : 450 + i * 70);
      });
      q('.rv-lb').classList.add('settled');
    }
    function scrambleBoard() {
      q('.rv-lb').classList.remove('settled');
      var order = START.slice().sort(function () { return Math.random() - .5; });
      rows.forEach(function (r, i) { r.style.transitionDelay = '0ms'; r.style.setProperty('--pos', order[i]); r.querySelector('.rv-rank').textContent = order[i] + 1; });
      later(settle, reduce ? 0 : 900);
    }
    ctx.inView(q('.rv-lb'), function () { later(settle, reduce ? 0 : 500); }, .45);
    q('.rv-lb-re').addEventListener('click', scrambleBoard);

    /* ---- locker ---- */
    var av = q('.rv-av'), stageEl = q('.rv-stage'), look = { color: 'Coral', hat: 'Cap', eye: '' }, avWrap = q('.rv-av-wrap');
    function lookText() { q('.rv-tag-look').textContent = [look.color, look.hat, look.eye].filter(Boolean).join(' · '); }
    qa('.rv-opt-btns').forEach(function (grp) {
      var key = grp.getAttribute('data-key');
      grp.addEventListener('click', function (e) {
        var b = e.target.closest('button'); if (!b || !grp.contains(b)) return;
        grp.querySelectorAll('button').forEach(function (x) { x.classList.toggle('on', x === b); });
        var v = b.getAttribute('data-v');
        if (key === 'color') { av.style.setProperty('--body', v); look.color = b.getAttribute('data-n'); }
        if (key === 'hat') { av.querySelector('.bd-hat').innerHTML = HATS[v] || ''; look.hat = b.getAttribute('data-n'); }
        if (key === 'eye') { av.querySelector('.bd-eye').innerHTML = EYES[v] || ''; look.eye = b.getAttribute('data-n'); }
        if (key === 'bd') { stageEl.className = stageEl.className.replace(/\bbd-\d\b/, 'bd-' + v); }
        lookText();
        avWrap.classList.remove('pop'); void avWrap.offsetWidth; avWrap.classList.add('pop');
        var r = b.getBoundingClientRect(); kit.burst(r.left + r.width / 2, r.top + r.height / 2, 8, st);
      });
    });

    /* ---- boosts ---- */
    qa('.rv-boost').forEach(function (b) {
      b.addEventListener('click', function (e) {
        var on = !b.classList.contains('on'); b.classList.toggle('on', on);
        if (on) { var r = b.getBoundingClientRect(); kit.burst(e.clientX || r.left + r.width / 2, e.clientY || r.top + r.height / 2, 18, st.concat(['#ffd34d'])); }
      });
    });

    /* ---- streak cells ---- */
    var days = qa('.rv-day:not(.future)'), sn = q('.rv-sn'), lastLit = -1;
    function lightDays(n) {
      n = Math.max(0, Math.min(days.length, n)); if (n === lastLit) return; lastLit = n;
      days.forEach(function (d, i) { d.classList.toggle('lit', i < n); });
      sn.textContent = n;
    }

    /* ---- the match ---- */
    var meFill = q('.rv-lane.me .rv-fill'), opFill = q('.rv-lane.op .rv-fill'), meRun = q('.rv-lane.me .rv-runner'), opRun = q('.rv-lane.op .rv-runner');
    var meSc = q('.rv-lane.me .rv-score b'), opSc = q('.rv-lane.op .rv-score b'), qtext = q('.rv-qtext'), round = q('.rv-round'), win = q('.rv-win'), arena = q('.rv-arena');
    var lastRound = -1, won = false;
    function race(pr) {
      var me = sm(.02, .9, pr), op = Math.min(.86, sm(0, .55, pr) * .62 + sm(.55, .95, pr) * .24);
      meFill.style.transform = 'scaleX(' + me.toFixed(4) + ')'; opFill.style.transform = 'scaleX(' + op.toFixed(4) + ')';
      meRun.style.left = (me * 100).toFixed(2) + '%'; opRun.style.left = (op * 100).toFixed(2) + '%';
      meSc.textContent = Math.round(me * 10); opSc.textContent = Math.round(op * 10);
      var rd = Math.min(9, Math.floor(me * 10));
      if (rd !== lastRound) { lastRound = rd; round.textContent = rd + 1; qtext.textContent = QA[rd % QA.length][0]; qtext.parentNode.classList.remove('flipq'); void qtext.offsetWidth; qtext.parentNode.classList.add('flipq'); }
      var w = pr > .93;
      if (w !== won) { won = w; arena.classList.toggle('won', w); if (w && !reduce) { var r = win.getBoundingClientRect(); kit.burst(r.left + r.width / 2, r.top + r.height / 2, 26, st.concat(['#ffd34d', '#ffffff'])); } }
    }

    /* ---- scroll choreography ---- */
    if (reduce || !window.gsap || !window.ScrollTrigger) {
      body.classList.add('rv-static');
      race(1); lightDays(days.length);
      return;
    }
    race(0); lightDays(0);
    ctx.gsap(function () {
      var ST = window.ScrollTrigger;
      qa('.rv-h').forEach(function (h) {
        gsap.from(kit.splitReveal(h), { yPercent: 115, rotate: 4, duration: 1.1, stagger: .07, ease: 'power4.out', scrollTrigger: { trigger: h, start: 'top 88%' } });
      });
      qa('.rv-head .p2-eyebrow').forEach(function (el) { ST.create({ trigger: el, start: 'top 92%', once: true, onEnter: function () { kit.scramble(el); } }); });
      qa('.rv-head .p2-sub').forEach(function (el) { gsap.from(el, { opacity: 0, y: 26, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 90%' } }); });

      // hero: floaters drift, content lifts away
      gsap.to('.rv-hero-in', { y: -80, opacity: 0, ease: 'none', scrollTrigger: { trigger: '.rv-hero', start: 'top top', end: 'bottom top', scrub: true } });
      qa('.rv-fl').forEach(function (f, i) { gsap.to(f, { yPercent: -120 - i * 40, ease: 'none', scrollTrigger: { trigger: '.rv-hero', start: 'top top', end: 'bottom top', scrub: true } }); });

      // tutor stage slides in from both sides
      gsap.from('.rv-fc-wrap', { opacity: 0, x: -60, rotate: -8, duration: 1.2, ease: 'power3.out', scrollTrigger: { trigger: '.rv-tutor-stage', start: 'top 80%' } });
      gsap.from('.rv-chat', { opacity: 0, x: 60, duration: 1.2, ease: 'power3.out', scrollTrigger: { trigger: '.rv-tutor-stage', start: 'top 80%' } });

      // match
      ST.create({ trigger: '.rv-match', start: 'top top', end: 'bottom bottom', scrub: true, onUpdate: function (s) { race(s.progress); } });
      gsap.from('.rv-arena', { opacity: 0, y: 80, scale: .94, ease: 'none', scrollTrigger: { trigger: '.rv-match', start: 'top 85%', end: 'top 15%', scrub: true } });

      // board + locker entrances
      gsap.from('.rv-lb', { opacity: 0, y: 70, rotateX: 18, duration: 1.2, ease: 'power3.out', scrollTrigger: { trigger: '.rv-lb', start: 'top 85%' } });
      gsap.from('.rv-stage', { opacity: 0, scale: .85, duration: 1.2, ease: 'back.out(1.6)', scrollTrigger: { trigger: '.rv-locker-in', start: 'top 80%' } });
      gsap.from('.rv-opt', { opacity: 0, x: 40, stagger: .1, duration: .9, ease: 'power3.out', scrollTrigger: { trigger: '.rv-locker-in', start: 'top 75%' } });

      // streak flames light with scroll
      ST.create({ trigger: '.rv-cal', start: 'top 80%', end: 'bottom 55%', scrub: true, onUpdate: function (s) { lightDays(Math.round(s.progress * days.length)); } });

      // boosts dealt in like a hand of cards
      gsap.from('.rv-boost', { opacity: 0, y: 160, rotate: function (i) { return (i - 1) * 30; }, stagger: .12, duration: 1.1, ease: 'back.out(1.3)', scrollTrigger: { trigger: '.rv-hand', start: 'top 82%' } });

      // shelf rows drift in opposite directions
      gsap.fromTo('.rv-shelf-row.r1', { xPercent: 0 }, { xPercent: -28, ease: 'none', scrollTrigger: { trigger: '.rv-shelf', start: 'top bottom', end: 'bottom top', scrub: true } });
      gsap.fromTo('.rv-shelf-row.r2', { xPercent: -28 }, { xPercent: 0, ease: 'none', scrollTrigger: { trigger: '.rv-shelf', start: 'top bottom', end: 'bottom top', scrub: true } });

      // completely free
      var ftl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: '.rv-free', start: 'top top', end: 'bottom bottom', scrub: .6,
        onToggle: function (s) { q('.rv-free').classList.toggle('live', s.isActive); } } });
      ftl.fromTo('.rv-free-k', { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: .15 }, 0)
        .fromTo('.rv-free-a', { opacity: 0, y: 60 }, { opacity: 1, y: 0, duration: .2 }, .05)
        .fromTo('.rv-free-b', { scale: .3, opacity: 0, rotate: -12 }, { scale: 1, opacity: 1, rotate: -4, duration: .4 }, .2)
        .fromTo('.rv-stickers span', { scale: 0, opacity: 0 }, { scale: 1, opacity: 1, stagger: .07, duration: .14 }, .42)
        .to({}, { duration: .2 });

      // feature badges pop in
      ST.batch(qa('.rv-badge-c'), { start: 'top 90%', once: true, onEnter: function (els) { gsap.fromTo(els, { opacity: 0, y: 40, scale: .92 }, { opacity: 1, y: 0, scale: 1, stagger: .07, duration: .8, ease: 'back.out(1.5)' }); } });

      // CTA badge spins in
      gsap.fromTo('.rv-cta-star', { scale: .4, rotate: -90, opacity: 0 }, { scale: 1, rotate: 0, opacity: 1, ease: 'none', scrollTrigger: { trigger: '.rv-cta', start: 'top 85%', end: 'center 60%', scrub: 1 } });
      gsap.from('.rv-cta-row, .rv-cta .p2-plat', { opacity: 0, y: 30, stagger: .1, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: '.rv-cta-h', start: 'top 92%' } });
    }, body);
  }

  window.BLApps.revisionary = { intro: intro, render: render };
})();
