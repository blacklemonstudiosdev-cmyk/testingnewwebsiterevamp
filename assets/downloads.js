/* ======================================================================
   BlackLemon downloads: always the latest release, the right file for the
   visitor's computer, and a dropdown with every installer.

   Each app's text.json lists one GitHub link per platform (mac.silicon,
   mac.intel, windows, android). Those links only tell us WHICH repo holds each
   platform. On load we ask GitHub for that repo's latest release and use its
   installer files, so a new release needs no edit here. If GitHub can't be
   reached (offline, rate limit), the configured links are used as they are.

   BLDownloads.enhance(root)   wires every .dlpill[data-dl] inside root
   BLDownloads.detect()        -> Promise<{ os, arch }>
   BLDownloads.resolve(sources)-> Promise<options[]>
   ====================================================================== */
(function () {
  'use strict';
  var CACHE_KEY = 'bl_dl_v1:', CACHE_MS = 30 * 60 * 1000;

  /* ---------- which computer is this? ---------- */
  function webglArch() {
    try {
      var g = document.createElement('canvas').getContext('webgl'), e = g && g.getExtension('WEBGL_debug_renderer_info');
      var r = e ? String(g.getParameter(e.UNMASKED_RENDERER_WEBGL)) : '';
      if (/Apple M\d|Apple GPU/i.test(r)) return 'arm';
      if (/Intel|AMD|Radeon|NVIDIA/i.test(r)) return 'x86';
    } catch (err) {}
    return 'arm';   // most Macs sold since late 2020 are Apple Silicon
  }
  var detected = null;
  function detect() {
    if (detected) return detected;
    var ua = navigator.userAgent || '', plat = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || '';
    var os = /iPhone|iPad|iPod/.test(ua) ? 'ios' : /Android/.test(ua) ? 'android'
      : (/Mac/i.test(plat) || /Macintosh/.test(ua)) ? 'mac' : (/Win/i.test(plat) || /Windows/.test(ua)) ? 'windows'
      : /Linux|CrOS/i.test(plat + ua) ? 'linux' : 'other';
    if (os === 'mac' && navigator.maxTouchPoints > 1) os = 'ios';   // iPadOS reports itself as a Mac
    var res = { os: os, arch: os === 'windows' ? 'x86' : null };
    detected = new Promise(function (done) {
      if (os !== 'mac' && os !== 'windows') return done(res);
      var uad = navigator.userAgentData;
      if (uad && uad.getHighEntropyValues) {
        uad.getHighEntropyValues(['architecture']).then(function (h) {
          if (h.architecture) res.arch = /arm/i.test(h.architecture) ? 'arm' : 'x86';
          else if (os === 'mac') res.arch = webglArch();
          done(res);
        }).catch(function () { if (os === 'mac') res.arch = webglArch(); done(res); });
      } else { if (os === 'mac') res.arch = webglArch(); done(res); }
    });
    return detected;
  }

  /* ---------- latest release of a repo (cached for 30 min per visitor) ---------- */
  function repoOf(url) { var m = /github\.com\/([^\/]+)\/([^\/]+)\/releases/i.exec(url || ''); return m ? m[1] + '/' + m[2] : null; }
  var inflight = {};
  function latest(repo) {
    if (inflight[repo]) return inflight[repo];
    try { var c = JSON.parse(sessionStorage.getItem(CACHE_KEY + repo) || 'null'); if (c && Date.now() - c.t < CACHE_MS) return (inflight[repo] = Promise.resolve(c.r)); } catch (e) {}
    inflight[repo] = fetch('https://api.github.com/repos/' + repo + '/releases/latest', { headers: { Accept: 'application/vnd.github+json' } })
      .then(function (r) { if (!r.ok) throw new Error('GitHub ' + r.status); return r.json(); })
      .then(function (j) {
        var rel = { tag: j.tag_name || '', assets: (j.assets || []).map(function (a) { return { name: a.name, url: a.browser_download_url, size: a.size }; }) };
        try { sessionStorage.setItem(CACHE_KEY + repo, JSON.stringify({ t: Date.now(), r: rel })); } catch (e) {}
        return rel;
      });
    inflight[repo].catch(function () { delete inflight[repo]; });
    return inflight[repo];
  }

  /* ---------- turn release files into download options ---------- */
  var EXT = /\.(dmg|pkg|zip|exe|msi|appimage|deb|rpm|apk)$/i;
  var RANK = { dmg: 0, exe: 0, apk: 0, pkg: 1, msi: 1, appimage: 1, deb: 2, rpm: 2, zip: 3 };
  function rank(o) { var r = o.ext in RANK ? RANK[o.ext] : 5; return r + (o.variant === 'Portable' ? .5 : 0); }
  function variant(name) { var n = String(name).toLowerCase(); return /portable/.test(n) ? 'Portable' : /setup|install/.test(n) && /\.exe$/.test(n) ? 'Installer' : ''; }
  function classify(name, hint) {
    var n = String(name).toLowerCase(), ext = (EXT.exec(n) || [])[1];
    if (!ext) return null;   // skips .blockmap, .yml, checksums, update manifests
    var os = /\.apk$/.test(n) ? 'android' : /\.(dmg|pkg)$/.test(n) || /mac|darwin|osx/.test(n) ? 'mac'
      : /\.(exe|msi)$/.test(n) || /win/.test(n) ? 'windows'
      : /\.(appimage|deb|rpm)$/.test(n) || /linux/.test(n) ? 'linux' : hint.os;
    var arch = /arm64|aarch64|apple-?silicon|universal/.test(n) ? 'arm' : /x64|x86_64|amd64|intel/.test(n) ? 'x86' : hint.arch;
    return { os: os, arch: arch, ext: ext };
  }
  function label(o) {
    if (o.os === 'mac') return o.arch === 'x86' ? 'Mac Intel (DMG)' : 'Mac Silicon (DMG)';
    if (o.os === 'windows') return 'Windows (EXE)';
    if (o.os === 'android') return 'Android (APK)';
    return 'Download';
  }
  function fromConfigured(sources) {
    return sources.filter(function (s) { return s.url; }).map(function (s) {
      var file = (/\/releases\/download\/[^\/]+\/([^\/?#]+)$/.exec(s.url) || [])[1] || '';
      var c = file ? classify(file, s) : null;
      return { os: s.os, arch: s.arch, ext: c ? c.ext : '', file: file ? decodeURIComponent(file) : 'Latest release', url: s.url, version: '', size: 0, primary: true };
    });
  }
  /* sources: [{ url, os, arch }] (one per platform link in text.json) */
  function resolve(sources) {
    var repos = {};
    sources.forEach(function (s) { var r = repoOf(s.url); if (r) (repos[r] = repos[r] || []).push(s); });
    var names = Object.keys(repos);
    if (!names.length) return Promise.resolve(fromConfigured(sources));
    return Promise.all(names.map(function (r) { return latest(r).then(function (rel) { return { repo: r, rel: rel }; }, function () { return { repo: r, rel: null }; }); }))
      .then(function (list) {
        var out = [], seen = {}, failed = [];
        list.forEach(function (x) {
          if (!x.rel) { failed = failed.concat(repos[x.repo]); return; }
          var hint = repos[x.repo][0];
          x.rel.assets.forEach(function (a) {
            var c = classify(a.name, hint); if (!c || seen[a.url]) return; seen[a.url] = 1;
            out.push({ os: c.os, arch: c.os === 'mac' ? c.arch : (c.os === 'windows' ? 'x86' : c.arch), ext: c.ext, variant: variant(a.name), file: a.name, url: a.url, version: x.rel.tag, size: a.size || 0 });
          });
          if (!x.rel.assets.some(function (a) { return classify(a.name, hint); })) failed = failed.concat(repos[x.repo]);
        });
        /* the menu offers one download per platform: Mac Silicon (.dmg), Mac Intel (.dmg), Windows (.exe), Android (.apk).
           Zips, pkg/msi/linux packages and extra variants are dropped; the best file per slot is kept. */
        var slot = {};
        out = out.filter(function (o) {
          if (!((o.os === 'mac' && o.ext === 'dmg') || (o.os === 'windows' && o.ext === 'exe') || (o.os === 'android' && o.ext === 'apk'))) return false;
          var k = o.os + (o.os === 'mac' ? o.arch : ''), cur = slot[k];
          if (cur && rank(cur) <= rank(o)) return false;
          slot[k] = o; return true;
        }).filter(function (o) { return slot[o.os + (o.os === 'mac' ? o.arch : '')] === o; });
        var have = {}; out.forEach(function (o) { have[o.os + (o.os === 'mac' ? o.arch : '')] = 1; });
        out = out.concat(fromConfigured(failed).filter(function (o) { return !have[o.os + (o.os === 'mac' ? o.arch : '')] && (o.os === 'mac' || o.os === 'windows' || o.os === 'android'); }));
        var ORD = { mac: 0, windows: 1, android: 2, linux: 3 };
        out.sort(function (a, b) { return (ORD[a.os] - ORD[b.os]) || ((a.arch === 'x86') - (b.arch === 'x86')) || (rank(a) - rank(b)); });
        return out;
      });
  }
  function pick(opts, d) {
    var m = opts.filter(function (o) { return o.os === d.os && (d.os !== 'mac' || !d.arch || o.arch === d.arch); });
    if (!m.length && d.os === 'mac') m = opts.filter(function (o) { return o.os === 'mac'; });
    m.sort(function (a, b) { return rank(a) - rank(b); });
    return m[0] || null;
  }

  /* ---------- the split button ---------- */
  var ICON = {
    mac: '<svg viewBox="0 0 24 24"><rect x="3" y="4.5" width="18" height="12" rx="1.6"/><path d="M2 20h20M9.5 16.5l-.5 3.5M14.5 16.5l.5 3.5"/></svg>',
    windows: '<svg viewBox="0 0 24 24"><path d="M3.5 6.2 11 5.1v6.3H3.5zM12.5 4.9 20.5 3.8v7.6h-8zM3.5 12.6H11v6.3L3.5 17.8zM12.5 12.6h8v7.6l-8-1.1z"/></svg>',
    android: '<svg viewBox="0 0 24 24"><path d="M5 17.5a7 7 0 0 1 14 0zM8.3 11.6 6.5 8.5M15.7 11.6l1.8-3.1M9.2 14.6h.01M14.8 14.6h.01"/></svg>',
    linux: '<svg viewBox="0 0 24 24"><path d="M12 3c-2.5 0-3.5 2.5-3.5 5 0 2-1.5 3-2.5 5.5S5 19 8 20h8c3-1 3-4 2-6.5S15.5 10 15.5 8c0-2.5-1-5-3.5-5z"/></svg>'
  };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function mb(b) { return b ? (b >= 1e9 ? (b / 1e9).toFixed(1) + ' GB' : Math.max(1, Math.round(b / 1e6)) + ' MB') : ''; }
  function osName(d) { return d.os === 'mac' ? (d.arch === 'x86' ? 'Mac (Intel)' : 'Mac') : d.os === 'windows' ? 'Windows' : d.os === 'android' ? 'Android' : d.os === 'linux' ? 'Linux' : ''; }

  function menuHTML(opts, rec, ver) {
    var h = '<div class="dlhd"><span>' + (ver ? 'Latest · ' + esc(ver) : 'All downloads') + '</span></div>';
    h += opts.map(function (o) {
      var meta = [mb(o.size), o.version].filter(Boolean).join(' · ');
      return '<a class="dli' + (o === rec ? ' rec' : '') + '" role="menuitem" href="' + esc(o.url) + '" rel="noopener">' + (ICON[o.os] || ICON.mac)
        + '<span class="dlt"><b>' + esc(label(o)) + '</b><em>' + esc(meta || o.file) + '</em></span>' + (o === rec ? '<i class="dlrec">For you</i>' : '') + '</a>';
    }).join('');
    return h;
  }
  /* ---------- the menu lives on <body> while open ----------
     Inside the page the menu was clipped by overflow:hidden panels and trapped under sibling
     stacking contexts (transforms, backdrop-filter, z-index). While open it is moved to <body>,
     fixed-positioned beside its button, at the highest z-index, so nothing can cover or cut it. */
  var CTX_VARS = ['--accent', '--grad', '--on-grad', '--glow'];
  function lum(c) { var m = /rgba?\(([\d.]+)[ ,]+([\d.]+)[ ,]+([\d.]+)/.exec(c || ''); return m ? (0.2126 * m[1] + 0.7152 * m[2] + 0.0722 * m[3]) / 255 : 0; }
  function placeMenu(pill, menu) {
    var r = pill.getBoundingClientRect(), vw = document.documentElement.clientWidth, vh = innerHeight, m = 8;
    var w = Math.min(menu.offsetWidth || 300, vw - 2 * m), h = menu.offsetHeight || 220;
    var left = Math.max(m, Math.min(r.left, vw - w - m));
    var below = vh - r.bottom - m, above = r.top - m, up = below < h + 10 && above > below;
    var top = up ? Math.max(m, r.top - h - 10) : Math.min(r.bottom + 10, Math.max(m, vh - h - m));
    menu.style.left = left + 'px'; menu.style.top = top + 'px'; menu.style.maxWidth = (vw - 2 * m) + 'px';
    menu.classList.toggle('dlflyup', up);
  }
  function wire(pill) {
    if (pill.__dl) return; pill.__dl = 1;
    var lab = pill.querySelector('.lab'), go = pill.querySelector('.go'), menu = pill.querySelector('.dlmenu'), name = pill.getAttribute('data-name') || '';
    var sources = []; try { sources = JSON.parse(pill.getAttribute('data-src') || '[]'); } catch (e) {}
    var fly = false, onMove = function () { if (fly) placeMenu(pill, menu); };
    function openFly() {
      if (fly) return; fly = true;
      var cs = getComputedStyle(pill);
      CTX_VARS.forEach(function (v) { var val = cs.getPropertyValue(v); if (val) menu.style.setProperty(v, val); });
      var dark = lum(getComputedStyle(pill.parentNode).color) > 0.5;
      menu.classList.add('dlmenu-fly', dark ? 'dlfly-dark' : 'dlfly-light');
      document.body.appendChild(menu); placeMenu(pill, menu);
      requestAnimationFrame(function () { placeMenu(pill, menu); menu.classList.add('show'); });
      addEventListener('scroll', onMove, true); addEventListener('resize', onMove);
    }
    function closeFly() {
      if (!fly) return; fly = false;
      removeEventListener('scroll', onMove, true); removeEventListener('resize', onMove);
      menu.classList.remove('show', 'dlmenu-fly', 'dlfly-dark', 'dlfly-light', 'dlflyup');
      menu.style.left = menu.style.top = menu.style.maxWidth = '';
      pill.appendChild(menu);
    }
    /* the pill's .open class is the single source of truth (app.js also clears it on outside clicks) */
    new MutationObserver(function () { if (pill.classList.contains('open')) openFly(); else closeFly(); }).observe(pill, { attributes: true, attributeFilter: ['class'] });
    function toggle(open) {
      var on = open == null ? !pill.classList.contains('open') : open;
      document.querySelectorAll('.dlpill.open').forEach(function (d) { if (d !== pill) d.classList.remove('open'); });
      pill.classList.toggle('open', on); if (go) go.setAttribute('aria-expanded', on ? 'true' : 'false');
    }
    if (go) go.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); toggle(); });
    pill.addEventListener('click', function (e) { if (!e.target.closest('.dli, .lab, .go')) { e.stopPropagation(); toggle(); } });
    lab.addEventListener('click', function (e) { if (!lab.getAttribute('href')) { e.preventDefault(); e.stopPropagation(); toggle(true); } });
    menu.addEventListener('click', function (e) { if (e.target.closest('.dli')) toggle(false); e.stopPropagation(); });
    pill.addEventListener('keydown', function (e) { if (e.key === 'Escape') { toggle(false); if (go) go.focus(); } });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && fly) toggle(false); });
    Promise.all([detect(), resolve(sources)]).then(function (r) {
      var d = r[0], opts = r[1]; if (!opts.length) return;
      var rec = pick(opts, d), ver = (opts.filter(function (o) { return o.version; })[0] || {}).version || '';
      menu.innerHTML = menuHTML(opts, rec, ver);
      if (rec) {
        lab.setAttribute('href', rec.url);
        lab.textContent = 'Download for ' + osName({ os: rec.os, arch: rec.arch });
        lab.title = rec.file + (ver ? ' (' + ver + ')' : '');
      } else {
        lab.removeAttribute('href');   // phone / unsupported: the label opens the list instead
        lab.textContent = 'Download ' + name;
      }
      pill.classList.add('dlready');
      pill.setAttribute('data-os', d.os + (d.arch ? '-' + d.arch : ''));
    }).catch(function () {});
  }
  function enhance(root) { (root || document).querySelectorAll('.dlpill[data-dl]').forEach(wire); }

  window.BLDownloads = { detect: detect, resolve: resolve, enhance: enhance, pick: pick, label: label };
})();
