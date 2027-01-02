/* ---- src/render/trees.js ---- */
'use strict';
/* ===== Tree rendering =====
   TreeSprites  loads the PNGs, builds colour variants (tinting) and a mip chain per variant, so a tree is always drawn from a
                sprite at most ~2x its on-screen size: sharp when close, no shimmer when far.
   Trees.draw   two paths, both depth-sorted by the trunk base (y):
                near  (>= NEAR_PC device px per cell): every visible tree drawn individually with its shadow and wind sway
                far   (below):  each 16x16-cell chunk is baked once into a canvas (cached per zoom step) and drawn as one image
   Season       swaps some trees to their autumn/spring variants (fall/spring ids in the registry) as the year turns. */
const NEAR_PC=16;                 // device pixels per cell where we switch between the two paths
const BAKE_LADDER=[3,5,8,12];     // px-per-cell resolutions chunks are baked at
const SHADOW_P=5;                 // px per cell of the per-chunk ground-shadow layer (shadows are soft, so low resolution is fine)
const TILT_MIN_PX=60;             // only trees taller than this on screen get tilt and wind sway; below it they are not visible anyway

/* Colour variants per tint kind. c = blend colour in 'color' mode at alpha a (hue shift), m = multiply colour (darken). null = untouched. */
const TREE_TINTS={
  leaf:[null,{c:'#a8d83c',a:.3},{c:'#2fb58b',a:.22},{m:'#cfd8c6'}],
  conifer:[null,{c:'#2aa07a',a:.22},{c:'#86b83e',a:.22},{m:'#c9d6d0'}],
  warm:[null,{c:'#e2492a',a:.22},{c:'#f2b025',a:.2},{m:'#dccfc0'}],
  soft:[null,{m:'#f1f4ea'},{c:'#f4a8c8',a:.16},{c:'#8fd070',a:.15}],
  none:[null]
};
const tent=(u,a,b,c,d)=>u<a||u>d?0:u<b?sm((u-a)/(b-a)):u<c?1:1-sm((u-c)/(d-c));

