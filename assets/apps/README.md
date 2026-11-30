# Per-app product pages

Each product tile on the homepage opens `#/product/<slug>`. `assets/product.js` renders it:

1. `eminence` redirects to its own full page, `eminence/index.html`.
2. If `window.BLApps[slug]` exists, the app's own module builds the page (this folder).
3. Otherwise a coming-soon product shows a plain "Coming soon" page, and an available product falls back to the shared template.

One app = two files, loaded by `index.html` already: `assets/apps/<slug>.js` and `assets/apps/<slug>.css`.

## Module shape

```js
(function () {
  'use strict';
  window.BLApps = window.BLApps || {};
  window.BLApps['nexus'] = {
    // optional: opening animation. Return a controller { stop() } or null to skip.
    intro: function (host, onReveal, kit, p, api) {
      return kit.scrollIntro(host, { vh: 700, flash: '#fff', build: function (stage, kit) {
        // build DOM / canvas / Three.js inside `stage` (fixed, full screen, black)
        return { update: function (prog, timeMs) { /* prog: 0 -> 1 as the visitor scrolls */ },
                 resize: function () {}, destroy: function () {} };
      } }, onReveal);
    },
    // required: build the page into `body` (inside .prod.p2.app-<slug>, theme vars already set)
    render: function (body, p, api, kit, ctx) {
      body.innerHTML = '...';
      ctx.gsap(function () { /* gsap / ScrollTrigger here; reverted automatically on leave */ }, body);
    },
    // optional: runs when the intro reveals the page (or straight away when there is no intro)
    onReveal: function (body, p, api, kit, ctx) {}
  };
})();
```

The intro overlay is appended to `<body>`, outside `.app-<slug>`. Pass `className: 'intro-<slug>'` in the `scrollIntro` options and scope intro CSS under `.intro-<slug>`.

The intro runs before `render`, so its scroll track is already in place when you create ScrollTriggers. The page gets `.in` on the root when it is revealed: use `.p2.in .x` for entrance transitions.

## What you get

`p` is the product record from `data/data.js`: name, slug, type (`app` | `website`), status, `available` (`'yes'` | `'no'`), tagline, header (artwork path or ''), mac/windows/url links, counter, disclaimer, font.

`api` (from app.js):
- `api.dlPill(p)`: download/open button. It automatically reads **"Coming soon"** when `p.available !== 'yes'`. Always use it for the main CTA; never hard-code a download link.
- `api.dlControls(p)`: pill plus download counter and disclaimer.
- `api.iconSlot(p, cls)`: the product's live 3D icon. Classes `px-badge` (hero size) and `pcta-badge` (CTA size) are styled already. `api.registerIcons` is called for you after render.
- `api.nstyle(p)`: inline style for the product's title font (`style="' + api.nstyle(p) + '"`).
- `api.stopsFor(p)`: the 3 gradient colours.

`ctx` (cleaned up automatically when the visitor leaves the page):
- `ctx.on(target, event, fn, opts)`: listeners on window/document.
- `ctx.gsap(fn, scope)`: GSAP context.
- `ctx.raf(fn)`: animation loop.
- `ctx.cleanup(fn)`: anything else.
- `ctx.inView(el, fn, threshold)`: once when el is visible.
- `ctx.demo(name, el)`: mount one of the existing demo widgets in `kit.DEMO` (dial, levels, wave, dash, tog, chat, browser, cipher, edit, view, mon, flash, orb).

`kit` (`window.BLKit`):
- `esc`, `glyph(i)` (small line icons), `plainName(p)`, `clamp01`, `reduce` (prefers-reduced-motion), `fine` (mouse pointer).
- `animWords(str)` (words for staggered entrances), `stmtHTML('text with *emphasis*')`.
- `splitReveal(el)`: wraps the words of a heading for a masked rise; returns the inner spans for `gsap.from(..., { yPercent: 115 })`.
- `scramble(el)`: letter-scramble entrance.
- `odometer(el)`: rolling digits for `<div class="odo" data-to="42" data-suffix="%">`. Call it inside `ctx.gsap`.
- `initStars(root, colours)`: star field. Needs `canvas.p2-stars` inside `section.p2-hero`.
- `initCards(root)`: glare and tilt on `.p2-card`, `.p2-stat`, `.p2-pill`.
- `burst(x, y, n, colours)`: sparkles.
- `scrollIntro(host, opts, onReveal)`: the opening-animation scaffold (scroll track, Skip button, flash, clean-up).

Shared CSS already available (assets/product2.css): theme vars `--c1 --c2 --c3 --grad --glow --ink --muted --line --panel`; `.gradx` (gradient text), `.shine`, `.aurora` (with `<i class="a1">`…`a4`), `.p2-eyebrow`, `.p2-sub`, `.p2-head`, `.p2-rise`, `.odo`, `.p2-card`, `.p2-pill`, `.p2-stat`. The nav turns dark automatically, and the site footer (with the required "Website made by @SkillzNoLogic" credit) follows the page. Never touch the footer credit.

## Rules

- Same look as Eminence: a dark stage, full colour in the product's own gradient, big confident type, scroll-driven motion. The layout must be unique to the app; don't copy Eminence's or another app's section order.
- Scope every CSS rule under `.app-<slug>`. Don't edit shared files.
- Coming-soon apps: build the full page, but the CTA is `api.dlPill(p)`, which shows "Coming soon". No download links.
- Work on phones (390px wide, no sideways scroll) and with `prefers-reduced-motion` (no intro, no heavy motion).
- Only describe features the owner listed. No invented numbers, prices or claims.
