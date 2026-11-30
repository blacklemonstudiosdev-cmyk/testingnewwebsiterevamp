/* Eminence intro: the logo star in 3D, driven by scroll.
   The star arrives on its own, the wordmark and lines come in as you scroll, then the camera dives
   into the star, a full-colour flash peaks, and the site is revealed in place. The intro is then
   removed for good (Replay intro in the footer reloads it). */
(function () {
  'use strict';
  var root = document.documentElement;
  if (root.classList.contains('no-intro')) return;

  var $ = function (id) { return document.getElementById(id); };
  var intro = $('intro'), track = $('track'), flash = $('flash'), canvas = $('gl');
  var word = $('introWord'), letters = Array.prototype.slice.call(word.children);
  var line1 = $('introLine1'), line2 = $('introLine2'), hint = $('introHint'), skipBtn = $('introSkip');

  function bail() {
    root.classList.add('no-intro', 'revealed');
    [intro, track, flash].forEach(function (n) { if (n && n.parentNode) n.parentNode.removeChild(n); });
    window.scrollTo(0, 0);
    if (window.Site) Site.init();
  }
  if (!window.THREE) return bail();

  var renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  } catch (e) { return bail(); }
  if (!renderer.getContext()) return bail();

  window.scrollTo(0, 0);

  var clamp01 = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };
  var seg = function (p, a, b) { return clamp01((p - a) / (b - a)); };
  var smooth = function (t) { return t * t * (3 - 2 * t); };
  var easeOutCubic = function (t) { return 1 - Math.pow(1 - t, 3); };
  var easeOutBack = function (t) { var c1 = 1.5, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
  var easeInOut = function (t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 1);
  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, .05, 200);
  camera.position.set(0, 0, 7);

  /* ---------- the star ---------- */
  var K = .3225; // inner-corner offset, measured from the app icon
  var shape = new THREE.Shape();
  var P = [[0, 1], [K, K], [1, 0], [K, -K], [0, -1], [-K, -K], [-1, 0], [-K, K]];
  shape.moveTo(P[0][0], P[0][1]);
  for (var i = 1; i < P.length; i++) shape.lineTo(P[i][0], P[i][1]);
  shape.closePath();
  var geo = new THREE.ExtrudeGeometry(shape, { depth: .14, bevelEnabled: true, bevelThickness: .05, bevelSize: .03, bevelSegments: 5, curveSegments: 1 });
  geo.center();

  var starMat = new THREE.ShaderMaterial({
    transparent: true,
    uniforms: { uTime: { value: 0 }, uOpacity: { value: 0 }, uGlow: { value: 0 } },
    vertexShader: [
      'varying vec3 vP; varying vec3 vN; varying vec3 vV;',
      'void main(){',
      '  vP = position;',
      '  vN = normalize(normalMatrix * normal);',
      '  vec4 mv = modelViewMatrix * vec4(position, 1.0);',
      '  vV = -mv.xyz;',
      '  gl_Position = projectionMatrix * mv;',
      '}'
    ].join('\n'),
    fragmentShader: [
      'uniform float uTime; uniform float uOpacity; uniform float uGlow;',
      'varying vec3 vP; varying vec3 vN; varying vec3 vV;',
      'void main(){',
      '  vec3 pink = vec3(1.0, 0.37, 0.75);',
      '  vec3 orange = vec3(1.0, 0.54, 0.30);',
      '  vec3 yellow = vec3(1.0, 0.80, 0.18);',
      '  float t = clamp((vP.x + vP.y) * 0.5 + 0.5, 0.0, 1.0);',
      '  vec3 c = mix(mix(pink, orange, t * 2.0), mix(orange, yellow, t * 2.0 - 1.0), step(0.5, t));',
      '  vec3 n = normalize(vN); vec3 v = normalize(vV);',
      '  float fr = pow(1.0 - abs(dot(n, v)), 2.2);',
      '  float sweep = fract(uTime * 0.11) * 3.4 - 1.7;',
      '  float band = smoothstep(0.16, 0.0, abs((vP.x - vP.y) * 0.5 - sweep));',
      '  float rim = smoothstep(0.55, 1.0, fr);',
      '  c = c * (0.9 + 0.35 * uGlow) + fr * vec3(1.0, 0.62, 0.36) * 0.95 + band * vec3(1.0, 0.95, 0.85) * 0.28 + rim * 0.25;',
      '  gl_FragColor = vec4(c, uOpacity);',
      '}'
    ].join('\n')
  });
  var star = new THREE.Mesh(geo, starMat);
  star.renderOrder = 3;
  var starRig = new THREE.Group();
  starRig.add(star);
  scene.add(starRig);

  /* ---------- glow sprites ---------- */
  function radialTex(stops, w, h) {
    var c = document.createElement('canvas'); c.width = w || 256; c.height = h || 256;
    var g = c.getContext('2d'), cx = c.width / 2, cy = c.height / 2;
    var gr = g.createRadialGradient(cx, cy, 0, cx, cy, Math.min(cx, cy));
    stops.forEach(function (s) { gr.addColorStop(s[0], s[1]); });
    g.fillStyle = gr; g.fillRect(0, 0, c.width, c.height);
    return new THREE.CanvasTexture(c);
  }
  function sprite(tex, sx, sy, z) {
    var m = new THREE.SpriteMaterial({ map: tex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 });
    var s = new THREE.Sprite(m); s.scale.set(sx, sy, 1); s.position.z = z; scene.add(s); return s;
  }
  var glowTex = radialTex([[0, 'rgba(255,190,110,1)'], [.18, 'rgba(255,140,80,.6)'], [.45, 'rgba(255,90,150,.18)'], [1, 'rgba(0,0,0,0)']]);
  var haloTex = radialTex([[0, 'rgba(255,120,190,.5)'], [.4, 'rgba(160,90,255,.12)'], [1, 'rgba(0,0,0,0)']]);
  var glow = sprite(glowTex, 4.6, 4.6, -.25);
  var halo = sprite(haloTex, 11, 11, -1.2);
  var streakH = sprite(glowTex, 9, .16, .2);
  var streakV = sprite(glowTex, .1, 5, .2);

  /* ---------- stardust ---------- */
  var N = innerWidth < 700 ? 900 : 1800;
  var pos = new Float32Array(N * 3), col = new Float32Array(N * 3), size = new Float32Array(N);
  var palette = [[1, .37, .75], [1, .54, .3], [1, .8, .18], [.55, .36, .96], [.18, .83, .75], [1, 1, 1]];
  for (i = 0; i < N; i++) {
    var r = .9 + Math.pow(Math.random(), .7) * 10, a = Math.random() * Math.PI * 2;
    pos[i * 3] = Math.cos(a) * r; pos[i * 3 + 1] = Math.sin(a) * r * .75; pos[i * 3 + 2] = -40 + Math.random() * 46;
    var pc = palette[Math.random() < .35 ? 5 : Math.floor(Math.random() * 5)];
    col[i * 3] = pc[0]; col[i * 3 + 1] = pc[1]; col[i * 3 + 2] = pc[2];
    size[i] = .4 + Math.random() * 1.3;
  }
  var pgeo = new THREE.BufferGeometry();
  pgeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  pgeo.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
  pgeo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
  var pmat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTravel: { value: 0 }, uPR: { value: renderer.getPixelRatio() }, uOpacity: { value: 0 }, uWarp: { value: 0 }, uTime: { value: 0 } },
    vertexShader: [
      'attribute vec3 aColor; attribute float aSize;',
      'uniform float uTravel; uniform float uPR; uniform float uWarp; uniform float uTime;',
      'varying vec3 vC; varying float vA;',
      'void main(){',
      '  vec3 p = position;',
      '  p.z = mod(p.z + 40.0 + uTravel, 46.0) - 40.0;',
      '  vec4 mv = modelViewMatrix * vec4(p, 1.0);',
      '  gl_Position = projectionMatrix * mv;',
      '  float d = -mv.z;',
      '  float tw = 0.65 + 0.35 * sin(uTime * 2.0 + position.x * 7.0 + position.y * 3.0);',
      '  gl_PointSize = min(aSize * uPR * (14.0 + uWarp * 26.0) / max(d, 0.2), 64.0);',
      '  vA = smoothstep(-40.0, -26.0, p.z) * smoothstep(0.05, 1.2, d) * tw;',
      '  vC = aColor;',
      '}'
    ].join('\n'),
    fragmentShader: [
      'uniform float uOpacity; varying vec3 vC; varying float vA;',
      'void main(){',
      '  float r = length(gl_PointCoord - 0.5);',
      '  float a = smoothstep(0.5, 0.0, r);',
      '  gl_FragColor = vec4(vC, a * a * vA * uOpacity);',
      '}'
    ].join('\n')
  });
  var dust = new THREE.Points(pgeo, pmat);
  scene.add(dust);

  /* ---------- size ---------- */
  function resize() {
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight;
    // keep the star a sensible size on tall phones
    camera.fov = camera.aspect < .8 ? 52 : 40;
    camera.updateProjectionMatrix();
  }
  resize();
  addEventListener('resize', resize);

  /* ---------- scroll ---------- */
  var target = 0, ps = 0, revealed = false, running = true, t0 = performance.now(), last = t0, travel = 0;
  var REVEAL_AT = .93;
  function maxScroll() { return Math.max(1, track.offsetHeight - innerHeight); }
  function readScroll() { if (!revealed) target = clamp01(scrollY / maxScroll()); }
  addEventListener('scroll', readScroll, { passive: true });

  function reveal() {
    if (revealed) return;
    revealed = true;
    root.classList.add('revealed');
    if (track.parentNode) track.parentNode.removeChild(track);
    window.scrollTo(0, 0);
    // hold the page still while the flash fades, so trackpad momentum doesn't carry into the site
    root.style.overflow = 'hidden';
    setTimeout(function () { root.style.overflow = ''; }, 1100);
    flash.style.transition = 'none'; flash.style.opacity = 1; void flash.offsetWidth;
    flash.style.transition = 'opacity 1.5s cubic-bezier(.3,.6,.2,1) .15s'; flash.style.opacity = 0;
    intro.style.opacity = 0;
    if (window.Site) Site.init();
    setTimeout(function () {
      running = false;
      removeEventListener('scroll', readScroll); removeEventListener('resize', resize);
      geo.dispose(); pgeo.dispose(); starMat.dispose(); pmat.dispose(); glowTex.dispose(); haloTex.dispose();
      renderer.dispose();
      [intro, flash].forEach(function (n) { if (n && n.parentNode) n.parentNode.removeChild(n); });
    }, 1900);
  }
  skipBtn.addEventListener('click', function () { reveal(); });

  /* ---------- frame ---------- */
  function frame(now) {
    if (!running || revealed) return;
    requestAnimationFrame(frame);
    var dt = Math.min(.05, (now - last) / 1000); last = now;
    var time = (now - t0) / 1000;
    ps += (target - ps) * Math.min(1, dt * 4.2);
    if (Math.abs(target - ps) < .0004) ps = target;
    var p = ps;

    // arrival on load, independent of scroll
    var load = clamp01((time - .15) / 1.9);
    var arrive = easeOutBack(load);

    // scroll phases
    var wordIn = seg(p, .03, .26), textOut = smooth(seg(p, .5, .6));
    var dive = easeInOut(seg(p, .56, .925));
    var flashK = smooth(seg(p, .8, REVEAL_AT));

    // star
    var lift = smooth(seg(p, .02, .2)) * (1 - dive) * (camera.aspect < .8 ? .5 : .42);
    starRig.position.y = lift;
    var s = arrive * (1 - .12 * smooth(seg(p, .02, .2)) * (1 - dive));
    starRig.scale.setScalar(Math.max(.0001, s));
    var idle = Math.sin(time * .55) * .32 * (1 - dive);
    star.rotation.y = idle + smooth(seg(p, .1, .5)) * Math.PI * 2; // a full turn lands face-on before the dive
    star.rotation.x = Math.sin(time * .4) * .12 * (1 - dive);
    star.rotation.z = (1 - easeOutCubic(load)) * -Math.PI * .75 + dive * Math.PI * .5;
    starMat.uniforms.uTime.value = time;
    starMat.uniforms.uOpacity.value = clamp01(load * 2.2);
    starMat.uniforms.uGlow.value = .2 + .3 * Math.sin(time * 1.6) * .5 + dive * .8;

    // camera dives into the star
    camera.position.z = 7 - dive * 6.25;
    camera.position.y = lift * dive;

    // glows
    var pulse = .85 + .15 * Math.sin(time * 1.6);
    glow.position.y = streakH.position.y = streakV.position.y = lift;
    glow.material.opacity = load * pulse * (.85 + dive * .4);
    glow.scale.setScalar(4.6 * (arrive * .9 + .1) * (1 + dive * .6));
    halo.material.opacity = load * .9 * (1 - dive * .5);
    var sk = load * (.55 + .45 * Math.sin(time * 2.3 + 1)) * (1 - textOut * .4);
    streakH.material.opacity = sk * .85; streakV.material.opacity = sk * .55;
    streakH.scale.x = 9 * (.6 + .4 * arrive) * (1 + dive * 2);

    // dust streams toward the camera, faster during the dive
    travel += dt * (.5 + dive * 26 + target * 1.2);
    pmat.uniforms.uTravel.value = travel;
    pmat.uniforms.uTime.value = time;
    pmat.uniforms.uWarp.value = dive;
    pmat.uniforms.uOpacity.value = clamp01(time / 2.4);
    dust.rotation.z = time * .03 + dive * 1.2;

    // overlays
    for (var i = 0; i < letters.length; i++) {
      var k = smooth(seg(wordIn, i * .07, .45 + i * .07));
      var L = letters[i].style;
      L.opacity = k * (1 - textOut);
      L.transform = 'translateY(' + ((1 - k) * 40 - textOut * 30) + 'px) scale(' + (.85 + .15 * k) + ')';
      L.filter = 'blur(' + ((1 - k) * 12 + textOut * 8) + 'px)';
    }
    word.style.letterSpacing = (.32 + textOut * .2) + 'em';
    var l1 = smooth(seg(p, .27, .36)), l2 = smooth(seg(p, .37, .46));
    line1.style.opacity = l1 * (1 - textOut);
    line1.style.transform = 'translateY(' + ((1 - l1) * 24 - textOut * 24) + 'px)';
    line2.style.opacity = l2 * (1 - textOut);
    line2.style.transform = 'translateY(' + ((1 - l2) * 30 - textOut * 24) + 'px) scale(' + (.96 + .04 * l2) + ')';
    hint.classList.toggle('gone', target > .02);

    flash.style.opacity = flashK;

    renderer.render(scene, camera);
    if (!revealed && ps >= REVEAL_AT) reveal();
  }
  requestAnimationFrame(frame);
  readScroll();
})();