const TreeSprites={
  list:[],shadow:null,
  async load(){
    const defs=DV.trees,imgs=await Promise.all(defs.map(d=>Lean.img((window.TREE_ASSETS&&TREE_ASSETS[d.id])||d.src,'Missing tree image: ')));
    defs.forEach((d,i)=>{
      d.w=d.h*imgs[i].width/imgs[i].height;                                  // canopy width in cells
      d.shadow=d.shadow||(d.prop?(d.kind==='flat'?{w:0}:d.kind==='rock'?{w:.8,dx:.1}:{w:.6,dx:.08}):d.tint==='conifer'||d.tint==='none'?{w:.55,dx:.1}:{w:.85,dx:.12});
      d.sway=d.sway??(d.prop?(d.kind==='plant'?1.8:0):1);
      d.fallIdx=d.fall?defs.findIndex(t=>t.id===d.fall):-1;d.springIdx=d.spring?defs.findIndex(t=>t.id===d.spring):-1;
      const V=[];(TREE_TINTS[d.tint]||TREE_TINTS.leaf).forEach((t,k)=>this.lazy(V,k,()=>LEAN?Lean.chain(imgs[i],d.under?b=>{const a=this.tinted(b,t),u=this.underwater(a);if(a!==b)Lean.shut(a);return u}:t?b=>this.tinted(b,t):null,44):this.mips(d.under?this.underwater(this.tinted(imgs[i],t)):this.tinted(imgs[i],t))));this.list[i]={def:d,variants:V};   /* built when first drawn (or in idle time): see lazy */
    });
    this.shadow=this.makeShadow();
  },
  tinted(img,t){
    if(LEAN&&!t&&(img.src!==undefined||img.close)&&img.width)return img;   /* a phone draws the picture itself up close, not a copy of it: a decoded picture may be thrown away by the browser when memory runs short, a canvas may not */
    const c=el('canvas');c.width=img.width;c.height=img.height;const g=c.getContext('2d');g.drawImage(img,0,0);if(!t)return c;
    if(t.m){g.globalCompositeOperation='multiply';g.fillStyle=t.m}else{g.globalCompositeOperation='color';g.globalAlpha=t.a;g.fillStyle=t.c}
    g.fillRect(0,0,c.width,c.height);g.globalAlpha=1;g.globalCompositeOperation='destination-in';g.drawImage(img,0,0);return c;   // restore the cut-out silhouette
  },
  /* something under the sea surface (a coral reef): seen through the water, bluer and half there */
  underwater(c){const n=el('canvas');n.width=c.width;n.height=c.height;const g=n.getContext('2d');g.globalAlpha=.5;g.drawImage(c,0,0);g.globalAlpha=.55;g.globalCompositeOperation='source-atop';g.fillStyle='#1f8fa8';g.fillRect(0,0,n.width,n.height);return n},
  /* A sprite's colour variant and mip chain are built the first time it is drawn, not all at boot (building every
     one of some 1500 at once was half of the loading time); what is left of the common ones (plants, animals, people)
     is built in idle moments after loading (warm), a few milliseconds at a time; building sprites and the costume
     strips are built only if they are ever drawn. */
  warmQ:[],
  lazy(o,k,make,cold){if(LEAN)return Lean.hold(o,k,make);const fix=v=>{Object.defineProperty(o,k,{value:v,writable:true,configurable:true,enumerable:true});return v};
    Object.defineProperty(o,k,{configurable:true,enumerable:true,get(){return fix(make())},set(v){fix(v)}});if(!cold){this.warmQ.push(()=>o[k]);this.warmGo()}},   /* cold: never built ahead (buildings of later ages, rare costumes: most worlds never show them, and they would only take memory) */
  warmGo(){if(this.warmT)return;const step=()=>{const ld=document.getElementById('load');if(ld&&ld.style.display!=='none'){this.warmT=setTimeout(step,500);return}   /* not while the world is loading */
    const t0=performance.now();while(this.warmQ.length&&performance.now()-t0<4)this.warmQ.pop()();this.warmT=this.warmQ.length?setTimeout(step,typeof W!=='undefined'&&W?40:15):0};this.warmT=setTimeout(step,1500)},
  mips(c,t){
    if(LEAN)return Lean.chain(c,t?b=>this.tinted(b,t):null,44);if(t!==undefined)c=this.tinted(c,t);
    const L=[c];while(L[L.length-1].height>=44){
      const p=L[L.length-1],n=el('canvas');n.width=Math.max(1,p.width>>1);n.height=Math.max(1,p.height>>1);
      const g=n.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(p,0,0,n.width,n.height);L.push(n)}
    return L;
  },
  makeShadow(){
    const c=el('canvas');c.width=128;c.height=64;const g=c.getContext('2d');g.translate(64,32);g.scale(1,.5);
    const r=g.createRadialGradient(0,0,0,0,0,62);r.addColorStop(0,'rgba(8,16,10,.6)');r.addColorStop(.5,'rgba(8,16,10,.34)');r.addColorStop(1,'rgba(8,16,10,0)');
    g.fillStyle=r;g.beginPath();g.arc(0,0,62,0,6.2832);g.fill();return c;
  }
};

const Season={
  a:0,b:0,key:0,
  update(){
    let a=0,b=0;
    if(laws.seas&&W){const u=((W.time/YEAR)%1+.125)%1;a=.95*tent(u,.5,.62,.74,.9);b=.8*tent(u,0,.05,.09,.13)}   // autumn leaves, spring blossom
    this.a=a;this.b=b;this.key=Math.round(a*6)*16+Math.round(b*6);
  }
};

