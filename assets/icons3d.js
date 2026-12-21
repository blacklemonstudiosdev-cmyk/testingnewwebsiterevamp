/* ======================================================================
   BlackLemon Studios — live 3D product icons (Three.js r128)
   Modelled from the brand's own 2D symbol artwork, in the Eminence
   material language (matte gradient + soft fresnel). Line-art symbols
   (hexagon, lemon) are extruded as HOLLOW strokes (Shape-with-holes +
   bars), not filled. One shared renderer draws every icon into its
   on-page slot — no static images.
   ====================================================================== */
(function(){
  'use strict';
  var Vc=function(THREE,c){c=new THREE.Color(c);return new THREE.Vector3(c.r,c.g,c.b);};

  function glyphMat(THREE,stops){
    return new THREE.ShaderMaterial({
      uniforms:{ uTime:{value:0}, uGlow:{value:0.32}, uWave:{value:0.0},
        uC1:{value:Vc(THREE,stops[0])}, uC2:{value:Vc(THREE,stops[1])}, uC3:{value:Vc(THREE,stops[2])} },
      vertexShader:[
        'uniform float uTime; uniform float uWave;',
        'varying vec3 vP; varying vec3 vN; varying vec3 vV;',
        'void main(){ vec3 p=position;',
        '  p.y += sin(p.x*4.2 - uTime*2.4)*0.5*uWave;',
        '  vP=p; vN=normalize(normalMatrix*normal);',
        '  vec4 mv=modelViewMatrix*vec4(p,1.0); vV=-mv.xyz;',
        '  gl_Position=projectionMatrix*mv; }'
      ].join('\n'),
      fragmentShader:[
        'uniform float uGlow; uniform vec3 uC1; uniform vec3 uC2; uniform vec3 uC3;',
        'varying vec3 vP; varying vec3 vN; varying vec3 vV;',
        'void main(){',
        '  float t=clamp((vP.x+vP.y)*0.5+0.5,0.0,1.0);',
        '  vec3 c=mix(mix(uC1,uC2,clamp(t*2.0,0.0,1.0)), mix(uC2,uC3,clamp(t*2.0-1.0,0.0,1.0)), step(0.5,t));',
        '  vec3 n=normalize(vN); vec3 v=normalize(vV);',
        '  float fr=pow(1.0-abs(dot(n,v)),2.3);',
        '  vec3 rimc=mix(uC3,vec3(1.0),0.5);',
        '  c = c*(0.9+0.28*uGlow) + fr*rimc*0.5;',
        '  gl_FragColor=vec4(c,1.0);',
        '}'
      ].join('\n')
    });
  }
  function voxelMat(THREE,color){
    return new THREE.ShaderMaterial({ uniforms:{uCol:{value:Vc(THREE,color)}},
      vertexShader:'varying vec3 vN; void main(){ vN=normalize(normalMatrix*normal); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
      fragmentShader:'uniform vec3 uCol; varying vec3 vN; void main(){ float d=0.56+0.44*max(dot(normalize(vN),normalize(vec3(0.4,0.75,0.6))),0.0); gl_FragColor=vec4(uCol*d,1.0); }'
    });
  }
  function basic(THREE,color,op){return new THREE.MeshBasicMaterial({color:new THREE.Color(color),transparent:op!=null,opacity:op==null?1:op});}

  /* ---------- shape + mesh helpers ---------- */
  function ngonPts(r,n,rot){var p=[];for(var i=0;i<n;i++){var a=(rot||0)+i/n*Math.PI*2;p.push([Math.cos(a)*r,Math.sin(a)*r]);}return p;}
  function polyShape(THREE,pts){var s=new THREE.Shape();s.moveTo(pts[0][0],pts[0][1]);for(var i=1;i<pts.length;i++)s.lineTo(pts[i][0],pts[i][1]);s.closePath();return s;}
  function rr(THREE,w,h,r){var s=new THREE.Shape(),x=-w/2,y=-h/2;
    s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);
    s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);
    s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);return s;}
  function circShape(THREE,r){var s=new THREE.Shape();s.absarc(0,0,r,0,Math.PI*2,false);return s;}
  function hexRing(THREE,rO,rI,rot){var s=polyShape(THREE,ngonPts(rO,6,rot));var hp=ngonPts(rI,6,rot);
    var h=new THREE.Path();h.moveTo(hp[0][0],hp[0][1]);for(var i=hp.length-1;i>=0;i--)h.lineTo(hp[i][0],hp[i][1]);h.closePath();s.holes.push(h);return s;}
  function halfAnnulus(THREE,rO,rI){var s=new THREE.Shape();s.moveTo(rI,0);s.lineTo(rO,0);s.absarc(0,0,rO,0,Math.PI,false);s.lineTo(-rI,0);s.absarc(0,0,rI,Math.PI,0,true);s.closePath();return s;}
  function cogShape(THREE,rO,flute,teeth,rI){var s=new THREE.Shape();
    for(var i=0;i<=teeth;i++){var a=i/teeth*Math.PI*2,r=rO-((i%2)?flute:0),x=Math.cos(a)*r,y=Math.sin(a)*r;if(i===0)s.moveTo(x,y);else s.lineTo(x,y);}s.closePath();
    var h=new THREE.Path();h.absarc(0,0,rI,0,Math.PI*2,true);s.holes.push(h);return s;}
  function ex(THREE,shape,mat,depth,bevel){depth=depth==null?0.14:depth;bevel=bevel==null?0.03:bevel;
    var g=new THREE.ExtrudeGeometry(shape,{depth:depth,bevelEnabled:bevel>0,bevelThickness:bevel,bevelSize:bevel,bevelSegments:3,curveSegments:26});
    g.translate(0,0,-depth/2);return new THREE.Mesh(g,mat);}
  function cyl(THREE,rt,rb,h,mat,seg){return new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,seg||24),mat);}
  function put(m,x,y,z,rx,ry,rz){m.position.set(x||0,y||0,z||0);if(rx)m.rotation.x=rx;if(ry)m.rotation.y=ry;if(rz)m.rotation.z=rz;return m;}
  function bar3(THREE,a,b,r,mat){var dir=new THREE.Vector3(b[0]-a[0],b[1]-a[1],(b[2]||0)-(a[2]||0)),len=dir.length()||0.001;
    var m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,len,10),mat);
    m.position.set((a[0]+b[0])/2,(a[1]+b[1])/2,((a[2]||0)+(b[2]||0))/2);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir.clone().normalize());return m;}

  /* ---------- Revisionary phoenix (real voxel art) ---------- */
  var PH={"pal":["#F2766C","#FF8F85","#FFC6A5","#2B2A2A","#FFFFFF","#FFC94D","#F2A93B","#FFE07A","#FFB870","#FFF0B3"],
    "vox":[[9,14,0],[9,13,0],[9,12,1],[9,11,1],[9,10,1],[10,14,1],[10,13,1],[10,12,1],[10,11,1],[10,10,1],[11,14,1],[11,13,1],[11,12,1],[11,11,1],[11,10,1],[12,14,1],[12,13,1],[12,12,1],[12,11,1],[12,10,1],[13,14,2],[13,13,2],[13,12,2],[13,11,1],[13,10,1],[14,14,2],[14,13,2],[14,12,2],[14,11,1],[14,10,1],[13,9,1],[13,8,1],[13,7,1],[14,9,1],[14,8,1],[14,7,1],[15,10,2],[15,9,1],[15,8,3],[15,7,4],[16,10,2],[16,9,1],[16,8,1],[16,7,1],[17,9,5],[17,8,5],[18,9,6],[18,8,5],[16,6,7],[15,6,8],[15,5,7],[14,6,1],[14,5,8],[14,4,7],[13,5,1],[13,4,8],[13,3,9],[8,12,1],[8,11,1],[7,11,1],[7,10,1],[6,11,8],[6,10,8],[5,10,8],[5,9,8],[4,9,7],[4,8,7],[3,8,7],[3,7,7],[2,7,9],[2,6,9],[8,13,1],[7,13,1],[7,12,1],[6,12,8],[5,12,8],[5,11,8],[4,11,7],[4,10,7],[12,15,6],[12,16,6],[13,16,6],[9,9,1],[10,9,1],[11,9,1],[12,9,1],[9,8,8],[10,8,8],[11,8,8],[12,8,8],[8,7,8],[9,7,8],[10,7,8],[11,7,8],[12,7,8],[8,6,7],[9,6,7],[10,6,7],[11,6,7],[7,5,7],[8,5,7],[9,5,7],[10,5,7],[7,4,9],[6,4,9]]};
  function phoenix(THREE){var g=new THREE.Group(),mats=PH.pal.map(function(c){return voxelMat(THREE,c);});
    var midX=10,midY=9.5,s=0.14,cube=new THREE.BoxGeometry(1,1,1);
    PH.vox.forEach(function(v){var m=new THREE.Mesh(cube,mats[v[2]]);m.scale.setScalar(s*1.02);m.position.set((v[0]-midX)*s,(midY-v[1])*s,0);g.add(m);});
    g.userData.mats=[];g.rotation.y=-0.5;return g;}

  /* ---------- engraved keycap ---------- */
  function letterTex(THREE,ch){var c=document.createElement('canvas');c.width=c.height=160;var x=c.getContext('2d');
    x.clearRect(0,0,160,160);x.font='700 94px "Space Grotesk",system-ui,sans-serif';x.textAlign='center';x.textBaseline='middle';
    x.fillStyle='rgba(0,0,0,0.55)';x.fillText(ch,80,84);               // recess shadow (engraved depth)
    x.fillStyle='rgba(255,255,255,0.92)';x.fillText(ch,80,79);         // legend fill
    var t=new THREE.CanvasTexture(c);return t;}
  function keycap(THREE,mat,ch,x,y){var g=new THREE.Group();
    var cap=ex(THREE,rr(THREE,0.46,0.46,0.1),mat,0.28,0.09); g.add(cap);   // big bevel -> tapered, dished edges
    var dish=new THREE.Mesh(new THREE.PlaneGeometry(0.32,0.32),new THREE.MeshBasicMaterial({map:letterTex(THREE,ch),transparent:true,depthTest:false,depthWrite:false}));
    dish.position.z=0.34; dish.renderOrder=3; g.add(dish);   // sit clearly in front of the beveled cap
    return put(g,x,y,0);}

  /* ---------- per-product builders ---------- */
  var BUILD={
    eminence:function(THREE,mat){var K=0.3225;var g=new THREE.Group();
      g.add(ex(THREE,polyShape(THREE,[[0,1],[K,K],[1,0],[K,-K],[0,-1],[-K,-K],[-1,0],[-K,K]].map(function(p){return[p[0]*1.05,p[1]*1.05];})),mat,0.16,0.06));return g;},

    // Almandine: hollow hex gem — girdle frame + lifted table frame + sloping facet spokes
    almandinepc:function(THREE,mat){var g=new THREE.Group(),rot=0;
      g.add(ex(THREE,hexRing(THREE,0.95,0.8,rot),mat,0.12,0.02));                 // girdle frame (hollow)
      var tbl=ex(THREE,hexRing(THREE,0.6,0.46,rot),mat,0.1,0.02);tbl.position.z=0.26;g.add(tbl); // table frame, lifted
      var vo=ngonPts(0.875,6,rot),vi=ngonPts(0.53,6,rot);
      for(var i=0;i<6;i++){ if(i===0) continue;   // right-hand facet line deliberately missing
        g.add(bar3(THREE,[vi[i][0],vi[i][1],0.26],[vo[i][0],vo[i][1],0],0.028,mat)); }
      return g;},

    // Lemon Studio: hollow half lemon slice — rind frame + diameter + segment dividers + core
    'lemon-studio':function(THREE,mat){var g=new THREE.Group();
      g.add(ex(THREE,halfAnnulus(THREE,0.92,0.8),mat,0.12,0.02));                 // rind (hollow)
      g.add(put(ex(THREE,rr(THREE,1.84,0.07,0.035),mat,0.1,0.02),0,0,0));         // diameter edge
      g.add(ex(THREE,halfAnnulus(THREE,0.16,0.09),mat,0.1,0.02));                 // core
      for(var i=1;i<=4;i++){var a=i/5*Math.PI;g.add(bar3(THREE,[Math.cos(a)*0.13,Math.sin(a)*0.13,0],[Math.cos(a)*0.8,Math.sin(a)*0.8,0],0.025,mat));}
      return put(g,0,-0.32,0);},

    revisionary:function(THREE){return phoenix(THREE);},

    // BL Encrypt: padlock — rounded body + shackle + real keyhole
    'bl-encrypt':function(THREE,mat){var g=new THREE.Group();
      g.add(put(ex(THREE,rr(THREE,1.0,0.82,0.2),mat,0.42,0.05),0,-0.2,0));
      var sh=new THREE.Mesh(new THREE.TorusGeometry(0.3,0.085,16,32,Math.PI),mat);put(sh,0,0.28,0);g.add(sh);
      g.add(put(cyl(THREE,0.085,0.085,0.24,mat,18),-0.3,0.16,0));g.add(put(cyl(THREE,0.085,0.085,0.24,mat,18),0.3,0.16,0));
      var plate=circShape(THREE,0.18);var kh=new THREE.Path();kh.absarc(0,0.05,0.07,0,Math.PI*2,true);plate.holes.push(kh);
      var slot=new THREE.Path();slot.moveTo(-0.035,0.03);slot.lineTo(0.035,0.03);slot.lineTo(0.06,-0.12);slot.lineTo(-0.06,-0.12);slot.closePath();plate.holes.push(slot);
      g.add(put(ex(THREE,plate,mat,0.12,0.02),0,-0.2,0.2));
      g.add(put(new THREE.Mesh(new THREE.CircleGeometry(0.18,24),basic(THREE,'#0c0c12')),0,-0.2,0.18));
      return g;},

    // Image Tailor: steel needle — lathed round shaft + point, flat eye head with oval hole
    'image-tailor':function(THREE,mat){var g=new THREE.Group();
      var V=THREE.Vector2,prof=[new V(0,-0.98),new V(0.02,-0.82),new V(0.04,-0.66),new V(0.05,-0.2),new V(0.052,0.46),new V(0.03,0.56),new V(0,0.58)];
      g.add(new THREE.Mesh(new THREE.LatheGeometry(prof,32),mat));                // round shaft + point
      var head=rr(THREE,0.17,0.42,0.085);var eye=new THREE.Path();eye.absellipse(0,0.03,0.045,0.13,0,Math.PI*2,true);head.holes.push(eye);
      var hm=ex(THREE,head,mat,0.07,0.02);hm.position.set(0,0.62,0);g.add(hm);
      return put(g,0,0,0,0,0,0.5);},

    // Nexus: Einstein ring — glowing lensed ring + bright warm core + halo + knots
    nexus:function(THREE,mat,stops){var g=new THREE.Group();
      var ringCol=stops[1];                                            // saturated accent so it reads on light + dark
      g.add(new THREE.Mesh(new THREE.TorusGeometry(0.62,0.055,22,160),basic(THREE,ringCol)));
      g.add(new THREE.Mesh(new THREE.TorusGeometry(0.62,0.14,22,160),new THREE.MeshBasicMaterial({color:new THREE.Color(mix3(THREE,ringCol,'#ffffff',0.3)),transparent:true,opacity:0.28,blending:THREE.AdditiveBlending,depthWrite:false})));
      [0.5,2.0,3.9,5.2].forEach(function(a){var k=new THREE.Mesh(new THREE.SphereGeometry(0.075,16,16),basic(THREE,mix3(THREE,ringCol,'#ffffff',0.6)));put(k,Math.cos(a)*0.62,Math.sin(a)*0.62,0.02);g.add(k);});
      g.add(new THREE.Mesh(new THREE.SphereGeometry(0.15,24,24),basic(THREE,'#ff9a44')));       // warm lensing core
      g.add(new THREE.Mesh(new THREE.SphereGeometry(0.07,16,16),basic(THREE,'#fff3d6')));
      g.userData.mats=[];g.userData.spin=true;return g;},

    // Waveform: transverse sine wave (shader-animated tube)
    waveform:function(THREE,mat){mat.uniforms.uWave.value=1.0;var g=new THREE.Group();
      var rod=new THREE.CylinderGeometry(0.07,0.07,2.2,16,160);rod.rotateZ(Math.PI/2);g.add(new THREE.Mesh(rod,mat));return g;},

    // Photography: SLR — body, pentaprism, lens with concentric grooves + knurled focus ring + glass
    photography:function(THREE,mat,stops){var g=new THREE.Group();
      g.add(ex(THREE,rr(THREE,1.34,0.72,0.12),mat,0.44,0.04));                                    // body
      g.add(put(ex(THREE,polyShape(THREE,[[-0.2,0],[0.2,0],[0.13,0.19],[-0.13,0.19]]),mat,0.3,0.02),-0.12,0.36,0.02)); // pentaprism
      g.add(put(cyl(THREE,0.1,0.1,0.09,mat,22),0.46,0.31,0.02,Math.PI/2));                        // speed dial
      g.add(put(cyl(THREE,0.065,0.065,0.09,mat,18),-0.54,0.29,0.08,Math.PI/2));                   // shutter
      g.add(put(new THREE.Mesh(new THREE.BoxGeometry(0.16,0.07,0.1),mat),-0.12,0.52,0.02));       // hot shoe
      // lens assembly (axis = +z)
      var L=new THREE.Group();
      L.add(put(cyl(THREE,0.33,0.33,0.1,mat,36),0,0,0.08,Math.PI/2));                             // mount ring
      L.add(put(ex(THREE,cogShape(THREE,0.33,0.04,64,0.24),mat,0.2,0),0,0,0.26));                 // knurled focus ring (grooves)
      L.add(put(cyl(THREE,0.27,0.3,0.08,mat,36),0,0,0.4,Math.PI/2));                              // step ring
      L.add(put(new THREE.Mesh(new THREE.TorusGeometry(0.25,0.03,14,40),mat),0,0,0.46));          // ring line
      L.add(put(new THREE.Mesh(new THREE.SphereGeometry(0.22,32,20,0,Math.PI*2,0,Math.PI*0.42),basic(THREE,'#0b0b14')),0,0,0.4,-Math.PI/2)); // front glass
      L.add(put(new THREE.Mesh(new THREE.TorusGeometry(0.17,0.02,12,36),basic(THREE,mix3(THREE,stops[2],'#6ad0ff',0.6))),0,0,0.5));        // coating glint
      put(L,0.06,-0.02,0.18);g.add(L);
      return g;},

    // The Last Keeping: WASD keycaps — tapered, dished, engraved letters
    thelastkeeping:function(THREE,mat){var g=new THREE.Group();
      g.add(keycap(THREE,mat,'W',0,0.28));g.add(keycap(THREE,mat,'A',-0.52,-0.26));
      g.add(keycap(THREE,mat,'S',0,-0.26));g.add(keycap(THREE,mat,'D',0.52,-0.26));return g;},

    // Mosaic: 2x2 rounded tiles in the brand's exact colours
    mosaic:function(THREE){var g=new THREE.Group();
      var cols=['#EE7B37','#3B5A95','#955630','#4A83ED'],pos=[[-0.42,0.42],[0.42,0.42],[-0.42,-0.42],[0.42,-0.42]];
      for(var i=0;i<4;i++){g.add(put(ex(THREE,rr(THREE,0.68,0.68,0.16),voxelMat(THREE,cols[i]),0.3,0.06),pos[i][0],pos[i][1],0));}
      g.userData.mats=[];return g;},

    // Soundly: megaphone + sound waves
    soundly:function(THREE,mat){var g=new THREE.Group();
      g.add(put(new THREE.Mesh(new THREE.CylinderGeometry(0.5,0.2,0.85,32,1,true),mat),0.12,0,0,0,0,-Math.PI/2));   // horn
      g.add(put(new THREE.Mesh(new THREE.TorusGeometry(0.5,0.045,14,36),mat),0.55,0,0,0,Math.PI/2,0));               // rim
      g.add(put(cyl(THREE,0.21,0.21,0.14,mat,24),-0.32,0,0,0,0,Math.PI/2));                                          // body
      g.add(put(new THREE.Mesh(new THREE.BoxGeometry(0.1,0.34,0.14),mat),-0.26,-0.32,0,0.0,0,0.3));                  // handle
      [0.72,0.92].forEach(function(r){g.add(put(new THREE.Mesh(new THREE.TorusGeometry(r,0.03,10,40,Math.PI*0.6),mat),0.55,0,0,0,Math.PI/2,-Math.PI*0.3));});
      return g;},

    // Outpost: binoculars
    outpost:function(THREE,mat){var g=new THREE.Group();
      [-0.3,0.3].forEach(function(x){
        g.add(put(cyl(THREE,0.27,0.31,0.72,mat,30),x,0,0,Math.PI/2));            // barrel (axis -> z)
        g.add(put(new THREE.Mesh(new THREE.TorusGeometry(0.21,0.045,14,30),mat),x,0,0.37));   // objective lens
        g.add(put(cyl(THREE,0.15,0.19,0.16,mat,22),x,0,-0.42,Math.PI/2));        // eyecup
      });
      g.add(new THREE.Mesh(new THREE.BoxGeometry(0.32,0.16,0.34),mat));          // bridge
      g.add(put(cyl(THREE,0.08,0.08,0.18,mat,18),0,0.24,0,0,0,Math.PI/2));       // focus wheel
      return g;},

    // The BIG QoL App: outward expand arrows (make it BIG)
    thebigqolapp:function(THREE,mat){var g=new THREE.Group();
      [[1,1],[-1,1],[-1,-1],[1,-1]].forEach(function(c){var ang=Math.atan2(c[1],c[0]);
        g.add(bar3(THREE,[c[0]*0.26,c[1]*0.26,0],[c[0]*0.66,c[1]*0.66,0],0.055,mat));
        var head=new THREE.Mesh(new THREE.ConeGeometry(0.17,0.3,4),mat);put(head,c[0]*0.78,c[1]*0.78,0);head.rotation.z=ang-Math.PI/2;g.add(head);});
      return g;},

    'default':function(THREE,mat){var g=new THREE.Group();g.add(ex(THREE,polyShape(THREE,ngonPts(0.9,6,0)),mat,0.16,0.05));return g;}
  };
  function mix3(THREE,a,b,t){var ca=new THREE.Color(a),cb=new THREE.Color(b);return '#'+ca.lerp(cb,t).getHexString();}

  function buildGroup(THREE,slug,stops){var fn=BUILD[slug]||BUILD['default'];var mat=glyphMat(THREE,stops);
    var g=fn(THREE,mat,stops);if(g.userData.mats===undefined)g.userData.mats=[mat];return g;}

  function makeGlow(THREE,color,strength){
    var c=document.createElement('canvas');c.width=c.height=160;var x=c.getContext('2d');
    var col=new THREE.Color(color),r=Math.round(col.r*255),gg=Math.round(col.g*255),b=Math.round(col.b*255),a=strength||0.5;
    var grd=x.createRadialGradient(80,80,0,80,80,80);
    grd.addColorStop(0,'rgba('+r+','+gg+','+b+','+a+')');grd.addColorStop(0.35,'rgba('+r+','+gg+','+b+','+(a*0.24)+')');grd.addColorStop(0.7,'rgba('+r+','+gg+','+b+',0.02)');grd.addColorStop(1,'rgba('+r+','+gg+','+b+',0)');
    x.fillStyle=grd;x.fillRect(0,0,160,160);
    return new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),blending:THREE.AdditiveBlending,transparent:true,depthWrite:false}));}
  function makeScene(THREE,slug,stops,opts){opts=opts||{};
    var scene=new THREE.Scene();var cam=new THREE.PerspectiveCamera(42,1,0.1,100);cam.position.set(0,0,opts.dist||4.2);
    var strong=slug==='nexus';
    var gc=strong?'#ffcf9a':stops[2];
    var glow=makeGlow(THREE,gc,strong?0.8:0.5);glow.scale.set(strong?4.2:3.4,strong?4.2:3.4,1);glow.position.z=-1.2;scene.add(glow);
    if(strong){var rg=makeGlow(THREE,mix3(THREE,stops[2],'#cfe0ff',0.6),0.5);rg.scale.set(3.0,3.0,1);rg.position.z=-1.0;scene.add(rg);}
    var group=buildGroup(THREE,slug,stops);scene.add(group);
    return {scene:scene,cam:cam,group:group};}

  /* ---------- one shared renderer, copied into a canvas that lives INSIDE each slot ----------
     The old version drew every icon onto one fixed full-screen canvas by reading each slot's
     position every frame. During scroll the page moves on the compositor before that canvas is
     redrawn, so icons trailed their slot (and on phones the 100vh canvas didn't match the
     drawing buffer). Now the slot owns its own <canvas>, so it scrolls, transforms and clips
     with the page exactly; only the pixels are produced by the shared WebGL context. */
  var field=null;
  function getField(){
    if(field) return field; if(!window.THREE) return (field=false);
    var THREE=window.THREE;var gl=document.createElement('canvas');
    var r;try{r=new THREE.WebGLRenderer({canvas:gl,antialias:true,alpha:true,premultipliedAlpha:true});}catch(e){return (field=false);}
    r.setPixelRatio(1);r.setClearColor(0x000000,0);r.autoClear=false;r.setScissorTest(true);
    var glW=0,glH=0;
    function ensure(w,h){ if(w>glW||h>glH){ glW=Math.max(glW,w); glH=Math.max(glH,h); r.setSize(glW,glH,false); } }
    var items=[],mx=-1,my=-1,t0=Date.now();
    window.addEventListener('pointermove',function(e){mx=e.clientX;my=e.clientY;},{passive:true});
    window.addEventListener('pointerleave',function(){mx=-1;my=-1;},{passive:true});
    function loop(){ requestAnimationFrame(loop);
      var t=(Date.now()-t0)/1000,H=window.innerHeight,dpr=Math.min(window.devicePixelRatio||1,2);
      for(var i=0;i<items.length;i++){ var it=items[i],el=it.el;
        if(!el||!el.isConnected||it.live===false) continue;
        var b=el.getBoundingClientRect(); if(b.width<3||b.height<3||b.bottom<-40||b.top>H+40) continue;
        var w=el.clientWidth||b.width, h=el.clientHeight||b.height;
        var pw=Math.max(1,Math.round(w*dpr)), ph=Math.max(1,Math.round(h*dpr));
        if(it.cv.width!==pw||it.cv.height!==ph){ it.cv.width=pw; it.cv.height=ph; }
        ensure(pw,ph);
        var hov=(mx>=b.left&&mx<=b.right&&my>=b.top&&my<=b.bottom);
        var tx=hov?(mx-(b.left+b.width/2))/b.width:0, ty=hov?(my-(b.top+b.height/2))/b.height:0;
        it.px+=(tx-it.px)*0.1; it.py+=(ty-it.py)*0.1;var gg=it.group;
        if(gg.userData.spin){ gg.rotation.y=t*0.6+it.px*1.3; gg.rotation.x=0.18+it.py*0.8; }
        else { gg.rotation.y=Math.sin(t*0.5+it.ph)*0.45+it.scroll*1.2+it.px*1.3; gg.rotation.x=Math.sin(t*0.35+it.ph)*0.07+it.py*0.9; }
        if(gg.userData.mats) for(var m=0;m<gg.userData.mats.length;m++){var mm=gg.userData.mats[m];if(mm.uniforms&&mm.uniforms.uTime)mm.uniforms.uTime.value=t;}
        it.cam.aspect=pw/ph; it.cam.updateProjectionMatrix();
        r.setViewport(0,0,pw,ph); r.setScissor(0,0,pw,ph); r.clear();
        r.render(it.scene,it.cam);
        it.ctx.clearRect(0,0,pw,ph); it.ctx.drawImage(gl,0,glH-ph,pw,ph,0,0,pw,ph);   // WebGL's origin is bottom-left
      }
    }
    requestAnimationFrame(loop);
    field={ add:function(el,slug,stops,opts){ var S=makeScene(THREE,slug,stops,opts);
      var cv=document.createElement('canvas'); cv.setAttribute('aria-hidden','true');
      cv.style.cssText='position:absolute;left:0;top:0;width:100%;height:100%;display:block;pointer-events:none;';
      try{ if(getComputedStyle(el).position==='static') el.style.position='relative'; }catch(e){}
      el.appendChild(cv);
      var it={el:el,cv:cv,ctx:cv.getContext('2d'),scene:S.scene,cam:S.cam,group:S.group,px:0,py:0,ph:Math.random()*6.28,scroll:0,live:true};items.push(it);
      return { setScroll:function(p){it.scroll=p||0;}, setLive:function(v){it.live=v;}, remove:function(){var k=items.indexOf(it);if(k>=0)items.splice(k,1);if(cv.parentNode)cv.parentNode.removeChild(cv);} }; } };
    return field;
  }
  window.BLIcons={ hasField:function(){return !!window.THREE;}, add:function(el,slug,stops,opts){var f=getField();return f?f.add(el,slug,stops,opts):null;}, makeScene:function(slug,stops,opts){return makeScene(window.THREE,slug,stops,opts);} };
})();
