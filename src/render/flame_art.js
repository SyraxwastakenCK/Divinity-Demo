/* ---- src/render/flame_art.js ---- */
'use strict';
/* ===== Fire that burns things, and gold that lies in a heap =====
   Sheets     pictures of many frames fetched when they are first needed and put away when they are not (the beasts use it too)
   Flame      flames filmed from a computed fire (tools/beasttool/flame.py: burning gas in a box of air), six loops of 40 frames:
              wide (a roof, a brushwood fire), tall (a trunk, a torch), low (grass). Each fire runs through them from its own
              moment and leans with the wind. At night the same flames are laid once more on the light layer.
   BurnArt    a burning thing burns itself: char eats its own picture from where the fire took hold, with a glowing edge
              that creeps on; flames stand on its own outline, on the roof, out of the windows, up the trunk, and come one
              after another as the fire takes hold; leaves go first, the bare black trunk stays standing a while.
              Embers, sparks and a leaning column of smoke are particles (fx.js). Burning grass is a front of low flames
              over a bed of embers. People, beasts, boats, tents, palisades and camp fires burn with the same flames.
   The hand-drawn fires of disaster_fx.js, people.js and faith.js are still there and are used until these are loaded. */
const Sheets={
  S:{},
  /* ahead: nobody is showing it yet, it only may be wanted soon: a phone then keeps no more than its half size, and fetches the full one the moment it is drawn close up */
  need(q,ahead){let s=this.S[q];if(s){s.u=rt;if(!ahead)s.pre=0;return s.L?s:null}s=this.S[q]={u:rt,L:null,q,pre:ahead?1:0};if(LEAN&&this.lean(q,s))return null;if(this.aside(q,s,/^beast_|^dragon_/.test(q),()=>this.S[q]===s))return null;const im=new Image();
    im.onload=()=>{const W1=im.width,H1=im.height,small=k=>{const w=Math.max(1,Math.ceil(W1/k)),h=Math.max(1,Math.ceil(H1/k)),plain=()=>{const n=el('canvas');n.width=w;n.height=h;const g=n.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(im,0,0,w,h);return n};if(typeof createImageBitmap!=='function')return plain();return createImageBitmap(im,{resizeWidth:w,resizeHeight:h,resizeQuality:'high'}).catch(plain)};
      const go=()=>Promise.all([small(2),small(4),small(8)]).then(M=>{if(/^beast_|^dragon_/.test(q)){const h=el('canvas'),b=M[1];h.width=b.width;h.height=b.height;const g=h.getContext('2d');g.drawImage(b,0,0);g.globalCompositeOperation='source-in';g.fillStyle='#000';g.fillRect(0,0,h.width,h.height);s.sh=h}s.L=[im,...M]}).catch(()=>{s.bad=1});im.decode?im.decode().then(go,go):go()};
    im.onerror=()=>{s.bad=1};im.src=asset(q,q.startsWith('dragon_')?'assets/animals/'+q+'.png':'assets/fx/'+q+'.webp');return null},
  /* on a computer: the file is opened beside the game and the smaller sizes are painted one in each picture of the screen. An Image that is drawn smaller for the first
     time is opened then and there, and a large sheet held everything up for a fifth of a second. side: null where there is no file to open (then the old way) */
  side(u){const b=window.dvPic&&dvPic.B&&dvPic.B.get(u);if(!b||typeof createImageBitmap!=='function'||typeof Lean!=='undefined'&&Lean.nopic)return null;return createImageBitmap(b)},
  aside(q,s,dark,still){const P=this.side(asset(q,''));if(!P)return false;const next=()=>new Promise(r=>setTimeout(r,12));
    P.then(async im=>{const W1=im.width,H1=im.height,L=[im],put=(k,c)=>{const n=el('canvas');n.width=Math.max(1,Math.ceil(W1/k));n.height=Math.max(1,Math.ceil(H1/k));const g=n.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(c,0,0,n.width,n.height);return n};
      for(const k of[2,4,8]){await next();if(!still()){im.close();return}L.push(put(k,L[L.length-1]))}
      if(dark){const c=L[2],h=el('canvas');h.width=c.width;h.height=c.height;const g=h.getContext('2d');g.drawImage(c,0,0);g.globalCompositeOperation='source-in';g.fillStyle='#000';g.fillRect(0,0,h.width,h.height);s.sh=h}s.L=L;s.n=0}).catch(()=>{s.bad=1});return true},
  /* on a phone (core/lean.js): the file is opened, the smaller sizes are painted, and the full size is kept only while it is looked at (Smooth.slim lets it go, again() fetches it) */
  lean(q,s,T,n0){T=T||this.S;n0=n0||q;const u=asset(q,''),b=window.dvPic&&dvPic.B&&dvPic.B.get(u);if(!b||typeof createImageBitmap!=='function'||Lean.nopic)return false;s.top=0;Lean.open(b).then(im=>{if(T[n0]!==s){Lean.shut(im);return}const W1=im.width,H1=im.height,small=(k,c)=>{const n=el('canvas');n.width=Math.max(1,Math.ceil(W1/k));n.height=Math.max(1,Math.ceil(H1/k));const g=n.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(c,0,0,n.width,n.height);return n},a=small(2,im),c=small(4,a),e=small(8,c);
      if(/^beast_|^dragon_/.test(q)){const h=el('canvas');h.width=c.width;h.height=c.height;const g=h.getContext('2d');g.drawImage(c,0,0);g.globalCompositeOperation='source-in';g.fillStyle='#000';g.fillRect(0,0,h.width,h.height);s.sh=h}s.L=[im,a,c,e];s.n=0;s.old=0;if(s.pre){s.L[0]=null;Lean.shut(im)}else s.fst=1;this.px+=this.size(s);if(s.L[0]&&this.px>this.TOP){/* no room for one more in full: half its size, and the stores are looked through at the next picture */s.L[0]=null;s.n=0;this.px-=W1*H1;Lean.shut(im);this.tT=0}},()=>{s.bad=1});return true},
  again(q,s){if(s.go||this.px>this.TOP&&rt-(this.fullT||0)<4)return;const b=dvPic.B&&dvPic.B.get(asset(q,''));if(!b)return;s.go=1;Lean.open(b).then(im=>{s.go=0;if(this.S[q]===s&&s.L&&!s.L[0]){s.L[0]=im;s.n=0;s.old=0;s.top=0;this.px+=im.width*im.height;if(this.px>this.TOP)this.tT=0}else Lean.shut(im)},()=>{s.go=0})},
  /* the full size is wanted and not there: at once if it never was, else when the stores are looked through (Smooth.slim) */
  soon(s){s.re=1;if(LEAN&&s.q&&!s.fst){s.fst=1;this.again(s.q,s)}},
  has(q){const s=this.S[q];return!!(s&&s.L)},
  lvl(s,k){let l=0;while(l<s.L.length-1&&k*(2<<l)<=1.02)l++;return l},
  /* one frame, its standing point at the origin of the context; k: screen pixels to a picture pixel */
  put(g,q,A,f,k,al,sh){const s=this.need(q);if(!s)return false;const c=A.c||1;g.globalAlpha=al;if(sh){if(!s.sh)return false;const w=A.w/4,h=A.h/4;g.drawImage(s.sh,f%c*w,(f/c|0)*h,w,h,-A.ax*k,-A.ay*k,A.w*k,A.h*k);return true}
    let l=this.lvl(s,k);if(LEAN){if(!(s.top<=l))s.top=l;if(!s.L[l]){this.soon(s);l=1}}const d=1<<l,w=A.w/d,h=A.h/d;g.drawImage(s.L[l],f%c*w,(f/c|0)*h,w,h,-A.ax*k,-A.ay*k,A.w*k,A.h*k);return true},
  /* forget what has not been seen for a while (keep: a test on the name); and never hold more than the machine can bear: those longest unseen go first. TOP: pixels, four bytes each */
  TOP:typeof LEAN!=='undefined'&&LEAN?2.2e7:9e7,px:0,
  size(s){if(s.n)return s.n;let n=0;if(s.L)for(const c of s.L)if(c)n+=c.width*c.height;if(s.sh)n+=s.sh.width*s.sh.height;return s.n=n},
  drop(q){const s=this.S[q];delete this.S[q];if(!s||!s.L)return;for(const c of[...s.L,s.sh])if(c){if(c.close)c.close();else if(c.getContext)c.width=c.height=0;else if(c.src!==undefined){c.onload=c.onerror=null;c.src=''}}},
  tend(){if((this.tT||0)>rt&&this.tT<rt+4)return;this.tT=rt+3;let n=0;if(typeof Lean!=='undefined'&&LEAN){if(Lean.mb>Lean.max)Lean.sweep();Lean.rest()}if(typeof LEAN!=='undefined'&&LEAN&&Trails.thin)Trails.thin();if(typeof Smooth!=='undefined')Smooth.slim();for(const q in this.S){const s=this.S[q];if(rt-s.u>(/^beast_x|^fx_/.test(q)?LEAN?60:240:LEAN?20:50))this.drop(q);else n+=this.size(s)}
    if(n>this.TOP){const old=Object.keys(this.S).filter(q=>this.S[q].L&&rt-this.S[q].u>(LEAN?.6:1.5)).sort((a,b)=>this.S[a].u-this.S[b].u);for(const q of old){if(n<=this.TOP*.8)break;n-=this.size(this.S[q]);this.drop(q)}
      /* a phone, and all of it is being looked at: for a moment some are shown at half size, rather than that the page is closed */
      if(LEAN&&n>this.TOP*1.05){this.fullT=rt;for(const s of Object.values(this.S).filter(s=>s.L&&s.L.length>1&&s.L[0]).sort((a,b)=>(b.L[0].width*b.L[0].height)-(a.L[0].width*a.L[0].height))){if(n<=this.TOP)break;const c=s.L[0];n-=c.width*c.height*.99;s.L[0]=null;s.n=0;Lean.shut(c)}}}this.px=n;if(LEAN)Lean.close()}
};
const Flame={
  A:FLAME_ANIMS,L:[],n:0,
  on(){const S=Sheets.S;return!!(S.fx_flame_wide1&&S.fx_flame_wide1.L&&S.fx_flame_tall1&&S.fx_flame_tall1.L&&S.fx_flame_low1&&S.fx_flame_low1.L)},
  warm(){for(const k in this.A)Sheets.need('fx_flame_'+k)},
  lean(){const w=FX.wind();return Math.max(-.42,Math.min(.42,(w[0]-w[1])*.2))},
  /* a flame h pixels high standing at (X,Y); id gives it its own shape and its own moment */
  put(g,kind,X,Y,h,id,al,ln){if(h<2||X<-h||X>cv.width+h||Y<-4||Y-h*1.4>cv.height)return false;const v=(id*7919>>>3)&1,q=kind+(v+1),A=this.A[q],k=h/(A.ay*.8);const f=(((vt*A.fps*(.88+(id*31%23)/90)+id*17.3)%A.n)+A.n)%A.n|0,fl=(id*13>>>1)&1?-1:1,l=(ln==null?this.l:ln)+Math.sin(vt*1.7+id)*.05;
    g.setTransform(fl,0,-l,1,X,Y);const ok=Sheets.put(g,'fx_flame_'+q,A,f,k,al==null?1:al);g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;
    if(ok&&g===ctx&&(Light.dark>.08||this.dim()>.08)&&this.L.length<3000)this.L.push([q,A,f,k,fl,l,X,Y,al==null?1:al]);return ok},
  /* under a storm, an ash cloud or an eclipse a fire shines too */
  dim(){if(this.dt!==vt){this.dt=vt;const v=typeof WeatherFX!=='undefined'?WeatherFX.k||0:0;this.dv=Math.max((Env.wx==='storm'?.9:Env.wx==='rain'?.5:0)*v,Disaster.zones.some(z=>z.kind==='ash')?.6:0,Omens.on&&Omens.on.id==='eclipse'?.7:0)}return this.dv},
  glow(pc){const L=this.L;if(!L.length)return;const d=Math.min(1,Math.max(Light.dark||0,this.dim()));ctx.globalCompositeOperation='source-over';for(const[q,A,f,k,fl,l,X,Y,al]of L){ctx.setTransform(fl,0,-l,1,X,Y);Sheets.put(ctx,'fx_flame_'+q,A,f,k,al*d*.8)}ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1},
  /* a steady fire in a hearth, a bowl or a pyre: one body, side tongues, its light on what stands round it */
  hearth(g,X,Y,h,id,al){if(!this.on()){this.warm();return false}this.l=this.lean();const G=Light.glowSprite('#ff8a30'),R=h*.95;g.save();g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='lighter';g.globalAlpha=.3*(al||1)*(.9+.1*Math.sin(vt*13+id));g.drawImage(G,X-R,Y-R*.62,R*2,R);g.restore();
    this.put(g,'tall',X-h*.02,Y-h*.05,h*.94,id*2+1,al);this.put(g,'wide',X,Y,h*.72,id*2,al);return true}
};
const BurnArt={
  /* ---------- char: the thing's own picture, eaten by the fire ---------- */
  N:null,C:new WeakMap(),LV:9,made:0,mt:0,
  noise(){if(this.N)return this.N;const Z=128,N=this.N=new Float32Array(Z*Z),a=Noise(3301),b=Noise(771);for(let y=0;y<Z;y++)for(let x=0;x<Z;x++)N[y*Z+x]=cl(.5+(a(x/19,y/19,4)-.5)*1.7)*.72+.28*b(x/5,y/5,2);return N},
  /* im: a picture; lv 0..LV how far gone; leaf: a tree (its crown burns away); returns {im, em} (em: only what glows) */
  char(im,lv,leaf,seed){let M=this.C.get(im);if(!M){M={};this.C.set(im,M)}const K=lv+(leaf?'l':'')+(seed&3);if(M[K])return M[K];
    if(this.mt!==vt){this.mt=vt;this.made=0}if(this.made>5)return M[(lv-1)+(leaf?'l':'')+(seed&3)]||null;this.made++;   /* a few in a frame, never a stutter */
    const w=im.width,h=im.height,Z=128,N=this.noise(),c=el('canvas'),e=el('canvas');c.width=e.width=w;c.height=e.height=h;const g=c.getContext('2d',{willReadFrequently:true}),q=e.getContext('2d');g.drawImage(im,0,0);const I=g.getImageData(0,0,w,h),D=I.data,E=q.createImageData(w,h),O=E.data,p=lv/this.LV,ox=(seed&3)*37,s=56/Math.max(24,h)*1.7,dk=leaf?.13:.17;
    for(let y=0;y<h;y++){const v=y/h;for(let x=0;x<w;x++){const i=(y*w+x)*4,a=D[i+3];if(!a)continue;const n=N[((y*s*2.2|0)+ox&127)*Z+((x*s*2.2|0)+ox*3&127)];
        /* the fire comes from below and runs along the top */
        const d=n*.62+(leaf?(1-v)*.3:Math.min(1-v,v*1.5)*.55),b=(p*1.28-d)*9,k=b<=0?0:b>=1?1:b,r=D[i],gr=D[i+1],bl=D[i+2],L=(r*.35+gr*.5+bl*.15);
        if(k>0){const z=1-k,t=dk*(.75+.5*n);D[i]=r*z+(L*t+9)*k;D[i+1]=gr*z+(L*t*.92+7)*k;D[i+2]=bl*z+(L*t*.88+7)*k}
        /* the creeping edge glows, and veins stay red in the charred part */
        const n3=N[((y*s*5.1|0)+ox*2&127)*Z+((x*s*5.1|0)+ox&127)],ed=Math.max(0,1-Math.abs(b-.55)*1.5)*cl((n3-.28)*3),vein=b>1&&p<1?Math.max(0,1-Math.abs(n3-.52)*30)*Math.max(0,1-(b-1)*.3):0,f=Math.min(1,ed*(p<1?.9:0)+vein*.6);
        if(f>.05){D[i]+=(255-D[i])*f*.95;D[i+1]+=(118+90*f-D[i+1])*f*.8;D[i+2]+=(24-D[i+2])*f*.6;O[i]=255;O[i+1]=96+120*f;O[i+2]=26+50*f;O[i+3]=255*f*(a/255)}
        if(leaf){const g0=(p*1.45-n*.62-(1-v)*.16-.34)*6;if(g0>0){/* the crown is gone; what is left is the trunk, and a few bare boughs */const du=Math.abs(x/w-.5-this.bend(v,seed)),pole=v>.14&&du<.004+.05*(v-.1)*(v-.1)+.012*v,wood=v>.76+du*.95-.03*n3&&du<.24&&r>=gr*.97;const keep=pole||wood?1:1-Math.min(1,g0);D[i+3]=a*keep;O[i+3]*=keep}}}}
    g.putImageData(I,0,0);q.putImageData(E,0,0);if(leaf&&p>.3){/* the bare boughs stand behind what is left of the crown */g.globalCompositeOperation='destination-over';g.globalAlpha=cl((p-.3)*4);this.boughs(g,w,h,seed&3);g.globalAlpha=1;g.globalCompositeOperation='source-over'}return M[K]={im:c,em:e}},
  bend(v,s){return Math.sin(v*4.2+(s&3)*1.7)*.022*(1-v)},
  /* a burnt tree's boughs: forking from the trunk, thinner at every fork; a tall narrow tree has short drooping ones */
  boughs(g,w,h,s){const R=rng(911+s*77),fir=h>w*1.35;g.strokeStyle='#17120f';g.lineCap='round';const fork=(x,y,a,l,t,d)=>{const n=3;let px=x,py=y,b=a;for(let i=0;i<n;i++){b+=(R()-.5)*.5;const X=px+Math.cos(b)*l/n,Y=Math.max(h*.025+R()*h*.03,py+Math.sin(b)*l/n);g.lineWidth=Math.max(.45,t*(1-i/n*.5));g.beginPath();g.moveTo(px,py);g.lineTo(X,Y);g.stroke();px=X;py=Y;if(d>0&&(i||R()<.6))fork(px,py,b+(R()<.5?-1:1)*(.45+R()*.5),l*(.42+R()*.2),t*.52,d-1)}if(d>0)fork(px,py,b+(R()-.5)*.7,l*.45,t*.45,d-1)};
    const N=fir?15:8;for(let i=0;i<N;i++){const u=(i+R()*.6)/N,v=fir?.2+.62*u:.24+.44*u,sd=i&1?1:-1,x=(.5+this.bend(v,s))*w,l=fir?w*(.1+.24*u):w*(.2+.12*Math.sin(u*3.1)),a=fir?.12+R()*.22:-(.55+R()*.5);fork(x,v*h,sd>0?a:Math.PI-a,l*(.8+R()*.4),h*(fir?.007+.006*u:.011+.013*u),fir?1:2)}},
  /* ---------- a burning house ---------- */
  sites:new Map(),
  /* where the flames stand on the outline of a picture: [across, down, size, kind, when it is reached] */
  spots(id,ay){const C=this.sites;if(C.has(id))return C.get(id);let R;try{R=BuildArt.rows(id,ay)}catch(e){R=null}if(!R)return null;const r=rng(id.length*7919+id.charCodeAt(id.length-1)*31),L=[],W0=R.w,n=7,x0=Math.max(.06,R.fl-.02),x1=Math.min(.94,R.fr+.02),first=r();
    for(let k=0;k<n;k++){const u=x0+(x1-x0)*(k+.5)/n+(r()-.5)*.05,t=R.T[Math.max(0,Math.min(W0-1,u*W0|0))];if(t>=.98)continue;L.push({u,v:Math.min(ay-.08,t+.05+.05*r()),s:.2+.15*r(),k:'wide',at:.06+.6*Math.abs((k+.5)/n-first)+.1*r(),top:1})}
    for(let k=0;k<5;k++){const u=x0+(x1-x0)*(.12+.76*r()),t=R.T[Math.max(0,Math.min(W0-1,u*W0|0))];if(t>=.95)continue;L.push({u,v:t+(ay-t)*(.35+.6*r()),s:.11+.1*r(),k:r()<.5?'tall':'wide',at:.12+.62*Math.abs(u-first)+.2*r()})}
    for(let k=0;k<4;k++){const u=x0+(x1-x0)*(k+.5)/4;L.push({u,v:ay-.02-.24*Math.abs(u-(x0+x1)/2),s:.12,k:'low',at:.3+.4*r(),low:1})}
    L.sort((a,b)=>a.v-b.v);C.set(id,L);return L},
  house(g,b,pc,draw){/* draw: the usual drawing of it */
    const sk=Skins.of(b),M=BuildArt.img[sk],D=CIV_SPRITES[sk];if(!M||!D||!Flame.on()){Flame.warm();return false}
    const[w,h]=BuildArt.size(b,pc);if(w<5)return false;const x=b.sx-w/2,y=b.sy-h*D.ay,bl=b.blaze||0,dm=b.dmg||0,L=this.spots(sk,D.ay);if(!L)return false;Flame.l=Flame.lean();
    const p=Math.min(1,bl*.75+dm*.8),X=q=>x+w*(b.mir?1-q.u:q.u),Y=q=>y+h*q.v,sz=Math.min(h,w*1.1);
    /* its light on the ground */const G=Light.glowSprite('#ff7a28'),R=w*(.75+.2*bl);g.save();g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='lighter';g.globalAlpha=(.24+.2*bl)*(.92+.08*Math.sin(vt*11+b.id));g.drawImage(G,b.sx-R,b.sy-R*.62,R*2,R*1.05);g.restore();
    /* behind the ridge: the fire inside, seen over the roof */
    for(let i=0;i<L.length;i++){const q=L[i];if(!q.top)continue;const u=cl((p-q.at-.12)*3);if(u>0)Flame.put(g,'tall',X(q),Y(q)+sz*.12,sz*(.36+.34*bl)*(.4+.6*u)*(.8+q.s*(i%3)),b.id*13+i*5+3,.95)}
    /* the house itself, charring */
    let l=M.length-1;while(l>0&&M[l].height<Math.min(h,330))l--;while(l<M.length-1&&M[l].height>420)l++;const base=b.mir?BuildArt.mirror(M[l]):M[l],lv=Math.min(this.LV,Math.round((dm*.85+bl*.12)*this.LV)),c=lv>0?this.char(base,lv,0,b.id):null;g.setTransform(1,0,0,1,0,0);
    if(c){g.drawImage(c.im,x,y,w,h);g.globalCompositeOperation='lighter';g.globalAlpha=.28+.24*Math.sin(vt*3.1+b.id)*Math.sin(vt*1.7);g.drawImage(c.em,x,y,w,h);g.globalAlpha=1;g.globalCompositeOperation='source-over';if(Light.dark>.08&&this.em.length<120)this.em.push([c.em,x,y,w,h])}else draw();
    /* on it, one after another as the fire takes hold */
    for(let i=0;i<L.length;i++){const q=L[i],u=cl((p-q.at)*3.2);if(u<=0)continue;const f=sz*q.s*(1.05+.75*bl)*(.35+.65*u)*(1-.35*cl((dm-.75)*3));Flame.put(g,q.k,X(q),Y(q)+f*.05,q.k==='low'?f*.9:f*1.25,b.id*13+i*7,.97)}
    /* smoke, embers, now and then something gives way */
    if(speed>0&&laws.fx!==0){const dt=Math.min(.1,Math.max(0,vt-(b._bt||vt))),fw=(Settle.def(b).foot?Settle.wide(b):1.5);b._bt=vt;const H=h/pc;
      if(Math.random()<dt*(3+7*p)){const s=(Math.random()-.5)*fw*.8;FX.puff(b.x+s*.7,b.y-s*.7,H*(.55+.3*Math.random()),{tone:Math.random()<.65?'soot':'dark',r:.2+.24*p,grow:3.4,life:3.2+Math.random()*2.4,a:.34+.2*p,vh:.95+Math.random()*.6,wind:1})}
      if(Math.random()<dt*(5+14*p)){const s=(Math.random()-.5)*fw;FX.hot(b.x+s*.7,b.y-s*.7,H*(.2+.7*Math.random()),{vx:(Math.random()-.3)*.8,vy:(Math.random()-.7)*.8,vh:1.2+Math.random()*1.8,g:-.25,life:1.1+Math.random()*1.5,r:.028,col:Math.random()<.5?'#ffc860':'#ff7a24',flick:Math.random()*6,wob:1})}
      if(dm>.45&&Math.random()<dt*.5){for(let k=0;k<14;k++){const s=(Math.random()-.5)*fw*.7;FX.hot(b.x+s,b.y-s,H*.5,{vx:(Math.random()-.5)*2.4,vy:(Math.random()-.5)*2.4,vh:1.5+Math.random()*2.4,g:3,life:.7+Math.random()*.7,r:.034,col:'#ffb040'})}for(let k=0;k<4;k++)FX.puff(b.x+(Math.random()-.5)*fw,b.y+(Math.random()-.5)*fw,H*.3,{tone:'dark',r:.3,grow:2.6,life:2,a:.5,vh:.6,wind:1})}}
    BuildArt.drawn.push([b,x/dpr,y/dpr,(x+w)/dpr,b.sy/dpr]);return true},
  em:[],
  /* the heap it leaves: a stump of black walls that still burns low, then smokes */
  heap(g,b,pc){if(!Flame.on())return;const e=(W.time-b.ruinAt)/DAY;if(!(e>=0&&e<2.5))return;const[w]=BuildArt.size(b,pc),a=cl(1-e/.9),r=rng(b.id*77+5);Flame.l=Flame.lean();
    if(a>0){const G=Light.glowSprite('#ff6a20'),R=w*.5;g.save();g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='lighter';g.globalAlpha=.45*a*(.85+.15*Math.sin(vt*5+b.id));g.drawImage(G,b.sx-R,b.sy-w*.12-R*.4,R*2,R*.8);g.restore();for(let k=0;k<6;k++){const u=(r()-.5)*.66,v=r()*.2,s=.1+.14*r(),on=cl(a*1.6-r()*.6);if(on>.05)Flame.put(g,k%3?'low':'wide',b.sx+u*w,b.sy-v*w-w*.02,w*s*(k%3?1:1.5)*(.4+.6*on),b.id*11+k,.95)}}
    if(speed>0&&laws.fx!==0&&Math.random()<.06*(1-e/2.5))FX.puff(b.x+(Math.random()-.5),b.y+(Math.random()-.5),.4,{tone:e<.8?'soot':'smoke',r:.22,grow:3.2,life:4,a:.34*(1-e/2.6),vh:.6,wind:1})},
  /* ---------- burning ground ---------- */
  T:new WeakMap(),
  state(c,i){let q=this.T.get(c);if(!q){q={f0:Math.max(c.f,.12),t:vt,i};this.T.set(c,q)}return q},
  grow(c,i){const q=this.state(c,i),gone=1-cl(c.f/q.f0);return{gone,a:Math.min(1,(vt-q.t)/1.1+.25,(W.time-c.t)/1.2+.25)*(c.f<.18?.35+c.f*3.6:1)*(.45+.55*c.h)}},
  bed(){if(this.B)return this.B;const Z=96,c=this.B=el('canvas'),e=this.B2=el('canvas');c.width=c.height=e.width=e.height=Z;const g=c.getContext('2d'),q=e.getContext('2d'),I=g.createImageData(Z,Z),J=q.createImageData(Z,Z),n=Noise(5521),m=Noise(911);for(let y=0;y<Z;y++)for(let x=0;x<Z;x++){const u=(x+.5)/Z*2-1,v=(y+.5)/Z*2-1,r=Math.hypot(u,v),a=n(x/13,y/13,4),b=m(x/6,y/6,3),k=cl((1-r-(a-.5)*.9)/.4),o=(y*Z+x)*4;I.data[o]=20;I.data[o+1]=15;I.data[o+2]=13;I.data[o+3]=k*225;const f=cl(1-Math.abs(b-.5)*9)*k+cl((.32-Math.abs(k-.42))*3)*.8*cl((a-.35)*3);J.data[o]=255;J.data[o+1]=80+120*cl(f);J.data[o+2]=20+30*cl(f);J.data[o+3]=255*cl(f)}g.putImageData(I,0,0);q.putImageData(J,0,0);return c},
  /* one burning place: black ground with embers, and two rows of flames */
  cell(g,o,pc){const c=o.c,i=o.i,cw=ISO_C*pc,{gone,a}=this.grow(c,i),X=o.sx,Y=o.sy,B=this.bed(),R=cw*(1.05+.25*gone);g.setTransform(1,0,0,1,0,0);g.globalAlpha=Math.min(1,.35+gone*.9);g.drawImage(B,X-R,Y-R*.5,R*2,R);g.globalCompositeOperation='lighter';g.globalAlpha=(.55+.25*Math.sin(vt*2.3+i))*Math.min(1,.4+gone);g.drawImage(this.B2,X-R,Y-R*.5,R*2,R);const G=Light.glowSprite('#ff8030'),q=cw*1.7;g.globalAlpha=.2*a;g.drawImage(G,X-q,Y-q*.6,q*2,q*1.1);g.globalAlpha=1;g.globalCompositeOperation='source-over';
    if(pc<7){Flame.put(g,'wide',X,Y+cw*.12,cw*(1.1+.5*c.h)*a,i,.96);return}
    /* deep in the fire the flames of neighbouring places run together into high ones; at its edge they are low */
    const j=k=>((i*(37+k*18)%11)/11-.5),N=W.N,D=Disaster.burn,in4=(D.has(i-1)?1:0)+(D.has(i+1)?1:0)+(D.has(i-N)?1:0)+(D.has(i+N)?1:0),big=(o.tr?.95:1.05+.3*((i*7%5)/5))*(.8+.14*in4),h=cw*1.18*big*a,tw=.92+.08*Math.sin(vt*3.1+i);
    const rich=this.thin>.45;   /* a great fire: fewer flames to a place, and larger */
    if(!rich){if(in4===4){if(i%4===0)Flame.put(g,'tall',X+j(3)*cw*.5,Y-cw*.1,h*2.1*tw,i*3+7,.9);Flame.put(g,'wide',X+j(0)*cw*.6,Y-cw*.12,h*1.75*tw,i*3+1,.8);Flame.put(g,i%2?'wide':'low',X+cw*(i&1?.36:-.36),Y+cw*.12,h*1.15,i*3+5,.95)}else{Flame.put(g,i%2?'low':'wide',X+j(0)*cw*.55,Y-cw*.1,h*tw,i*3+1,.95);Flame.put(g,'wide',X+cw*(i&1?.34:-.34),Y+cw*.13,h*.78,i*3+5,.95)}return}
    const body=(q,X,Y,h,id)=>{Flame.put(g,q,X,Y+h*.03,h*1.16,id+400,.42);Flame.put(g,q,X,Y,h,id,.95)};
    if(in4>2&&i%3===0)Flame.put(g,'tall',X+j(3)*cw*.5,Y-cw*.16,h*1.55*tw,i*3+7,.9);body(in4<2&&i%2?'low':'wide',X+j(0)*cw*.55,Y-cw*.12,h*(in4<2?.8:1)*tw,i*3+1);body('wide',X+cw*(i&1?.34:-.34)+j(2)*cw*.24,Y+cw*.13,h*.74,i*3+5);if(c.h>.3)Flame.put(g,'low',X+cw*(i&1?-.34:.34),Y+cw*.17,h*.56,i*3+2,.96)},
  air(c,i,pc,tall){/* smoke and sparks over a burning place, within a budget for the whole screen */
    if(!(speed>0)||laws.fx===0||this.bud<=0)return;const dt=this.dt,x=i%W.N+.5,y=(i/W.N|0)+.5;if(Math.random()<dt*(tall?1.5:.55)*this.thin){this.bud--;FX.puff(x+(Math.random()-.5)*.8,y+(Math.random()-.5)*.8,.4+(tall||0)*.7,{tone:Math.random()<.5?'soot':'dark',r:.24+.14*c.h,grow:3.6,life:3.4+Math.random()*2.6,a:.4,vh:.9+Math.random()*.7,wind:1})}
    if(Math.random()<dt*(tall?4:1.6)*this.thin){this.bud--;FX.hot(x+(Math.random()-.5),y+(Math.random()-.5),.2+Math.random()*(tall||.4),{vx:(Math.random()-.5)*.7,vy:(Math.random()-.5)*.7,vh:1+Math.random()*1.7,g:-.22,life:1+Math.random()*1.4,r:.026,col:Math.random()<.5?'#ffc860':'#ff7a24',flick:Math.random()*6,wob:1})}},
  /* ---------- a burning tree ---------- */
  tree(g,t,pc,c,i,sway){const S=Trees.spriteOf(t),def=S.def,H=DV.trees[t.d].h*t.s*pc;if(H<5)return false;const vs=S.variants[t.v%S.variants.length];let l=vs.length-1;while(l>0&&vs[l].height<Math.min(H,260))l--;while(l<vs.length-1&&vs[l].height>330)l++;const im=vs[l],k=H/im.height,{gone,a}=this.grow(c,i),lv=Math.min(this.LV,Math.max(1,Math.round(gone*1.5*this.LV))),ch=this.char(im,lv,!def.under,t.x*97|0),X=t.sx,Y=t.sy,id=(t.x*131+t.y*977)|0,prop=DV.trees[t.d].prop;
    if(prop&&!(DV.trees[t.d].h>.5))return false;Flame.l=Flame.lean();const wd=DV.trees[t.d].w*t.s*pc,sz=Math.min(H,wd*1.5),up=cl(gone*2.2+.12);
    /* behind it */if(H>12){Flame.put(g,'tall',X-wd*.12,Y-H*.05,H*(.55+.55*up)*a,id+1,.9);if(up>.5)Flame.put(g,'wide',X+wd*.1,Y-H*.42,sz*.62*a,id+2,.9)}
    const kf=k*t.f;if(H<TILT_MIN_PX)g.setTransform(kf,0,0,k,X,Y);else{const A=kf*t.cs,B=kf*t.sn,C=-k*t.sn,D=k*t.cs;g.setTransform(A+sway*B,B,C+sway*D,D,X,Y)}const q=ch||{im};g.drawImage(q.im,-def.ax*im.width,-def.ay*im.height);if(q.em){g.globalCompositeOperation='lighter';g.globalAlpha=.4+.25*Math.sin(vt*4+id);g.drawImage(q.em,-def.ax*im.width,-def.ay*im.height);g.globalAlpha=1;g.globalCompositeOperation='source-over'}
    /* on it: from the foot up through the crown */
    const P=[[0,.02,.5,'wide',0],[-.2,.3,.36,'tall',.16],[.22,.42,.4,'wide',.3],[-.12,.58,.42,'wide',.45],[.12,.74,.34,'tall',.58]];for(let n=0;n<P.length;n++){if(H<16&&n%2)continue;const[u,v,s,kd,at]=P[n],o=cl((up-at)*4)*(1-.75*cl((gone-.72)*4)*(v>.3?1:.4));if(o>.04)Flame.put(g,kd,X+u*wd*.6+sway*v*H,Y-v*H*.9+2,sz*s*1.15*a*(.4+.6*o),id+n*7+3,.95)}
    this.air(c,i,pc,Math.min(2.4,H/pc));return true},
  /* the black trunks that stay standing where a wood burned */
  snags(vis,x0,x1,y0,y1){const D=Disaster;let L=this.sn;if(this.sv!==D.ver||!L){L=this.sn=[];this.sv=D.ver;for(const[i,s]of D.scar)if(s.tr&&W.time-s.t<YEAR*2)for(const q of s.tr)L.push({x:q[0],y:q[1],d:q[2],s:q[3],v:q[4],f:q[5],t:s.t,bld:1,titan:3,k:'snag',i})}
    for(const o of L)if(o.x>x0&&o.x<x1&&o.y>y0&&o.y<y1&&!Disaster.burn.has(o.i)){Animals.screen(o);vis.push(o)}},
  snag(g,o,pc){const d=DV.trees[o.d];if(!d)return;const S=TreeSprites.list[o.d],vs=S&&S.variants[o.v%S.variants.length];if(!vs)return;const H=d.h*o.s*pc,age=(W.time-o.t)/(YEAR*2);if(H<4||age>=1)return;let l=vs.length-1;while(l>0&&vs[l].height<Math.min(H,220))l--;const im=vs[l],c=this.char(im,this.LV,1,o.x*97|0);if(!c)return;const k=H/im.height;g.setTransform(k*o.f,0,k*.05*((o.x*13|0)%3-1),k,o.sx,o.sy);g.globalAlpha=Math.min(1,(1-age)*2.5);g.drawImage(c.im,-S.def.ax*im.width,-S.def.ay*im.height);g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;
    if(age<.02&&speed>0&&Math.random()<.02)FX.puff(o.x,o.y,.4,{tone:'smoke',r:.14,grow:3,life:3,a:.3,vh:.5,wind:1})},
  /* ---------- who runs burning ---------- */
  body(g,p,pc,h){const e=vt-p.fireT;if(!(e>=0&&e<1.4)||!Flame.on())return;Flame.l=Flame.lean()-(p.face||1)*.12;const a=e>1?(1.4-e)/.4:1,H=h*pc;Flame.put(g,'tall',p.sx-H*.06,p.sy-H*.1,H*.95*a,p.id*3,.92);Flame.put(g,'low',p.sx+H*.05,p.sy-H*.36,H*.5*a,p.id*3+1,.9);if(Math.random()<.12&&speed>0)FX.puff(p.x,p.y,h*.8,{tone:'soot',r:.09,grow:3,life:1.4,a:.4,vh:.7,wind:1})},
  /* ---------- everything that burns in view, sorted into the scene by depth ---------- */
  collect(vis,x0,x1,y0,y1){const D=Disaster,pc=W.K*cam.z*dpr;this.dt=Math.min(.1,Math.max(0,vt-(this.lt||vt)));this.lt=vt;this.bud=26;this.snags(vis,x0,x1,y0,y1);if(!D.burn.size)return;if(!Flame.on()){Flame.warm();return}Flame.l=Flame.lean();let n=0;const N=W.N,L=[];
    for(const[i,c]of D.burn){const x=i%N+.5,y=(i/N|0)+.5;if(x<x0||x>x1||y<y0||y>y1)continue;L.push([i,c,x,y])}this.thin=Math.min(1,60/Math.max(1,L.length));const skip=L.length>900?Math.ceil(L.length/900):1;
    for(const[i,c,x,y]of L){if(n++%skip)continue;const o=this.O&&this.O.get(c)||{};if(!o.k){o.bld=1;o.titan=3;o.k='flame';o.c=c;o.i=i;o.x=x;o.y=y;(this.O||(this.O=new WeakMap())).set(c,o)}Animals.screen(o);o.dk=x+y-.02;const a=W.veg&&W.veg.cell[i];o.tr=a&&a.length;vis.push(o);this.air(c,i,pc,0)}},
  glow(pc){if(this.em.length){const d=Math.min(1,Light.dark||0);ctx.setTransform(1,0,0,1,0,0);ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.6*d;for(const q of this.em)ctx.drawImage(q[0],q[1],q[2],q[3],q[4]);ctx.globalAlpha=1}Flame.glow(pc)}
};
/* ===== The hoard: a heap put together coin by coin (tools/beasttool/gold.py) =====
   four heaps, by how much it has taken; the half behind the sleeper is drawn before it, the half in front after it */