const Trees={
  stamp:0,spent:0,budget:5,px:0,vis:[],
  spriteOf(t){const d=DV.trees[t.d];let i=t.d;if(d.fallIdx>=0&&Season.a>t.u)i=d.fallIdx;else if(d.springIdx>=0&&Season.b>t.u)i=d.springIdx;return TreeSprites.list[i]},

  /* one tree onto canvas context g; (sx,sy) = trunk base in g's pixels, pc = pixels per cell */
  drawTree(g,t,sx,sy,pc,sway){
    const S=this.spriteOf(t),def=S.def,H=DV.trees[t.d].h*t.s*pc,vs=S.variants[t.v%S.variants.length];
    if(H<2.2)return;                                             // too small to read: skip (keeps far views clean)
    let l=vs.length-1;while(l>0&&vs[l].height<H)l--;
    let im=vs[l];const k=H/im.height;if(typeof Snow!=='undefined'&&Snow.F&&!def.under&&Snow.at(t.x,t.y)>.3+(t.u||0)*.35)im=Snow.capped(im);
    if(H<TILT_MIN_PX)g.setTransform(k*t.f,0,0,k,sx,sy);          // small on screen: scale + flip only (cheapest transform)
    else{const a=k*t.f*t.cs,b=k*t.f*t.sn,c=-k*t.sn,d=k*t.cs;
      g.setTransform(a+sway*b,b,c+sway*d,d,sx,sy)}                // scale + flip + tilt, sheared by the wind around the trunk base
    g.drawImage(im,-def.ax*im.width,-def.ay*im.height);
  },
  drawShadow(g,t,sx,sy,pc){
    const sh=DV.trees[t.d].shadow;if(!sh.w)return;const w0=DV.trees[t.d].w*t.s*pc*sh.w;if(w0<2)return;const[w,h,ox]=Light.shadowBox(w0,sh.dx);   // points away from the sun
    g.setTransform(1,0,0,1,0,0);g.globalAlpha=Light.alpha;g.drawImage(TreeSprites.shadow,sx-w/2+ox,sy-h*.55,w,h);g.globalAlpha=1;
  },

  draw(){
    const V=W&&W.veg;if(!V||!V.chunks)return;
    const pc=W.K*cam.z*dpr;this.spent=0;this.stamp++;if(LEAN&&this.stamp%40===0&&this.px>5e6)this.evict();   /* close up nothing is baked, so nothing else would let the far pictures go */
    ctx.imageSmoothingQuality='low';          // bilinear is enough: sprites come from a mip chain, so scaling stays under ~2x (and 'high' is several times slower)
    if(typeof Cinema!=='undefined'&&Cinema.veiled&&pc<NEAR_PC){Props.drawFar(pc);this.far(pc);if(Cinema.alive)Animals.drawFar(pc)}else if(pc>=NEAR_PC)this.near(pc);else{SeaArt.under(pc);Props.drawFar(pc);this.far(pc);BuildArt.drawn.length=0;BuildArt.fields(pc);Animals.drawFar(pc);PeopleArt.drawFar(pc)}
    ctx.imageSmoothingQuality='high';wt();
  },

  /* how far a thing may reach beyond the point where it stands, in cells; 0: not known, always drawn */
  reach(t){if(t.boat||t.pier||t.fire&&!t.hum||t.titan)return 0;if(t.hum)return 5;if(t.ani)return t.sp&&t.sp.h?Math.max(5,t.sp.h*5):0;if(t.bld)return t.kind&&SHELTER[t.kind]?Settle.wide(t)*1.3+4:16;return 0},
  sift(L,pc){const w=cv.width,h=cv.height;let n=0;for(const t of L){const r=this.reach(t)*pc;if(r&&(t.sx<-r||t.sx>w+r||t.sy<-r||t.sy>h+r*1.8))continue;L[n++]=t}L.length=n},
  near(pc){
    const V=W.veg,K=W.K,z=cam.z,cs=V.CS,n=V.cn,IV=Iso.view(),hw=IV.hw,hh=IV.hh,cx=IV.cx,cy=IV.cy,
      pd=Math.max(V.padX,V.padT),x0=cx-hw-pd,x1=cx+hw+pd,y0=cy-hh-pd,y1=cy+hh+pd,vis=this.vis,reach=pd*pc;vis.length=0;   /* a canopy can reach up the screen from a foot below it */
    const pu0=(cam.x-cam.y)*ISO_C,pv0=(cam.x+cam.y)*ISO_C/2-(cam.l||0)*K,zd=z*dpr,hx=vw/2*dpr,hy=vh/2*dpr;
    for(let r=Math.max(0,Math.floor(y0/cs));r<=Math.min(n-1,Math.floor(y1/cs));r++)for(let c=Math.max(0,Math.floor(x0/cs));c<=Math.min(n-1,Math.floor(x1/cs));c++){
      const ch=V.chunks[r*n+c];if(!ch.trees.length)continue;
      for(const t of ch.trees){
        if(t.x<x0||t.x>x1||t.y<y0||t.y>y1)continue;
        if(t.prv!==Relief.ver){t.prv=Relief.ver;t.pu=(t.x-t.y)*ISO_C;t.pv=(t.x+t.y)*ISO_C/2-Relief.lift(t.x,t.y)}t.sx=(t.pu*K-pu0)*zd+hx;t.sy=(t.pv*K-pv0)*zd+hy;   /* projected once per relief, placed by the camera each frame */if(t.sx<-reach||t.sx>cv.width+reach||t.sy<-pc*2||t.sy>cv.height+reach)continue;t.dk=t.x+t.y;if(t.ov!==Relief.ver){t.ov=Relief.ver;t.oc=Relief.occ(t.x,t.y)}vis.push(t);
      }
    }
    if(typeof Cinema!=='undefined'&&Cinema.veiled)BuildArt.drawn.length=0;else{Animals.blood();Animals.drawFx();PeopleArt.ground(pc);BuildArt.drawn.length=0;Trails.drawNet(pc,'posts');BuildArt.fields(pc);BuildArt.grounds(pc);SeaArt.under(pc)}                       // blood, trampled camp ground and bedrolls, under all sprites
    Props.collect(vis,x0,x1,y0,y1);Animals.collect(vis,x0,x1,y0,y1);PeopleArt.collect(vis,x0,x1,y0,y1);BuildArt.collect(vis,x0,x1,y0,y1);SeaArt.collect(vis,x0,x1,y0,y1);                           // animals and carcasses join the same depth sort
    if(typeof Cinema!=='undefined'&&Cinema.veiled)Cinema.sift(vis);   /* during the opening: only what has already been called into being */
    /* the box on the map holds three times what the screen of a telephone held upright shows: whoever is well outside the picture is not drawn (nor sorted, nor dressed) */
    this.sift(vis,pc);
    if(typeof Siege!=='undefined'&&Siege.list.length)for(const p of vis)if(p.war&&(p.war.wl||p.war.over||p.war.cl>.5)&&p.war.B&&p.war.B.sg)p.dk+=1.3;   /* men on a wall stand on it, not behind it */
    vis.sort((a,b)=>a.dk-b.dk);                                 // isometric depth: by ground-contact point, x + y (nearer the camera = in front)
    ctx.setTransform(1,0,0,1,0,0);
    const kz=K*z*dpr;
    for(const t of vis){
      /* behind a ridge: cut off below the line where the land in front crosses it */
      const oc=t.boat||t.pier?0:t.oc!=null&&t.ov===Relief.ver&&!t.ani&&!t.hum&&!t.bld?t.oc:(t.ani||t.hum||t.bld||t.fire)?Relief.occ(t.bld?(Settle.centre(t)[0]):t.x,t.bld?(Settle.centre(t)[1]):t.y):0;
      if(oc>.05){ctx.setTransform(1,0,0,1,0,0);/* the one drawn before may have left its own */ctx.save();ctx.beginPath();ctx.rect(0,0,cv.width,t.sy-oc*kz-(t.bld?SHELTER[t.kind]&&Settle.wide(t)*kz/4:0));ctx.clip()}
      if(t.boat||t.ani||t.hum||t.fire||t.bld)Draw1(ctx,t,pc);
      else{const sw=Atmos.sway(t)*DV.trees[t.d].sway;   /* the wind of this spot (atmosphere.js) */this.drawTree(ctx,t,t.sx,t.sy,t.grw>0?pc*t.grw:pc,sw)}
      if(oc>.05)ctx.restore();
    }
    if(typeof Cinema!=='undefined'&&Cinema.veiled){if(Cinema.alive)Animals.drawAir(ctx,pc);return}SeaArt.air(pc);PeopleArt.drawFx();Animals.drawAir(ctx,pc);Animals.drawCalls();if(typeof Polity!=='undefined')Polity.draw(pc);Strategic.draw(pc);   /* the borders of the realms, over the land (polity.js) */if(pc<48)PeopleArt.labels(pc);   /* animal calls over everything */
  },

  /* the ground shadows of the trees near the view, painted on the flat ground picture (Ground's pass) */
  shadows(pc){const V=W.veg,K=W.K,cs=V.CS,n=V.cn,R=Ground.pass?Ground.R:Iso.view();if(!V||!V.chunks)return;wt();
    for(let r=Math.max(0,Math.floor(R.y0/cs)-1);r<=Math.min(n-1,Math.floor(R.y1/cs)+1);r++)for(let c=Math.max(0,Math.floor(R.x0/cs)-1);c<=Math.min(n-1,Math.floor(R.x1/cs)+1);c++){
      const ch=V.chunks[r*n+c];if(!ch.trees.length)continue;const sh=this.shadowLayer(ch,c,r);ctx.drawImage(sh.cv,(c*cs-V.padX)*K,(r*cs-V.padT)*K,sh.wC*K,sh.hC*K)}},
  /* static ground-shadow layer of one chunk (rebuilt when its trees change; stale one reused if over this frame's budget) */
  shadowLayer(ch,cx,cy,force){
    const V=W.veg;let e=ch.shade;if(e)e.at=this.stamp;
    if(e&&e.ver===ch.ver&&e.lk===Light.key)return e;
    if(e&&!force&&this.spent>=this.budget)return e;
    const t0=performance.now();
    if(!e){const wC=V.CS+2*V.padX,hC=V.CS+V.padT+1,cv=el('canvas');cv.width=Math.ceil(wC*SHADOW_P);cv.height=Math.ceil(hC*SHADOW_P);e=ch.shade={cv,wC,hC,at:this.stamp};if(LEAN){this.shades.push(ch);if(this.shades.length>140)this.shades=this.shades.filter(q=>{const s=q.shade;if(!s)return false;if(s.at>this.stamp-20)return true;s.cv.width=s.cv.height=0;q.shade=null;return false})}}
    const g=e.cv.getContext('2d'),ox=cx*V.CS-V.padX,oy=cy*V.CS-V.padT;
    g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,e.cv.width,e.cv.height);g.imageSmoothingEnabled=true;g.imageSmoothingQuality='low';
    for(const t of ch.trees)this.drawShadow(g,t,(t.x-ox)*SHADOW_P,(t.y-oy)*SHADOW_P,SHADOW_P);
    e.ver=ch.ver;e.lk=Light.key;this.spent+=performance.now()-t0;return e;
  },

  far(pc){
    wt();
    const V=W.veg,K=W.K,z=cam.z,cs=V.CS,n=V.cn,IV=Iso.view(),hw=IV.hw,hh=IV.hh,cx=IV.cx,cy=IV.cy,
      P=BAKE_LADDER.find(p=>p>=pc*(LEAN&&typeof Cinema!=='undefined'&&Cinema.on?.6:.85))||BAKE_LADDER[BAKE_LADDER.length-1];
    /* chunks are baked upright in projected space and drawn back to front along the depth diagonal (r + c) */
    ctx.setTransform(1,0,0,1,0,0);const pd=Math.max(V.padX,V.padT),L=[];
    for(let r=Math.max(0,Math.floor((cy-hh-pd)/cs));r<=Math.min(n-1,Math.floor((cy+hh+pd)/cs));r++)
      for(let c=Math.max(0,Math.floor((cx-hw-pd)/cs));c<=Math.min(n-1,Math.floor((cx+hw+pd)/cs));c++)if(V.chunks[r*n+c].trees.length)L.push([r,c]);
    L.sort((a,b)=>a[0]+a[1]-b[0]-b[1]);
    for(const[r,c]of L){const ch=V.chunks[r*n+c],e=this.fetch(ch,c,r,P);if(!e)continue;const cg=typeof Cinema!=='undefined'&&Cinema.veiled?Cinema.woods((c+.5)*cs,(r+.5)*cs):1;if(cg<=0)continue;e.used=this.stamp;
      const X=((e.u0*K-(cam.x-cam.y)*ISO_C)*z+vw/2)*dpr,Y=((e.v0*K-(cam.x+cam.y)*ISO_C/2+(cam.l||0)*K)*z+vh/2)*dpr,w=e.wC*pc,h=e.hC*pc;
      if(X>cv.width||Y>cv.height||X+w<0||Y+h<0)continue;if(cg<1){ctx.globalAlpha=cg;ctx.drawImage(e.cv,X,Y,w,h);ctx.globalAlpha=1}else ctx.drawImage(e.cv,X,Y,w,h)}
    wt();
  },

  /* the chunk canvas for resolution P: fresh, or (if over this frame's bake budget) a stale/other-resolution one so nothing pops */
  seasonKey(cx,cy){return Season.key+'/'+(typeof Snow!=='undefined'&&Snow.F?Math.round(Snow.at(cx*W.veg.CS+8,cy*W.veg.CS+8)*4):0)},
  fetch(ch,cx,cy,P){
    const e=ch.bakes[P];
    const sk=this.seasonKey(cx,cy);if(e&&!(e.wait&&e.wait<performance.now())&&e.sk===sk&&e.rv===Relief.ver&&(e.ver===ch.ver||performance.now()-(e.bt||0)<1500))return e;   /* far away the sun's small moves are not worth a re-bake, and a regrowing grove is re-baked at most every 1.5 s */
    if(this.spent<this.budget||!e&&!this.anyBake(ch)){const t0=performance.now(),b=this.bake(ch,cx,cy,P);this.spent+=performance.now()-t0;return b}
    return e||this.anyBake(ch);
  },
  anyBake(ch){for(const k in ch.bakes)return ch.bakes[k];return null},

  bake(ch,cx,cy,P){
    /* a chunk's trees, upright, in projected space: the chunk's ground diamond plus room for canopies */
    const V=W.veg,cs=V.CS,C=ISO_C,lm=Relief.on?ch.trees.reduce((m,t)=>Math.max(m,Relief.lift(t.x,t.y)),0):0,   /* room above for this chunk's own highest ground */padX=V.padX,padT=V.padT+lm,padB=1,wC=2*cs*C+2*padX,hC=cs*C+padT+padB,u0=(cx*cs-(cy+1)*cs)*C-padX,v0=(cx+cy)*cs*C/2-padT;
    let e=ch.bakes[P];
    if(e&&(e.rv!==Relief.ver||Math.abs(e.padT-padT)>.5)){this.px-=e.cv.width*e.cv.height;e=null}
    if(!e){const cv=el('canvas');cv.width=Math.ceil(wC*P);cv.height=Math.ceil(hC*P);e=ch.bakes[P]={cv,padX,padT,wC,hC,u0,v0,rv:Relief.ver,used:this.stamp};this.px+=cv.width*cv.height}
    const g=e.cv.getContext('2d'),trees=V.sorted(ch);
    g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,e.cv.width,e.cv.height);g.imageSmoothingEnabled=true;g.imageSmoothingQuality='low';
    const px=t=>((t.x-t.y)*C-u0)*P,py=t=>((t.x+t.y)*C/2-Relief.lift(t.x,t.y)-v0)*P;
    for(const t of trees)this.drawShadow(g,t,px(t),py(t),P);
    const mi=Lean.miss;for(const t of trees)this.drawTree(g,t,px(t),py(t),P,0);
    e.wait=Lean.miss!==mi?performance.now()+120:0;e.ver=ch.ver;e.sk=this.seasonKey(cx,cy);e.rv=Relief.ver;e.bt=performance.now();
    if(this.px>(LEAN?1.1e7:3.6e7))this.evict();
    return e;
  },
  evict(){const old=this.stamp-(LEAN?20:300);for(const ch of W.veg.chunks)for(const P in ch.bakes){const e=ch.bakes[P];if(+P>BAKE_LADDER[0]&&e.used<old){this.px-=e.cv.width*e.cv.height;delete ch.bakes[P];e.cv.width=e.cv.height=0}}},

  /* bake every chunk at the coarsest resolution once, so zooming out never shows a gap */
  prebake(){this.px=0;this.stamp=0;const V=W.veg;Season.update();Light.update();for(let r=0;r<V.cn;r++)for(let c=0;c<V.cn;c++){const ch=V.chunks[r*V.cn+c];if(ch.trees.length){this.bake(ch,c,r,BAKE_LADDER[0]);if(LEAN)ch.shade=null;else this.shadowLayer(ch,c,r,true)}}if(LEAN)this.shades=[]},
  shades:[]   /* on a phone: the shadow layers that exist, made when first seen up close and let go again */
};

;
