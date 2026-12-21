/* ======================================================================
   BlackLemon Photography: the opening animation from the Photography site.
   A phone is taken apart, its parts swirl and rebuild as a camera, the
   viewfinder focuses and the flash fires. Driven by scroll over a tall track.
   Usage: var ctl = BLPhotoIntro.start(hostEl, onReveal); ctl.stop();
   hostEl gets the scroll track as its first child; the overlay is fixed.
   onReveal runs when the flash peaks (or on Skip), with the page at its top.
   Ported from blacklemonphotography.vercel.app (Three.js r128).
   ====================================================================== */
(function(){
'use strict';
function build(host){
  var intro=document.createElement('div');intro.className='phx-intro';intro.setAttribute('aria-hidden','true');
  intro.innerHTML='<canvas class="phx-gl"></canvas>'
    +'<div class="phx-vf"><i></i><i></i><i></i><i></i><span class="ro">1/250 &nbsp; F2.8 &nbsp; ISO 100</span><span class="fr">[ 36 ]</span><div class="phx-af"><i></i><i></i><i></i><i></i></div></div>'
    +'<div class="phx-hint">Scroll</div><button class="phx-skip" type="button">Skip intro</button>';
  var flash=document.createElement('div');flash.className='phx-flash';
  var track=document.createElement('div');track.className='phx-track';
  document.body.appendChild(intro);document.body.appendChild(flash);host.insertBefore(track,host.firstChild);
  return {intro:intro,gl:intro.querySelector('.phx-gl'),vf:intro.querySelector('.phx-vf'),af:intro.querySelector('.phx-af'),
    hint:intro.querySelector('.phx-hint'),skip:intro.querySelector('.phx-skip'),flash:flash,track:track,site:host};
}
function start(host,onReveal){
  var EL=build(host);
  try{ return run(EL,onReveal); }
  catch(e){ [EL.intro,EL.flash,EL.track].forEach(function(n){if(n.parentNode)n.parentNode.removeChild(n);}); return null; }
}
function run(EL,onReveal){
'use strict';
var $=function(id){return EL[id];};
function fail(m){throw new Error(m);}
if(typeof THREE==='undefined'){fail('no three');}
var renderer;
try{renderer=new THREE.WebGLRenderer({canvas:$('gl'),antialias:true});}
catch(e){fail('no webgl');}
renderer.setClearColor(0x000000,1);

var PI=Math.PI,FOV=30;
var scene=new THREE.Scene();
var camera=new THREE.PerspectiveCamera(FOV,1,1,4000);
var clamp01=function(t){return t<0?0:t>1?1:t;};
var smooth=function(t){return t*t*(3-2*t);};

/* ---------- hidden-line rendering: black occluders, bright visible edges, faint hidden edges ---------- */
var occMat=new THREE.MeshBasicMaterial({colorWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1});
var visMat=new THREE.LineBasicMaterial({color:0xffffff});
var hidMat=new THREE.LineBasicMaterial({color:0xffffff,transparent:true,opacity:.3,depthFunc:THREE.GreaterDepth,depthWrite:false});
function lineGeo(arr){var g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(arr),3));return g;}
function mkObj(occ,lines){
  var g=new THREE.Group(),m=new THREE.Mesh(occ,occMat),h=new THREE.LineSegments(lines,hidMat),v=new THREE.LineSegments(lines,visMat);
  m.renderOrder=0;h.renderOrder=1;v.renderOrder=2;
  m.frustumCulled=h.frustumCulled=v.frustumCulled=false;
  g.add(m);g.add(h);g.add(v);scene.add(g);return g;
}

/* ---------- surfaces of revolution (lens barrels, rings, dials, buttons) ---------- */
var SEG=48;
function buildLathe(prof,ridges,mer){
  var np=prof.length,pos=[],idx=[],i,j,a;
  for(i=0;i<np;i++)for(j=0;j<=SEG;j++){a=j/SEG*PI*2;pos.push(prof[i][0]*Math.cos(a),prof[i][0]*Math.sin(a),prof[i][1]);}
  for(i=0;i<np-1;i++)for(j=0;j<SEG;j++){var p0=i*(SEG+1)+j,p1=p0+1,p2=p0+SEG+1,p3=p2+1;idx.push(p0,p1,p2,p1,p3,p2);}
  var occ=new THREE.BufferGeometry();occ.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));occ.setIndex(idx);
  var ln=[];
  function pt(i,j){var k=(i*(SEG+1)+j)*3;return [pos[k],pos[k+1],pos[k+2]];}
  for(i=0;i<np;i++){if(prof[i][0]<.002)continue;for(j=0;j<SEG;j++){ln.push.apply(ln,pt(i,j));ln.push.apply(ln,pt(i,j+1));}}
  mer=mer==null?8:mer;
  for(var m=0;m<mer;m++){j=Math.round(m*SEG/mer);for(i=0;i<np-1;i++){if(prof[i][0]<.002&&prof[i+1][0]<.002)continue;ln.push.apply(ln,pt(i,j));ln.push.apply(ln,pt(i+1,j));}}
  (ridges||[]).forEach(function(r){for(var k=0;k<r.n;k++){var aa=k/r.n*PI*2,c=Math.cos(aa)*r.r,s=Math.sin(aa)*r.r;ln.push(c,s,r.z0,c,s,r.z1);}});
  return {occ:occ,lines:lineGeo(ln)};
}
function grooved(n,dep){var p=[[0,-.5],[1,-.5]],k,g=.014;for(k=1;k<=n;k++){var zc=-.5+k/(n+1);p.push([1,zc-g],[1-dep,zc-g],[1-dep,zc+g],[1,zc+g]);}p.push([1,.5],[0,.5]);return p;}
function ribbed(inner,z0,z1,dep){return [[1,-.5],[1,z0],[1-dep,z0],[1-dep,z1],[1,z1],[1,.5],[inner,.5],[inner,-.5],[1,-.5]];}
var LG={};
LG.bayonet=buildLathe([[1,-.5],[1,.5],[.86,.5],[.86,.2],[.8,.2],[.8,-.1],[.74,-.1],[.74,-.5],[1,-.5]],[],8);
LG.rearBarrel=buildLathe(grooved(2,.035),[],8);
LG.zoom=buildLathe(ribbed(.8,-.42,.42,.035),[{r:.975,n:90,z0:-.42,z1:.42}],0);
LG.window=buildLathe([[1,-.5],[1,.5],[.82,.5],[.82,-.5],[1,-.5]],[],8);
LG.focus=buildLathe(ribbed(.8,-.4,.4,.03),[{r:.98,n:96,z0:-.4,z1:.4}],0);
LG.frontBarrel=buildLathe(grooved(7,.03),[],8);
LG.disc=buildLathe([[0,-.5],[.7,-.5],[1,-.3],[1,.3],[.7,.5],[0,.5]],[],6);
LG.lens=buildLathe([[0,-.5],[.4,-.46],[.8,-.32],[1,-.2],[1,.2],[.8,.32],[.4,.46],[0,.5]],[],6);
LG.hood=buildLathe([[1,-.5],[1,.5],[.94,.5],[.94,.38],[.9,.38],[.9,-.5],[1,-.5]],[],12);
LG.dial=buildLathe([[0,-.5],[1,-.5],[1,.36],[.93,.5],[0,.5]],[{r:1,n:60,z0:-.5,z1:.36}],0);
LG.button=buildLathe([[0,-.5],[1,-.5],[1,-.15],[.68,-.15],[.68,.36],[.6,.5],[0,.5]],[],8);
LG.lug=buildLathe([[1,-.5],[1,.5],[.5,.5],[.5,-.5],[1,-.5]],[],8);
LG.coil=buildLathe([[1,-.5],[1,.5],[.5,.5],[.5,-.5],[1,-.5]],[],0);
LG.cup=buildLathe([[1,-.5],[1,.5],[.74,.5],[.74,.28],[.56,.28],[.56,-.5],[1,-.5]],[],12);