const HoardArt={U:1/72,
  stage(v){return v<9?0:v<20?1:v<45?2:3},
  draw(g,T,X,Y,pc,front){const v=T.gold||0,s=this.stage(v),A=HOARD_ART[s],lo=[0,9,20,45][s],hi=[9,20,45,140][s],k=pc*this.U*(s===0?.8+.2*cl(v/9):.94+.1*cl((v-lo)/(hi-lo)))*(pc<9?Math.min(2.4,9/pc):1),q='fx_hoard_'+s+(front?'_f':'_b');if(!Sheets.need(q))return false;
    g.setTransform(1,0,0,1,X,Y);g.imageSmoothingEnabled=true;if(!front&&TreeSprites.shadow){const R=A.r*k*1.12;g.globalAlpha=.6;g.drawImage(TreeSprites.shadow,-R,-R*.5,R*2,R*1.06)}
    Sheets.put(g,q,A,0,k,1);
    /* a glint wanders over the gold */
    if(pc>12){const day=Math.max(.25,1-(Light.dark||0)*.8),r=(a,b)=>{const z=Math.sin(a*127.1+b*311.7)*43758.5453;return z-Math.floor(z)},n=3+s*2,sp=FX.spark('#fff3c0');g.globalCompositeOperation='lighter';for(let i=0;i<n;i++){const u=vt*.55+i*.37+T.id*.11,c=Math.floor(u),e=Math.sin((u-c)*Math.PI);if(e<.25)continue;const a=r(c,i)*6.283,d=Math.sqrt(r(c,i+9))*.82,x=Math.cos(a)*d*A.r*k,y=Math.sin(a)*d*A.r*k*.47;if(y>0!==!!front)continue;const h=A.ht*k*.75*(1-d),S=pc*(.09+.07*r(i,c))*e;g.globalAlpha=e*day;g.drawImage(sp,x-S*2.6,y-h-S*.35,S*5.2,S*.7);g.drawImage(sp,x-S*.35,y-h-S*2.6,S*.7,S*5.2);g.drawImage(sp,x-S,y-h-S,S*2,S*2)}g.globalCompositeOperation='source-over'}
    g.globalAlpha=1;g.setTransform(1,0,0,1,0,0);return true}
};
{const H=DragonArt.hoard;DragonArt.hoard=function(g,T,X,Y,pc,front){if(!HoardArt.draw(g,T,X,Y,pc,front)&&!Sheets.has('fx_hoard_'+HoardArt.stage(T.gold||0)+'_b'))H.apply(this,arguments)};
 const C=TitanArt.collect;TitanArt.collect=function(vis,x0,x1,y0,y1){C.apply(this,arguments);BurnArt.collect(vis,x0,x1,y0,y1)};
 const P=TitanArt.paint;TitanArt.paint=function(g,T,pc,bone){if(T.titan===3&&T.k==='flame'){BurnArt.cell(g,T,pc);return}if(T.titan===3&&T.k==='snag'){BurnArt.snag(g,T,pc);return}return P.apply(this,arguments)};
 /* houses */
 const D=BuildArt.draw;BuildArt.draw=function(g,b,pc){if(b.blaze>0&&!b.wall&&!b.item&&!b.titan&&b.done&&!b.abandoned&&!b.grave){const me=this,a=arguments;if(BurnArt.house(g,b,pc,()=>{const n=BuildArt.drawn.length;D.apply(me,a);BuildArt.drawn.length=n}))return}D.apply(this,arguments);if(b.abandoned&&b.burnt&&b.ruinAt&&!b.wall&&!b.item&&!b.titan)BurnArt.heap(g,b,pc);if(b.wall&&!b.ref&&Disaster.burn.size)BurnArt.wall(g,b,pc)};
 /* palisades in the fire */
 BurnArt.wall=function(g,s,pc){const i=(s.y|0)*W.N+(s.x|0),c=Disaster.burn.get(i);if(!c||!s.pts||!Flame.on())return;const A=s.pts[0],B=s.pts[s.pts.length-1],{a}=this.grow(c,i);for(let k=0;k<3;k++){const u=(k+.5)/3,x=A[0]+(B[0]-A[0])*u,y=A[1]+(B[1]-A[1])*u;Flame.put(g,k&1?'tall':'wide',Iso.sx(x,y),Iso.sy(x,y)-pc*.25,pc*(.75+.25*(k&1))*a,i*5+k,.95)}};
 /* trees */
 const A0=Trees.draw;Trees.draw=function(){Flame.L.length=0;BurnArt.em.length=0;return A0.apply(this,arguments)};
 const T=Trees.drawTree;Trees.drawTree=function(g,t,sx,sy,pc,sway){if(g===ctx&&Disaster.burn.size&&t.sx===sx&&Flame.on()){const i=(t.y|0)*W.N+(t.x|0),c=Disaster.burn.get(i);if(c&&BurnArt.tree(g,t,pc,c,i,sway)){g.setTransform(1,0,0,1,0,0);return}}return T.apply(this,arguments)};
 const F=Disaster.burnOut;Disaster.burnOut=function(i,c,R){const a=W.veg&&W.veg.cell[i],tr=a&&a.length?a.filter(t=>DV.trees[t.d].h*t.s>1.1&&!DV.trees[t.d].prop).slice(0,3).map(t=>[+t.x.toFixed(2),+t.y.toFixed(2),t.d,+t.s.toFixed(2),t.v,t.f]):null;F.apply(this,arguments);if(tr&&tr.length){const s=this.scar.get(i);if(s)s.tr=tr}};
 /* the living */
 const B=Disaster.hurt;if(B)Disaster.hurt=function(p,v,how){if(how==='fire'||how==='burned in the fire')p.fireT=vt;return B.apply(this,arguments)};
 const Q=PeopleArt.draw;PeopleArt.draw=function(g,p,pc){Q.apply(this,arguments);if(p.fireT)if(vt-p.fireT<1.4)BurnArt.body(g,p,pc,.95);else p.fireT=0};
 const E=Animals.draw;Animals.draw=function(g,a,pc){E.apply(this,arguments);if(a.fireT)if(vt-a.fireT<1.4&&!a.dead)BurnArt.body(g,a,pc,Math.max(.4,a.sp?a.sp.h*.9:.6));else a.fireT=0};
 /* boats: the burning picture they have, with real flames on the deck and in the rigging */
 if(typeof SeaArt!=='undefined'){const S=SeaArt.flames;SeaArt.flames=function(g,s,w1,pc){if(!Flame.on())return S.apply(this,arguments)};const K=SeaArt.draw;SeaArt.draw=function(g,s,pc){K.apply(this,arguments);if(!(s.fire>.1)||s.st==='sink'&&s.sinkT>7||s.boat===2)return;if(!Flame.on()){Flame.warm();return}const w=Sea.K(s).len*SHIP_BIG*pc,o=s.st==='sink'?Math.max(0,1-s.sinkT/7):1,n=2+Math.round(s.fire*5);Flame.l=Flame.lean();for(let k=0;k<n;k++){const u=((k*.618+s.id*.31)%1-.5)*.66,h=w*(.2+.2*s.fire)*(1+.35*Math.sin(k*2.7))*o;Flame.put(g,k%3===1?'tall':'wide',s.sx+u*w,s.sy-w*(.09+.1*(k%2))+(1-o)*w*.12,h,s.id*9+k,.95)}if(speed>0&&Math.random()<.2*o)FX.hot(s.x+(Math.random()-.5),s.y,.8,{vh:1.4+Math.random(),g:-.2,life:1.3,r:.03,col:'#ffa040',flick:1,wob:1})}}
 const G=DisasterFX.glow;DisasterFX.glow=function(pc){G.call(this,pc);BurnArt.glow(pc)};
 const O=DisasterFX.hot;DisasterFX.hot=function(){return Flame.L.length>0&&Light.dark>.08||O.call(this)};
 const V=TitanArt.over;TitanArt.over=function(pc){V.call(this,pc);Sheets.tend()}}
DV.on('worldReset',()=>{BurnArt.sn=null;BurnArt.sv=-1;BurnArt.O=null});
DV.on('worldBuilt',()=>{BurnArt.sn=null;BurnArt.sv=-1;setTimeout(()=>Flame.warm(),1500)});

;
