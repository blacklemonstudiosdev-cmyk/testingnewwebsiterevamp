/* ======================================================================
   BlackLemon Studios — site logic (Eminence revamp)
   Every function from the previous site is preserved; presentation is new.
   Exposes window.BLSite for intro.js to trigger the reveal.
   ====================================================================== */
(function(){
  'use strict';
  var D = window.BLACKLEMON_DATA || {products:[],intro:{},contact:{},blogs:[],reviews:[],greeting:{}};
  var byslug = {}; D.products.forEach(function(p){ byslug[p.slug] = p; });
  var feat = byslug[D.intro.featured] || D.products[0] || {};
  var esc = function(s){ return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];}); };

  /* ---------- per-product title fonts (PRESERVED) ---------- */
  var FM = {Boska:"'Boska',serif",Silkscreen:"'Silkscreen',monospace",Satoshi:"'Satoshi','Space Grotesk',sans-serif",Panchang:"'Panchang','Space Grotesk',sans-serif",Chillax:"'Chillax','Space Grotesk',sans-serif",RX100:"'RX100','RX 100','Rx100','Space Grotesk',monospace","JetBrains Mono":"'JetBrains Mono',monospace"};
  function cssFontName(s){ return String(s==null?'':s).replace(/\.(ttf|otf|woff2|woff)$/i,'').replace(/[^\w \-]/g,'').trim(); }
  function fam(p){ if(p.fontFile){var f=cssFontName(p.font);if(f)return "'"+f+"','Space Grotesk',sans-serif";}
    return FM[p.font]||(p.font?"'"+cssFontName(p.font)+"','Space Grotesk',sans-serif":"'Space Grotesk',sans-serif"); }
  function nstyle(p){ return 'font-family:'+fam(p)+(p.fontWeight?(';font-weight:'+p.fontWeight):''); }
  (function injectProductFonts(){
    var seen={},css='';
    (D.products||[]).forEach(function(p){
      if(!p.fontFile)return; var f=cssFontName(p.font); if(!f||seen[f])return; seen[f]=1;
      var ext=(String(p.fontFile).split('.').pop()||'').toLowerCase();
      var fmt=ext==='ttf'?'truetype':ext==='otf'?'opentype':ext==='woff2'?'woff2':ext==='woff'?'woff':'';
      var wv=(p.fontFaceWeight!=null&&p.fontFaceWeight!=='')?String(p.fontFaceWeight):((p.fontWeight!=null&&p.fontWeight!=='')?String(p.fontWeight).replace(/[^\w]/g,''):'normal');
      css+="@font-face{font-family:'"+f+"';src:url('"+p.fontFile+"')"+(fmt?" format('"+fmt+"')":'')+";font-weight:"+wv+";font-style:normal;font-display:swap;}\n";
    });
    if(css){var s=document.createElement('style');s.textContent=css;document.head.appendChild(s);}
  })();

  /* ---------- per-product symbol + gradient theme system ----------
     Unique 3-stop gradient + custom SVG symbol per product.
     Unknown/future products fall back to a gradient derived from their accent. */
  // {s:true stroke icon / false filled icon, b: inner markup (color inherited from <g>)}
  var SYM = {
    'almandinepc':  {s:true, b:'<path d="M50 16 L79 33 V67 L50 84 L21 67 V33 Z"/><path d="M21 33 L50 50 L79 33"/><path d="M50 50 V84"/>'},
    'bl-encrypt':   {s:true, b:'<path d="M36 46 V38 a14 14 0 0 1 28 0 V46"/><rect x="28" y="46" width="44" height="34" rx="6"/><circle cx="50" cy="60" r="5"/><path d="M50 64 V72"/>'},
    'image-tailor': {s:true, b:'<path d="M24 76 L70 30"/><ellipse cx="72" cy="28" rx="3" ry="7" transform="rotate(45 72 28)"/>'},
    'nexus':        {s:true, b:'<circle cx="50" cy="50" r="27"/><circle cx="50" cy="50" r="6"/>'},
    'waveform':     {s:true, b:'<path d="M24 60 V40"/><path d="M37 68 V32"/><path d="M50 78 V22"/><path d="M63 68 V32"/><path d="M76 60 V40"/>'},
    'revisionary':  {s:true, b:'<path d="M50 34 C54 26 62 22 71 24 C67 31 60 35 53 38 C64 36 74 41 79 49 C70 51 59 50 51 46 L50 74 L49 46 C41 50 30 51 21 49 C26 41 36 36 47 38 C40 35 33 31 29 24 C38 22 46 26 50 34 Z"/>'},
    'photography':  {s:true, b:'<rect x="20" y="34" width="60" height="44" rx="8"/><circle cx="50" cy="56" r="14"/><path d="M38 34 L43 25 H57 L62 34"/><circle cx="69" cy="45" r="2.4"/>'},
    'lemon-studio': {s:true, b:'<path d="M30 62 C22 48 38 32 56 36 C72 39 80 56 70 68 C60 80 38 76 30 62 Z"/><path d="M68 66 l9 9"/><path d="M34 28 l2.6 6.4 6.4 2.6 -6.4 2.6 -2.6 6.4 -2.6 -6.4 -6.4 -2.6 6.4 -2.6 Z"/>'},
    'thelastkeeping':{s:true,b:'<rect x="42" y="23" width="16" height="16" rx="3"/><rect x="23" y="43" width="16" height="16" rx="3"/><rect x="42" y="43" width="16" height="16" rx="3"/><rect x="61" y="43" width="16" height="16" rx="3"/>'},
    'eminence':     {s:false,b:'<path d="M50 8 C53 34 66 47 92 50 C66 53 53 66 50 92 C47 66 34 53 8 50 C34 47 47 34 50 8 Z"/>'},
    'mosaic':       {s:true, b:'<rect x="22" y="22" width="24" height="24" rx="4"/><rect x="54" y="22" width="24" height="24" rx="4"/><rect x="22" y="54" width="24" height="24" rx="4"/><rect x="54" y="54" width="24" height="24" rx="4"/>'},
    'soundly':      {s:true, b:'<path d="M24 42 V58 H42 L68 72 V28 L42 42 Z"/><path d="M75 40 q8 10 0 20"/>'},
    'outpost':      {s:true, b:'<circle cx="34" cy="58" r="15"/><circle cx="66" cy="58" r="15"/><path d="M34 43 L44 28 H56 L66 43"/><path d="M47 54 H53"/>'},
    'thebigqolapp': {s:true, b:'<path d="M46 46 L26 26 M26 38 V26 H38 M54 46 L74 26 M62 26 H74 V38 M46 54 L26 74 M26 62 V74 H38 M54 54 L74 74 M62 74 H74 V62"/>'}
  };
  function hexToRgb(h){h=String(h||'').replace('#','');if(h.length===3)h=h[0]+h[0]+h[1]+h[1]+h[2]+h[2];var n=parseInt(h||'888888',16);return {r:(n>>16)&255,g:(n>>8)&255,b:n&255};}
  function rgbToHsl(c){var r=c.r/255,g=c.g/255,b=c.b/255,mx=Math.max(r,g,b),mn=Math.min(r,g,b),h=0,s=0,l=(mx+mn)/2;
    if(mx!==mn){var d=mx-mn;s=l>.5?d/(2-mx-mn):d/(mx+mn);
      h=mx===r?(g-b)/d+(g<b?6:0):mx===g?(b-r)/d+2:(r-g)/d+4;h*=60;}
    return {h:h,s:s*100,l:l*100};}
  function hsl(h,s,l){return 'hsl('+Math.round(h)+','+Math.round(Math.max(0,Math.min(100,s)))+'%,'+Math.round(Math.max(0,Math.min(100,l)))+'%)';}
  /* Each product's colour comes from the single accent assigned in its text.json:
     a same-hue ramp (deep -> accent -> light). Near-neutral accents (e.g. #1b1b1b,
     #d9d9d9) become a tasteful graphite/silver ramp so they stay legible on the stage. */
  function stopsFor(p){
    if(p&&p.slug==='eminence') return ['#ff5fc0','#ff8a4c','#ffcb2e']; // keep the original Eminence gradient
    var a=(p&&p.accent)||'#ffb020'; var hslc=rgbToHsl(hexToRgb(a)); var h=hslc.h,s=hslc.s,l=hslc.l;
    if(s<14){ // near-neutral accent (#1b1b1b, #d9d9d9) -> cool graphite/steel ramp
      var base=l<50?36:64, hh=220;
      return [hsl(hh,10,Math.max(26,base-16)), hsl(hh,12,base+2), hsl(hh,15,Math.min(82,base+24))];
    }
    var mid=Math.min(Math.max(l,46),62);
    return [hsl(h,Math.min(s,92),Math.max(26,mid-20)), hsl(h,Math.min(s,90),mid), hsl(h,Math.min(s*0.92,82),Math.min(84,mid+24))];
  }
  var symId=0;
  function buildSym(p, cls){
    var st=stopsFor(p), slug=p&&p.slug, def=SYM[slug]||{s:true,b:'<circle cx="50" cy="50" r="28"/><path d="M50 32 V68 M32 50 H68"/>'};
    var gid='sg'+(++symId);
    var paint=def.s ? ('stroke="url(#'+gid+')" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round" fill="none"')
                    : ('fill="url(#'+gid+')" stroke="none"');
    var glow='filter:drop-shadow(0 6px 22px '+st[2]+'88);';
    return '<svg class="psym '+(cls||'')+'" viewBox="0 0 100 100" style="'+glow+'" aria-hidden="true">'
      +'<defs><linearGradient id="'+gid+'" gradientUnits="userSpaceOnUse" x1="15" y1="85" x2="85" y2="15">'
      +'<stop offset="0" stop-color="'+st[0]+'"/><stop offset=".5" stop-color="'+st[1]+'"/><stop offset="1" stop-color="'+st[2]+'"/>'
      +'</linearGradient></defs><g '+paint+'>'+def.b+'</g></svg>';
  }
  function themeVars(p){
    var st=stopsFor(p);
    return '--c1:'+st[0]+';--c2:'+st[1]+';--c3:'+st[2]+';--accent:'+st[1]
         +';--glow:'+st[2]+'88;--grad:linear-gradient(100deg,'+st[0]+' 0%,'+st[1]+' 50%,'+st[2]+' 100%)';
  }
  // live 3D icon slot (no static images). The shared field draws into these
  // placeholders; without WebGL they fall back to the flat SVG symbol.
  function iconSlot(p,cls){ return '<i class="'+cls+' islot" data-slug="'+esc(p.slug)+'"></i>'; }
  var pdHandle=null;
  function registerIcons(root){ root=root||document;
    var live=window.BLIcons&&window.BLIcons.hasField();
    root.querySelectorAll('.islot[data-slug]').forEach(function(el){
      if(el.__reg)return; el.__reg=1; var p=byslug[el.getAttribute('data-slug')]; if(!p)return;
      if(live){ var opts=el.classList.contains('pd-badge')?{dist:4.7}:{};
        var h=BLIcons.add(el,p.slug,stopsFor(p),opts); el.__ic=h;
        if(h&&el.classList.contains('pd-badge'))pdHandle=h;
      } else { el.innerHTML=buildSym(p,''); }
    });
  }

  /* ---------- static assets ---------- */
  var logo = D.intro.logo || (D.greeting&&D.greeting.logo) || '';
  function setSrc(id,src){var el=document.getElementById(id);if(el&&src)el.src=src;}
  setSrc('navLogo',logo); setSrc('consentLogo',logo); setSrc('introLogo',logo); setSrc('heroMark',(D.greeting&&D.greeting.logo)||logo);

  /* ---------- hero (from greeting text) ---------- */
  (function(){
    var g=D.greeting||{}, parts=String(g.text||'Apps & websites, built to suit you.').split('\n');
    var t=document.getElementById('heroTitle'), l=document.getElementById('heroLede');
    if(t){t.classList.add('grad');t.textContent=parts[0]||'';}
    if(l){l.textContent=parts.slice(1).join(' ')||'';}
  })();

  /* ---------- events banner (PRESERVED) ---------- */
  (function(){
    var ev=D.events||[],host=document.getElementById('events');if(!host||!ev.length)return;
    host.innerHTML=ev.map(function(it){return it.type==='video'
      ?'<div class="ev"><video src="'+esc(it.src)+'" muted loop playsinline autoplay></video></div>'
      :'<div class="ev"><img src="'+esc(it.src)+'" alt=""></div>';}).join('');
    host.classList.add('on');
  })();

  /* ---------- featured showcase ---------- */
  (function(){
    var host=document.getElementById('showcase'); if(!host||!feat||!feat.slug){ if(host)host.style.display='none'; return; }
    var soon=feat.available!=='yes', isApp=feat.type==='app';
    var lede=soon?'In the works — the next thing we are building.':(isApp?'Available now. Download it and make it yours.':'Live now. Open it in your browser.');
    host.innerHTML=
      '<div class="aurora" style="'+themeVars(feat)+'" aria-hidden="true"><i class="a1"></i><i class="a2"></i><i class="a3"></i><i class="a4"></i></div>'
      +'<div class="sw-rig" style="'+themeVars(feat)+'">'
        +'<div class="sw-copy" data-rev>'
          +'<div class="sw-eyebrow"><span class="dot"></span>Featured</div>'
          +'<h2 class="sw-title grad" style="'+nstyle(feat)+'">'+esc(feat.name)+'</h2>'
          +'<p class="sw-text">'+esc(lede)+'</p>'
          +'<button class="cta cta-primary" data-product="'+esc(feat.slug)+'"><span>'+(soon?'Learn more':'View '+esc(feat.name))+'</span><svg viewBox="0 0 24 24"><use href="#i-arr"/></svg></button>'
        +'</div>'
        +'<div class="sw-stage" data-rev data-product="'+esc(feat.slug)+'">'+iconSlot(feat,'sw-sym')+'</div>'
      +'</div>';
    registerIcons(host);
  })();

  /* ---------- lineup grid (every product, including the featured one) ---------- */
  (function(){
    var host=document.getElementById('pgrid'); if(!host)return;
    host.innerHTML=D.products.map(function(p){
      var soon=p.available!=='yes';
      return '<div class="pcard" data-product="'+esc(p.slug)+'" style="'+themeVars(p)+'">'
        +'<div class="pcard-top">'+iconSlot(p,'p-sym')
        +'<span class="p-stat'+(soon?' soon':'')+'">'+esc(p.status)+'</span></div>'
        +'<div><div class="p-name" style="'+nstyle(p)+'">'+esc(p.name)+'</div>'
        +'<span class="p-go">'+(soon?'Learn more':'Explore')+' <svg viewBox="0 0 24 24"><use href="#i-arr"/></svg></span></div>'
      +'</div>';
    }).join('');
    registerIcons(host);
  })();

  /* ---------- statement (word split for scroll reveal) ---------- */
  (function(){
    var el=document.getElementById('stmtText'); if(!el)return;
    var words=(el.textContent||'').trim().split(/\s+/);
    el.innerHTML=words.map(function(w){return '<span class="w">'+esc(w)+'</span>';}).join(' ');
  })();

  /* ---------- engines marquee (product names in their fonts) ---------- */
  (function(){
    var host=document.getElementById('mqTrack'); if(!host||!D.products.length)return;
    var one=D.products.map(function(p){return '<span class="mq-i" style="'+nstyle(p)+'">'+esc(p.name)+'<span class="mq-dot"></span></span>';}).join('');
    host.innerHTML=one+one; // duplicate for seamless -50% loop
  })();

  /* ---------- about (PRESERVED) ---------- */
  (function(){
    var host=document.getElementById('aboutWrap'); if(!host)return;
    var sig=(D.about&&D.about.signature)||'';
    host.innerHTML=
      '<div class="about-head">'+(logo?'<img class="mark" src="'+esc(logo)+'" alt="BlackLemon Studios">':'')+'<span class="grad">About</span></div>'
      +'<div class="about-stmt"><p>BlackLemon Studios is the product of annoyance and spite, since many great apps and websites simply didn’t provide what many people needed. <span class="dim">Here, we prioritise giving all the good features for free and all the real heavy-weights behind a paywall.</span></p>'
      +'<div class="signature">'+(sig?'<img src="'+esc(sig)+'" alt="The Lemon signature">':'')+'<p class="sign-off">Sincerely,<br>The Lemon.</p></div></div>';
  })();

  /* ---------- socials + mega + feedback product list + blogs (PRESERVED) ---------- */
  var SOC={Gmail:'s-gmail',Whatsapp:'s-whatsapp','Whatsapp Business':'s-whatsapp',Instagram:'s-instagram',Facebook:'s-facebook',TikTok:'s-tiktok'};
  (function(){var host=document.getElementById('socials');if(host)host.innerHTML=Object.keys(D.contact||{}).map(function(k){var id=SOC[k];return id?'<a class="soc" href="'+esc(D.contact[k])+'" target="_blank" rel="noopener" title="'+esc(k)+'"><svg viewBox="0 0 24 24"><use href="#'+id+'"/></svg></a>':'';}).join('');})();
  (function(){var host=document.getElementById('megaGrid');if(!host)return;host.innerHTML=D.products.map(function(p){var soon=p.available!=='yes';
    return '<a class="mega-c" href="/'+esc(p.slug)+'" data-product="'+esc(p.slug)+'" style="'+themeVars(p)+'">'+buildSym(p,'mc-sym')
      +'<span class="mc-tx"><h4 style="'+nstyle(p)+'">'+esc(p.name)+'</h4><span class="ms'+(soon?' soon':'')+'">'+esc(p.status)+'</span></span></a>';}).join('');})();
  (function(){var sel=document.getElementById('fbProd');if(sel)sel.innerHTML='<option value="">General</option>'+D.products.map(function(p){return '<option>'+esc(p.name)+'</option>';}).join('');})();
  (function(){var host=document.getElementById('blogList');if(host)host.innerHTML=(D.blogs||[]).map(function(b){return '<div class="bcard" data-blog="'+esc(b.slug)+'"><div class="cov">'+(b.cover?'<img src="'+esc(b.cover)+'">':'')+'</div><h3>'+esc(b.title)+'</h3><div class="by">'+esc(b.author||'')+(b.date?' · '+esc(b.date):'')+'</div></div>';}).join('')||'<p style="color:var(--muted)">No blogs yet.</p>';})();

  /* ---------- reveal observers ---------- */
  var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}});},{threshold:.12});
  var ior=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('rev');ior.unobserve(e.target);}});},{threshold:.2});
  function obs(root){root=root||document;
    root.querySelectorAll('.pcard:not(.in),.ci:not(.in),.gi:not(.in)').forEach(function(n){io.observe(n);});
    root.querySelectorAll('[data-rev]:not(.rev),.chead:not(.rev)').forEach(function(n){ior.observe(n);});
  }

  /* ---------- theme (dark default; toggle PRESERVED) ---------- */
  var THEME_KEY='bls_theme_v1';
  function curTheme(){return document.documentElement.getAttribute('data-theme')||'light';}
  function setFavicon(theme){var dark=theme!=='light';
    var sv=document.getElementById('favSvg'),pn=document.getElementById('favPng'),ap=document.getElementById('favApple');
    try{
      if(sv)sv.href=(dark?'/favicon-dark.svg':'/favicon-light.svg')+'?v=3';
      if(pn)pn.href=(dark?'/favicon-dark.png':'/favicon-light.png')+'?v=3';
      if(ap)ap.href=(dark?'/apple-touch-icon-dark.png':'/apple-touch-icon-light.png')+'?v=3';
    }catch(e){}
  }
  function applyTheme(theme){document.documentElement.setAttribute('data-theme',theme);setFavicon(theme);
    var mc=document.querySelector('meta[name=theme-color]');if(mc)mc.setAttribute('content',theme==='dark'?'#08080c':'#f7f7f5');}
  applyTheme(curTheme());
  (function(){var mb=document.getElementById('moonBtn');if(mb)mb.addEventListener('click',function(e){e.stopPropagation();
    var t=curTheme()==='dark'?'light':'dark';try{localStorage.setItem(THEME_KEY,t);}catch(err){}applyTheme(t);updateNavContrast();});})();

  /* ---------- reviews (PRESERVED) ---------- */
  function stars(n){var r=Math.round(n),s='';for(var i=0;i<5;i++)s+=i<r?'★':'☆';return s;}
  function renderReviews(list){var el=document.getElementById('rvList');if(!el)return;el.innerHTML=(list||[]).slice(0,5).map(function(r){return '<div class="rv"><div class="stars">'+stars(r.rating)+'</div><h4>'+esc(r.title)+'</h4><div class="who">'+esc(r.nickname)+(r.product?' · '+esc(r.product):'')+'</div><p>'+esc(r.review)+'</p></div>';}).join('')||'<p style="color:var(--muted)">No reviews yet — be the first.</p>';}
  function renderAvg(){var s=D.reviewStats||{count:0,average:0};var el=document.getElementById('rvAvg');if(!el)return;if(!s.count){el.innerHTML='';return;}var a=Math.round((s.average||0)*10)/10;el.innerHTML='<div class="rv-avg"><div class="num grad">'+a.toFixed(1)+'</div><div class="meta"><div class="st5">'+stars(a)+'</div><div class="cnt">'+s.count+' review'+(s.count===1?'':'s')+'</div></div></div>';}
  renderReviews(D.reviews); renderAvg();
  (function loadLiveReviews(){
    fetch('/data/reviews.json?t='+Date.now(),{cache:'no-store'}).then(function(r){return r.ok?r.json():null;}).then(function(j){
      if(j&&Array.isArray(j.reviews)){
        D.reviews=j.reviews;
        var c=(j.stats&&typeof j.stats.count==='number')?j.stats.count:j.reviews.length;
        var s=(j.stats&&typeof j.stats.sum==='number')?j.stats.sum:j.reviews.reduce(function(a,r){return a+(parseInt(r.rating,10)||0);},0);
        D.reviewStats={count:c,average:c?s/c:0};
        renderReviews(D.reviews); renderAvg();
      }
    }).catch(function(){});
  })();
  (function(){var rvRating=0; var sp=document.getElementById('starPick'); if(sp){sp.innerHTML='';
    for(var i=1;i<=5;i++){(function(v){var b=document.createElement('button');b.type='button';b.textContent='★';b.addEventListener('click',function(){rvRating=v;var r=document.getElementById('rvRating');if(r)r.value=v;[].forEach.call(sp.children,function(c,idx){c.classList.toggle('on',idx<v);});});sp.appendChild(b);})(i);}}
    var rvForm=document.getElementById('rvForm');
    if(rvForm)rvForm.addEventListener('submit',function(e){e.preventDefault();var st=document.getElementById('rvSt');if(rvRating<1){st.className='st err';st.textContent='Pick a rating.';return;}st.className='st';st.textContent='Posting…';var fd=new FormData(e.target);var payload={title:fd.get('title'),rating:rvRating,product:'',review:fd.get('review'),nickname:fd.get('nickname')};fetch('/api/reviews',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)}).then(function(r){return r.json();}).then(function(res){if(res.published){st.className='st ok';st.textContent='Thanks for your review!';e.target.reset();rvRating=0;[].forEach.call(sp.children,function(c){c.classList.remove('on');});if(res.reviews){D.reviews=res.reviews;}if(typeof res.count==='number'){D.reviewStats={count:res.count,average:res.average||0};}renderReviews(D.reviews);renderAvg();}else{st.className='st ok';st.textContent='Thanks for your feedback!';}}).catch(function(){st.className='st err';st.textContent='Needs the deployed backend.';});});
  })();
  (function(){var fbForm=document.getElementById('fbForm');if(fbForm)fbForm.addEventListener('submit',function(e){e.preventDefault();var st=document.getElementById('fbSt');st.className='st';st.textContent='Sending…';fetch('https://api.web3forms.com/submit',{method:'POST',body:new FormData(e.target)}).then(function(r){return r.json();}).then(function(d){if(d.success){st.className='st ok';st.textContent='Sent — thank you!';e.target.reset();}else throw 0;}).catch(function(){st.className='st err';st.textContent='Could not send.';});});})();

  /* ---------- product page: tagline + animated UI mockup + download ---------- */
  function dlPill(p){
    var soon=p.available!=='yes', isApp=p.type==='app';
    var lab=isApp?('Download '+p.name):(p.button||('Open '+p.name));
    /* available apps: split button. The main part downloads the right file for this computer from the
       latest GitHub release; the arrow opens every installer. assets/downloads.js fills it in on load. */
    if(!soon&&isApp){
      var src=[];
      if(p.mac&&p.mac.silicon)src.push({url:p.mac.silicon,os:'mac',arch:'arm'});
      if(p.mac&&p.mac.intel)src.push({url:p.mac.intel,os:'mac',arch:'x86'});
      if(p.windows)src.push({url:p.windows,os:'windows',arch:'x86'});
      if(p.android)src.push({url:p.android,os:'android',arch:null});
      if(src.length){
        var ic={mac:'<svg viewBox="0 0 24 24"><use href="#i-mac"/></svg>',windows:'<svg viewBox="0 0 24 24"><use href="#i-win"/></svg>',android:'<svg viewBox="0 0 24 24"><use href="#i-android"/></svg>'};
        var items=src.map(function(x){return '<a class="dli" role="menuitem" href="'+esc(x.url)+'" rel="noopener">'+ic[x.os]+'<span class="dlt"><b>'+(x.os==='mac'?(x.arch==='x86'?'Mac Intel (DMG)':'Mac Silicon (DMG)'):x.os==='android'?'Android (APK)':'Windows (EXE)')+'</b></span></a>';}).join('');
        return '<div class="dlpill dlsplit" data-dl="'+esc(p.slug)+'" data-name="'+esc(p.name)+'" data-src="'+esc(JSON.stringify(src))+'">'
          +'<a class="lab" href="'+esc(src[0].url)+'" rel="noopener" style="'+nstyle(p)+';font-weight:600">'+esc(lab)+'</a>'
          +'<button class="go" type="button" aria-label="All download options" aria-haspopup="menu" aria-expanded="false" style="background:var(--grad)"><svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg></button>'
          +'<div class="dlmenu glass" role="menu"><div class="dlhd"><span>All downloads</span></div>'+items+'</div></div>';
      }
    }
    var pill='<div class="dlpill'+(soon?' soon':'')+'"><span class="lab" style="'+nstyle(p)+';font-weight:600">'+esc(soon?'Coming soon':lab)+'</span><span class="go" style="background:'+(soon?'#8b8b93':'var(--grad)')+'"><svg viewBox="0 0 24 24">'+(isApp?'<use href="#i-dl"/>':'<use href="#i-ext"/>')+'</svg></span>';
    if(!soon&&isApp){pill+='<div class="dlmenu glass">'+((p.mac&&p.mac.silicon)?'<a class="dli" href="'+esc(p.mac.silicon)+'"><svg viewBox="0 0 24 24"><use href="#i-mac"/></svg>Mac Silicon (DMG)</a>':'')+((p.mac&&p.mac.intel)?'<a class="dli" href="'+esc(p.mac.intel)+'"><svg viewBox="0 0 24 24"><use href="#i-mac"/></svg>Mac Intel (DMG)</a>':'')+(p.windows?'<a class="dli" href="'+esc(p.windows)+'"><svg viewBox="0 0 24 24"><use href="#i-win"/></svg>Windows (EXE)</a>':'')+(p.android?'<a class="dli" href="'+esc(p.android)+'"><svg viewBox="0 0 24 24"><use href="#i-android"/></svg>Android (APK)</a>':'')+'</div>';}
    pill+='</div>';
    if(!soon&&!isApp&&p.url){ pill='<a href="'+esc(p.url)+'" target="_blank" rel="noopener" style="text-decoration:none">'+pill+'</a>'; }
    return pill;
  }
  function dlControls(p){
    var cnt=p.counter?'<span class="counter"><svg viewBox="0 0 24 24"><path d="M12 4v10M8 11l4 3 4-3M5 19h14"/></svg><b>'+p.counter.downloads+'</b></span>':'';
    var watch=p.video?'<span class="watch" id="pdWatch">Watch the film</span>':'';
    var disc=p.disc||(p.available==='yes'?p.disclaimer:'');   // data stores it as `disclaimer`; skip the "Coming soon." note on coming-soon apps
    return '<div class="pd-dlrow">'+dlPill(p)+cnt+watch+'</div>'+(disc?'<p class="disc">'+esc(disc)+'</p>':'');
  }
  function animWords(str){ return String(str||'').split(/\s+/).map(function(w,i){return '<span class="w" style="--i:'+i+'">'+esc(w)+'</span>';}).join(' '); }

  /* per-product animated UI mockups (CSS-driven; styles in mockups.css) */
  function rep(n,s){var o='';for(var i=0;i<n;i++)o+=s;return o;}
  var MOCK={
    soundly:function(){return '<div class="pm-inner mk-dial"><div class="ring"><div class="knob"></div><span class="val">62</span></div><span class="lab">Volume</span></div>';},
    thebigqolapp:function(){return '<div class="pm-inner mk-settings">'+rep(5,'<div class="mk-row"><div class="l"><b></b><i></i></div><div class="mk-tog"></div></div>')+'</div>';},
    nexus:function(){return '<div class="pm-inner mk-dash">'
      +'<div class="w"><span class="pm-chip">Today</span><span class="big">6:57</span><div class="mk-bar" style="width:70%"></div></div>'
      +'<div class="w"><span class="pm-chip">Timetable</span><div class="ln"></div><div class="ln"></div><div class="ln"></div></div>'
      +'<div class="w"><span class="pm-chip">Goals</span><div class="ring2"></div></div>'
      +'<div class="w"><span class="pm-chip">Focus</span><span class="big">25:00</span></div>'
      +'<div class="w"><span class="pm-chip">Tasks</span><div class="mk-bar pulse" style="width:62%"></div></div></div>';},
    chat:function(){return '<div class="pm-inner mk-chat"><div class="msg"><b></b><b></b></div><div class="msg me"><b></b></div><div class="msg"><div class="mk-typing"><i></i><i></i><i></i></div></div><div class="mk-input"><div class="ph"></div><div class="go"></div></div></div>';},
    'bl-encrypt':function(){return '<div class="pm-inner mk-cipher"><div class="col in"><span class="h">Input</span><div class="ln" style="width:82%"></div><div class="ln" style="width:60%"></div><div class="ln" style="width:72%"></div></div><div class="swap">⇄</div><div class="col out"><span class="h">0B5CUR3X</span><div class="ln"></div><div class="ln"></div><div class="ln"></div></div></div>';},
    waveform:function(){return '<div class="pm-inner mk-call"><div class="av"></div><div class="mk-wave">'+rep(11,'<i></i>')+'</div><div class="ctrls"><span></span><span class="end"></span><span></span></div></div>';},
    'image-tailor':function(){return '<div class="pm-inner mk-edit"><div class="canvas"></div><div class="panel">'+rep(3,'<div class="mk-slider"><div class="t"></div><div class="track"></div></div>')+'</div></div>';},
    photography:function(){return '<div class="pm-inner mk-view"><div class="frame"><span class="tl"></span><span class="tr"></span><span class="bl"></span><span class="br"></span><div class="focus"></div><div class="read"><span>1/250</span><span>F2.8</span><span>ISO 100</span></div><div class="rec"></div></div></div>';},
    outpost:function(){return '<div class="pm-inner mk-mon">'+rep(4,'<div class="r"><div class="nm"></div><div class="spark">'+rep(9,'<i></i>')+'</div><div class="up">99.9%</div></div>')+'</div>';},
    mosaic:function(){return '<div class="pm-inner mk-browser"><div class="bar"><div class="tabs"><i class="act"></i><i></i><i></i></div><div class="addr"></div></div><div class="load"></div><div class="body"><div class="t"></div><div class="t"></div><div class="t"></div></div></div>';},
    revisionary:function(){return '<div class="pm-inner mk-flash"><div class="card"><div class="face"><b></b></div><div class="face back"><b></b></div></div></div>';},
    'default':function(){return '<div class="pm-inner mk-default"><div class="orb"></div></div>';}
  };
  function mockKey(p){ var u=p.ui||p.slug; if(MOCK[u])return u; if(u==='almandinepc'||u==='eminence')return 'chat'; return 'default'; }
  function buildMockup(p){
    // a custom page.html (e.g. built in templates/builder.html) takes over the
    // animated section; otherwise the preset UI mockup for this product shows.
    if(p.page){ return '<div class="pm-wrap pm-custom" data-rev style="'+themeVars(p)+'"><iframe class="pm-frame" src="'+esc(p.page)+'" title="'+esc(p.name)+' preview" loading="lazy"></iframe></div>'; }
    return '<div class="pm-wrap" data-rev style="'+themeVars(p)+'"><div class="pm">'+MOCK[mockKey(p)]()+'</div></div>';
  }

  // helpers the rich product-page module (product.js) reuses
  window.BLProductAPI={ byslug:byslug, themeVars:themeVars, stopsFor:stopsFor, iconSlot:iconSlot,
    registerIcons:registerIcons, dlControls:dlControls, dlPill:dlPill, nstyle:nstyle, esc:esc,
    mock:MOCK, mockKey:mockKey, buildMockup:buildMockup,
    playFilm:function(v){try{playFilm(v);}catch(e){}}, obs:obs, clearPdHandle:function(){if(pdHandle){try{pdHandle.remove();}catch(e){}pdHandle=null;}} };

  function openProduct(slug){
    var p=byslug[slug]; if(!p) return;
    // rich, long, scroll-driven product page (product.js). Falls back below if absent.
    if(window.BLProduct&&window.BLProduct.render){
      var host=document.getElementById('pdBody');
      if(pdHandle){try{pdHandle.remove();}catch(e){}pdHandle=null;}
      show('pg-product');                 // make the page measurable before building triggers
      window.BLProduct.render(p, host, window.BLProductAPI);
      updateNavContrast();
      return;
    }
    var soon=p.available!=='yes';
    var tag=p.tagline||'';
    var h='<section class="pd" style="'+themeVars(p)+'">'
      +'<div class="aurora" aria-hidden="true"><i class="a1"></i><i class="a2"></i><i class="a3"></i><i class="a4"></i></div>'
      +'<div class="pd-inner">'
        +'<div class="pd-stage" data-rev>'+iconSlot(p,'pd-badge')+'</div>'
        +'<div class="pd-eyebrow" data-rev><span class="dot'+(soon?' soon':'')+'"></span>'+esc(p.status)+'</div>'
        +'<h1 class="pd-title grad" data-rev style="'+nstyle(p)+'">'+esc(p.name)+'</h1>'
        +(tag?'<p class="pd-tagline" data-rev>'+animWords(tag)+'</p>':'')
        +'<div class="pd-actions" data-rev>'+dlControls(p)+'</div>'
      +'</div>'
    +'</section>'
    +buildMockup(p)
    +'<section class="pd-foot wrap"><div class="pd-foot-cta" data-rev>'+dlPill(p)
      +'<button class="cta cta-ghost" data-nav="home"><svg viewBox="0 0 24 24" style="transform:scaleX(-1)"><use href="#i-arr"/></svg><span>Return home</span></button></div></section>';
    var el=document.getElementById('pdBody'); el.innerHTML=h;
    if(window.BLDownloads)BLDownloads.enhance(el);
    var w=el.querySelector('#pdWatch');if(w&&p.video)w.addEventListener('click',function(){playFilm(p.video);});
    if(pdHandle){try{pdHandle.remove();}catch(e){}pdHandle=null;}
    registerIcons(el);
    show('pg-product'); window.scrollTo(0,0); obs(el); updateNavContrast();
  }

  /* film modal (PRESERVED) */
  var filmVid=document.getElementById('filmVid'); var filmWrap;
  function playFilm(src){ if(!filmWrap){filmWrap=document.createElement('div');filmWrap.style.cssText='position:fixed;inset:0;z-index:140;background:rgba(0,0,0,.92);display:flex;align-items:center;justify-content:center;padding:4vw;';filmWrap.innerHTML='<div style="position:absolute;top:22px;right:26px;cursor:pointer" id="fx"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.8"><use href="#i-x"/></svg></div>';filmWrap.appendChild(filmVid);document.body.appendChild(filmWrap);filmVid.style.cssText='display:block;width:min(1100px,92vw);';filmWrap.querySelector('#fx').addEventListener('click',function(){filmWrap.style.display='none';filmVid.pause();});}
    filmWrap.style.display='flex'; filmVid.src=src; filmVid.setAttribute('controls',''); filmVid.currentTime=0; filmVid.play(); }

  /* ---------- blogs (PRESERVED) ---------- */
  function blogUrl(slug){return location.origin+blogPath(slug);}
  function shareBlog(b){var url=blogUrl(b.slug);if(navigator.share){navigator.share({title:b.title+' — BlackLemon Studios',url:url}).catch(function(){});return;}function done(){var sb=document.getElementById('shareBtn');if(sb){sb.classList.add('done');var u=sb.querySelector('use');if(u)u.setAttribute('href','#i-link');if(sb.lastChild&&sb.lastChild.nodeType===3)sb.lastChild.textContent=' Link copied';}}if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(url).then(done,function(){prompt('Copy this link:',url);});}else{prompt('Copy this link:',url);}}
  function renderBlog(slug){var b=(D.blogs||[]).find(function(x){return x.slug===slug;});if(!b)return false;var im=b.images||[],pa=(b.body||'').split(/\n{2,}/).filter(Boolean),h='';if(im[0])h+='<img src="'+esc(im[0])+'">';h+='<div class="bread-top"><div><h1>'+esc(b.title)+'</h1><div class="by">'+esc(b.author||'')+(b.date?' · '+esc(b.date):'')+'</div></div><button class="share-btn" id="shareBtn"><svg viewBox="0 0 24 24"><use href="#i-share"/></svg>Share</button></div>';var half=Math.ceil(pa.length/2);pa.slice(0,half).forEach(function(x){h+='<p>'+esc(x)+'</p>';});if(im[1])h+='<img src="'+esc(im[1])+'">';pa.slice(half).forEach(function(x){h+='<p>'+esc(x)+'</p>';});if(im[2])h+='<img src="'+esc(im[2])+'">';var el=document.getElementById('bread');el.innerHTML=h;var sb=el.querySelector('#shareBtn');if(sb)sb.addEventListener('click',function(){shareBlog(b);});return true;}

  /* ---------- navigation (PRESERVED + data-scroll) ---------- */
  var curPage='pg-home';
  function show(id){curPage=id;document.body.classList.toggle('on-home',id==='pg-home');document.querySelectorAll('.page').forEach(function(p){p.classList.toggle('active',p.id===id);});
    if(id!=='pg-product'){ if(pdHandle){try{pdHandle.remove();}catch(e){}pdHandle=null;}
      if(window.BLProduct&&window.BLProduct.teardown)window.BLProduct.teardown(); }
    updateNavContrast();}
  /* ---------- clean URLs: blacklemonstudios.com.au/nexus, /about, /blogs/welcome ----------
     Pages are real paths (History API). vercel.json sends every path to index.html and this router
     picks the page from location.pathname. Old #/product/x and #/blog/x links are converted on load. */
  var PAGE_PATH={home:'/',products:'/products',blogs:'/blogs',about:'/about',feedback:'/feedback'};
  var SITE='BlackLemon Studios', SITE_DESC=(document.querySelector('meta[name=description]')||{}).content||'';
  function blogKey(s){return String(s||'').toLowerCase().replace(/\s+/g,'-');}
  function blogPath(slug){return '/blogs/'+encodeURIComponent(blogKey(slug));}
  function setMeta(title,path,desc){
    document.title=title?title+' \u2014 '+SITE:SITE;
    var c=document.querySelector('link[rel=canonical]');if(c)c.href=location.origin+(path==='/'?'/':path);
    var m=document.querySelector('meta[name=description]');if(m)m.setAttribute('content',desc||SITE_DESC);
  }
  function setPath(path,replace){
    var cur=location.pathname.replace(/\/+$/,'')||'/';
    if(cur===path&&!location.hash)return;
    try{history[replace?'replaceState':'pushState'](null,'',path);}catch(e){}
  }
  function nav(t,noPush){
    var path=PAGE_PATH[t]||'/';
    if(!noPush)setPath(path); else if(location.hash)setPath(path,true);
    if(t==='home'){show('pg-home');} else if(t==='products'){show('pg-home');}
    else if(t==='blogs'){show('pg-blogs');} else if(t==='about'){show('pg-about');} else if(t==='feedback'){show('pg-feedback');}
    setMeta(t==='home'||t==='products'?'':t.charAt(0).toUpperCase()+t.slice(1),path);
    var lu=document.getElementById('lineup');
    window.scrollTo(0, (t==='products'&&lu)?lu.offsetTop-70:0); obs(document); updateNavContrast();
  }
  function goProduct(slug,noPush){
    var p=byslug[slug]; if(!p)return false;
    if(slug==='eminence'){location.href='/eminence';return true;}   // Eminence is its own full page at /eminence
    if(!noPush)setPath('/'+slug);
    openProduct(slug); setMeta(p.name,'/'+slug,p.tagline); window.scrollTo(0,0); return true;
  }
  function goBlog(slug,noPush){
    var b=(D.blogs||[]).find(function(x){return x.slug===slug||blogKey(x.slug)===blogKey(slug);});
    if(!b||!renderBlog(b.slug))return false;
    if(!noPush)setPath(blogPath(b.slug));
    show('pg-blog'); setMeta(b.title,blogPath(b.slug)); window.scrollTo(0,0); return true;
  }
  /* decide the page from the address bar */
  function route(){
    var h=location.hash||'', lm=h.match(/^#\/(blog|product)\/(.+)$/);   // legacy hash links
    if(lm){var ls=decodeURIComponent(lm[2]); if(lm[1]==='blog'&&goBlog(ls)){setPath(blogPath(ls),true);return true;} if(lm[1]==='product'&&byslug[ls]){setPath('/'+ls,true);return goProduct(ls,true);} }
    var path=decodeURIComponent(location.pathname).replace(/\/+$/,'')||'/', seg=path.split('/').filter(Boolean), first=(seg[0]||'').toLowerCase();
    var lgm=document.getElementById('legalModal'); if(lgm&&first!=='terms'&&first!=='privacy')lgm.classList.remove('open');
    if(!seg.length){nav('home',true);return false;}
    if(first==='blogs'||first==='blog'){ if(seg[1]){ if(goBlog(seg.slice(1).join('/'),true))return true; } nav('blogs',true); if(seg[1])setPath('/blogs',true); return true; }
    if(first==='about'||first==='feedback'||first==='products'){nav(first,true);return true;}
    if(first==='terms'||first==='privacy'){nav('home',true);setMeta(first==='terms'?'Terms & Conditions':'Privacy Policy',path);openLegal(first);return true;}
    if(byslug[first]&&seg.length===1){return goProduct(first,true);}
    nav('home',true); setPath('/',true); return false;   // unknown address: home
  }
  window.addEventListener('popstate',function(){route();});
  document.addEventListener('click',function(e){
    var lg=e.target.closest('[data-legal]'); if(lg){e.preventDefault();openLegal(lg.getAttribute('data-legal'));return;}
    var sc=e.target.closest('[data-scroll]'); if(sc){var tgt=document.getElementById(sc.getAttribute('data-scroll'));if(tgt){window.scrollTo({top:tgt.offsetTop-70,behavior:'smooth'});}return;}
    var pc=e.target.closest('[data-product]'); if(pc){if(e.metaKey||e.ctrlKey||e.shiftKey||e.button===1)return; e.preventDefault();closeMega();goProduct(pc.getAttribute('data-product'));return;}
    var bc=e.target.closest('[data-blog]'); if(bc){if(e.metaKey||e.ctrlKey||e.shiftKey||e.button===1)return; e.preventDefault();goBlog(bc.getAttribute('data-blog'));return;}
    var nv=e.target.closest('[data-nav]'); if(nv){if(e.metaKey||e.ctrlKey||e.shiftKey||e.button===1)return; e.preventDefault();nav(nv.getAttribute('data-nav'));return;}
    document.querySelectorAll('.dlpill.open').forEach(function(d){d.classList.remove('open');});
  });

  /* mega hover-intent (PRESERVED) */
  var mega=document.getElementById('mega'),hasMega=document.getElementById('hasMega'),megaT;
  function openMega(){clearTimeout(megaT);if(mega)mega.classList.add('open');}
  function closeMega(){if(mega)mega.classList.remove('open');}
  function delayClose(){clearTimeout(megaT);megaT=setTimeout(closeMega,240);}
  var canHover=window.matchMedia&&window.matchMedia('(hover:hover) and (pointer:fine)').matches;
  if(canHover&&hasMega&&mega){
    hasMega.addEventListener('mouseenter',openMega);hasMega.addEventListener('mouseleave',delayClose);
    mega.addEventListener('mouseenter',openMega);mega.addEventListener('mouseleave',delayClose);
  }

  /* nav auto-contrast (PRESERVED; home follows theme, product uses headerDark) */
  function heroDarkFor(){ return {el:null,dark:false}; }  /* no photos behind nav: follow theme */
  function updateNavContrast(){
    var info=heroDarkFor(),overHero=false,darkBehind;
    var navEl=document.querySelector('.nav-inner');
    if(info.el&&navEl){ var r=info.el.getBoundingClientRect(); var navMid=14+navEl.offsetHeight/2;
      if(r.top<=navMid&&r.bottom>=navMid){ overHero=true; darkBehind=info.dark; } }
    if(!overHero){ darkBehind=(curTheme()!=='light'); }
    document.body.classList.toggle('nav-on-dark',!!darkBehind);
    document.body.classList.toggle('nav-on-light',!darkBehind);
  }

  /* ---------- legal modal, consent, marketing, deep links (PRESERVED) ---------- */
  function openLegal(which){var doc=(D.legal||{})[which];if(!doc)return;document.getElementById('legalBody').innerHTML=doc.html;var m=document.getElementById('legalModal');m.classList.add('open');var box=m.querySelector('.modal-box');if(box)box.scrollTop=0;}
  (function(){var x=document.getElementById('legalX');if(x)x.addEventListener('click',function(){document.getElementById('legalModal').classList.remove('open');if(/^\/(terms|privacy)$/.test(location.pathname))setPath('/',true);setMeta('',  '/');});
    var m=document.getElementById('legalModal');if(m)m.addEventListener('click',function(e){if(e.target.id==='legalModal'){e.target.classList.remove('open');if(/^\/(terms|privacy)$/.test(location.pathname))setPath('/',true);setMeta('','/');}});})();
  var CONSENT_KEY='bls_consent_v1',BISC_KEY='bls_biscuit_v1';
  function openCorner(id){var el=document.getElementById(id);if(el)el.classList.add('open');}
  function closeCorner(id){var el=document.getElementById(id);if(el)el.classList.remove('open');}
  function maybeConsent(){var ag=false;try{ag=localStorage.getItem(CONSENT_KEY)==='agreed';}catch(e){}if(ag){setTimeout(showBiscuits,900);return;}openCorner('consent');}
  function showBiscuits(){try{if(localStorage.getItem(BISC_KEY)==='1')return;}catch(e){}openCorner('biscuit');}
  (function(){var bb=document.getElementById('biscuitBtn');if(bb)bb.addEventListener('click',function(){try{localStorage.setItem(BISC_KEY,'1');}catch(e){}closeCorner('biscuit');});
    var cy=document.getElementById('cYes');if(cy)cy.addEventListener('click',function(){try{localStorage.setItem(CONSENT_KEY,'agreed');}catch(e){}closeCorner('consent');setTimeout(showBiscuits,700);});
    var cn=document.getElementById('cNo');if(cn)cn.addEventListener('click',function(){closeCorner('consent');setTimeout(showBiscuits,500);});})();

  var applyHash=route;   // kept for intro.js / BLSite
  window.addEventListener('hashchange',function(){route();});   // old #/product/x links still work

  /* ---------- statement word-lighting on scroll ---------- */
  function litStatement(){
    var sec=document.getElementById('statement'); if(!sec)return;
    var ws=sec.querySelectorAll('.stmt-text .w'); if(!ws.length)return;
    var r=sec.getBoundingClientRect(), vh=window.innerHeight||1;
    var prog=(vh*0.82-r.top)/(r.height*0.7); prog=Math.max(0,Math.min(1,prog));
    var n=Math.floor(prog*ws.length);
    for(var i=0;i<ws.length;i++){ws[i].classList.toggle('lit',i<n);}
  }

  /* ---------- scroll handling ---------- */
  var scrolledClass=false;
  window.addEventListener('scroll',function(){
    if(document.body.classList.contains('revealed')){
      var sc=window.pageYOffset>24;if(sc!==scrolledClass){scrolledClass=sc;document.body.classList.toggle('scrolled',sc);}
      updateNavContrast(); litStatement();
      if(pdHandle&&curPage==='pg-product')pdHandle.setScroll(window.pageYOffset/900);
    }
  },{passive:true});
  window.addEventListener('resize',updateNavContrast,{passive:true});

  /* ---------- GSAP enhancement (optional; site works without it) ---------- */
  function initGsap(){
    if(!(window.gsap&&window.ScrollTrigger))return;
    try{if(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;}catch(e){}
    try{
      gsap.registerPlugin(ScrollTrigger);
      // hero: elements rise and fade in on reveal (Eminence-style entrance)
      var hw=document.querySelector('.hero-wrap');
      if(hw)gsap.from(hw.children,{y:46,opacity:0,stagger:.09,duration:.95,ease:'power3.out',delay:.15});
      // section heads reveal on scroll
      gsap.utils.toArray('.sec-head').forEach(function(h){gsap.from(h.children,{y:32,opacity:0,stagger:.08,duration:.75,ease:'power2.out',scrollTrigger:{trigger:h,start:'top 84%'}});});
      // showcase media parallax + copy rise
      var media=document.querySelector('.sw-media');
      if(media)gsap.fromTo(media,{yPercent:10},{yPercent:-10,ease:'none',scrollTrigger:{trigger:media,start:'top bottom',end:'bottom top',scrub:true}});
      var copy=document.querySelector('.sw-copy');
      if(copy)gsap.from(copy.children,{y:30,opacity:0,stagger:.08,duration:.8,ease:'power2.out',scrollTrigger:{trigger:copy,start:'top 82%'}});
      // aurora drifts with scroll for depth
      gsap.utils.toArray('.hero .aurora').forEach(function(a){gsap.to(a,{yPercent:24,ease:'none',scrollTrigger:{trigger:'.hero',start:'top top',end:'bottom top',scrub:true}});});
      // statement words scrub-lit
      var st=document.getElementById('statement');
      if(st){var ws=st.querySelectorAll('.stmt-text .w');
        gsap.to(ws,{opacity:1,stagger:.02,ease:'none',scrollTrigger:{trigger:st,start:'top 72%',end:'center center',scrub:true}});}
    }catch(e){}
  }

  /* ---------- reveal API (called by intro.js, or immediately when no intro) ---------- */
  var revealed=false;
  function reveal(){
    if(revealed)return; revealed=true;
    document.body.classList.add('revealed');
    var html=document.documentElement, prev=html.style.scrollBehavior; html.style.scrollBehavior='auto';
    window.scrollTo(0,0); document.body.scrollTop=0; html.scrollTop=0;
    requestAnimationFrame(function(){html.style.scrollBehavior=prev;});
    setTimeout(function(){document.body.classList.add('intro-gone');},800);
    obs(document); updateNavContrast(); litStatement(); initGsap();
  }
  window.BLSite={reveal:reveal,applyHash:applyHash,maybeConsent:maybeConsent,isRevealed:function(){return revealed;}};

  /* ---------- "Skip Intro Animations" (footer, home page only; remembered) ---------- */
  (function(){
    var KEY='bls_skip_intro_v1', cb=document.getElementById('skipIntro'); if(!cb)return;
    try{ cb.checked=localStorage.getItem(KEY)==='1'; }catch(e){}
    cb.addEventListener('change',function(){
      try{ if(cb.checked)localStorage.setItem(KEY,'1'); else localStorage.removeItem(KEY); }catch(e){}
    });
  })();

  /* ---------- boot ---------- */
  (function boot(){
    var deep=(location.pathname.replace(/\/+$/,'')!=='')||/^#\//.test(location.hash||'');
    if(deep){ route(); }
    var noIntro=document.documentElement.classList.contains('no-intro');
    if(noIntro){ reveal(); setTimeout(maybeConsent,600); }
    // Failsafe: only if the 3D intro never took over (THREE/CDN unavailable).
    setTimeout(function(){ if(!revealed&&!window.__introActive){ reveal(); setTimeout(maybeConsent,700); } }, 2600);
  })();
})();
