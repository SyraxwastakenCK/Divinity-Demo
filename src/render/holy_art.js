/* ---- src/render/holy_art.js ---- */
'use strict';
/* ===== The White Stag and the Night Wolf =====
   Drawn by the player of this world; tools/holytool/ bent the poses into 25 movements (about 750 frames). The sheets are in
   dist/assets_12.js, their numbers in src/content/holy_anims.js; how they live is in src/sim/holy.js.
   - Legs walk by the ground really covered. The stag lowers its head to graze, chews, listens, kneels down to sleep, gets up again.
   - What the wolf does with its teeth is told by the clock of the world, so the blow and the wound are one moment.
   - Its eyes burn in the dark; dark breath trails from it. The stag shines a little at night, and light falls from its antlers.
   - A stag that was killed kneels, turns to light, and leaves for the sky.
   Until the pictures are there the old ones are drawn (animals.js, providence.js). */
const HolyArt={
  A:HOLY_ANIMS,M:new WeakMap(),eyes:[],lit:[],
  N:{white_stag:'stag',night_wolf:'wolf'},U:{stag:1.95/HOLY_ANIMS.stag.tall,wolf:1.42/HOLY_ANIMS.wolf.tall},
  FIRST:{stag:['idle','walk','run'],wolf:['idle','walk','run','lie','sleep']},NIGHT:['crouch','leap','bite','feed','gulp','lick','snarl'],
  of(a){const n=this.N[a.myth]||a.holy&&'stag';return n&&this.FIRST[n].some(q=>Sheets.has(this.key(n,q)))?n:''},
  key(n,q){return'beast_h'+n+'_'+q},
  /* what will be needed soon is fetched while the beast is in sight */
  tend(){if((this.tT||0)>vt)return;this.tT=vt+.4;const r=W.K*cam.z*dpr*24;let k=0;const need=(n,L)=>{for(const q of L){const s=Sheets.S[this.key(n,q)];if(s){s.u=rt;if(!s.L&&!s.bad)k++}else if(k<3){Sheets.need(this.key(n,q),1);k++}}};
    for(const M of Providence.leg){const n=this.N[M.k],a=n&&!M.gone&&Eco.byId.get(M.id);if(!a||a.dead||!Iso.on(a.x,a.y,r))continue;need(n,this.FIRST[n]);if(n==='wolf'&&M.w&&!/^(den|home)$/.test(M.w.st))need(n,this.NIGHT);if(n==='wolf'&&(a.hp<.75||a.hurtAt))need(n,['death']);if(n==='stag'){need(n,['bow','graze','chew','look']);if(a.hp<.8||a.hurtAt)need(n,['rise'])}}
    for(const c of Eco.corpses)if(c.holy===2){if(Iso.on(c.x,c.y,r))need('wolf',['death'])}else if(c.holy&&Iso.on(c.x,c.y,r))need('stag',['rise'])},
  frame(Z,Q){if(Z.seq==='walk'||Z.seq==='run')return Math.floor(Z.ph*Q.n)%Q.n;if(Q.loop)return((Math.floor(Z.f)%Q.n)+Q.n)%Q.n;const f=Math.max(0,Math.min(Q.n-1,Math.floor(Z.f)));return Z.rev?Q.n-1-f:f},
  /* ---------- which movement ---------- */
  step(a,n){let Z=this.M.get(a);const S=this.A[n].seq;if(!Z){Z={seq:a.state==='sleep'?'sleep':'idle',f:Math.random()*16,rev:0,ph:Math.random(),fl:a.face>0?1:-1,lt:vt,x:a.x,y:a.y,look:vt+3+Math.random()*5,v:0};this.M.set(a,Z)}
    const dt=Math.min(.1,Math.max(0,vt-Z.lt));Z.lt=vt;Z.dt=dt;const play=(q,rev,bl)=>{if(Z.seq===q&&!!Z.rev===!!rev&&S[q].loop)return;Z.p=bl>0?{seq:Z.seq,f:this.frame(Z,S[Z.seq]),t:vt,d:bl}:null;Z.seq=q;Z.rev=rev||0;Z.f=0},Q=S[Z.seq],sp=speed>1?Math.min(4,speed*.6):1;
    if(speed>0||Q.loop)Z.f+=dt*(Q.fps||0)*(Q.loop?1:sp);const end=!Q.loop&&Z.f>=Q.n-1;
    if(n==='wolf')this.wolf(a,Z,S,play,end);else this.stag(a,Z,S,play,end);return Z},
  /* lying and getting up are played out; w: does it want to lie */
  bed(Z,play,w,end){if(Z.seq==='sleep'){if(!w){play('lie',1,.1);return true}return true}if(Z.seq==='lie'){if(!!w===!!Z.rev){const n=this.cur;Z.rev=Z.rev?0:1;Z.f=Math.max(0,n-1-Z.f)}else if(end)play(Z.rev?'idle':'sleep',0,.2);return true}if(w){play('lie',0,.15);return true}return false},
  stag(a,Z,S,play,end){const st=a.state,mv=a.vm&&Z.v>.12||a.vm&&a.moving,sleep=/^(sleep|rest|hibernate|down|wallow)$/.test(st)&&!mv;this.cur=S.lie.n;if(this.bed(Z,play,sleep,end))return;
    if(mv){const q=a.run2&&Z.v>1.1||Z.v>2.1?'run':'walk';if(Z.seq==='graze'||Z.seq==='chew'){play('bow',1,.08);return}if(Z.seq==='bow'&&Z.rev&&!end)return;if(Z.seq!==q){const p=Z.ph;play(q,0,.12);Z.ph=p}return}
    const eat=/^(graze|eat|drink)$/.test(st);if(Z.seq==='bow'){if(end)play(Z.rev?'idle':'graze',0,.1);return}
    if(eat){if(Z.seq==='graze'){if(Z.f>S.graze.n*(1+(a.id%3))&&Z.f%S.graze.n<2)play('chew',0,.15)}else if(Z.seq==='chew'){if(end)play('graze',0,.15)}else play('bow',0,.1);return}
    if(Z.seq==='graze'||Z.seq==='chew'){play('bow',1,.1);return}
    if(/^(alert|freeze|flee|protect)$/.test(st)&&Z.seq!=='alert'){play('alert',0,.12);return}
    if(Z.seq==='look'||Z.seq==='sniff'||Z.seq==='alert'){if(end)play('idle',0,.15);return}
    if(Z.seq!=='idle')play('idle',0,.14);else if(vt>Z.look){Z.look=vt+7+Math.random()*9;play(Math.random()<.6?'look':'sniff',0,.15)}},
  wolf(a,Z,S,play,end){const M=Providence.leg.find(q=>q.id===a.id),w=M&&M.w||{st:'home',at:0},T=W.time-w.at,mv=a.vm&&(Z.v>.12||a.moving);this.cur=S.lie.n;
    const act=(q,t)=>{if(Z.ak!==w.at||Z.seq!==q){Z.ak=w.at;play(q,0,.08)}Z.f=t*S[q].fps};
    if(w.st==='leap'||w.st==='bite'){act(w.st,T);return}
    if(w.st==='crouch'){act('crouch',T);return}
    if(this.bed(Z,play,w.st==='den'&&!mv,end))return;
    if(w.st==='howl'){act('snarl',T);return}
    if(w.st==='feed'){if(Z.seq!=='feed'&&Z.seq!=='gulp')play('feed',0,.15);else if(Z.seq==='feed'&&Z.f>=S.feed.n*(1+(a.id&1)))play('gulp',0,.12);else if(Z.seq==='gulp'&&end)play('feed',0,.12);return}
    if(w.st==='lick'){if(Z.seq!=='lick')play('lick',0,.15);else Z.f=Math.min(Z.f,S.lick.n-1);return}
    if(mv){const q=Z.v>1.5?'run':'walk';if(Z.seq!==q&&!(Z.seq==='run'&&Z.v>1.2)){const p=Z.ph;play(q,0,.12);Z.ph=p}return}
    if(Z.seq==='look'){if(end)play('idle',0,.15);return}if(Z.seq!=='idle')play('idle',0,.14);else if(vt>Z.look){Z.look=vt+5+Math.random()*7;play('look',0,.15)}},
  /* ---------- drawing ---------- */
  paint(g,a,pc,n){const Z=this.step(a,n),B=this.A[n],Q=B.seq[Z.seq],u=this.U[n],k=pc*u*ANIMAL_SCALE,X=a.sx,Y=a.sy,dt=Z.dt||0;
    if(dt>0){const mx=(a.x-Z.x-(a.y-Z.y))*ISO_C,my=(a.x-Z.x+a.y-Z.y)*ISO_C/2,m=Math.hypot(mx,my*1.5),run=Z.seq==='run';if(m<4){if(m>0&&(run||Z.seq==='walk')){const o=Z.ph;Z.ph=(Z.ph+Math.min(.3,m/(B.stride[run?1:0]*u)))%1;if(run&&o>Z.ph&&speed<6)Animals.puff(a,a.wade?1:0)}Z.v+=(m/dt/Math.max(1,speed)-Z.v)*Math.min(1,dt*5)}else Z.v=0;Z.x=a.x;Z.y=a.y}
    const face=a.face>0?1:-1;Z.fl+=Math.max(-dt*7,Math.min(dt*7,face-Z.fl));const fx=(Z.fl>0?-1:1)*(.3+.7*Math.abs(Z.fl)),f=this.frame(Z,Q),hit=a.hit>0?a.hit/.35:0,dx=hit?Math.sin(vt*64)*pc*.02*hit:0,mul=Z.p?Math.min(1,(vt-Z.p.t)/Z.p.d):1,day=Math.min(1,(Light.alpha||.6)*1.3);
    const at=(ky,al,sh)=>{g.setTransform(fx,0,sh?.42*Math.sign(Light.sx||1):0,ky,X+dx,Y);let ok=Sheets.put(g,this.key(n,Z.seq),Q,f,k,al,sh);if(Z.p&&ok&&mul<1)Sheets.put(g,this.key(n,Z.p.seq),B.seq[Z.p.seq],Z.p.f,k,al*(1-mul),sh);else if(Z.p&&mul>=1&&!sh)Z.p=null;if(!ok&&Z.p)ok=Sheets.put(g,this.key(n,Z.p.seq),B.seq[Z.p.seq],Z.p.f,k,al,sh);if(!ok){const q=this.FIRST[n].find(q=>Sheets.has(this.key(n,q)));if(q)ok=Sheets.put(g,this.key(n,q),B.seq[q],0,k,al,sh)}return ok};
    g.imageSmoothingEnabled=true;const R=pc*(n==='stag'?.8:.95);g.setTransform(1,0,0,1,0,0);
    if(n==='stag'){/* a quiet light round it, in the day too */const s=pc*(1.7+.12*Math.sin(vt*1.4));g.globalCompositeOperation='lighter';g.globalAlpha=.16+.3*(Light.dark||0);g.drawImage(Light.glowSprite('#fff2c0'),X-s,Y-pc*.85-s*.8,s*2,s*1.6);g.globalCompositeOperation='source-over'}
    if(n==='stag'&&Light.dark>.1)this.lit.push([X,Y-pc*.8,pc*1.5]);
    if(!a.wade){g.globalAlpha=.7*day;g.drawImage(TreeSprites.shadow,X-R,Y-R*.3,R*2,R*.6);at(-.3,.24*day,1)}
    g.setTransform(1,0,0,1,0,0);if(Eco.sel===a.id){g.globalAlpha=1;g.strokeStyle='#e6bb62';g.lineWidth=Math.max(1.5,pc*.03);g.beginPath();g.ellipse(X,Y,R*.9,R*.26,0,0,6.283);g.stroke()}
    let ok;if(a.wade){g.save();g.setTransform(1,0,0,1,0,0);g.beginPath();g.rect(X-pc*3,Y-pc*4,pc*6,pc*3.86);g.clip();ok=at(1,1,0);g.restore()}else ok=at(1,1,0);
    if(ok&&hit>0){g.globalCompositeOperation='lighter';at(1,.3*hit,0);g.globalCompositeOperation='source-over'}
    g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;if(!ok)return false;
    const w=pc*u*(n==='stag'?110:150),h=pc*u*B.tall*(n==='stag'?1:.95);Animals.drawn.push([a,(X-w/2)/dpr,(Y-h)/dpr,(X+w/2)/dpr,Y/dpr]);
    if(n==='wolf'){const e=Q.e&&Q.e[f];if(e&&e.length&&Z.seq!=='sleep')this.eyes.push([X+dx,Y,fx*k,k,e]);if(speed>0&&laws.fx!==0&&dt>0&&Math.random()<dt*3.2&&Z.seq!=='sleep')this.wisp(a.x+(Math.random()-.5)*1,a.y+(Math.random()-.5)*.8,.25+Math.random()*.8,.13)}
    else if(speed>0&&laws.fx!==0&&dt>0&&Math.random()<dt*(1.4+3*(Light.dark||0)))FX.hot(a.x+(Math.random()-.5)*1.1,a.y+(Math.random()-.5)*.8,.5+Math.random()*1.6,{vh:.12+Math.random()*.15,g:-.03,life:1.8+Math.random(),r:.022,col:Math.random()<.7?'#fff0b8':'#d8f0ff',flick:Math.random()*6,wob:1,streak:0});
    return true},
  wisp(x,y,h,r){FX.puff(x,y,h,{col:'rgba(18,14,26,',vx:(Math.random()-.5)*.3,vy:(Math.random()-.5)*.3,vh:.12+Math.random()*.15,r:r*(.8+Math.random()*.6),grow:2.6,life:1.3+Math.random(),a:.34,wind:1})},
  mist(x,y){if(speed>9||laws.fx===0||!FX.near(x,y))return;for(let i=0;i<34;i++)this.wisp(x+(Math.random()-.5)*1.5,y+(Math.random()-.5)*1.2,.05+Math.random()*1.2,.24);this.sound('mist',x,y)},
  /* ---------- the stag leaves for the sky ---------- */
  busy(c){const Z=this.M.get(c);return!!Z&&Z.d&&vt-Z.d<.5&&!Z.done&&vt-Z.t<16},
  /* the wolf's end: the six drawings of its death as one movement of five seconds; the shadow goes on by itself for a while */
  fade(g,c,pc){const Q=this.A.wolf.seq.death,k=pc*this.U.wolf*ANIMAL_SCALE;let Z=this.M.get(c);if(!Z){Z={t:vt-Math.min(2,c.t),r:0,lt:vt,w:0};this.M.set(c,Z);if(c.t<3)this.sound('fall',c.x,c.y)}
    if(!Sheets.need(this.key('wolf','death'))&&Z.w<3){Z.w+=Math.min(.1,Math.max(0,vt-Z.lt));Z.lt=vt;Z.d=vt;const q=this.FIRST.wolf.find(q=>Sheets.has(this.key('wolf',q)));if(q){g.setTransform(c.face>0?-1:1,0,0,1,c.sx,c.sy);Sheets.put(g,this.key('wolf',q),this.A.wolf.seq[q],0,k,1,0);g.setTransform(1,0,0,1,0,0);g.globalAlpha=1}return true}
    const dt=speed>0?Math.min(.1,Math.max(0,vt-Z.lt)):0;Z.lt=vt;Z.d=vt;Z.r+=dt;const T=Z.r*Q.fps,E=Q.n;if(T>=E){Z.done=1;return true}
    const f=Math.floor(T),u=T-f,X=c.sx,Y=c.sy,fx=c.face>0?-1:1,X0=pc*.95,solid=cl(1-(T-34)/14,0,1),key=this.key('wolf','death');g.imageSmoothingEnabled=true;g.setTransform(1,0,0,1,0,0);
    if(solid>0&&!c.wade){g.globalAlpha=.7*solid*Math.min(1,(Light.alpha||.6)*1.3);g.drawImage(TreeSprites.shadow,X-X0,Y-X0*.3,X0*2,X0*.6)}
    g.setTransform(fx,0,0,1,X,Y);const ok=Sheets.put(g,key,Q,f,k,1,0);if(ok&&u>.05&&f<E-1&&(f>10&&f<17||f>22))Sheets.put(g,key,Q,f+1,k,u,0);g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;
    const e=Q.e&&Q.e[f];if(e&&e.length)this.eyes.push([X,Y,fx*k,k,e,f<11?1:Math.max(0,1-(f-11)/12)]);
    if(dt>0&&laws.fx!==0){const v=T<17?1:T<34?3:T<48?10:8;for(let i=0;i<4;i++)if(Math.random()<dt*v/4)this.wisp(c.x+(Math.random()-.5)*1.7,c.y+(Math.random()-.5)*1.1,.15+Math.random()*(T>34?1.1:.6),T>34?.2:.14)}
    if(!Z.puff&&T>=17){Z.puff=1;if(speed<6)Animals.puff(c,c.wade?1:0)}return ok||T<2},
  rise(g,c,pc){if(c.holy===2)return this.fade(g,c,pc);const n='stag',A=this.A.stag.seq.rise,u=this.U.stag,k=pc*u*ANIMAL_SCALE;let Z=this.M.get(c);if(!Z){Z={t:vt-Math.min(2,c.t),r:0,lt:vt};this.M.set(c,Z);if(c.t<3)this.sound('rise',c.x,c.y)}
    const dt=speed>0?Math.min(.1,vt-Z.lt):0;Z.lt=vt;Z.d=vt;Z.r+=dt;const T=Z.r,f=Math.min(A.n-1,Math.floor(T*A.fps)),E=A.n/A.fps,up=Math.max(0,T-E+.5),al=up>0?Math.max(0,1-up/2.6):1;if(al<=0){Z.done=1;return true}
    const X=c.sx,Y=c.sy,fl=c.face>0?-1:1,oy=up*up*pc*.62,ox=-fl*up*pc*.55,lit=cl((T-1.6)/1.8,0,1)*al;g.setTransform(1,0,0,1,0,0);g.imageSmoothingEnabled=true;
    if(lit>0){/* a shaft of light from above, a pool of it on the ground */g.globalCompositeOperation='lighter';const w=pc*(1+.1*Math.sin(vt*3)),H=pc*9,G=g.createLinearGradient(0,Y-H,0,Y);G.addColorStop(0,'rgba(255,246,214,0)');G.addColorStop(.5,'rgba(255,246,214,.18)');G.addColorStop(1,'rgba(255,240,196,.34)');g.globalAlpha=lit;g.fillStyle=G;g.beginPath();g.moveTo(X-w*.5,Y-H);g.lineTo(X+w*.5,Y-H);g.lineTo(X+w*1.25,Y);g.lineTo(X-w*1.25,Y);g.fill();const s=pc*2.3;g.globalAlpha=.55*lit;g.drawImage(Light.glowSprite('#fff2c0'),X-s,Y-s*.5,s*2,s);g.globalAlpha=.4*lit;g.drawImage(Light.glowSprite('#d8ecff'),X+ox-s,Y-pc-oy-s,s*2,s*2);g.globalCompositeOperation='source-over'}
    else{g.globalAlpha=.6*(Light.alpha||.5);g.drawImage(TreeSprites.shadow,X-pc*.8,Y-pc*.24,pc*1.6,pc*.48)}
    g.setTransform(fl,0,0,1,X+ox,Y-oy);const ok=Sheets.put(g,this.key(n,'rise'),A,f,k,al,0);g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;
    if(dt>0&&T>1.5&&laws.fx!==0)for(let i=0;i<3;i++)if(Math.random()<dt*22*al)FX.hot(c.x+(Math.random()-.5)*1.8,c.y+(Math.random()-.5)*1.8,Math.random()*1.2+oy/pc*.8,{vh:.6+Math.random()*1.3,vx:(Math.random()-.5)*.2,vy:(Math.random()-.5)*.2,g:-.1,life:1.6+Math.random()*1.4,r:.03,col:Math.random()<.6?'#fff2c0':'#cfe6ff',flick:Math.random()*6,wob:1,streak:0});return ok||T<2},
  /* ---------- in the dark ---------- */
  glow(){const E=this.eyes;if(this.lit.length){ctx.setTransform(1,0,0,1,0,0);ctx.globalCompositeOperation='lighter';for(const[x,y,r]of this.lit){ctx.globalAlpha=Math.min(1,.42*Myth.shine()*(Light.dark||0))*(.92+.08*Math.sin(vt*1.4));ctx.drawImage(Light.glowSprite('#cfd8c0'),x-r,y-r,r*2,r*2)}this.lit.length=0;ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over'}if(!E.length)return;const G=Light.glowSprite('#ff3a20'),H=Light.glowSprite('#ffd0a0'),d=Math.max(.12,Light.dark||0);ctx.setTransform(1,0,0,1,0,0);ctx.globalCompositeOperation='lighter';for(const[X,Y,kx,k,e,al]of E)for(let i=0;i<e.length;i+=2){const x=X+e[i]*kx,y=Y+e[i+1]*k,r=k*24,q=k*7;ctx.globalAlpha=(al==null?1:al)*.75*d*(.85+.15*Math.sin(vt*5));ctx.drawImage(G,x-r,y-r,r*2,r*2);ctx.globalAlpha=(al==null?1:al)*.9*d;ctx.drawImage(H,x-q,y-q,q*2,q*2)}E.length=0;ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over'},
  sound(k,x,y){if(typeof Sound==='undefined'||!Sound.c||Sound.c.state!=='running'||speed>5)return;const X=Iso.sx(x,y)/cv.width,z=Math.max(k==='howl'?.3:.12,Math.min(1,cam.z*W.K/40));if(X<-.6||X>1.6)return;const pan=Math.max(-1,Math.min(1,(X-.5)*1.7)),t=Sound.c.currentTime,o={pan,hall:1},H=q=>Sound.hit(Object.assign({},o,q,{v:q.v*z})),N=q=>Sound.tone(Object.assign({},o,q,{v:q.v*z}));
    if(k==='howl'){N({f:190,to:392,g:.7,d:2.4,a:.35,v:.16,type:'triangle',lp:1500});N({f:382,to:300,at:t+.9,d:2.2,a:.3,v:.13,type:'triangle',lp:1300});N({f:96,to:180,g:.8,d:2.6,a:.4,v:.09,type:'sawtooth',lp:480});H({f:900,to:500,type:'bandpass',q:4,d:2.4,a:.5,v:.05})}
    else if(k==='bite'){H({f:760,to:150,type:'bandpass',q:1,d:.32,a:.004,v:.5});N({f:120,to:64,d:.6,a:.02,v:.16,type:'sawtooth',lp:520});H({f:2400,to:700,type:'bandpass',q:.8,d:.25,a:.01,v:.2})}
    else if(k==='mist')H({f:500,to:120,type:'lowpass',d:1.6,a:.3,v:.3});
    else if(k==='fall'){N({f:300,to:88,g:1.4,d:2.6,a:.05,v:.15,type:'triangle',lp:1200});N({f:150,to:52,d:2.8,a:.05,v:.12,type:'sawtooth',lp:420});H({f:170,to:60,type:'lowpass',at:t+1.35,d:.4,a:.005,v:.6});H({f:620,to:90,type:'bandpass',q:.7,at:t+2.6,d:2.6,a:.9,v:.34})}
    else if(k==='rise')for(const[i,f]of[261.600,329.600,392,523.300,659.300,784].entries())N({f,to:f*1.003,at:t+1.6+i*.34,d:3.4,a:.5,v:.05,type:'sine',lp:3000})},
};
{const D=Animals.drawOne;Animals.drawOne=function(g,a,pc){if(a.holy&&a.ani===2){if(HolyArt.rise(g,a,pc))return;return}const n=a.myth&&a.ani!==2?HolyArt.of(a):'';if(n&&HolyArt.paint(g,a,pc,n))return;if(a.myth&&HolyArt.N[a.myth]&&a.ani!==2)for(const q of HolyArt.FIRST[HolyArt.N[a.myth]].slice(0,2))Sheets.need(HolyArt.key(HolyArt.N[a.myth],q));return D.apply(this,arguments)};
 const O=TitanArt.over;TitanArt.over=function(pc){HolyArt.tend();return O.apply(this,arguments)};
 const C=TitanArt.collect;TitanArt.collect=function(){HolyArt.eyes.length=0;HolyArt.lit.length=0;return C.apply(this,arguments)};
 const G=DisasterFX.glow;DisasterFX.glow=function(pc){G.call(this,pc);HolyArt.glow()};
 const H=DisasterFX.hot;DisasterFX.hot=function(){return HolyArt.eyes.length>0||HolyArt.lit.length>0||H.call(this)}}
/* in the panels */
{const M=LifeUI.mind;LifeUI.mind=function(a){const s=Holy.doing(a);return M.apply(this,arguments)+(a.myth==='night_wolf'?'<span>Eats</span><b class="secret">the flesh of people, nothing else</b>'+(s?'<span>Now</span><b>'+s+'</b>':''):a.myth==='white_stag'?'<span>Sacred</span><b class="secret">whoever kills it curses their whole people</b>':'')};
 const T=PeopleUI.renderTribe;PeopleUI.renderTribe=function(){T.apply(this,arguments);const b=$('#trb'),t=Folk.tribes.get(this.selT);if(!b||b.hidden||!t||!b.querySelector('.kv'))return;const h=Holy.html(t);if(!h)return;const s=el('div','lifes');s.innerHTML='<div class="sec">The White Stag\'s curse</div>'+h;b.prepend(s)}}

;
