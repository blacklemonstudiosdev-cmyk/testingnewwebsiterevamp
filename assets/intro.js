/* ======================================================================
   BlackLemon Studios — intro: the brand logo rotating on the theme
   background, then a smooth fade into the site. Scroll, tap, click or a
   key enters. Skipped on reduced-motion or a deep link.
   ====================================================================== */
(function(){
  'use strict';
  var doc=document, root=doc.documentElement;
  function reveal(){ if(window.BLSite&&window.BLSite.reveal)window.BLSite.reveal();
    if(window.BLSite&&window.BLSite.maybeConsent)setTimeout(window.BLSite.maybeConsent,700); }
  if(root.classList.contains('no-intro')) return;

  window.__introActive=true;
  var intro=doc.getElementById('intro');
  var word=doc.getElementById('introWord');
  if(word){ word.innerHTML='BLACKLEMON'.split('').map(function(c,i){return '<span style="--i:'+i+'">'+c+'</span>';}).join(''); }
  // reveal the wordmark + hint a beat after the logo
  setTimeout(function(){ if(intro)intro.classList.add('lit'); }, 420);

  var done=false;
  function enter(){ if(done)return; done=true;
    if(intro)intro.classList.add('leaving');          // CSS: smooth fade + lift
    reveal();
    setTimeout(function(){ if(intro)intro.style.display='none'; }, 1000);
    teardown();
  }
  function onKey(e){ if(e.key==='Enter'||e.key===' '||e.key==='ArrowDown'||e.key==='Escape') enter(); }
  function teardown(){
    window.removeEventListener('wheel',enter); window.removeEventListener('touchmove',enter);
    window.removeEventListener('keydown',onKey); if(intro)intro.removeEventListener('click',enter);
  }
  window.addEventListener('wheel',enter,{passive:true});
  window.addEventListener('touchmove',enter,{passive:true});
  window.addEventListener('keydown',onKey);
  if(intro)intro.addEventListener('click',enter);
  var sk=doc.getElementById('introSkip'); if(sk)sk.addEventListener('click',function(e){e.stopPropagation();enter();});
})();