/* ---------- boxes with a flat rounded-rectangle plan, small edge fillets, and dimensions that change every frame ---------- */
var NC=10,NJ=4*(NC+1),CSj=[],SNj=[],JC=[],ii,jj,cc;
for(cc=0;cc<4;cc++)for(jj=0;jj<=NC;jj++){var an=cc*PI/2+jj/NC*PI/2;CSj.push(Math.cos(an));SNj.push(Math.sin(an));JC.push(cc);}
CSj.push(CSj[0]);SNj.push(SNj[0]);JC.push(0);
var NODES=[];
function nd(t,o,zi,zr){NODES.push({t:t,o:o,zi:zi,zr:zr});}
nd(0,0,-1,-1);nd(.34,0,-1,-1);nd(.67,0,-1,-1);
for(ii=0;ii<=4;ii++){var th=ii/4*PI/2;nd(1,Math.sin(th),-1,-Math.cos(th));}
for(ii=4;ii>=0;ii--){var th2=ii/4*PI/2;nd(1,Math.sin(th2),1,Math.cos(th2));}
nd(.67,0,1,1);nd(.34,0,1,1);nd(0,0,1,1);
var NS=NODES.length,W1=NJ+1;
function PBox(det){
  var nd=det?det.length/3:0,pos=new Float32Array(NS*W1*3),idx=[],i,j,pr=[];
  for(i=0;i<NS-1;i++)for(j=0;j<NJ;j++){var p0=i*W1+j,p2=p0+W1;idx.push(p0,p0+1,p2,p0+1,p2+1,p2);}
  [3,7,8,12].forEach(function(r){for(j=0;j<NJ;j++)pr.push(r*W1+j,r*W1+j+1);});
  for(var c=0;c<4;c++)[0,NC/2,NC].forEach(function(k){var jv=c*(NC+1)+k;for(i=3;i<12;i++)pr.push(i*W1+jv,(i+1)*W1+jv);});
  var lnPos=new Float32Array((pr.length+nd)*3);
  var occ=new THREE.BufferGeometry();occ.setAttribute('position',new THREE.BufferAttribute(pos,3));occ.setIndex(idx);
  var lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.BufferAttribute(lnPos,3));
  function update(d,r){
    var w=d[0],h=d[1],t=d[2],m=Math.min(w,h)/2;
    var rf=Math.max(0,Math.min(r[1],t/2,m)),rr=Math.max(Math.min(r[0],m),rf),a=w/2-rf,b=h/2-rf,ri=rr-rf,T=t/2-rf,n,k=0;
    for(i=0;i<NS;i++){n=NODES[i];var z=n.zi*T+n.zr*rf;
      for(j=0;j<W1;j++){
        var c2=JC[j],cx=(c2===0||c2===3)?a-ri:-(a-ri),cy=c2<2?b-ri:-(b-ri),cs=CSj[j],sn=SNj[j];
        pos[k++]=n.t*(cx+ri*cs)+n.o*rf*cs;pos[k++]=n.t*(cy+ri*sn)+n.o*rf*sn;pos[k++]=z;
      }}
    for(i=0;i<pr.length;i++){var s=pr[i]*3;lnPos[i*3]=pos[s];lnPos[i*3+1]=pos[s+1];lnPos[i*3+2]=pos[s+2];}
    for(i=0;i<nd;i++){var o3=(pr.length+i)*3,f=det[i*3+2];lnPos[o3]=det[i*3]*w;lnPos[o3+1]=det[i*3+1]*h;lnPos[o3+2]=f*(t/2+.02);}
    occ.attributes.position.needsUpdate=true;lg.attributes.position.needsUpdate=true;
  }
  return {occ:occ,lines:lg,update:update};
}


