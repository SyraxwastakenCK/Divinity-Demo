/* ---- src/render/beast_art.js ---- */
'use strict';
/* ===== The stone giant, the tree giantess, the sea serpent, the whale and the black towers =====
   Drawn by the player of this world; tools/beasttool/ bent the poses into 21 movements (about 760 frames). Sheets are in
   dist/assets_8.js, their numbers in src/content/beast_anims.js.
   - Every blow is one movement: it is wound up, lands and is taken back; the harm is done in the frame in which it lands
     (Titans.strike / Titans.land, src/sim/titans.js), and that is when the ground cracks, the roots break out, the water strikes.
   - Walking is tied to the ground really covered; the giant's tread shakes the ground and raises dust.
   - The serpent swims with its coils, rears out of the water to bite or to blow a jet, and goes under between the two.
   - What they are made of flies when they are struck: stone, bark and leaves, spray. They die in their own way: the giant
     falls to rubble, the tree lies down as a log, the serpent sinks, and what is left stays for some days.
   titans_art.js still draws the old ones until the pictures are there. */
const BeastArt={
  A:BEAST_ANIMS,P:BEAST_PIECES,M:new WeakMap(),
  N:{giant:'giant',treant:'tree',serpent:'serpent'},
  U:{giant:4.5/244,treant:4.5/265,serpent:4.7/310,whale:3.9/320},   /* cells to a picture pixel */
  FIRST:{giant:['sit','idle','walk','sitdown','stepin','punch','jab','slam','hit','doze','die'],treant:['idle','walk','stepin','claw','root','hit','die'],serpent:['swim','idle','bite','blast']},
  key(k,q){return'beast_'+this.N[k]+'_'+q},
  ready(k){return this.FIRST[k].some(q=>Sheets.has(this.key(k,q)))},
  tend(){if((this.tT||0)>vt)return;this.tT=vt+.3;const r=W.K*cam.z*dpr*20;let n=0;for(const T of Titans.live())if(this.N[T.k]&&Iso.on(T.x,T.y,r))for(const q of this.FIRST[T.k]){const s=Sheets.S[this.key(T.k,q)];if(s){s.u=rt;if(!s.L&&!s.bad)n++}else if(n<3){Sheets.need(this.key(T.k,q),1);n++}}
    for(const b of Titans.bones)if(this.N[b.k]&&b.v&&W.time-b.at<DAY*9&&Iso.on(b.x,b.y,r))Sheets.need(this.key(b.k,b.k==='serpent'?'idle':'die'))},
  frame(Z,Q){if(Z.seq==='walk'||Z.seq==='swim')return Math.floor(Z.ph*Q.n)%Q.n;if(Q.loop)return Math.floor(Z.f)%Q.n;const f=Math.max(0,Math.min(Q.n-1,Math.floor(Z.f)));return Z.rev?Q.n-1-f:f},
  /* ---------- which movement its life asks for ---------- */
  step(T){let Z=this.M.get(T);const S=this.A[this.N[T.k]].seq,atk=T.atk&&S[T.atk.k]?T.atk:null,moving=T.mvT!=null&&W.time-T.mvT<.25,sp=speed>1?Math.min(4,speed*.6):1;
    if(!Z){Z={seq:T.k==='giant'&&T.st==='sit'?'sit':T.k==='serpent'?'swim':'idle',f:Math.random()*20,rev:0,ph:Math.random(),fl:T.face||1,lt:vt,x:T.x,y:T.y,dip:0,hv:0,look:vt+6,hT:T.hitT||0};this.M.set(T,Z)}
    const dt=Math.min(.1,Math.max(0,vt-Z.lt));Z.lt=vt;Z.dt=dt;const play=(q,rev,bl)=>{Z.p=bl>0?{seq:Z.seq,f:this.frame(Z,S[Z.seq]),t:vt,d:bl}:null;Z.seq=q;Z.rev=rev||0;Z.f=0},Q=S[Z.seq];if(speed>0||Q.loop)Z.f+=dt*(Q.fps||0)*(Q.loop?1:sp)*(Z.rate||1);Z.rate=1;
    if(T.k==='serpent')return this.stepSea(T,Z,S,atk,dt,play);
    /* a blow: its frames are told by the clock of the world, so that it lands when the harm is done */
    if(atk){if(Z.ak!==atk.t0){Z.ak=atk.t0;Z.did=0;play(atk.k,0,.08)}if(Z.seq===atk.k){Z.f=(W.time-atk.t0)*S[atk.k].fps;return Z}}
    if(Z.seq==='punch'||Z.seq==='jab'||Z.seq==='slam'||Z.seq==='claw'||Z.seq==='root'){if(Z.f<Q.n-1)return Z;play('idle',0,.12);return Z}
    if((T.hitT||0)>Z.hT+1.1&&Z.seq!=='sit'&&Z.seq!=='sitdown'){Z.hT=T.hitT;if(!moving){play('hit',0,.05);return Z}}
    if(Z.seq==='hit'){if(Z.f>=Q.n-1)play('idle',0,.14);return Z}
    const sit=T.k==='giant'&&T.st==='sit';
    if(Z.seq==='sitdown'){if(sit&&Z.rev||!sit&&!Z.rev){Z.rev=Z.rev?0:1;Z.f=Math.max(0,Q.n-1-Z.f)}if(Z.f>=Q.n-1)play(Z.rev?'idle':'sit',0,.12);return Z}
    if(Z.seq==='sit'||Z.seq==='doze'){if(!sit){play('sitdown',1,.12);return Z}if(Z.seq==='doze'){if(Z.f>=Q.n-1){play('sit',0,.15);Z.look=vt+9+Math.random()*14}}else if(vt>Z.look){play('doze',0,.2)}return Z}
    if(sit){play('sitdown',0,.12);return Z}
    const sf=T.k==='giant'?11:3,W0=S.walk.n;
    if(moving){if(Z.seq==='stepin'&&!Z.rev){if(Z.f>=Q.n-1){Z.ph=sf/W0;play('walk',0,0)}return Z}if(Z.seq!=='walk')play('stepin',0,.06);return Z}
    if(Z.seq==='walk'){const o=Math.floor(Z.ph*W0);Z.ph=(Z.ph+dt*.9)%1;const f=Math.floor(Z.ph*W0);if(o<=sf&&f>=sf&&f-o<W0/2)play('stepin',1,0);return Z}
    if(Z.seq==='stepin'){if(Z.f>=Q.n-1)play('idle',0,.06);return Z}
    if(Z.seq!=='idle')play('idle',0,.12);return Z},
  /* the serpent: coils while it travels, reared up when it hunts; between the two it goes under */
  stepSea(T,Z,S,atk,dt,play){const up=atk||T.st==='hunt'&&W.time-(T.mvT||0)>.3||T.st==='hunt'&&T.near,want=up?1:0,is=Z.seq==='swim'?0:1;
    if(want!==is||Z.dive){if(!Z.dive){Z.dive=1;Z.sp=0}if(Z.dive===1){Z.dip=Math.min(1,Z.dip+dt*(speed>1?4:2.1));if(!Z.sp&&Z.dip>.35){Z.sp=1;this.splash(T,.9)}if(Z.dip>=1){play(want?'idle':'swim',0,0);Z.dive=2;Z.sp=0}}else{Z.dip=Math.max(0,Z.dip-dt*(speed>1?4:1.9));if(!Z.sp&&Z.dip<.85){Z.sp=1;this.splash(T,1.5);this.sound('sea',T.x,T.y)}if(Z.dip<=0)Z.dive=0}if(!atk||is===0)return Z}
    if(atk&&Z.seq!=='swim'){if(Z.ak!==atk.t0){Z.ak=atk.t0;Z.did=0;play(atk.k,0,.1);Z.dip=0;Z.dive=0}if(Z.seq===atk.k){Z.f=(W.time-atk.t0)*S[atk.k].fps;return Z}}
    if((Z.seq==='bite'||Z.seq==='blast')&&Z.f>=S[Z.seq].n-1)play('idle',0,.12);return Z},
  /* ---------- drawing ---------- */
  paint(g,T,pc){
    const Z=this.step(T),nm=this.N[T.k],B=this.A[nm],Q=B.seq[Z.seq],u=this.U[T.k],X=Iso.sx(T.x,T.y),Y=Iso.sy(T.x,T.y),far=pc<9?Math.min(2.2,9/pc):1,k=pc*u*far,dt=Z.dt||0,sea=T.k==='serpent';
    if(dt>0){const mx=(T.x-Z.x-(T.y-Z.y))*ISO_C,my=(T.x-Z.x+T.y-Z.y)*ISO_C/2,m=Math.hypot(mx,my*1.5);if(m>0&&m<4&&(Z.seq==='walk'||Z.seq==='swim')){const o=Z.ph;Z.ph=(Z.ph+Math.min(.3,m/(B.stride*u)))%1;if(Z.seq==='walk'&&(o<.5)!==(Z.ph<.5))this.tread(T,Z,pc)}else if(Z.seq==='swim')Z.ph=(Z.ph+dt*.16)%1;Z.v=(Z.v||0)+(m/dt/Math.max(1,speed)-(Z.v||0))*Math.min(1,dt*3);Z.x=T.x;Z.y=T.y}
    const face=T.face||1;Z.fl+=Math.max(-dt*5,Math.min(dt*5,face-Z.fl));const fx=(Z.fl<0?-1:1)*(.3+.7*Math.abs(Z.fl)),f=this.frame(Z,Q),hit=T.hitT&&vt-T.hitT<.2?1-(vt-T.hitT)/.2:0,dx=hit?Math.sin(vt*64)*pc*.035*hit:0,mul=Z.p?Math.min(1,(vt-Z.p.t)/Z.p.d):1,day=Math.min(1,(Light.alpha||.6)*1.3),down=sea?Z.dip*(Z.seq==='swim'?1.5:4.2)*pc*far+Math.sin(vt*1.3+T.id)*pc*.05:0;
    const at=(kx,ky,al,sh)=>{g.setTransform(fx*kx,0,sh&&!sea?-.42*Math.sign(Light.sx||1)*-1*(fx<0?1:1):0,ky,X+dx,Y+(sh?0:down));let ok=Sheets.put(g,this.key(T.k,Z.seq),Q,f,k,al,sh);if(Z.p&&ok&&mul<1){const P=B.seq[Z.p.seq];Sheets.put(g,this.key(T.k,Z.p.seq),P,Z.p.f,k,al*(1-mul),sh)}else if(Z.p&&mul>=1&&!sh)Z.p=null;if(!ok&&Z.p)ok=Sheets.put(g,this.key(T.k,Z.p.seq),B.seq[Z.p.seq],Z.p.f,k,al,sh);return ok};
    g.imageSmoothingEnabled=true;
    if(!sea){g.save();g.setTransform(1,0,0,1,0,0);const R=pc*far*(Z.seq==='sit'||Z.seq==='doze'?1.75:1.5);g.globalAlpha=.75*day;if(TreeSprites.shadow)g.drawImage(TreeSprites.shadow,X-R,Y-R*.36,R*2,R*.72);at(1,-.3,.26*day,1);g.restore()}
    else this.wake(g,T,Z,pc,X,Y);
    const ok=sea&&Z.dip>.01?this.under(g,X,Y,pc,a=>at(1,1,a,0)):at(1,1,1,0);if(ok&&hit>0){g.globalCompositeOperation='lighter';at(1,1,.3*hit,0);g.globalCompositeOperation='source-over'}
    g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;
    if(!ok){Sheets.need(this.key(T.k,Z.seq));return false}
    Z.k=k;Z.fx=fx;Z.X=X+dx;Z.Y=Y+down;Z.fr=f;Z.pc=pc;
    /* the eyes, for the light layer */const e=Q.e&&Q.e[f];if(e&&e.length&&(Light.dark>.08||T.atk))this.eyes.push([X+dx,Y,fx*k,k,e,T.atk?1:.7,T.k]);
    this.live(T,Z,pc);
    if(T.hp<TITANS[T.k].max*.98){const w=pc*far*1.75,h=Math.max(3,pc*.07),y=Y+down-(Z.seq==='swim'?90:B.tall)*k-pc*.3;g.fillStyle='rgba(10,8,6,.65)';g.fillRect(X-w/2,y,w,h);g.fillStyle='#d8553e';g.fillRect(X-w/2,y,w*Math.max(0,T.hp/TITANS[T.k].max),h)}
    return true},
  eyes:[],
  /* something half under the water: whole above the water line, fading out over a hand's breadth below it */
  under(g,X,Y,pc,draw){let ok=false;const h=pc*.34,n=5,cut=(y0,y1,a)=>{g.save();g.setTransform(1,0,0,1,0,0);g.beginPath();g.rect(X-pc*9,y0,pc*18,y1-y0);g.clip();ok=draw(a);g.restore()};cut(Math.round(Y-pc*12),Math.round(Y),1);for(let i=0;i<n;i++)cut(Math.round(Y+h*i/n),Math.round(Y+h*(i+1)/n),.8*(1-(i+.5)/n)**1.3);g.globalAlpha=1;return ok},
  /* a point of the picture (from the standing point) as a place in the world and a height; d: how far before it, in cells */
  pt(T,Z,p){const u=this.U[T.k],X=p[0]*u*(Z.fx||1),d=X/ISO_C/2;return{x:T.x+d,y:T.y-d,h:-p[1]*u}},
  /* ---------- what goes on round it ---------- */
  live(T,Z,pc){if(!(speed>0)||laws.fx===0)return;const dt=Z.dt;const R=()=>Math.random();
    /* the blow has landed */
    const a=T.atk;if(a&&Z.did!==a.t0&&W.time>=a.at){Z.did=a.t0;this.impact(T,Z,a,pc)}
    if(a&&a.k==='blast'){const e=(W.time-a.t0)*this.A.serpent.seq.blast.fps,m=this.A.serpent.seq.blast.m,p=m&&m[Math.min(m.length-1,Math.max(0,Z.fr))];if(p&&Z.seq==='blast'){const q=this.pt(T,Z,p);if(e>=18&&e<54)WaterJet.emit(q,a,dt,(1-Math.abs(e-36)/34));else if(e>8&&e<18&&R()<.6)FX.puff(q.x+(R()-.5)*.7,q.y+(R()-.5)*.7,q.h+(R()-.5)*.6,{drop:1,vx:0,vy:0,vh:.9,r:.03,life:.3,a:.8,col:'rgba(210,235,250,'});if(e>=18&&Z.bs!==a.t0){Z.bs=a.t0;this.sound('jet',T.x,T.y)}}}
    if(T.k==='treant'){/* leaves come loose, motes of life about it */if(R()<dt*(Z.seq==='walk'?3.2:1.3))Leaves.add(T.x+(R()-.5)*1.6,T.y+(R()-.5)*1.6,2+R()*2);if(R()<dt*2.4&&pc>14)FX.hot(T.x+(R()-.5)*2,T.y+(R()-.5)*2,.2+R()*2.6,{vx:(R()-.5)*.25,vy:(R()-.5)*.25,vh:.12+R()*.2,g:-.02,life:2.2+R()*2,r:.022,col:R()<.6?'#c8ff8a':'#ffe89a',flick:R()*6,wob:1,streak:0})}
    if(T.k==='giant'){if(R()<dt*(Z.seq==='walk'?2:Z.seq==='sitdown'?5:.35)){const s=(R()-.5)*1.4;FX.puff(T.x+s,T.y-s,1+R()*2.2,{drop:1,vx:(R()-.5)*.4,vy:(R()-.5)*.4,vh:0,r:.03+R()*.03,life:.9,a:.95,col:'rgba(104,98,90,'})}if(Z.seq==='doze'&&R()<dt*.7)FX.puff(T.x+.3*(T.face||1),T.y-.3*(T.face||1),2.2,{tone:'steam',r:.07,grow:4,life:2,a:.3,vh:.25,wind:1});if(Z.seq==='sitdown'&&!Z.rev&&Z.f>22&&Z.thud!==T.stT){if(!(vt-(Z.sat||0)<3)){Z.sat=vt;this.ring(T.x,T.y,10,.8,'dust');this.shake(T,.16);this.sound('thud',T.x,T.y)}}}
    if(T.k==='serpent'&&!Z.dive){const up=Z.seq!=='swim';if(R()<dt*(up?9:5+8*Math.min(1,Z.v||0))){const s=(R()-.5)*(up?1.7:3.2);FX.puff(T.x+s*.7,T.y-s*.7,.02,{tone:'steam',r:.09+R()*.08,grow:2,life:.9,a:.35,vh:.12})}if(up&&R()<dt*7){const s=(R()-.5)*1.4;FX.puff(T.x+s,T.y-s,.6+R()*2.4,{drop:1,vx:0,vy:0,vh:0,r:.024,life:.7,a:.7,col:'rgba(205,232,250,'})}if(R()<dt*1.4)FX.splash(T.x+(R()-.5)*1.6,T.y+(R()-.5)*1.2,.8)}},
  near(T,r){return Iso.on(T.x,T.y,(r||5)*W.K*cam.z*dpr)},
  shake(T,v){if(speed>0&&speed<=5&&this.near(T,3)&&laws.fx!==0)Disaster.shake=Math.max(Disaster.shake||0,v)},
  ring(x,y,n,v,tone){for(let i=0;i<n;i++){const a=i/n*6.283+Math.random()*.4,s=v*(.7+Math.random()*.7);FX.puff(x+Math.cos(a)*.35,y+Math.sin(a)*.35,.05,{vx:Math.cos(a)*s*1.6,vy:Math.sin(a)*s*1.6,vh:.18+Math.random()*.3,r:.2+Math.random()*.16,grow:2.6,life:1.1+Math.random()*.9,a:.5,tone:tone||'dust'})}},
  stones(x,y,h,n,v,col){for(let i=0;i<n;i++){const a=Math.random()*6.283,s=v*(.4+Math.random());FX.puff(x,y,h,{drop:1,chip:1,vx:Math.cos(a)*s,vy:Math.sin(a)*s*.8,vh:1.3+Math.random()*v*1.5,r:.035+Math.random()*.06,grow:0,life:.9+Math.random()*.4,a:1,col:col||(Math.random()<.5?'rgba(96,90,84,':'rgba(132,124,114,')})}},
  tread(T,Z,pc){if(!(speed>0)||speed>9||!this.near(T))return;const w=Z.ph<.5?1:-1,x=T.x+.25*w,y=T.y+.25*w,st=T.k==='giant';if(laws.fx!==0){for(let i=0;i<(st?6:4);i++)FX.puff(x+(Math.random()-.5)*.6,y+(Math.random()-.5)*.6,.04,{vx:(Math.random()-.5)*1.1,vy:(Math.random()-.5)*1.1,vh:.2+Math.random()*.2,r:.15+Math.random()*.12,grow:2.4,life:1+Math.random()*.7,a:.42,tone:'dust'});if(st)this.stones(x,y,.05,3,.7)}this.shake(T,st?.07:.03);this.sound(st?'step':'creak',x,y)},
  splash(T,s){if(!(speed>0)||laws.fx===0||!this.near(T))return;for(let i=0;i<3;i++)FX.splash(T.x+(Math.random()-.5)*1.4,T.y+(Math.random()-.5),1.5*s);for(let i=0;i<26*s;i++){const a=Math.random()*6.283,v=.5+Math.random()*1.5;FX.puff(T.x+Math.cos(a)*.6,T.y+Math.sin(a)*.6,.05,{drop:1,vx:Math.cos(a)*v,vy:Math.sin(a)*v,vh:2+Math.random()*2.6*s,r:.03+Math.random()*.035,grow:0,life:1.1,a:.9,col:'rgba(222,240,252,'})}for(let i=0;i<8*s;i++)FX.puff(T.x+(Math.random()-.5)*1.8,T.y+(Math.random()-.5)*1.4,.1,{tone:'steam',r:.2,grow:2.4,life:1.1+Math.random()*.6,a:.45,vh:.5+Math.random()*.7});Marks3.add('splash',T.x,T.y,.75,1.25*s)},
  /* the moment a blow lands */
  impact(T,Z,a,pc){const near=this.near(T,6);if(!near)return;const B=this.A[this.N[T.k]];
    if(a.k==='punch'||a.k==='jab'){const p=this.pt(T,Z,a.k==='punch'?B.fist:B.fist2);Marks3.add('burst',p.x,p.y,.34,1.05,p.h,T.face);this.ring(a.x,a.y,9,1,'dust');this.stones(a.x,a.y,.4,12,1.8);this.shake(T,.3);this.sound('blow',a.x,a.y)}
    else if(a.k==='slam'){const p=this.pt(T,Z,B.slam);Marks3.add('crack',p.x,p.y,11,1.15,0,T.face);Marks3.add('burst',p.x,p.y,.3,1,.3,T.face);this.ring(p.x,p.y,20,1.9,'dust');this.ring(p.x,p.y,10,.8,'dark');this.stones(p.x,p.y,.1,30,2.4);this.shake(T,.75);this.sound('slam',p.x,p.y)}
    else if(a.k==='claw'){const p=this.pt(T,Z,B.claw);Marks3.add('sweep',T.x,T.y,.32,1,0,T.face);for(let i=0;i<9;i++)Leaves.add(p.x+(Math.random()-.5),p.y+(Math.random()-.5),p.h+Math.random(),2.2);this.stones(a.x,a.y,.3,8,1.4,'rgba(98,70,42,');this.ring(a.x,a.y,6,.8,'dust');this.shake(T,.16);this.sound('claw',a.x,a.y)}
    else if(a.k==='root'){Marks3.add('roots',a.x,a.y,2.6,1.15,0,T.face);this.ring(a.x,a.y,14,1.2,'dust');this.stones(a.x,a.y,.1,24,2,'rgba(84,62,40,');for(let i=0;i<8;i++)Leaves.add(a.x+(Math.random()-.5)*1.6,a.y+(Math.random()-.5)*1.6,.6+Math.random(),2);this.shake(T,.42);this.sound('root',a.x,a.y)}
    else if(a.k==='bite'){FX.splash(a.x,a.y,2);FX.splash(a.x+.3,a.y,1.6);Marks3.add('splash',a.x,a.y,.6,.85);this.stones(a.x,a.y,.7,14,1.7,'rgba(120,84,50,');this.shake(T,.26);this.sound('bite',a.x,a.y)}},
  wake(g,T,Z,pc,X,Y){if(!SeaArt||pc<8)return;const v=Math.min(1,Z.v||0),up=Z.seq!=='swim',w=pc*(up?1.35:2.1)*(1-.3*Z.dip);g.save();g.setTransform(1,0,0,1,0,0);for(let k=0;k<3;k++){const u=(vt*(.32+.3*v)+k/3)%1,r=w*(.55+u*.75);g.globalAlpha=.36*(1-u)*Math.min(1,u*5);g.strokeStyle='#e6f3fb';g.lineWidth=Math.max(.8,pc*.045*(1-u*.5));g.beginPath();g.ellipse(X,Y+pc*.08,r,r*.4,0,0,7);g.stroke()}g.globalAlpha=.28;g.fillStyle='#0b2b46';g.beginPath();g.ellipse(X,Y+pc*.1,w*.85,w*.3,0,0,7);g.fill();g.restore()},
  /* ---------- what is left ---------- */
  LIE:{giant:5,treant:7,serpent:.5},
  corpse(g,b,pc){/* false: nothing to draw any more; 1: whole; between: fading */
    const age=W.time-b.at,life=DAY*this.LIE[b.k];if(!b.v||!(age>=0)||age>life)return false;let M=this.M.get(b);if(!M){M={t:age<3?vt:vt-99};this.M.set(b,M)}const e=(vt-M.t)*(speed>1?Math.min(4,speed):1),S=this.A[this.N[b.k]].seq,far=pc<9?Math.min(2.2,9/pc):1,k=pc*this.U[b.k]*far,X=Iso.sx(b.x,b.y),Y=Iso.sy(b.x,b.y),face=b.face||1,al=Math.min(1,(life-age)/(DAY*.6));
    g.imageSmoothingEnabled=true;
    if(b.k==='serpent'){const d=Math.min(1,e/5.5);if(d>=1)return 0;const Q=S.idle,f=Math.floor(e*9)%Q.n;const ok=this.under(g,X,Y,pc,a=>{g.setTransform(face,0,0,1,X,Y);g.rotate(d*d*.95);g.translate(0,d*d*pc*far*3.6);return Sheets.put(g,'beast_serpent_idle',Q,f,k,a)});g.globalAlpha=1;if(speed>0&&laws.fx!==0&&vt-M.t<9){if(Math.random()<.35)FX.puff(b.x+(Math.random()-.5)*1.6,b.y+(Math.random()-.5)*1.6,.02,{tone:'steam',r:.12,grow:2.4,life:1.1,a:.5,vh:.15});if(Math.random()<.12)FX.splash(b.x+(Math.random()-.5)*1.6,b.y+(Math.random()-.5)*1.4,1.5)}return ok?1:0}
    const Q=S.die,f=Math.min(Q.n-1,Math.floor(e*Q.fps)),hitF=b.k==='giant'?27:44;if(f>=hitF&&!M.im){M.im=1;if(vt-M.t<20&&laws.fx!==0){this.ring(b.x,b.y,22,1.7,'dust');this.stones(b.x,b.y,.4,b.k==='giant'?40:16,2.2,b.k==='giant'?null:'rgba(92,66,40,');if(b.k==='treant')for(let i=0;i<34;i++)Leaves.add(b.x+(Math.random()-.5)*3,b.y+(Math.random()-.5)*3,.5+Math.random()*2.4,2.4);this.shake(b,.7);this.sound('slam',b.x,b.y)}}
    if(!M.im&&vt-M.t<20&&speed>0&&laws.fx!==0&&Math.random()<.35){if(b.k==='giant')this.stones(b.x+(Math.random()-.5),b.y+(Math.random()-.5),1+Math.random()*2,2,.6);else Leaves.add(b.x+(Math.random()-.5)*2,b.y+(Math.random()-.5)*2,2+Math.random()*2,1.5)}
    const R=pc*far*1.9;if(TreeSprites.shadow){g.setTransform(1,0,0,1,0,0);g.globalAlpha=.6*al;g.drawImage(TreeSprites.shadow,X-R,Y-R*.34,R*2,R*.68)}g.setTransform(face,0,0,1,X,Y);const ok=Sheets.put(g,this.key(b.k,'die'),Q,f,k,al);g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;
    if(b.k==='treant'&&age>DAY&&ok&&pc>12){/* it sprouts */for(let i=0;i<6;i++){const u=((i*37)%19)/19-.5,s=pc*.16*Math.min(1,(age-DAY)/DAY/3);g.fillStyle=['#8fc24a','#6fa83a','#f2e27a'][i%3];g.globalAlpha=al;g.beginPath();g.ellipse(X+u*pc*2.6,Y-pc*(.35+.22*((i*7)%3)),s*.35,s,u,0,7);g.fill()}g.globalAlpha=1}
    return ok?al:0},
  /* ---------- light ---------- */
  glow(pc){const E=this.eyes;if(!E.length)return;ctx.setTransform(1,0,0,1,0,0);ctx.globalCompositeOperation='lighter';for(const[X,Y,kx,k,e,a,kd]of E){const G=Light.glowSprite(kd==='treant'?'#ffb040':'#ff9a30'),H=Light.glowSprite('#fff0b0'),d=Math.max(Light.dark||0,a===1?.5:0);for(let i=0;i<e.length;i+=2){const x=X+e[i]*kx,y=Y+e[i+1]*k,r=k*26,q=k*8;ctx.globalAlpha=.55*d*(.85+.15*Math.sin(vt*3));ctx.drawImage(G,x-r,y-r,r*2,r*2);ctx.globalAlpha=.8*d;ctx.drawImage(H,x-q,y-q,q*2,q*2)}}E.length=0;ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over'},
  /* ---------- sound ---------- */
  sound(k,x,y){if(typeof Sound==='undefined'||!Sound.c||Sound.c.state!=='running'||speed>5)return;const X=Iso.sx(x,y)/cv.width,z=Math.max(.12,Math.min(1,cam.z*W.K/40));if(X<-.3||X>1.3)return;const pan=Math.max(-1,Math.min(1,(X-.5)*1.7)),o={pan,hall:1},H=(q)=>Sound.hit(Object.assign({},o,q,{v:q.v*z})),N=q=>Sound.tone(Object.assign({},o,q,{v:q.v*z}));
    if(k==='step')H({f:120,to:38,type:'lowpass',d:.5,a:.004,v:.5});else if(k==='thud')H({f:140,to:40,type:'lowpass',d:.9,a:.005,v:.6});else if(k==='creak')H({f:420,to:180,type:'bandpass',q:7,d:.4,a:.05,v:.16});
    else if(k==='blow'){H({f:240,to:52,type:'lowpass',d:.55,a:.003,v:.8});H({f:1500,to:500,type:'bandpass',q:.8,d:.22,a:.002,v:.3})}
    else if(k==='slam'){H({f:180,to:34,type:'lowpass',d:1.6,a:.004,v:1});H({f:900,to:180,type:'bandpass',q:.6,d:.9,a:.01,v:.4})}
    else if(k==='claw'){H({f:2200,to:600,type:'bandpass',q:1.2,d:.25,a:.03,v:.3});H({f:300,to:90,type:'lowpass',d:.4,a:.005,v:.4})}
    else if(k==='root'){H({f:160,to:44,type:'lowpass',d:1.3,a:.02,v:.7});H({f:620,to:240,type:'bandpass',q:4,d:.8,a:.03,v:.25})}
    else if(k==='bite'){H({f:700,to:160,type:'bandpass',q:1,d:.35,a:.004,v:.5});H({f:2600,to:900,type:'bandpass',q:.7,d:.7,a:.02,v:.25})}
    else if(k==='jet'){H({f:900,to:2400,type:'bandpass',q:.6,d:2,a:.15,v:.4});H({f:260,to:120,type:'lowpass',d:2.1,a:.12,v:.4});N({f:74,to:52,d:1.2,a:.1,v:.14,type:'sawtooth',lp:360})}
    else if(k==='sea'){H({f:1600,to:500,type:'bandpass',q:.6,d:1.1,a:.04,v:.3});N({f:66,to:48,d:1.5,a:.2,v:.12,type:'sawtooth',lp:300})}
    else if(k==='whale'){N({f:190,to:310,d:1.6,a:.3,v:.12,type:'sine',lp:900});N({f:120,to:86,d:2.4,a:.4,v:.12,type:'sine',lp:600})}
    else if(k==='spout')H({f:3200,to:1400,type:'bandpass',q:.7,d:1,a:.05,v:.25})}
};
/* ===== Things a blow leaves for a moment: a flash, cracked ground, roots out of the earth, a swipe, a crown of water ===== */
const Marks3={
  L:[],
  add(k,x,y,life,size,h,face){if(speed>9||this.L.length>40)return;Sheets.need('beast_x_'+k);this.L.push({k,x,y,t:vt,life,size,h:h||0,face:face||1,bld:1,titan:3,mark:1,id:Math.random()*1e4|0})},
  collect(vis,x0,x1,y0,y1){for(let i=this.L.length-1;i>=0;i--){const m=this.L[i];if(vt-m.t>m.life){this.L.splice(i,1);continue}if(m.x<x0-2||m.x>x1+2||m.y<y0-2||m.y>y1+3)continue;Animals.screen(m);m.dk+=m.k==='crack'?-1.6:m.k==='burst'||m.k==='sweep'?1.2:.15;vis.push(m)}},
  paint(g,m,pc){const A=BeastArt.P[m.k],q='beast_x_'+m.k,u=(vt-m.t)/m.life,k0=pc*.0176*m.size,X=Iso.sx(m.x,m.y),Y=Iso.sy(m.x,m.y)-m.h*pc,f=m.face<0?-1:1;if(!A)return;g.save();g.imageSmoothingEnabled=true;
    if(m.k==='burst'){const s=.55+.75*(1-(1-u)**3);g.globalCompositeOperation='lighter';g.setTransform(f*s,0,0,s,X,Y);Sheets.put(g,q,A,0,k0,Math.min(1,(1-u)*1.7));const G=Light.glowSprite('#ffe0a0'),R=pc*1.5*s;g.setTransform(1,0,0,1,0,0);g.globalAlpha=.6*(1-u);g.drawImage(G,X-R,Y-R,R*2,R*2)}
    else if(m.k==='crack'){const s=.6+.4*Math.min(1,(vt-m.t)/.12);g.setTransform(f*s,0,0,s,X,Y);Sheets.put(g,q,A,0,k0,Math.min(1,(1-u)*2.5))}
    else if(m.k==='roots'){/* they break out of the earth, stand, and draw back */const e=vt-m.t,up=e<.22?sm(e/.22)*1.08:e<.34?1.08-.08*(e-.22)/.12:e>m.life-.7?sm((m.life-e)/.7):1,h=A.h*k0;g.beginPath();g.rect(X-h*2,Y-h*2,h*4,h*2+A.h*k0*.27);g.clip();g.setTransform(f,0,Math.sin(e*31)*.02*(e<.6?1:0),1,X,Y+(1-up)*A.ay*k0);Sheets.put(g,q,A,0,k0,1)}
    else if(m.k==='sweep'){g.setTransform(f*(.9+.12*u),0,0,.9+.12*u,X,Y);Sheets.put(g,q,A,0,k0,Math.min(1,u*8)*(1-u)**.7)}
    else if(m.k==='splash'){const s=.35+.9*Math.sin(Math.min(1,u*1.25)*1.57),d=u>.5?(u-.5)*2:0;g.beginPath();g.rect(X-pc*4,Y-pc*6,pc*8,pc*6.3);g.clip();g.setTransform(f*(1+.35*u),0,0,s*(1-d*.35),X,Y+d*pc*.35);Sheets.put(g,q,Object.assign({},A,{ay:A.h*.86}),0,k0*1.25,(1-d)*.95)}
    g.restore();g.globalAlpha=1;g.setTransform(1,0,0,1,0,0)}
};
/* ===== Leaves torn loose: each turns, sways and settles ===== */
const Leaves={
  P:[],lt:0,C:['#6fa83a','#8fbf48','#4f8a30','#a8c85a','#c9b04a'],
  add(x,y,h,v){if(this.P.length>260||laws.fx===0)return;const a=Math.random()*6.283,s=(v||.4)*Math.random();this.P.push({x,y,h,vx:Math.cos(a)*s,vy:Math.sin(a)*s,vh:(v||0)*Math.random()*.9,r:Math.random()*6.283,w:3+Math.random()*4,s:.05+Math.random()*.05,c:this.C[Math.random()*5|0],t:0,ph:Math.random()*6})},
  draw(pc){const dt=Math.min(.06,Math.max(0,vt-this.lt));this.lt=vt;const P=this.P;if(!P.length)return;const[wx,wy]=FX.wind();ctx.setTransform(1,0,0,1,0,0);let j=0;for(const p of P){p.t+=dt;if(p.h>0){const d=1-dt*1.8;p.vx=p.vx*d+wx*.5*dt;p.vy=p.vy*d+wy*.5*dt;p.vh=Math.max(-.75,p.vh-2.2*dt);p.x+=(p.vx+Math.sin(p.t*3+p.ph)*.35)*dt;p.y+=(p.vy+Math.cos(p.t*2.6+p.ph)*.35)*dt;p.h=Math.max(0,p.h+p.vh*dt);p.r+=p.w*dt;p.g=p.t}else if(p.t-p.g>4)continue;P[j++]=p;const X=Iso.sx(p.x,p.y),Y=Iso.sy(p.x,p.y)-p.h*pc,s=p.s*pc;if(s<.8||X<0||X>cv.width)continue;const c=Math.cos(p.r),z=Math.abs(Math.cos(p.t*4+p.ph))*.8+.2;ctx.globalAlpha=p.h>0?1:Math.max(0,1-(p.t-p.g)/4);ctx.setTransform(c,Math.sin(p.r),-Math.sin(p.r)*z,c*z,X,Y);ctx.fillStyle=p.c;ctx.beginPath();ctx.moveTo(-s,0);ctx.quadraticCurveTo(0,-s*.75,s*1.1,0);ctx.quadraticCurveTo(0,s*.75,-s,0);ctx.fill();if(s>3){ctx.strokeStyle='rgba(30,50,16,.5)';ctx.lineWidth=.7;ctx.beginPath();ctx.moveTo(-s,0);ctx.lineTo(s,0);ctx.stroke()}}P.length=j;ctx.globalAlpha=1;ctx.setTransform(1,0,0,1,0,0)}
};
/* ===== The serpent's jet: water thrown out of the mouth, a hard white core that breaks into drops and spray ===== */
const WaterJet={
  P:[],lt:0,S:null,
  build(){if(this.S)return this.S;const Z=64,n=Noise(6151),m=Noise(2903);this.S=[];for(let k=0;k<6;k++){const c=el('canvas');c.width=c.height=Z;const g=c.getContext('2d'),I=g.createImageData(Z,Z),D=I.data,core=k<3;for(let y=0;y<Z;y++)for(let x=0;x<Z;x++){const u=(x+.5)/Z*2-1,v=(y+.5)/Z*2-1,r=Math.hypot(u,v),a=n(x/12+k*9,y/9,4),b=m(x/5+k*5,y/3.4,2),f=cl((1-r-(a-.5)*(core?.7:1.3))/.42),h=cl(.35+(b-.5)*1.4+.5*f-.25*v),o=(y*Z+x)*4;D[o]=36+215*h;D[o+1]=118+134*h;D[o+2]=176+78*h;D[o+3]=255*f*f*(3-2*f)*(core?.95:.6)*(.55+.45*b)}g.putImageData(I,0,0);this.S.push(c)}return this.S},
  emit(m,to,dt,pw){const dx=to.x-m.x,dy=to.y-m.y,L=Math.max(1.2,Math.hypot(dx,dy)),v=8.5+L*.4,T=L/v,n=Math.min(12,dt*130);for(let i=0;i<n;i++){const s=Math.random()*dt,sp=v*(.9+Math.random()*.2),j=()=>(Math.random()-.5)*.09;/* so that it comes down on the mark */const vh=(.35-m.h)/T+3.2*T+(Math.random()-.5)*.7;this.P.push({x:m.x+dx/L*sp*s,y:m.y+dy/L*sp*s,h:m.h+vh*s,vx:(dx/L+j())*sp,vy:(dy/L+j())*sp,vh,t:s,life:T*1.12+.25,r:.1+Math.random()*.05,g:.3+Math.random()*.25,k:Math.random()*3|0,hit:0})}},
  draw(pc){const dt=speed>0?Math.min(.06,Math.max(0,vt-this.lt)):0;this.lt=vt;const P=this.P;if(!P.length)return;const S=this.build();let j=0;ctx.imageSmoothingEnabled=true;for(const p of P){p.t+=dt;if(p.t>p.life)continue;p.vh-=6.4*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.h+=p.vh*dt;const u=p.t/p.life;if(p.h<.18&&!p.hit){p.hit=1;p.h=.18;const a=Math.random()*6.283,s=1.6*Math.random();p.vx=p.vx*.18+Math.cos(a)*s;p.vy=p.vy*.18+Math.sin(a)*s;p.vh=1.2+Math.random()*2.4;p.life=p.t+.42;p.k=3+(p.k%3);p.g=.2+Math.random()*.16;if(Math.random()<.3)FX.puff(p.x,p.y,.1,{tone:'steam',r:.2,grow:2.8,life:.9,a:.4,vh:.6});if(Math.random()<.85)FX.puff(p.x,p.y,.15,{drop:1,vx:p.vx*1.6,vy:p.vy*1.6,vh:1.5+Math.random()*2.4,r:.035,grow:0,life:.9,a:.95,col:'rgba(226,242,253,'})}
      P[j++]=p;const X=Iso.sx(p.x,p.y),Y=Iso.sy(p.x,p.y)-p.h*pc,r=(p.r+p.g*Math.pow(u,1.2)*(p.hit?1:.5))*pc,vX=(p.vx-p.vy)*ISO_C,vY=(p.vx+p.vy)*ISO_C/2-p.vh,an=Math.atan2(vY,vX),st=p.hit?1:2.1-u*.7,c=Math.cos(an),d=Math.sin(an);if(r<.6)continue;ctx.globalAlpha=Math.min(1,p.t*30)*(p.hit?.6*(1-(p.t-(p.life-.42))/.42):.9*(1-u*.25));ctx.setTransform(c*st,d*st,-d,c,X,Y);ctx.drawImage(S[u>.62&&p.k<3?p.k+3:p.k],-r,-r,r*2,r*2)}P.length=j;ctx.globalAlpha=1;ctx.setTransform(1,0,0,1,0,0)}
};
/* ===== Whales: in deep water one comes up now and then, breathes, calls, and goes down again (seen only, like the fish
   and the birds); and the one the sea leaves on the beach (Tempests.whales) lies there breathing until it no longer does ===== */
const WhaleArt={
  L:[],next:0,lt:0,
  tend(pc){const dt=Math.min(.1,Math.max(0,vt-(this.lt||vt)));this.lt=vt;if(pc<6||pc>90){if(pc<5)this.L.length=0}else if(vt>this.next&&this.L.length<2&&speed>0&&laws.fx!==0){this.next=vt+9+Math.random()*16;const V=Iso.view();for(let k=0;k<24;k++){const x=V.x0+Math.random()*(V.x1-V.x0),y=V.y0+Math.random()*(V.y1-V.y0);if(!Iso.on(x,y,-pc*2)||!this.deep(x,y,3.4)||typeof EA!=='undefined'&&(EA.hidden(x,y)||EA.hidden(x-3,y+3)||EA.hidden(x+3,y-3)))continue;if(Titans.live('serpent').some(T=>Math.hypot(T.x-x,T.y-y)<9))break;const f=Math.random()<.5?1:-1;this.L.push({x,y,f,t:0,ph:0,dip:1,st:'up',left:14+Math.random()*16,id:Math.random()*1e4|0});break}}
    for(let i=this.L.length-1;i>=0;i--){const w=this.L[i];w.t+=dt*(speed>0?1:0);const v=w.st==='swim'||w.st==='up'||w.st==='down'?.55:.1;const nx=w.x+w.f*v*dt*.7,ny=w.y-w.f*v*dt*.7;if(this.deep(nx,ny,2)){w.x=nx;w.y=ny}else if(w.st!=='down'){w.st='down';w.t=0}w.v=v;w.ph=(w.ph+v*dt/(this.stride))%1;
      if(w.st==='up'){w.dip=Math.max(0,1-w.t/1.8);if(!w.dip){w.st='swim';w.t=0;w.sp=vt+1}}else if(w.st==='swim'){if(w.t>5+w.id%4&&!w.did){w.did=1;w.st=w.id%3?'idle':'call';w.t=0;if(w.st==='call')BeastArt.sound('whale',w.x,w.y)}else if(w.t>w.left){w.st='down';w.t=0}}else if(w.st==='idle'){if(w.t>5.5){w.st='swim';w.t=0}}else if(w.st==='call'){if(w.t>40/14){w.st='swim';w.t=0}}else if(w.st==='down'){w.dip=Math.min(1,w.t/2.4);if(w.dip>=1){this.L.splice(i,1);continue}}
      if(w.sp&&vt>w.sp&&w.st!=='down'){w.sp=vt+6+Math.random()*4;this.spout(w)}if(w.bl&&vt<w.bl)this.blow(w)}},
  stride:BEAST_ANIMS.whale.stride*3.9/320,
  deep(x,y,r){if(typeof PirBase!=='undefined'&&PirBase.over2(x,y,2.4+r*.4))return false;for(const[a,b]of[[0,0],[r,0],[-r,0],[0,r],[0,-r],[r*.7,r*.7],[-r*.7,-r*.7],[r*.7,-r*.7],[-r*.7,r*.7]]){const X=x+a|0,Y=y+b|0;if(X<1||Y<1||X>=W.N-1||Y>=W.N-1||W.H[Y*W.N+X]>W.sea-.055)return false}return true},
  spout(w){w.bl=vt+.75;BeastArt.sound('spout',w.x,w.y)},
  blow(w){if(laws.fx===0)return;const x=w.x+w.f*.36,y=w.y-w.f*.36,R=()=>Math.random();for(let k=0;k<3;k++)FX.puff(x+(R()-.5)*.06,y+(R()-.5)*.06,.5+R()*.2,{tone:'steam',vx:(R()-.5)*.22,vy:(R()-.5)*.22,vh:1.5+R()*1.5,r:.05+R()*.05,grow:4,life:.9+R()*.9,a:.5,wind:1});for(let k=0;k<4;k++)FX.puff(x,y,.55,{drop:1,vx:(R()-.5)*.7,vy:(R()-.5)*.7,vh:2.2+R()*2.2,r:.02+R()*.02,grow:0,life:1.3,a:.9,col:'rgba(228,242,252,'})},
  collect(vis){for(const w of this.L){w.bld=1;w.titan=3;w.whale=1;Animals.screen(w);vis.push(w)}},
  paint(g,w,pc){const S=BEAST_ANIMS.whale.seq,q=w.st==='idle'||w.st==='call'?w.st:'swim',Q=S[q],k=pc*BeastArt.U.whale,X=Iso.sx(w.x,w.y),Y=Iso.sy(w.x,w.y)+Math.sin(vt*1.1+w.id)*pc*.05,f=q==='swim'?Math.floor(w.ph*Q.n)%Q.n:q==='idle'?Math.floor(w.t*Q.fps)%Q.n:Math.min(Q.n-1,Math.floor(w.t*Q.fps));g.save();g.setTransform(1,0,0,1,0,0);
    if(pc>8){for(let j=0;j<2;j++){const u=(vt*.35+j/2+w.id)%1,r=pc*(1.1+u*.8);g.globalAlpha=.3*(1-u)*(1-w.dip);g.strokeStyle='#e8f4fb';g.lineWidth=Math.max(.7,pc*.035);g.beginPath();g.ellipse(X-w.f*u*pc*.4,Y+pc*.05,r,r*.32,0,0,7);g.stroke()}}
    const put=a=>{g.setTransform(w.f,0,0,1,X,Y+w.dip*pc*1.5);return Sheets.put(g,'beast_whale_'+q,Q,f,k,a)};if(w.dip>0)BeastArt.under(g,X,Y,pc,put);else put(1);for(const z of['swim','idle','call'])Sheets.need('beast_whale_'+z);g.restore();g.globalAlpha=1;g.setTransform(1,0,0,1,0,0)},
  /* on the beach */
  beached(g,o,pc){const u=(W.time-o.at)/(DAY*6),S=BEAST_ANIMS.whale.seq,alive=u<.25;let q='lie',f;if(!Sheets.need('beast_whale_lie'))return false;Sheets.need('beast_whale_flop');if(u>=.62)return false;const Z=o._z||(Object.defineProperty(o,'_z',{value:{f:vt+3},enumerable:false}),o._z);if(alive&&speed>0&&vt>Z.f&&Sheets.has('beast_whale_flop')){Z.s=vt;Z.f=vt+5+Math.random()*7}const e=vt-(Z.s||-9);if(alive&&e<18/15){q='flop';f=Math.min(17,Math.floor(e*15));if(Math.random()<.3&&laws.fx!==0)FX.puff(o.x-o.f*.7+(Math.random()-.5)*.6,o.y+o.f*.7+(Math.random()-.5)*.6,.05,{tone:'sand',r:.16,grow:2.4,life:1,a:.45,vh:.4,vx:(Math.random()-.5),vy:(Math.random()-.5)})}else f=alive?Math.floor(vt*S.lie.fps)%S.lie.n:0;
    const X=Iso.sx(o.x,o.y),Y=Iso.sy(o.x,o.y),k=pc*BeastArt.U.whale,a=u>.55?Math.max(0,1-(u-.55)/.07):1;g.save();g.setTransform(1,0,0,1,0,0);if(TreeSprites.shadow){const R=pc*2.1;g.globalAlpha=.8*a;g.drawImage(TreeSprites.shadow,X-R,Y-R*.26,R*2,R*.52)}g.setTransform(o.f,0,0,1,X,Y);if(!alive)g.filter=u>.4?'grayscale(.45) brightness(.82) sepia(.18)':'grayscale(.25) brightness(.92)';Sheets.put(g,'beast_whale_'+q,S[q],f,k,a);g.restore();g.globalAlpha=1;g.setTransform(1,0,0,1,0,0);return a>=1}
};
/* ===== The black towers: four of them, by the number of the house. Fires on the roof, banners in the wind, windows that
   glow at night; when nobody is left in one, the fires are out and it is a broken shell ===== */
const TowerArt={
  K:['tw_a1','tw_a2','tw_b1','tw_b2'],W:4.7,
  draw(g,b,pc){const n=this.K[(b.id|0)%4],A=BEAST_PIECES[n],k=pc*this.W/A.w,dead=!!b.abandoned,q='beast_x_'+n+(dead?'_r':'');if(!Sheets.need(q))return false;const X=b.sx,Y=b.sy-pc*.12,w=A.w*k,h=A.ay*k;g.save();g.setTransform(1,0,0,1,0,0);g.imageSmoothingEnabled=true;
    if(TreeSprites.shadow){const R=w*.62;g.globalAlpha=.7;g.drawImage(TreeSprites.shadow,X-R+(Light.sx||0)*w*.1,Y-R*.42,R*2,R*.86);g.globalAlpha=1}
    if(Settle.sel===b.id){g.strokeStyle='#e6bb62';g.lineWidth=Math.max(1.5,pc*.04);g.beginPath();g.ellipse(X,Y-w*.06,w*.52,w*.2,0,0,7);g.stroke()}
    const age=dead?cl((W.time-b.abandoned)/(YEAR*3)):0,lit=!dead&&b.done!==0;const ban=()=>{if(dead)return;(A.ban||[]).forEach((z,i)=>this.banner(g,'beast_x_'+n+'_b'+i,z,X,Y,k,b.id+i*3))};
    g.setTransform(1,0,0,1,X,Y);Sheets.put(g,q,Object.assign({c:1},A),0,k,1-age*.5);g.setTransform(1,0,0,1,0,0);ban();
    if(lit){if(!Flame.on())Flame.warm();Flame.l=Flame.lean();(A.fl||[]).forEach((z,i)=>{const x=X+z[0]*k,y=Y+z[1]*k,s=z[2]*k;Flame.put(g,'wide',x,y+s*.28,s*2.1,b.id*5+i,.95);if(speed>0&&Math.random()<.05&&laws.fx!==0)FX.hot(b.x+z[0]*k/pc/ISO_C/2,b.y-z[0]*k/pc/ISO_C/2,-z[1]*k/pc,{vx:(Math.random()-.5)*.3,vy:(Math.random()-.5)*.3,vh:.9+Math.random(),g:-.2,life:1.4,r:.024,col:'#ff7a30',flick:1,wob:1})});this.lit.push([n,X,Y,k,b.id])}
    g.restore();g.globalAlpha=1;g.setTransform(1,0,0,1,0,0);BuildArt.drawn.push([b,(X-w*.34)/dpr,(Y-h*(dead?.6:1))/dpr,(X+w*.34)/dpr,Y/dpr]);return true},
  /* cloth: the picture in strips, each a little later in the wave than the one before */
  banner(g,q,z,X,Y,k,id){const s=Sheets.need(q);if(!s)return;const lv=Sheets.lvl(s,k);if(LEAN){if(!(s.top<=lv))s.top=lv;if(!s.L[lv])Sheets.soon(s)}const im=s.L[lv]||s.L[1],w=z.w*k,h=z.h*k,x=X+z.x*k,y=Y+z.y*k,n=Math.max(4,Math.min(18,(z.ax==='x'?w:h)/2|0)),left=z.x<0,iw=im.width,ih=im.height,wd=Math.abs(FX.wind()[0])*.5+.7;for(let i=0;i<n;i++){const u=i/n,d=z.ax==='x'?(left?1-u:u):u,o=Math.sin(vt*3.6-d*4.6+id)*d*(z.ax==='x'?h*.12:w*.1)*wd;if(z.ax==='x')g.drawImage(im,u*iw,0,iw/n+.6,ih,x+u*w,y+o,w/n+.6,h);else g.drawImage(im,0,u*ih,iw,ih/n+.6,x+o,y+u*h,w,h/n+.6)}},
  lit:[],
  glow(pc){const L=this.lit;if(!L.length)return;const d=Math.min(1,Light.dark||0);if(d>.05){ctx.imageSmoothingEnabled=true;for(const[n,X,Y,k,id]of L){const A=BEAST_PIECES[n],f=.82+.12*Math.sin(vt*2.3+id)+.06*Math.sin(vt*9+id);ctx.globalCompositeOperation='lighter';ctx.setTransform(1,0,0,1,X,Y);Sheets.put(ctx,'beast_x_'+n+'_g',Object.assign({c:1},A),0,k,d*f);ctx.setTransform(1,0,0,1,0,0);const G=Light.glowSprite('#ff4a20'),R=A.w*k*.5;ctx.globalAlpha=.3*d*f;ctx.drawImage(G,X-R,Y+A.ban[0].y*k*.6-R,R*2,R*2);for(const z of A.fl){const r=z[2]*k*4;ctx.globalAlpha=.5*d*f;ctx.drawImage(Light.glowSprite('#ff8a30'),X+z[0]*k-r,Y+z[1]*k-r,r*2,r*2)}}ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over'}L.length=0}
};
{const C=TitanArt.collect;TitanArt.collect=function(vis,x0,x1,y0,y1){C.apply(this,arguments);BeastArt.eyes.length=0;TowerArt.lit.length=0;Marks3.collect(vis,x0,x1,y0,y1);WhaleArt.tend(W.K*cam.z*dpr);WhaleArt.collect(vis);for(const o of Tempests.whales){o.bld=1;o.titan=3;Animals.screen(o);vis.push(o)}};
 const P=TitanArt.paint;TitanArt.paint=function(g,T,pc,bone){if(T.titan===3){if(T.mark){Marks3.paint(g,T,pc);return}if(T.whale){WhaleArt.paint(g,T,pc);return}if(T.meat!=null){if(!WhaleArt.beached(g,T,pc)){const c=ctx;TempestFX.whale0(T,pc);ctx=c;ctx.setTransform(1,0,0,1,0,0);if((W.time-T.at)/(DAY*6)>.55)WhaleArt.beached(g,T,pc)}return}return P.apply(this,arguments)}
    if(!BeastArt.N[T.k])return P.apply(this,arguments);if(!bone){if(!BeastArt.paint(g,T,pc))P.apply(this,arguments);return}
    const a=BeastArt.corpse(g,T,pc);if(a===1||a===0&&T.k==='serpent')return;if(T.k==='serpent')return;if(a===false||a===0)return P.apply(this,arguments);g.save();P.apply(this,arguments);g.restore();BeastArt.corpse(g,T,pc)};
 const O=TitanArt.over;TitanArt.over=function(pc){BeastArt.tend();O.call(this,pc);WaterJet.draw(pc);Leaves.draw(pc)};
 const G=DisasterFX.glow;DisasterFX.glow=function(pc){G.call(this,pc);BeastArt.glow(pc);TowerArt.glow(pc)};
 const H=DisasterFX.hot;DisasterFX.hot=function(){return BeastArt.eyes.length>0||H.call(this)};
 const D=BuildArt.draw;BuildArt.draw=function(g,b,pc){if(b.kind==='black_tower'&&b.done&&!b.titan&&!(b.blaze>0)&&pc>5&&TowerArt.draw(g,b,pc))return;return D.apply(this,arguments)};
 const K=TitanArt.pick;TitanArt.pick=function(sx,sy,pc){for(const T of Titans.live()){if(!BeastArt.N[T.k])continue;const X=Iso.sx(T.x,T.y)/dpr,Y=Iso.sy(T.x,T.y)/dpr,r=pc/dpr;if(Math.abs(sx-X)<r*1.5&&sy<Y+r*.4&&sy>Y-r*(T.k==='giant'&&T.st==='sit'?3.4:4.2))return T}return K.call(this,sx,sy,pc)}}
DV.on('worldReset',()=>{Marks3.L=[];Leaves.P=[];WaterJet.P=[];WhaleArt.L=[]});

;