/* ---------- fine detail drawn on the face of a part (components, screws, labels, pads) in the part's own plan coordinates ---------- */
function RNG(seed){var a=seed>>>0;return function(){a=a+0x6D2B79F5|0;var t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
function DT(face){
  var S=[],o={};
  o.line=function(a,b,c,d){S.push(a,b,c,d);};
  o.rect=function(cx,cy,w,h){var x0=cx-w/2,x1=cx+w/2,y0=cy-h/2,y1=cy+h/2;o.line(x0,y0,x1,y0);o.line(x1,y0,x1,y1);o.line(x1,y1,x0,y1);o.line(x0,y1,x0,y0);};
  o.rr=function(cx,cy,w,h,r){
    r=Math.min(r,w/2,h/2);if(r<.2){o.rect(cx,cy,w,h);return;}
    var pts=[],c=[[cx+w/2-r,cy+h/2-r,0],[cx-w/2+r,cy+h/2-r,PI/2],[cx-w/2+r,cy-h/2+r,PI],[cx+w/2-r,cy-h/2+r,1.5*PI]],i,k;
    c.forEach(function(q){for(k=0;k<=3;k++){var a=q[2]+k/3*PI/2;pts.push([q[0]+r*Math.cos(a),q[1]+r*Math.sin(a)]);}});
    for(i=0;i<pts.length;i++){var p=pts[i],q2=pts[(i+1)%pts.length];o.line(p[0],p[1],q2[0],q2[1]);}
  };
  o.circ=function(cx,cy,r,n){n=n||16;for(var i=0;i<n;i++){var a=i/n*2*PI,b=(i+1)/n*2*PI;o.line(cx+r*Math.cos(a),cy+r*Math.sin(a),cx+r*Math.cos(b),cy+r*Math.sin(b));}};
  o.ticks=function(x0,y0,x1,y1,step,len,nx,ny){var n=Math.max(1,Math.floor(Math.hypot(x1-x0,y1-y0)/step));for(var i=0;i<=n;i++){var t=i/n,x=x0+(x1-x0)*t,y=y0+(y1-y0)*t;o.line(x,y,x+nx*len,y+ny*len);}};
  o.text=function(cx,cy,w,rows,rng,gap){
    for(var r=0;r<rows;r++){var y=cy-r*gap,x=cx-w/2,end=cx+w/2*(.55+.45*rng());
      while(x<end){var l=.5+rng()*1.8;o.line(x,y,Math.min(x+l,end),y);x+=l+.45;}}
  };
  o.done=function(w,h){var fs=Array.isArray(face)?face:[face],out=new Float32Array(S.length/4*6*fs.length),i,k=0,q;
    for(q=0;q<fs.length;q++)for(i=0;i<S.length;i+=4){out[k++]=S[i]/w;out[k++]=S[i+1]/h;out[k++]=fs[q];out[k++]=S[i+2]/w;out[k++]=S[i+3]/h;out[k++]=fs[q];}
    return out;};
  o.dashrr=function(cx,cy,w,h,r,dash,gap){
    r=Math.min(r,w/2,h/2);var pts=[],c=[[cx+w/2-r,cy+h/2-r,0],[cx-w/2+r,cy+h/2-r,PI/2],[cx-w/2+r,cy-h/2+r,PI],[cx+w/2-r,cy-h/2+r,1.5*PI]],i,k,L=[0],tot=0;
    c.forEach(function(q){for(k=0;k<=6;k++){var a=q[2]+k/6*PI/2;pts.push([q[0]+r*Math.cos(a),q[1]+r*Math.sin(a)]);}});pts.push(pts[0]);
    for(i=1;i<pts.length;i++){tot+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);L.push(tot);}
    function at(d){var j=1;while(j<L.length-1&&L[j]<d)j++;var t=(d-L[j-1])/Math.max(1e-6,L[j]-L[j-1]);return [pts[j-1][0]+(pts[j][0]-pts[j-1][0])*t,pts[j-1][1]+(pts[j][1]-pts[j-1][1])*t];}
    for(var d0=0;d0<tot-dash;d0+=dash+gap){var p=at(d0),q2=at(d0+dash);o.line(p[0],p[1],q2[0],q2[1]);}
  };
  return o;
}
/* logic board: components packed around the chips, shield cans, pad rows, traces, screw holes */
function dBoard(w,h,chips,seed){
  var d=DT(1),rng=RNG(seed),comps=[],i,j,t,sz=[[.6,.3],[.9,.45],[1.2,.6],[1.6,.8],[2.4,1.2],[.45,.45],[3,1.5]];
  d.rr(0,0,w-.7,h-.7,2);
  chips.forEach(function(c){
    d.rect(c.cx,c.cy,c.w+1.4,c.h+1.4);
    d.ticks(c.cx-c.w/2-.7,c.cy+c.h/2+.7,c.cx+c.w/2+.7,c.cy+c.h/2+.7,.7,.35,0,1);
    d.ticks(c.cx-c.w/2-.7,c.cy-c.h/2-.7,c.cx+c.w/2+.7,c.cy-c.h/2-.7,.7,.35,0,-1);
  });
  function free(x,y,a,b){
    if(Math.abs(x)+a/2>w/2-.9||Math.abs(y)+b/2>h/2-.9)return false;
    for(var k=0;k<chips.length;k++){var c=chips[k];if(Math.abs(x-c.cx)<(a+c.w)/2+1.5&&Math.abs(y-c.cy)<(b+c.h)/2+1.5)return false;}
    for(k=0;k<comps.length;k++){var q=comps[k];if(Math.abs(x-q[0])<(a+q[2])/2+.18&&Math.abs(y-q[1])<(b+q[3])/2+.18)return false;}
    return true;
  }
  for(t=0;t<4000&&comps.length<420;t++){
    var x,y,c2;
    if(rng()<.7){c2=chips[Math.floor(rng()*chips.length)];x=c2.cx+(rng()-.5)*(c2.w+8);y=c2.cy+(rng()-.5)*(c2.h+8);}else{x=(rng()-.5)*w;y=(rng()-.5)*h;}
    var s2=sz[Math.floor(rng()*sz.length)],a=s2[0],b=s2[1];if(rng()<.5){var tmp=a;a=b;b=tmp;}
    if(free(x,y,a,b)){comps.push([x,y,a,b]);d.rect(x,y,a,b);if(a>1.4||b>1.4){d.line(x-a/2+.3,y,x+a/2-.3,y);}}
  }
  for(i=0;i<5;i++){var cx=(rng()-.5)*(w-8),cy=(rng()-.5)*(h-12);if(free(cx,cy,5,4)){d.rr(cx,cy,5,4,.5);d.rect(cx,cy,4,3);comps.push([cx,cy,5,4]);}}
  for(i=0;i<14;i++){var p=chips[Math.floor(rng()*chips.length)],q=chips[Math.floor(rng()*chips.length)];d.line(p.cx,p.cy+p.h/2+.7,p.cx,q.cy);d.line(p.cx,q.cy,q.cx,q.cy);}
  [[-w/2+2,h/2-2],[w/2-2,h/2-2],[w/2-2,-h/2+2],[-w/2+2,-h/2+2],[w/2-2,0]].forEach(function(s3){d.circ(s3[0],s3[1],1.1,10);d.circ(s3[0],s3[1],.55,8);});
  d.rect(0,h/2-1.6,w*.55,1.6);d.ticks(-w*.25,h/2-2.4,w*.25,h/2-2.4,.5,.5,0,-1);
  return d.done(w,h);
}
function dChip(w,h,seed){
  var d=DT([1,-1]),rng=RNG(seed),m=Math.min(w,h);
  d.rr(0,0,w-.7,h-.7,.4);
  if(m>6){d.rect(0,0,w*.6,h*.6);d.rect(-w*.1,h*.08,w*.28,h*.28);d.line(-w/2+.4,h/2-1.2,-w/2+1.4,h/2-.2);
    for(var i=0;i<12;i++){var x=-w*.3+rng()*w*.6,y=-h*.3+rng()*h*.6;d.line(x,y,x+.8,y);}}
  else if(m>3){d.rect(0,0,w*.55,h*.55);}
  d.ticks(-w/2+.5,h/2-.35,w/2-.5,h/2-.35,.7,.3,0,-1);d.ticks(-w/2+.5,-h/2+.35,w/2-.5,-h/2+.35,.7,.3,0,1);
  d.circ(0,0,m*.3,14);d.circ(0,0,m*.4,16);
  return d.done(w,h);
}
function dBattery(w,h,label,seed){
  var d=DT(1),rng=RNG(seed),i;
  d.rr(0,0,w-1.8,h-1.8,2.6);
  d.line(-w/2+.9,h/2-5,w/2-.9,h/2-5);d.line(-w/2+.9,-h/2+5,w/2-.9,-h/2+5);
  for(i=0;i<4;i++)d.rect(-w/2+2.2+i*(w-6)/3.4,h/2-2.6,3.4,1.5);
  d.rect(w/2-8,h/2-2.8,10,3.2);d.ticks(w/2-12.5,h/2-3.8,w/2-3.5,h/2-3.8,.9,.9,0,-1);
  for(i=0;i<3;i++)d.rr(w/2-2.2,-h*.25+i*h*.22,1.2,h*.14,.4);
  if(label){
    d.rr(0,-1,w*.84,h*.52,1.2);
    d.circ(-w*.33,h*.04,1.9,18);d.circ(-w*.33+.9,h*.04+2.1,.7,8);
    d.text(-w*.03,h*.04,w*.55,2,rng,1.9);
    d.text(0,-h*.12,w*.76,5,rng,1.6);
  }
  return d.done(w,h);
}
function dHousing(w,h){
  var d=DT(1),i;
  d.rr(0,0,w-1,h-1,6);d.rr(0,0,w-3,h-3,5);
  [[-12.1,6],[-12.1,-12]].forEach(function(c){d.circ(c[0],c[1],8,32);d.circ(c[0],c[1],7.2,32);});
  d.rr(11.4,-3.5,15.5,13,2);d.circ(5.9,8.7,2.8,12);d.circ(5.9,8.7,2.1,10);d.rect(5.7,-14.5,9.4,9.8);
  [[-w/2+3,h/2-3],[w/2-3,h/2-3],[w/2-3,-h/2+3],[-w/2+3,-h/2+3],[0,h/2-3],[0,-h/2+3]].forEach(function(c){d.circ(c[0],c[1],1.3,10);d.circ(c[0],c[1],.6,8);});
  for(i=-2;i<=2;i++)d.line(-w/2+4,i*5.5+1,-w/2+7,i*5.5+1);
  d.rect(w/2-6,h/2-5,7,3);d.ticks(w/2-9,h/2-5,w/2-3,h/2-5,.8,.6,0,-1);
  return d.done(w,h);
}
function dFrame(w,h){
  var d=DT(0),i,hs=[48,18,-12,-44];
  d.rr(0,0,w-4.4,h-4.4,8);d.rr(0,0,w-7,h-7,6.5);
  for(i=0;i<8;i++){var y2=h/2-12-i*(h-24)/7;[[-w/2+2.8],[w/2-2.8]].forEach(function(x){d.circ(x[0],y2,1.5,10);d.circ(x[0],y2,.7,8);});}
  [[-1,1],[1,1],[1,-1],[-1,-1]].forEach(function(s2){d.line(s2[0]*(w/2),s2[1]*(h/2-14),s2[0]*(w/2-2.2),s2[1]*(h/2-14));d.line(s2[0]*(w/2-14),s2[1]*(h/2),s2[0]*(w/2-14),s2[1]*(h/2-2.2));});
  d.rr(0,-h/2+2,10,3.6,1);
  for(i=-5;i<=5;i++)if(i)d.circ(i*1.5+Math.sign(i)*6,-h/2+2.2,.4,5);
  return d.done(w,h);
}
function dBackGlass(w,h){
  var d=DT(0),i;
  d.rr(0,0,w-3,h-3,8.6);
  return d.done(w,h);
}
function dDisplay(w,h){
  var d=DT(-1),i;
  d.rr(0,0,w-3,h-3,8.6);d.rr(0,0,w-1.6,h-1.6,9.4);
  d.rr(0,68.2,22,7,3.5);d.line(-4,72.5,4,72.5);
  d.rr(0,-h/2+7,19,9,1);d.ticks(-8.5,-h/2+7,8.5,-h/2+7,.7,3.6,0,1);
  return d.done(w,h);
}
function dOled(w,h){
  var d=DT(0),i;
  d.rr(0,0,w-1.6,h-1.6,8);
  d.rr(0,-h/2+4,22,5,1);
  return d.done(w,h);
}
function dMesh(w,h,seed){
  var d=DT([1,-1]),c=Math.max(2,Math.floor(w/1.5)),r=Math.max(1,Math.floor(h/1.5)),i,j;
  d.rr(0,0,w-.8,h-.8,.8);
  for(i=0;i<c;i++)for(j=0;j<r;j++)d.rect(-w/2+.9+i*(w-1.8)/Math.max(1,c-1),-h/2+.9+j*(h-1.8)/Math.max(1,r-1),.5,.5);
  return d.done(w,h);
}
function dTaptic(w,h){
  var d=DT([1,-1]);
  d.rr(0,0,w-.8,h-.8,1.2);d.rr(0,0,w-3,h-2,1);d.circ(0,0,h*.32,16);d.circ(0,0,h*.2,12);
  d.rect(-w*.34,0,w*.14,h*.55);d.rect(w*.34,0,w*.14,h*.55);d.ticks(-w/2+1,h/2-.6,w/2-1,h/2-.6,.8,.4,0,-1);
  return d.done(w,h);
}
function dUsb(w,h){
  var d=DT([1,-1]),i;
  d.rr(0,0,w-.8,h-.8,.8);d.rr(0,0,w*.62,h*.42,h*.2);
  for(i=0;i<12;i++){var x=-w*.24+i*w*.48/11;d.line(x,-h*.12,x,h*.12);}
  d.circ(-w/2+1.3,0,.5,6);d.circ(w/2-1.3,0,.5,6);
  return d.done(w,h);
}
function dTD(w,h){
  var d=DT([1,-1]);
  d.rr(0,0,w-.8,h-.8,1.5);d.rect(-7.3,0,4.6,3.6);d.circ(-.9,0,1.9,12);d.circ(-.9,0,1.1,8);d.circ(6.8,0,3.4,16);d.circ(6.8,0,2.2,12);d.rect(-3.4,-1.8,1,1);
  d.ticks(-w/2+1,-h/2+.4,w/2-1,-h/2+.4,.9,.5,0,1);
  return d.done(w,h);
}
function dTop(w,h,seed){
  var d=DT([1,-1]),rng=RNG(seed),i;
  d.rr(0,0,w-.8,h-.8,1.5);d.rr(-w*.15,h*.18,w*.5,h*.46,1);
  for(i=0;i<8;i++)d.line(-w*.4,h*.18+(i-3.5)*.9,w*.1,h*.18+(i-3.5)*.9);
  d.rect(w*.22,-h*.3,w*.34,h*.28);d.rect(-w*.2,-h*.34,w*.38,h*.22);
  d.circ(-w*.4,-h*.4,.9,8);d.circ(w*.38,h*.38,.9,8);
  for(i=0;i<10;i++)d.rect(-w*.4+rng()*w*.8,-h*.05+rng()*h*.1,.8,.4);
  return d.done(w,h);
}
function dSensor(w,h){
  var d=DT([1,-1]);
  d.rr(0,0,w-.6,h-.6,1);d.rect(0,0,w*.62,h*.62);d.circ(0,0,Math.min(w,h)*.22,12);
  d.ticks(-w/2+.8,h/2-.4,w/2-.8,h/2-.4,.7,.4,0,-1);d.ticks(-w/2+.8,-h/2+.4,w/2-.8,-h/2+.4,.7,.4,0,1);
  return d.done(w,h);
}
function dPeri(w,h){
  var d=DT([1,-1]),i;
  d.rr(0,0,w-.6,h-.6,2);d.circ(-w*.27,0,h*.4,18);d.circ(-w*.27,0,h*.28,14);
  d.rect(w*.17,0,w*.42,h*.7);d.line(w*.17,-h*.35,w*.17,h*.35);
  for(i=0;i<5;i++)d.line(w*.0+i*w*.09,-h*.35,w*.0+i*w*.09,h*.35);
  return d.done(w,h);
}
function dOis(w,h){
  var d=DT([1,-1]);
  d.rr(0,0,w-.4,h-.4,1.8);d.rr(0,0,w-2.4,h-2.4,1.2);d.circ(0,0,w*.3,20);
  [[-1,1],[1,1],[1,-1],[-1,-1]].forEach(function(s2){d.circ(s2[0]*(w/2-1.1),s2[1]*(h/2-1.1),.55,8);});
  return d.done(w,h);
}
function dLidar(w,h){var d=DT([1,-1]);d.rr(0,0,w-.6,h-.6,1);d.circ(-w*.22,h*.12,w*.2,12);d.circ(w*.22,h*.12,w*.2,12);d.rect(0,-h*.25,w*.7,h*.22);return d.done(w,h);}
function dFlex(w,h){var d=DT([1,-1]),i;d.rect(0,0,w-.2,h-.1);if(w>h)for(i=1;i<18;i++)d.line(-w/2+i*w/18,-h/2,-w/2+i*w/18,h/2);return d.done(w,h);}
function dShoe(w,h){
  var d=DT(-1),i;
  d.rr(0,0,w-.4,h-.4,.8);d.rect(0,0,w*.82,h*.5);d.line(-w*.41,0,w*.41,0);
  for(i=0;i<5;i++)d.rect(-w*.3+i*w*.15,h*.12,w*.07,h*.18);
  d.rect(0,-h*.3,w*.3,h*.1);
  return d.done(w,h);
}
function dGrip(w,h){
  var d=DT(1);
  d.rr(0,0,w-1.8,h-1.8,Math.min(w,h)*.22);d.dashrr(0,0,w-3.6,h-3.6,Math.min(w,h)*.2,.9,.5);
  return d.done(w,h);
}
function dTab(w,h){
  var d=DT(1),i;
  d.rr(0,0,w-.2,h-.2,.6);d.rect(0,-h*.12,w*.7,h*.55);
  for(i=0;i<3;i++)d.line(-w*.3,h*.3-i*h*.1,w*.3,h*.3-i*h*.1);
  d.line(-w/2,-h*.38,w/2,-h*.38);
  return d.done(w,h);
}
function dLcd(w,h){
  var d=DT(-1),i;
  d.rr(0,0,w-.5,h-.5,.8);d.rect(0,0,w*.86,h*.66);
  for(i=0;i<6;i++)d.rect(-w*.34+i*w*.135,h*.05,w*.07,h*.3);
  d.circ(w*.36,-h*.2,h*.12,8);d.rect(-w*.3,-h*.22,w*.3,h*.1);
  return d.done(w,h);
}
function dCushion(w,h){var d=DT([1,-1]);d.rr(0,0,w-.6,h-.6,4);d.rr(0,0,w-3,h-3,3);return d.done(w,h);}

/* ---------- extruded profile (prisms) ---------- */
function buildPoly(pts){
  var sh=new THREE.Shape(pts.map(function(p){return new THREE.Vector2(p[0],p[1]);}));
  var g=new THREE.ExtrudeGeometry(sh,{depth:1,bevelEnabled:false});
  g.rotateY(-PI/2);g.translate(.5,0,0);
  return {occ:g,lines:new THREE.EdgesGeometry(g,20)};
}
var PRISM=buildPoly([[-.5,-.5],[.5,-.5],[.5,.25],[.32,.5],[-.12,.5],[-.5,0]]);

/* ---------- every part: its pose inside the phone (A), its exploded pose (B), a swirl pose (M) and its pose in the DSLR (D) ---------- */
/* Real phone numbers (mm): body 149.6 x 71.5 x 8.25, flat titanium sides. Seen from the back, x+ is the phone's left edge (Action, Volume), x- is its right edge (Side, Camera Control). */
/* Camera plateau: a 37.5 mm rounded square. Lens rings (15.2 mm) sit 2.2 mm from the plateau edge, in two equal columns; the telephoto sits mid-height on the right with flash above and LiDAR below. */
var S=37.5,PAD=2.2,RL=7.6,CXo=S/2-PAD-RL,PXc=-12.6,PYc=53;
var L1=[PXc-CXo,PYc+CXo],L2=[PXc-CXo,PYc-CXo],L3=[PXc+CXo,PYc],FL=[PXc+CXo,PYc+12.2],LI=[PXc+CXo,PYc-12.2],MI=[PXc+1,PYc+14.6];
var LX=6,LY=-4,RY=Math.PI/2;
var ROWS=[];
function part(o){ROWS.push(o);}
function stack(c,g,bz,D){
  var K=[['L',g[0],6.7,[7.6,7.6,1.6]],['L',g[1],4.9,[6.2,6.2,4.4]],['L','disc',8.15,[6.5,6.5,.5]],['L','lens',6.6,[4.9,4.9,.7]],['L','lens',5.4,[4.6,4.6,.8]],['L','lens',4.2,[4.3,4.3,.9]]];
  K.forEach(function(k,n){part({k:k[0],g:k[1],A:[c[0],c[1],k[2]],Ad:k[3],bz:bz[n],D:D[n][0],Dd:D[n][1]});});
}
/* housing */
part({k:'R',A:[0,0,0],Ad:[71.45,149.61,8.25],Ar:[10.4,.7],det:dFrame,bz:0,D:[0,-8,0],Dd:[96,150,70],Dr:[10,7],De:[0,0,PI/2]});
part({k:'R',A:[0,0,3.85],Ad:[69.9,148.1,.5],Ar:[9.8,.2],det:dBackGlass,bz:30,D:[0,-57.2,0],Dd:[110,60,2.2],Dr:[3,.6],De:[PI/2,0,0]});
part({k:'R',A:[0,0,-3.85],Ad:[69.9,148.1,.5],Ar:[9.8,.2],det:dDisplay,bz:-46,D:[8,-8,-36.2],Dd:[82,58,2.4],Dr:[3,.8]});
part({k:'R',A:[0,0,-3.3],Ad:[67.6,146,.4],Ar:[8.8,.1],det:dOled,bz:-26,D:[LX,LY+1,12],Dd:[38,26,1.2],Dr:[.5,.4],De:[PI/4,0,0]});
part({k:'R',A:[0,68.2,-4.25],Ad:[20.5,6.2,.3],Ar:[3.1,.15],det:dShoe,bz:-60,D:[LX,66.5,-6],Dd:[22,20,3],Dr:[.8,.8],De:[PI/2,0,0]});
part({k:'R',A:[PXc,PYc,5.12],Ad:[S,S,2.05],Ar:[8.2,.5],det:dGrip,bz:38,D:[-56,-10,26],Dd:[38,92,56],Dr:[14,12]});
/* side buttons */
[[35.85,74.8-28,8.4,.9,2.4,[58,22,-34.5],[7,7,3],[3.5,.8]],
 [35.85,74.8-42.3,13,.9,2.4,[58,8,-34.5],[7,7,3],[3.5,.8]],
 [35.85,74.8-60.3,13,.9,2.4,[58,-6,-34.5],[7,7,3],[3.5,.8]],
 [-35.85,74.8-50,26,.9,2.4,[-58,-36,-34.5],[20,5,3],[2.5,.8]],
 [-35.85,74.8-98.19,17.5,.9,3.4,[58,-22,-34.5],[10,10,3],[5,.8]]].forEach(function(b){
  part({k:'R',A:[b[0],b[1],0],Ad:[b[4],b[2],b[3]],Ar:[Math.min(1.1,b[2]/2),.4],Ae:[0,RY,0],bz:0,D:b[5],Dd:b[6],Dr:b[7]});
});
/* camera stacks */
stack(L1,['bayonet','rearBarrel'],[72,62,82,52,44,36],[[[LX,LY,38.5],[33,33,7]],[[LX,LY,52],[38,38,20]],[[LX,LY,131],[33,33,3]],[[LX,LY,124],[32,32,6]],[[LX,LY,115],[31,31,7]],[[LX,LY,105],[30,30,8]]]);
stack(L2,['zoom','focus'],[72,62,82,52,44,36],[[[LX,LY,77],[42,42,30]],[[LX,LY,109],[41.5,41.5,22]],[[LX,LY,139],[36,36,2.2]],[[LX,LY,94],[28,28,7]],[[LX,LY,85],[26,26,6]],[[LX,LY,76],[24,24,6]]]);
stack(L3,['window','frontBarrel'],[72,62,82,52,44,36],[[[LX,LY,95],[40.5,40.5,6]],[[LX,LY,129],[39,39,18]],[[LX,LY,41.5],[28,28,2]],[[LX,LY,67],[26,26,7]],[[LX,LY,57],[29,29,6]],[[LX,LY,48],[30,30,5]]]);
/* Inside the phone, laid out from the front-on internal view you sent (battery on the right, logic board strip on the left, camera housing at the top).
   Image pixel (px,py) of that 316 x 632 picture maps to phone coordinates: X = -(px-158)*.226, Y = (316-py)*.2367 (mirrored, because we start from the back). */
var fx=function(p){return -(p-158)*.226;},fy=function(p){return (316-p)*.2367;};
function box(x0,y0,x1,y1){return {c:[fx((x0+x1)/2),fy((y0+y1)/2)],w:(x1-x0)*.226,h:(y1-y0)*.2367};}
function inner(bx,z,t,rr,rf,bz,D,Dd,Dr,De,det){part({k:'R',A:[bx.c[0],bx.c[1],z],Ad:[bx.w,bx.h,t],Ar:[rr,rf],det:det,bz:bz,D:D,Dd:Dd,Dr:Dr,De:De||null});}
/* camera sensors, the periscope telephoto body and the stabiliser behind each lens */
part({k:'R',A:[L1[0],L1[1],.6],Ad:[10,10,.6],Ar:[1,.2],det:dSensor,bz:20,D:[LX,LY,-9],Dd:[36,24,1.6],Dr:[.8,.4]});
part({k:'R',A:[L2[0],L2[1],.6],Ad:[9,9,.6],Ar:[1,.2],det:dSensor,bz:14,D:[LX,-40,14],Dd:[26,6,12],Dr:[1.5,1.5]});
inner(box(117,66,182,118),.9,1.6,2,.3,8,[LX,36,-4],[14,4,8],[1,1],null,dPeri);
part({k:'R',A:[L1[0],L1[1],1.5],Ad:[12.5,12.5,1.6],Ar:[1.8,.4],det:dOis,bz:16,D:[LX,LY,.5],Dd:[50,34,5],Dr:[3,1.5]});
/* camera housing, LiDAR module, TrueDepth module and the top speaker/antenna module */
inner(box(95,5,305,150),2.2,2.4,6,.5,22,[LX,LY,12],[70,52,38],[4,2],null,dHousing);
inner(box(155,140,195,180),.6,1.2,1.2,.3,18,[LX,44,-20],[22,10,14],[1,.6],null,dLidar);
inner(box(115,14,215,32),-1.6,2.4,2.5,.3,-14,[LX,LY-26,10],[36,8,16],[1,.6],null,dTD);
inner(box(20,22,92,118),-1.2,2.6,2,.4,-10,[50,10,-10],[14,24,16],[2,1],null,function(w,h){return dTop(w,h,7);});
/* logic board strip and its chips */
var BB=box(20,168,108,455);
inner(BB,-1.2,1.2,3,.3,12,[0,-6,-27],[40,95,2.4],[2,.8],[0,0,PI/2],function(w,h){
  var chips=CHB.slice(0,10).map(function(q){var c=box(q[0],q[1],q[2],q[3]);return {cx:c.c[0]-BB.c[0],cy:c.c[1]-BB.c[1],w:c.w,h:c.h};});
  return dBoard(w,h,chips,11);
});
/* battery: an L, wide at the bottom, plus the rounded cushion in its notch */
inner(box(118,200,305,460),0,3.6,3,.8,6,[-56,-6,18],[30,72,32],[8,6],null,function(w,h){return dBattery(w,h,false,21);});
inner(box(28,460,305,600),0,3.6,3,.8,4,[-56,-50,18],[30,12,32],[4,3],null,function(w,h){return dBattery(w,h,true,22);});
inner(box(66,430,150,500),-.6,2.2,4,.6,2,[-24,-30,-12],[20,18,12],[3,2],null,dCushion);
part({k:'L',g:'coil',A:[0,-8,2.7],Ad:[23,23,.5],bz:24,D:[-50,-26,-37.5],Dd:[17,17,5]});
/* bottom row: Taptic Engine, USB-C connector, speaker */
inner(box(30,605,125,630),0,3.4,1.5,.5,10,[54,41.3,6],[24,14,3],[1,.6],[PI/2,0,0],dLcd);
inner(box(140,605,210,630),0,3,1.5,.5,-4,[68,0,-8],[10,36,24],[2,1],null,dUsb);
inner(box(232,605,297,630),-.1,3.4,1.5,.5,-8,[60,-14,0],[20,36,4],[1.5,1],null,function(w,h){return dMesh(w,h,3);});
part({k:'R',A:[0,-64.4,-2.2],Ad:[48,2.4,.3],Ar:[.3,.1],det:dFlex,bz:14,D:[0,-40,-22],Dd:[100,6,.8],Dr:[.3,.2]});
part({k:'R',A:[3,33,-.3],Ad:[18,3,.3],Ar:[.3,.1],det:dFlex,bz:10,D:[LX,LY,-18],Dd:[30,22,.8],Dr:[.4,.2]});
part({k:'R',A:[0,72.4,2.4],Ad:[40,1.8,.5],Ar:[.5,.2],det:dFlex,bz:28,D:[0,38.6,-20],Dd:[60,2,10],Dr:[.5,.4]});
part({k:'R',A:[12.5,43.5,-1.9],Ad:[6,4,.6],Ar:[.5,.2],det:dSensor,bz:16,D:[-30,22,-20],Dd:[10,6,3],Dr:[.8,.4]});
part({k:'R',A:[19.5,43.5,-1.9],Ad:[6,4,.6],Ar:[.5,.2],det:dSensor,bz:16,D:[30,22,-20],Dd:[10,6,3],Dr:[.8,.4]});
/* two battery pull tabs become the side port doors */
part({k:'R',A:[-24,-60,-1.9],Ad:[3,8,.4],Ar:[.3,.1],det:dTab,bz:6,D:[76.5,16,-8],Dd:[14,14,3],Dr:[2,.8],De:[0,RY,0]});
part({k:'R',A:[24,-60,-1.9],Ad:[3,8,.4],Ar:[.3,.1],det:dTab,bz:6,D:[76.5,-22,10],Dd:[10,14,3],Dr:[2,.8],De:[0,RY,0]});
/* chips on the board: A18 Pro with its memory, modem, RF and power chips; they become the camera's buttons */
var CHB=[[35,220,100,285],[42,300,80,345],[30,175,70,215],[72,175,108,210],[40,350,90,395],[40,400,66,440],[74,400,98,440],[22,225,34,285],[95,225,106,285],[22,300,36,345],[22,88,46,110]];
var CH=[[-46,26,-36.5,[8,8,3],[4,.8]],[-46,12,-36.5,[8,8,3],[4,.8]],[-46,-2,-36.5,[8,8,3],[4,.8]],[-46,-16,-36.5,[8,8,3],[4,.8]],
 [-10,-47,-36.5,[10,6,3],[2,.8]],[14,-47,-36.5,[10,6,3],[2,.8]],
 [-50,41.5,10,[7,7,3],[3.5,.8],1],[-40,41.5,10,[7,7,3],[3.5,.8],1],[-50,41.5,-10,[7,7,3],[3.5,.8],1],[28,41.5,12,[6,6,3],[3,.8],1],
 [58,36,-36.5,[7,7,3],[3.5,.8]]];
CHB.forEach(function(q,n){var c=CH[n];
  inner(box(q[0],q[1],q[2],q[3]),n===10?-1.5:-.2,n===10?.6:.8,.6,.15,14+n*.8,[c[0],c[1],c[2]],c[3],c[4],c[5]?[PI/2,0,0]:null,function(w,h){return dChip(w,h,30+n);});
});
/* the TrueDepth sensors: the small blue one becomes the viewfinder prism, the other two become relay lenses inside it */
part({k:'P',A:[fx(130),fy(22),-1.4],Ad:[5,4.5,2.4],bz:18,D:[LX,51,-4],Dd:[66,26,54]});
part({k:'L',g:'lens',A:[fx(155),fy(25),-1.4],Ad:[2.4,2.4,1.2],bz:-18,D:[LX,50,-26],Dd:[9,9,3]});
part({k:'L',g:'lens',A:[fx(192),fy(22),-1.4],Ad:[4,4,1.4],bz:-22,D:[LX,50,-18],Dd:[11,11,3]});
/* flash, LiDAR window, microphone */
part({k:'L',g:'dial',A:[FL[0],FL[1],6.6],Ad:[2.8,2.8,.7],bz:62,D:[58,44,-8],Dd:[14,14,9],De:[PI/2,0,0]});
part({k:'L',g:'hood',A:[LI[0],LI[1],6.6],Ad:[2.9,2.9,.7],bz:62,D:[LX,LY,159],Dd:[47,47,42]});
part({k:'L',g:'cup',A:[MI[0],MI[1],6.6],Ad:[.6,.6,.5],bz:62,D:[LX,48,-39],Dd:[11,11,9]});
/* five screws on the board and housing */
[[25,160,'button',[-60,41.5,16],[7,7,6],[PI/2,0,0]],[100,160,'lug',[-77,32,-18],[4.5,4.5,7],[0,PI/2,0]],[100,442,'lug',[77,32,-18],[4.5,4.5,7],[0,PI/2,0]],[28,442,'button',[LX+43,LY-4,37.5],[3.8,3.8,5]],[97,302,'button',[-40,6,36.5],[3.2,3.2,4]]].forEach(function(q){
  part({k:'L',g:q[2],A:[fx(q[0]),fy(q[1]),1.8],Ad:[1.6,1.6,1.6],bz:50,D:q[3],Dd:q[4],De:q[5]||null});
});
var N=ROWS.length;

function eq(a){return new THREE.Quaternion().setFromEuler(new THREE.Euler(a?a[0]:0,a?a[1]:0,a?a[2]:0));}
var CEN=[LX,0,60],SW=1.25,csw=Math.cos(SW),ssw=Math.sin(SW);
var parts=ROWS.map(function(r,i){
  var o={i:i,kind:r.k};
  if(r.k==='R'){o.rb=PBox(r.det?r.det(r.Ad[0],r.Ad[1]):null);o.g=mkObj(o.rb.occ,o.rb.lines);}
  else{var geo=r.k==='L'?LG[r.g]:PRISM;o.g=mkObj(geo.occ,geo.lines);}
  var Ar=r.Ar||[0,0],Dr=r.Dr||[0,0];
  o.q0=eq(r.Ae);o.q3=eq(r.De);o.qq=new THREE.Quaternion();o.qs=new THREE.Quaternion();
  var A=r.A.concat(r.Ad,Ar),B=[r.A[0],r.A[1],r.bz].concat(r.Ad,Ar),D=r.D.concat(r.Dd,Dr);
  /* swirl pose: the final arrangement turned about the vertical axis and pushed outwards, sizes half way between */
  var dx=D[0]-CEN[0],dz=D[2]-CEN[2],push=1.18+.18*Math.sin(i*2.1);
  var M=[CEN[0]+(dx*csw+dz*ssw)*push,D[1]*1.05+22*Math.sin(i*1.7+.4),CEN[2]+(-dx*ssw+dz*csw)*push];
  for(var m=3;m<8;m++)M.push(Math.sqrt(Math.max(.05,B[m])*Math.max(.05,D[m])));
  o.Y=[A,B,M,D];o.vec=[0,0,0,0,0,0,0,0];
  return o;
});
var kk=function(o){var z=o.Y[1][2];return z<-20?100-z:z;};
parts.slice().sort(function(a,b){return kk(b)-kk(a)||a.i-b.i;}).forEach(function(o,rk){
  var f=rk/(N-1);o.s0=.15+.13*f;o.tB=o.s0+.13;o.tD=.80+.08*f;o.tM=o.tB+.5*(o.tD-o.tB);o.T=[o.s0,o.tB,o.tM,o.tD];
});

/* ---------- smooth motion: cubic Hermite through the knots (Catmull-Rom tangents), no stops in between ---------- */
function herm(T,Y,t,out){
  var n=T.length,m=out.length,i;
  if(t<=T[0]){for(i=0;i<m;i++)out[i]=Y[0][i];return;}
  if(t>=T[n-1]){for(i=0;i<m;i++)out[i]=Y[n-1][i];return;}
  var k=0;while(t>=T[k+1])k++;
  var h=T[k+1]-T[k],s=(t-T[k])/h,s2=s*s,s3=s2*s;
  var h00=2*s3-3*s2+1,h10=s3-2*s2+s,h01=-2*s3+3*s2,h11=s3-s2;
  for(i=0;i<m;i++){
    var m0=k===0?0:(Y[k+1][i]-Y[k-1][i])/(T[k+1]-T[k-1]);
    var m1=k+1===n-1?0:(Y[k+2][i]-Y[k][i])/(T[k+2]-T[k]);
    out[i]=h00*Y[k][i]+h10*h*m0+h01*Y[k+1][i]+h11*h*m1;
  }
}
var clamp01=function(t){return t<0?0:t>1?1:t;};
var Yax=new THREE.Vector3(0,1,0),spinQ=new THREE.Quaternion();
function updPart(o,p){
  herm(o.T,o.Y,p,o.vec);
  var v=o.vec,e=clamp01((p-o.tB)/(o.tD-o.tB));e=e*e*e*(e*(e*6-15)+10);
  o.qq.copy(o.q0).slerp(o.q3,e);
  spinQ.setFromAxisAngle(Yax,SW*4*e*(1-e)+PI*2*e);o.qq.premultiply(spinQ);
  o.g.position.set(v[0],v[1],v[2]);o.g.quaternion.copy(o.qq);
  var d0=Math.max(v[3],.05),d1=Math.max(v[4],.05),d2=Math.max(v[5],.05);
  if(o.kind==='R'){o.g.scale.set(1,1,1);o.rb.update([d0,d1,d2],[Math.max(v[6],0),Math.max(v[7],0)]);}
  else if(o.kind==='L')o.g.scale.set(d0,d0,d2);
  else o.g.scale.set(d0,d1,d2);
}


/* ---------- camera path over the whole intro: turn the phone over, follow the parts, settle on the DSLR, swing to the front ---------- */
function fitD(w,h){var th=Math.tan(FOV*PI/360);return Math.max(h/(2*th),w/(2*th*camera.aspect))*(camera.aspect<1?1.3:1.12);}
var CT=[0,.056,.112,.208,.32,.432,.544,.64,.72,.8,.87,.93,1],CY=[],cvec=[0,0,0,0,0,0];
function buildKeys(){
  CY=[
    [0,0,0,.5,.2,fitD(85,152)],
    [0,0,0,2.1,.1,fitD(90,155)],
    [0,0,0,3.5,.12,fitD(85,152)],
    [-8,0,8,4.3,.25,fitD(130,190)],
    [-5,0,12,4.9,.3,fitD(200,195)],
    [0,6,25,5.3,-.2,fitD(300,230)],
    [0,4,55,5.9,.45,fitD(320,210)],
    [0,0,68,5.55,-.12,fitD(340,215)],
    [0,-6,62,5.78,.15,fitD(300,196)],
    [0,-6,62,5.92,.15,fitD(300,196)],
    [LX,LY,62,6.2,.05,fitD(300,200)],
    [LX,LY,62,6.2832,.02,fitD(250,172)],
    [LX,LY,62,6.2832,.02,fitD(250,172)]
  ];
}
function applyCam(p){
  herm(CT,CY,p,cvec);
  var yaw=cvec[3],pit=cvec[4],cp=Math.cos(pit),d=cvec[5];
  camera.position.set(cvec[0]+d*Math.sin(yaw)*cp,cvec[1]+d*Math.sin(pit),cvec[2]+d*Math.cos(yaw)*cp);
  camera.lookAt(cvec[0],cvec[1],cvec[2]);
}

/* ---------- scroll, focus box, flash, reveal ---------- */
var intro=$('intro'),trackEl=$('track'),flashEl=$('flash'),afEl=$('af'),vfEl=$('vf'),hintEl=$('hint'),siteEl=$('site'),root=document.documentElement;
var K0=.8,target=0,ps=0,lastDrawn=-1,last=performance.now(),on=true,revealed=false,hideT=0;
var RV=.96,UNRV=.94;
function maxScroll(){return Math.max(1,trackEl.offsetHeight-innerHeight);}
function readScroll(){if(!on||revealed)return;target=clamp01(scrollY/maxScroll());}
/* the site uses smooth scrolling; the jump back to the top must be instant */
function jumpTop(){var h=document.documentElement,pr=h.style.scrollBehavior;h.style.scrollBehavior='auto';window.scrollTo(0,0);document.body.scrollTop=0;h.scrollTop=0;h.style.scrollBehavior=pr;}
function killIntro(){
  if(!on)return;
  finish();jumpTop();if(onReveal)onReveal();
}
/* flash peaks: the intro and its scroll track are removed and the product page sits at its top */
function doReveal(){
  revealed=true;
  root.style.overflow='hidden';
  intro.style.visibility='hidden';
  if(trackEl.parentNode)trackEl.parentNode.removeChild(trackEl);
  jumpTop();
  if(onReveal)onReveal();
  flashEl.style.transition='none';flashEl.style.opacity=1;void flashEl.offsetWidth;
  flashEl.style.transition='opacity 1.25s ease .12s';flashEl.style.opacity=0;
  hideT=setTimeout(function(){root.style.overflow='';finish();},1600);
}
function finish(){
  on=false;clearTimeout(hideT);root.style.overflow='';
  [intro,flashEl,trackEl].forEach(function(n){if(n&&n.parentNode)n.parentNode.removeChild(n);});
  try{renderer.dispose();}catch(e){}
  removeEventListener('resize',resize);removeEventListener('scroll',readScroll);
}
$('skip').addEventListener('click',killIntro);
function overlay(P){
  var vf=smooth(clamp01((P-.79)/.035));vfEl.style.opacity=vf;
  var sc=2.4-1.4*smooth(clamp01((P-.81)/.075));
  var bl=(P>.89&&P<.915)?(Math.sin((P-.89)/.025*PI*3)>0?1:.15):1;
  afEl.style.opacity=vf*bl;afEl.style.transform='translate(-50%,-50%) scale('+sc+')';
  flashEl.style.setProperty('--r',(-30+160*smooth(clamp01((P-.915)/.035)))+'%');
  hintEl.style.opacity=P>.01?0:1;
}
function draw(P){
  var pa=clamp01(P/K0);
  if(P!==lastDrawn){
    parts.forEach(function(o){updPart(o,pa);});
    applyCam(P);
    var q=clamp01((pa-.7)/.2);hidMat.opacity=.3-.1*smooth(q);
    overlay(P);lastDrawn=P;
  }
  renderer.render(scene,camera);
}
function frame(now){
  if(!on)return;
  var dt=Math.min(.1,(now-last)/1000);last=now;
  if(!revealed){
    ps+=(target-ps)*(1-Math.exp(-dt*5.5));
    if(Math.abs(target-ps)<1e-5)ps=target;
    draw(ps);
    if(ps>=RV)doReveal();
  }
  requestAnimationFrame(frame);
}
function resize(){
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
  renderer.setSize(innerWidth,innerHeight,false);
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
  buildKeys();readScroll();lastDrawn=-1;
}
addEventListener('resize',resize);
addEventListener('scroll',readScroll,{passive:true});
resize();ps=target;requestAnimationFrame(frame);
return {stop:function(){if(on||intro.parentNode)finish();}};
}
window.BLPhotoIntro={start:start};
})();
