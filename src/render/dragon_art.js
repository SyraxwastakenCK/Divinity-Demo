/* ---- src/render/dragon_art.js ---- */
'use strict';
/* ===== The dragon, drawn frame by frame, and its fire =====
   Its pictures were drawn by the player of this world; tools/dragontool/ bent them into 22 movements (about 640 frames, all
   standing on one point). They are in dist/assets_7.js, their numbers in src/content/dragon_anims.js.
   - The dragon is always in one of six postures (asleep, on all fours, on two legs with open wings, breathing fire on the
     ground, flying, breathing fire in the air). From one to another there are only drawn ways: to fly off it wakes, opens its
     wings, crouches and springs. A flying loop is left only where the next movement begins, so nothing ever jumps.
   - Walking is tied to the ground really covered. It leans into its climb and its dive and turns through its narrow side.
   - It dies as it lived: on the ground it rears, sinks and lies down; out of the air it is thrown back, falls and breaks.
     The body lies for some days before only bones are left.
   - The fire is matter, not a picture: burning gas thrown from the mouth, slowed by the air, torn by whirls, rolling out over
     the ground where it strikes, rising as it cools from white over orange to soot, with sparks, smoke and light.
   TitanArt.dragon (titans_art.js) still draws the old one until the pictures are there. */
const DragonArt={
  A:DRAGON_ANIMS,S:{},M:new WeakMap(),W:4.7,   /* W: length of the standing dragon, in cells */
  FOOT:{sleep:'sleep',four:'idle',two:'ready',gfire:'gb',air:'fly',afire:'hb'},
  /* the drawn ways between the postures: [clip, backwards] */
  WAY:{sleep:{four:['settle',1]},four:{sleep:['settle',0],two:['unfold',0]},two:{four:['unfold',1],air:['launch',0],gfire:['gin',0]},gfire:{two:['gout',0]},air:{two:['touch',0],afire:['hin',0]},afire:{air:['hout',0]}},
  route(a,b){if(a===b)return[];const Q=[[a]],seen={[a]:1};while(Q.length){const p=Q.shift(),e=p[p.length-1];for(const n in this.WAY[e]){if(seen[n])continue;const r=p.concat(n);if(n===b)return r.slice(1);seen[n]=1;Q.push(r)}}return[b]},
  /* ---------- pictures: fetched when a dragon is about, put away again when none has been seen for a while ---------- */
  need(q,ahead){if(this.one)return Sheets.need('dragon_'+q,ahead);let s=this.S[q];if(s){s.u=rt;return s.L?s:null}s=this.S[q]={u:rt,L:null};if(Sheets.aside('dragon_'+q,s,true,()=>this.S[q]===s))return null;const im=new Image();im.onload=()=>{const W1=im.width,H1=im.height,small=k=>{const w=Math.ceil(W1/k),h=Math.ceil(H1/k),plain=()=>{const n=el('canvas');n.width=w;n.height=h;const g=n.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(im,0,0,w,h);return n};if(typeof createImageBitmap!=='function')return plain();return createImageBitmap(im,{resizeWidth:w,resizeHeight:h,resizeQuality:'high'}).catch(plain)};   /* made beside the game, not in its way */
      const go=()=>Promise.all([small(2),small(4),small(8)]).then(M=>{/* its shadow: the outline, small and soft */const h=el('canvas'),b=M[1];h.width=b.width;h.height=b.height;const g=h.getContext('2d');g.drawImage(b,0,0);g.globalCompositeOperation='source-in';g.fillStyle='#000';g.fillRect(0,0,h.width,h.height);s.sh=h;s.L=[im,...M]}).catch(()=>{s.bad=1});im.decode?im.decode().then(go,go):go()};im.onerror=()=>{s.bad=1};im.src=asset('dragon_'+q,'assets/animals/dragon_'+q+'.png');return null},
  ready(){return!!(this.S.idle&&this.S.idle.L||this.S.fly&&this.S.fly.L||this.S.sleep&&this.S.sleep.L)},
  tend(){if((this.tT||0)>vt)return;this.tT=vt+.25;const live=Titans.live('dragon').filter(T=>Iso.on(T.x,T.y,W.K*cam.z*dpr*22)),dead=Titans.bones.some(b=>b.k==='dragon'&&b.v&&W.time-b.at<DAY*4&&Iso.on(b.x,b.y,W.K*cam.z*dpr*22));
    if(live.length&&this.one)this.near(live);else if(live.length){const O=live.some(T=>T.z>.3)?['fly','hin','hb','hout','touch','launch','ready','idle','unfold','gin','gb','gout','walk','stepin','settle','sleep','hit','fall','impact','die','look','back','low']:['sleep','idle','ready','settle','unfold','launch','fly','gin','gb','gout','stepin','walk','hin','hb','hout','touch','die','look','back','low','hit','fall','impact'];let n=0;for(const q of O){const s=this.S[q];if(s){s.u=rt;if(!s.L&&!s.bad)n++}else if(n<3){this.need(q);n++}}}
    else if(dead)for(const q of['die','impact','fall'])this.need(q);
    else if(!this.one)for(const q in this.S)if(rt-this.S[q].u>45){const s=this.S[q];delete this.S[q];if(s.L&&s.L[0].close)s.L[0].close()}},
  /* on a phone: all its movements at once are 380 MB, and they were held outside the common store and its limit. There they lie in that store (Sheets), and only
     what it does now, what can come next, and what a wounded one may need are fetched; until a picture has come it goes on with what it was doing */
  one:LEAN,
  near(live){const N=new Set();for(const T of live){const Z=this.M.get(T),want=this.want(T),at=Z?Z.at:want;if(Z){N.add(Z.seq);if(Z.p)N.add(Z.p.seq)}N.add(this.FOOT[at]);let e=at;for(const w of this.route(at,want)){if(this.WAY[e]&&this.WAY[e][w])N.add(this.WAY[e][w][0]);N.add(this.FOOT[w]);e=w}
      for(const w in this.WAY[at]){N.add(this.WAY[at][w][0]);N.add(this.FOOT[w])}if(at==='four')for(const q of['stepin','walk','look','back','low'])N.add(q);if(T.st==='fight'||T.hp<TITANS.dragon.max*.5)for(const q of T.z>.3?['hit','fall','impact']:['die'])N.add(q)}
    let n=0;for(const q of N){const s=Sheets.S['dragon_'+q];if(s){s.u=rt;if(!s.L&&!s.bad)n++}else if(n<2){this.need(q,1);n++}}},
  /* ---------- which posture its life asks for ---------- */
  want(T){const b=T.br;if(b)return T.z>.35?'afire':'gfire';if(T.st==='sleep')return'sleep';if((T.up||0)>W.time)return T.st==='fight'?'two':'air';
    if(T.st==='land'||T.st==='settle'||T.st==='fight'||T.st==='claim'||T.st==='graze'||T.st==='bask')return T.z>1.25?'air':T.st==='fight'&&!this.walks(T)||T.z>.02?'two':'four';return T.z>.02||T.st!=='sit'?'air':'four'},
  walks(T){return T.mvT!=null&&W.time-T.mvT<.25},
  step(T){let Z=this.M.get(T);const want=this.want(T),A=this.A.seq,sp=speed>1?Math.min(5,1+(speed-1)*.6):1;if(!Z){Z={at:want,seq:this.FOOT[want],f:0,t:vt,rev:0,lt:vt,ph:0,fl:T.face||1,tilt:0,look:vt+5,x:T.x,y:T.y,z:T.z};this.M.set(T,Z)}
    const dt=Math.min(.1,Math.max(0,vt-Z.lt));Z.lt=vt;Z.dt=dt;
    const play=(q,rev,r,bl)=>{Z.p=bl>0?{seq:Z.seq,f:this.frame(Z),t:vt,d:bl}:null;Z.seq=q;Z.rev=rev;Z.t=vt;Z.f=0;Z.rate=r||1;Z.n=(Z.n||0)+1},Q=A[Z.seq];
    /* the clock of the movement */
    Z.pf=Z.f||0;if(Z.seq==='walk'){}else Z.f+=dt*Q.fps*(Z.rate||1)*(Q.loop?1:sp);
    if(speed>9&&this.route(Z.at,want).length>1){Z.at=want;Z.to=null;play(this.FOOT[want],0,1,.25);return Z}
    if(Z.to){/* on its way */
      const R=this.route(Z.to,want);
      if((Z.seq==='settle'||Z.seq==='unfold')&&R[0]===Z.at&&Z.f<Q.n-1){const a=Z.at;Z.at=Z.to;Z.to=a;Z.f=Q.n-1-Z.f;Z.rev=Z.rev?0:1}
      if(Z.f<Q.n-1)return Z;Z.at=Z.to;Z.to=null}
    if(Z.at!==want){if(Z.seq==='walk'){const n=A.walk.n,o=Math.floor(Z.ph*n);Z.ph=(Z.ph+dt*2)%1;const f=Math.floor(Z.ph*n);if(o<=11&&f>=11&&f-o<n/2)play('stepin',1,1.7,0);return Z}if(Z.seq==='stepin'&&Z.f<Q.n-1)return Z;const R=this.route(Z.at,want),n=R[0],W0=this.WAY[Z.at][n],loop=A[this.FOOT[Z.at]];
      /* out of a loop with beating wings only at the top of the beat; it hurries there */
      if((Z.at==='air'||Z.at==='afire')&&Z.seq===this.FOOT[Z.at]){const f=Z.f%loop.n;if(f>1.6&&Math.floor(Z.f/loop.n)===Math.floor(Z.pf/loop.n)){Z.rate=2;return Z}}
      if(W0){Z.to=n;play(W0[0],W0[1],(R.length>1?1.7:1)*(Z.at==='sleep'||Z.at==='four'&&want==='sleep'?1.1:1),Z.at==='four'||Z.at==='two'?.12:.05)}else{Z.at=n;play(this.FOOT[n],0,1,.2)}return Z}
    const foot=this.FOOT[Z.at];
    if(Z.at==='four'){const w=this.walks(T);Z.look=w?vt+3:Z.look;
      /* the first step and the last: it sets off and stops where its feet stand as they do at rest */
      if(w&&Z.seq!=='walk'){if(Z.seq==='stepin'&&!Z.rev){if(Z.f<Q.n-1)return Z;Z.ph=11/A.walk.n;play('walk',0,1,0)}else play('stepin',0,1,.06);return Z}
      if(Z.seq==='walk'){if(w)return Z;const n=A.walk.n,o=Math.floor(Z.ph*n);Z.ph=(Z.ph+dt*1.5)%1;const f=Math.floor(Z.ph*n);if(o<=11&&f>=11&&f-o<n/2)play('stepin',1,1,0);return Z}
      if(Z.seq==='stepin'){if(Z.f>=Q.n-1)play('idle',0,1,.06);return Z}
      if(Z.seq!=='idle'){if(Z.f>=Q.n-1){play('idle',0,1,.12);Z.look=vt+4+Math.random()*7}return Z}
      if(vt>Z.look){play(['look','back','low'][Math.random()*3|0],0,1,.12);return Z}return Z}
    if(Z.seq!==foot){const mid=foot==='hb'||foot==='gb';play(foot,0,1,mid?.05:.06)}else if(Z.at==='air')Z.rate=1+Math.max(-.18,Math.min(.35,(Z.vz||0)*.16));else Z.rate=1;return Z},
  frame(Z){const q=this.A.seq[Z.seq];if(Z.seq==='walk')return Math.floor(Z.ph*q.n)%q.n;if(q.loop)return Math.floor(Z.f)%q.n;const f=Math.min(q.n-1,Math.floor(Z.f));return Z.rev?q.n-1-f:f},
  put(g,q,f,k,al,sh){const s=this.need(q);if(!s)return false;const A=this.A.seq[q];if(sh){const w=A.w/4,h=A.h/4,x=f%A.c*w,y=(f/A.c|0)*h;g.globalAlpha=al;g.drawImage(s.sh,x,y,w,h,-A.ax*k,-A.ay*k,A.w*k,A.h*k);return true}
    let l=0;while(l<s.L.length-1&&k*(2<<l)<=1.02)l++;if(LEAN){if(!(s.top<=l))s.top=l;if(!s.L[l]){Sheets.soon(s);l=1}}const d=1<<l,w=A.w/d,h=A.h/d;g.globalAlpha=al;g.drawImage(s.L[l],f%A.c*w,(f/A.c|0)*h,w,h,-A.ax*k,-A.ay*k,A.w*k,A.h*k);return true},
  /* the hoard it sleeps on: more of it the more it has taken */
  hoard(g,T,X,Y,pc,front){const n=Math.min(150,Math.round(26+(T.gold||0)*4)),R=1.1+Math.min(.9,(T.gold||0)*.022);if(!this.coin){const c=this.coin=el('canvas');c.width=c.height=24;const q=c.getContext('2d'),m=q.createLinearGradient(4,2,20,22);m.addColorStop(0,'#fff0b0');m.addColorStop(.45,'#e4ae3c');m.addColorStop(1,'#8a5a16');q.fillStyle=m;q.strokeStyle='#5d3c10';q.lineWidth=1.4;q.beginPath();q.arc(12,12,10,0,7);q.fill();q.stroke();q.globalAlpha=.5;q.beginPath();q.arc(12,12,6.5,0,7);q.stroke()}
    g.setTransform(1,0,0,1,X,Y);g.globalAlpha=1;if(!front){const m=g.createRadialGradient(0,-pc*.05,0,0,0,pc*R*1.5);m.addColorStop(0,'rgba(150,102,28,.95)');m.addColorStop(.75,'rgba(120,80,22,.8)');m.addColorStop(1,'rgba(90,60,18,0)');g.fillStyle=m;g.save();g.scale(1,.34);g.beginPath();g.arc(0,0,pc*R*1.5,0,7);g.fill();g.restore()}
    for(let i=0;i<n;i++){const a=i*2.39996,r=Math.sqrt((i+.5)/n)*R*1.55,x=Math.cos(a)*r,y=Math.sin(a)*r*.32,u=y>.12;if(u!==!!front)continue;const s=pc*(.085+.03*(i*7%5)/4),up=(1-r/(R*1.6))*.16;g.drawImage(this.coin,x*pc-s,(y-up)*pc-s*.5,s*2,s*(1+.5*(i%3)))}},
  /* ---------- the living ---------- */
  paint(g,T,pc){
    const Z=this.step(T),X=Iso.sx(T.x,T.y),Y=Iso.sy(T.x,T.y),far=pc<9?Math.min(2.4,9/pc):1,k=pc*this.W/this.A.px*far,z=(T.z||0)*pc*1.15,dt=Z.dt||0,rm=pc||1;
    if(!(this.S[Z.seq]&&this.S[Z.seq].L))this.need(Z.seq);
    /* how it really moves on the screen, in cells a second */
    if(dt>0){const mx=(T.x-Z.x-(T.y-Z.y))*ISO_C,my=(T.x-Z.x+T.y-Z.y)*ISO_C/2,mz=(T.z||0)-Z.z,q=Math.min(1,dt*3),s=Math.max(1,speed||1);if(Math.abs(mx)+Math.abs(my)<6){Z.vx=(Z.vx||0)+(mx/dt/s-(Z.vx||0))*q;Z.vy=(Z.vy||0)+((my-mz*1.15)/dt/s-(Z.vy||0))*q;Z.vz=(Z.vz||0)+(mz/dt/s-(Z.vz||0))*q;if(Z.seq==='walk'){const A=this.A;Z.ph=(Z.ph+Math.min(.2,Math.hypot(mx,my*1.5)/(A.stride*this.W/A.px)))%1}}Z.x=T.x;Z.y=T.y;Z.z=T.z||0}
    const face=T.face||1,air=Z.at==='air'||Z.seq==='launch'||Z.seq==='touch';Z.fl+=Math.max(-dt*7,Math.min(dt*7,face-Z.fl));const fx=(Z.fl<0?-1:1)*(.34+.66*Math.abs(Z.fl)),lean=air&&Z.at!=='afire'?Math.max(-.3,Math.min(.3,Math.atan2(Z.vy||0,Math.abs(Z.vx||0)+1.4)*.42)):0;Z.tilt+=(lean-Z.tilt)*Math.min(1,dt*3.2);
    const f=this.frame(Z),low=Z.at==='sleep'&&!Z.to,hit=T.hitT&&vt-T.hitT<.22?1-(vt-T.hitT)/.22:0,dx=hit?Math.sin(vt*70)*pc*.05*hit:0,bite=T.smash&&vt-T.smash<.4?Math.sin((vt-T.smash)/.4*Math.PI):0,mul=Z.p?Math.min(1,(vt-Z.p.t)/Z.p.d):1,at=(yy,kx,ky,al,sh)=>{const go=()=>{g.setTransform(fx*kx,0,0,ky,X+dx+(sh?0:face*bite*pc*.5),yy);if(!sh&&Math.abs(Z.tilt)>.004){const c=150*this.A.px/389*k;g.translate(0,-c);g.rotate(Z.tilt);g.translate(0,c)}};
        go();let ok=this.put(g,Z.seq,f,k,al,sh);if(Z.p&&mul<1&&ok)this.put(g,Z.p.seq,Z.p.f,k,al*(1-mul),sh);else if(Z.p&&mul>=1&&!sh)Z.p=null;if(!ok&&Z.p)ok=this.put(g,Z.p.seq,Z.p.f,k,al,sh);if(ok){if(!sh){Z.ls=Z.p&&mul<.5?Z.p.seq:Z.seq;Z.lf=Z.p&&mul<.5?Z.p.f:f}}else{if(Z.ls)ok=this.put(g,Z.ls,Z.lf,k,al,sh);if(!ok&&this.one)for(const q of air?['fly','ready','idle']:['idle','ready','sleep','fly'])if(this.S[q]&&this.S[q].L){ok=this.put(g,q,0,k,al,sh);break}}return ok};
    /* shadow: its own outline, flat on the ground, paler and softer the higher it is */
    const day=typeof Light!=='undefined'&&Light.alpha!=null?Math.min(1,Light.alpha*1.6):.8,sa=Math.max(.1,(.34-.05*(T.z||0))*day);g.imageSmoothingEnabled=true;g.save();if(T.z>.05||Z.at==='air'||Z.at==='afire'){const lift=this.A.seq[Z.seq].h*0;at(Y+lift+pc*.18,1,.3,sa,1)}else at(Y+pc*.05,1.02,-.0001-.26,sa*.55,1);
    if(T.z<.6){g.setTransform(1,0,0,1,0,0);const R=pc*far*(low?1.9:1.45);g.globalAlpha=.55*day*(1-(T.z||0));if(TreeSprites.shadow)g.drawImage(TreeSprites.shadow,X-R,Y-R*.3,R*2,R*.62)}g.restore();
    const ok=at(Y-z,1,1,1,0);g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;
    if(!ok){this.old(g,T,pc,X,Y,k*this.A.px/this.W);return}
    if(hit>0){g.globalCompositeOperation='lighter';at(Y-z,1,1,.35*hit,0);g.globalCompositeOperation='source-over';g.globalAlpha=1}
    if((T.z||0)<.2&&Math.hypot(T.x-T.lair.x,T.y-T.lair.y)<.7)this.hoard(g,T,Iso.sx(T.lair.x,T.lair.y),Iso.sy(T.lair.x,T.lair.y),pc,true);
    g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;Z.fx=fx;Z.k=k;
    /* breath of the sleeper: a thread of smoke from its nose */
    if(low&&pc>14&&speed&&Math.random()<dt*1.6*Math.max(0,Math.sin(vt*1.57))){const n=this.A.nose,u=k/pc,m=n[0]*u*(Z.fl<0?-1:1)/ISO_C/2;FX.puff(T.x+m+.02,T.y-m+.02,-n[1]*u,{tone:'smoke',r:.05,grow:4,life:2.4,a:.4,vh:.35,vx:.12*face,vy:-.12*face,wind:1})}
    if(T.hp<TITANS.dragon.max*.98){const w=pc*far*1.75,h=Math.max(3,pc*.07),y=Y-z-this.A.seq[Z.seq].ay*k-pc*.25;g.fillStyle='rgba(10,8,6,.65)';g.fillRect(X-w/2,y,w,h);g.fillStyle='#d8553e';g.fillRect(X-w/2,y,w*Math.max(0,T.hp/TITANS.dragon.max),h)}},
  /* before the pictures are there */
  old(g,T,pc,X,Y,s){g.save();g.setTransform(s*.27*(T.face||1),0,0,s*.27,X,Y-(T.z||0)*pc*1.15);g.lineJoin='round';TitanArt.dragon(g,T);g.restore();g.setTransform(1,0,0,1,0,0)},
  /* where its open mouth is: map point and height, or null while it is shut */
  mouth(T,pc){const Z=this.M.get(T);if(!Z||!Z.k)return null;const q=this.A.seq[Z.seq],m=q.m;if(!m)return null;const p=m[this.frame(Z)%m.length],u=Z.k/pc,X=p[0]*u*Z.fx,d=X/ISO_C/2;return{x:T.x+d,y:T.y-d,h:(T.z||0)*1.15-p[1]*u,on:!Z.to}},
  /* ---------- the dead: the fall, the body, the bones ---------- */
  LIE:2.6,
  corpse(g,b,pc){/* true while there is still a body */
    const age=W.time-b.at;if(!b.v||age>DAY*(this.LIE+1)||age<0)return false;let M=this.M.get(b);if(!M){M={t:age<3?vt:vt-60,z:b.z||0};this.M.set(b,M)}
    const e=(vt-M.t)*(speed>1?Math.min(4,speed):1),A=this.A.seq,X=Iso.sx(b.x,b.y),Y=Iso.sy(b.x,b.y),k=pc*this.W/this.A.px*(pc<9?Math.min(2.4,9/pc):1),face=b.face||1;let q,f,z=0;
    if(M.z>.3){const h=A.hit.n/A.hit.fps,s=Math.max(0,e-.45);z=Math.max(0,M.z-1.9*s*s);if(z>0){if(e<h){q='hit';f=Math.floor(e*A.hit.fps)}else{q='fall';f=Math.floor((e-h)*A.fall.fps)%A.fall.n}}else{if(!M.im)M.im=e;q='impact';f=Math.min(A.impact.n-1,Math.floor((e-M.im)*A.impact.fps));if(e<h&&f===0)f=0}}
    else{q='die';f=Math.min(A.die.n-1,Math.floor(e*A.die.fps));if(f>=26&&!M.im&&e<30)M.im=e}
    if(M.im&&!M.dust){M.dust=1;if(vt-M.t<20&&laws.fx!==0){const hard=M.z>.3;for(let i=0;i<(hard?34:12);i++){const a=Math.random()*6.283,v=(hard?1.5:.7)*(.4+Math.random());FX.puff(b.x+Math.cos(a)*.7,b.y+Math.sin(a)*.7,.05,{vx:Math.cos(a)*v,vy:Math.sin(a)*v,vh:.3+Math.random()*(hard?.9:.4),r:.25+Math.random()*.25,grow:2.8,life:1.4+Math.random()*1.2,a:.5,tone:'dust'})}if(hard){for(let i=0;i<16;i++){const a=Math.random()*6.283,v=1+Math.random()*1.6;FX.puff(b.x,b.y,.1,{drop:1,vx:Math.cos(a)*v,vy:Math.sin(a)*v*.7,vh:2+Math.random()*2.4,r:.05+Math.random()*.05,grow:0,life:.8,a:.95,col:'rgba(84,66,46,'})}if(speed&&speed<=5&&Iso.on(b.x,b.y,pc*4))Disaster.shake=Math.max(Disaster.shake||0,.35);this.sound('fall',b.x,b.y)}}}
    if(z>0&&laws.fx!==0&&Math.random()<.5)FX.puff(b.x,b.y,z*1.15+1,{tone:'soot',r:.18,grow:3,life:1.5,a:.38,vh:.3,wind:1});
    const al=Math.max(0,Math.min(1,DAY>0?(DAY*(this.LIE+1)-age)/DAY:1));g.imageSmoothingEnabled=true;g.save();g.setTransform(face,0,0,z>0?.3:-.24,X,Y+pc*.1);this.put(g,q,f,k,.3*al*(z>0?.7:.6),1);if(z<=0&&TreeSprites.shadow){const R=pc*1.9;g.setTransform(1,0,0,1,0,0);g.globalAlpha=.5*al;g.drawImage(TreeSprites.shadow,X-R,Y-R*.26,R*2,R*.56)}g.setTransform(face,0,0,1,X,Y-z*pc*1.15);const ok=this.put(g,q,f,k,al,0);
    if(!ok)this.need(q);g.restore();g.globalAlpha=1;g.setTransform(1,0,0,1,0,0);return al>=1?(ok?1:0):al},
  /* ---------- sounds ---------- */
  sound(k,x,y){if(typeof Sound==='undefined'||!Sound.c||Sound.c.state!=='running'||speed>5)return;const X=Iso.sx(x,y)/cv.width,z=Math.max(.15,Math.min(1,cam.z*W.K/40));if(X<-.4||X>1.4)return;const pan=Math.max(-1,Math.min(1,(X-.5)*1.7)),o={pan,hall:1};
    if(k==='breath'){Sound.hit({f:260,to:1100,type:'bandpass',q:.7,d:.7,a:.12,v:.42*z,...o});Sound.hit({f:1500,to:420,type:'lowpass',d:2,a:.25,v:.5*z,at:Sound.c.currentTime+.12,...o});Sound.hit({f:140,to:60,type:'lowpass',d:2.1,a:.2,v:.5*z,at:Sound.c.currentTime+.1,pan})}
    else if(k==='roar'){Sound.tone({f:92,to:58,d:1.5,a:.12,v:.2*z,type:'sawtooth',lp:520,...o});Sound.tone({f:139,to:74,d:1.3,a:.1,v:.12*z,type:'sawtooth',lp:760,...o});Sound.hit({f:480,to:190,type:'bandpass',q:1.2,d:1.4,a:.1,v:.3*z,...o})}
    else if(k==='flap')Sound.hit({f:210,to:85,type:'lowpass',d:.38,a:.09,v:.3*z,pan});
    else if(k==='fall'){Sound.hit({f:190,to:42,type:'lowpass',d:1.3,a:.005,v:.8*z,...o})}},
};
/* ===== The fire itself ===== */
const DragonFire={
  P:[],S:null,lt:0,N:7,ember:0,
  /* burning gas at seven heats (white-hot to nearly out), four shapes each: noise torn at the edge, hottest inside */
  ramp(t){const R=[[0,30,8,4],[.16,96,18,6],[.34,196,52,8],[.52,246,112,18],[.7,255,176,48],[.86,255,226,130],[1,255,250,226]];t=Math.max(0,Math.min(1,t));let i=0;while(i<R.length-2&&t>R[i+1][0])i++;const a=R[i],b=R[i+1],u=(t-a[0])/(b[0]-a[0]);return[a[1]+(b[1]-a[1])*u,a[2]+(b[2]-a[2])*u,a[3]+(b[3]-a[3])*u]},
  build(){if(this.S)return this.S;const Z=96,S=[];const n1=Noise(4201),n2=Noise(9277);for(let k=0;k<4;k++){const F=new Float32Array(Z*Z),H=new Float32Array(Z*Z);
      for(let y=0;y<Z;y++)for(let x=0;x<Z;x++){const u=(x+.5)/Z*2-1,v=(y+.5)/Z*2-1,wx=n2(x/26+k*9,y/26,2)-.5,wy=n2(x/26+40+k*9,y/26+7,2)-.5,r=Math.hypot(u+wx*.7,v+wy*.7),n=n1(x/15+k*13+wx*3,y/15+wy*3,4),w=1-Math.abs(n*2-1);F[y*Z+x]=cl((1-r*1.12-(n-.5)*.85)/.62);H[y*Z+x]=.62*w+.38*n}
      S.push({F,H})}
    this.S=[];for(let s=0;s<this.N;s++){const heat=1.1-s*.14,L=[];for(let k=0;k<4;k++){const c=el('canvas');c.width=c.height=Z;const g=c.getContext('2d'),im=g.createImageData(Z,Z),d=im.data,{F,H}=S[k];for(let i=0;i<Z*Z;i++){const f=F[i];if(f<=0)continue;const t=heat*(.3+.46*f+.7*(H[i]-.42)),q=this.ramp(t);d[i*4]=q[0];d[i*4+1]=q[1];d[i*4+2]=q[2];d[i*4+3]=255*Math.min(1,f*f*(3-2*f)*1.15)*Math.min(1,Math.max(0,t*2.4+.12))}g.putImageData(im,0,0);L.push(c)}this.S.push(L)}
    return this.S},
  on(){return this.P.length>0},
  /* ---------- out of the mouth ---------- */
  emit(T,m,to,dt,pc){const q=typeof Settings!=='undefined'&&Settings.v.weatherFx!=null?Math.max(.45,Settings.v.weatherFx):1,dx=to.x-m.x,dy=to.y-m.y,dh=.15-m.h,L=Math.hypot(dx,dy,dh)||1,v=7.6+L*.5,N=Math.min(14,dt*120*q),n=Math.floor(N)+(Math.random()<N%1?1:0),px=T._mx==null?m.x:T._mx,py=T._my==null?m.y:T._my,ph=T._mh==null?m.h:T._mh;T._mx=m.x;T._my=m.y;T._mh=m.h;
    /* the breath pulses, and the stream wavers */
    const pulse=.86+.14*Math.sin(vt*23)+.1*Math.sin(vt*37+1),w1=Math.sin(vt*11)*.045,w2=Math.sin(vt*17+2)*.035;
    for(let i=0;i<n;i++){const s=(i+Math.random())/n,sp=v*pulse*(.82+Math.random()*.3),c=.075,ux=dx/L+w1+(Math.random()-.5)*c*2,uy=dy/L-w1+(Math.random()-.5)*c*2,uh=dh/L+w2+(Math.random()-.5)*c*2,b=s*dt;
      this.P.push({x:px+(m.x-px)*(1-s)+ux*sp*b,y:py+(m.y-py)*(1-s)+uy*sp*b,h:ph+(m.h-ph)*(1-s)+uh*sp*b,vx:ux*sp,vy:uy*sp,vh:uh*sp,age:b,life:.62+Math.random()*.42,r:.1+Math.random()*.05,g:.62+Math.random()*.42,k:Math.random()*4|0,rot:Math.random()*6.283,vr:(Math.random()-.5)*3.4,s:Math.random()*100,hit:0})}
    if(Math.random()<dt*26*q)FX.hot(m.x,m.y,m.h,{vx:dx/L*v*.55+(Math.random()-.5)*1.6,vy:dy/L*v*.55+(Math.random()-.5)*1.6,vh:dh/L*v*.5+Math.random()*1.6,g:3.2,life:.6+Math.random()*.7,r:.03,col:Math.random()<.5?'#ffd070':'#ff8a30'})},
  update(dt,q){const P=this.P;let j=0;for(let i=0;i<P.length;i++){const p=P[i];p.age+=dt;if(p.age>=p.life)continue;const u=p.age/p.life,dr=Math.exp(-dt*(p.hit?3.4:1.5+u*1.4));
      /* the whirls of the hot air, and its lift */
      const a=Math.sin(p.x*3.1+p.s+vt*7)+Math.sin(p.h*4.3-vt*9+p.s*.3),b=Math.cos(p.y*3.4-p.s+vt*6)+Math.sin(p.h*3.7+vt*8);const tu=(1+u*3.2)*dt;p.vx=p.vx*dr+a*tu;p.vy=p.vy*dr+b*tu;p.vh=p.vh*dr+(p.hit?3.3:.4+3.2*u)*dt;
      p.x+=p.vx*dt;p.y+=p.vy*dt;p.h+=p.vh*dt;p.rot+=p.vr*dt;
      if(p.h<.1&&p.vh<0){/* strikes the ground and rolls out over it */if(!p.hit){p.hit=1;const w=Math.random()*6.283,s=Math.hypot(p.vx,p.vy)*.42+Math.abs(p.vh)*.3;p.vx=p.vx*.4+Math.cos(w)*s*.75;p.vy=p.vy*.4+Math.sin(w)*s*.75;p.life=Math.min(1.7,p.life+.3+Math.random()*.35);p.g*=1.25;
          if(Math.random()<.09)FX.puff(p.x,p.y,.5,{tone:Math.random()<.6?'soot':'dark',r:.3,grow:2.6,life:2.2+Math.random()*1.4,a:.42,vh:.95+Math.random()*.6,vx:p.vx*.15,vy:p.vy*.15,wind:1});
          if(Math.random()<.12)FX.hot(p.x,p.y,.15,{vx:(Math.random()-.5)*3,vy:(Math.random()-.5)*2.4,vh:1.4+Math.random()*2.6,g:3,life:.7+Math.random()*.9,r:.032,col:Math.random()<.4?'#ffd880':'#ff7a24',wob:1,flick:Math.random()*6})}p.h=.1;p.vh=Math.abs(p.vh)*.12+.25}
      P[j++]=p}P.length=j},
  /* every frame: who breathes, and where to */
  tick(pc){const dt=Math.min(.06,Math.max(0,vt-(this.lt||vt)));this.lt=vt;this.L=[];if(!W)return;for(const T of Titans.live('dragon')){const Z=DragonArt.M.get(T);if(!Z)continue;const br=T.br;
        /* the target: swept along its line while the breath lasts; what the simulation did in a blink at high speed is still seen for a moment */
        if(br){const u=Math.max(0,Math.min(1,(W.time-br.t0-br.in)/br.dur));Z.aim={x:br.x0+(br.x1-br.x0)*u,y:br.y0+(br.y1-br.y0)*u};if(W.time>=br.t0+br.in*.92){if(Z.bk!==br.t0){Z.bk=br.t0;DragonArt.sound('breath',T.x,T.y)}Z.fire=vt+(speed>4?.45:.08)}else if(Z.rk!==br.t0){Z.rk=br.t0;DragonArt.sound('roar',T.x,T.y)}}
        const m=Z.fire>vt&&Z.aim?DragonArt.mouth(T,pc):null;
        if(m&&Iso.on(T.x,T.y,pc*9)){if(speed>0)this.emit(T,m,Z.aim,dt,pc);this.L.push({m,to:Z.aim,z:Z,T})}else T._mx=T._my=T._mh=null;
        if(Z.at==='air'&&Z.seq==='fly'){const f=DragonArt.frame(Z);if(f>=5&&f<9&&Z.fs!==1){Z.fs=1;DragonArt.sound('flap',T.x,T.y)}else if(f>12)Z.fs=0}}
    if(speed>0||!this.P.length)this.update(dt)},
  sprites(pc,pass){const S=this.build(),w=pc*2;for(const p of this.P){const u=p.age/p.life,X=Iso.sx(p.x,p.y),Y=Iso.sy(p.x,p.y)-p.h*pc,r=(p.r+p.g*Math.pow(u,.72))*pc;if(X<-r||Y<-r||X>cv.width+r||Y>cv.height+r||r<.7)continue;
      const e=Math.pow(u,.8)*this.N,s=Math.min(this.N-1,e|0),al=(u<.05?u/.05:1)*(u>.62?1-(u-.62)/.38:1);
      if(pass){if(u>.55)continue;ctx.globalAlpha=al*(.16-.24*u)*(pass===2?.7:1)}else ctx.globalAlpha=Math.min(1,al*(.9-.25*u));if(ctx.globalAlpha<.01)continue;
      /* young flame is drawn out along its flight; older flame tumbles */
      const st=p.hit?1:1+1.5*(1-u)*(1-u),vX=(p.vx-p.vy)*ISO_C,vY=(p.vx+p.vy)*ISO_C/2-p.vh,an=Math.atan2(vY,vX),c=Math.cos(an),d=Math.sin(an);ctx.setTransform(c*st,d*st,-d,c,X,Y);if(p.hit||u>.18)ctx.rotate(p.rot*Math.min(1,p.hit?1:(u-.18)*2));const im=S[s][p.k];ctx.drawImage(im,-r,-r,r*2,r*2);
      /* between two heats one is laid over the other */if(!pass&&s<this.N-1&&e-s>.35){ctx.globalAlpha*=(e-s-.35)/.65;ctx.drawImage(S[s+1][p.k],-r,-r,r*2,r*2)}}
    ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1},
  draw(pc){this.tick(pc);if(!this.P.length)return;ctx.imageSmoothingEnabled=true;ctx.globalCompositeOperation='source-over';this.sprites(pc,0);ctx.globalCompositeOperation='lighter';this.sprites(pc,1);ctx.globalCompositeOperation='source-over'},
  /* light: on the ground where it burns, on the beast's own throat, and on everything at night */
  glow(pc){if(!this.P.length)return;const G=Light.glowSprite('#ff8a30'),H=Light.glowSprite('#ffd890'),dark=Math.max(0,Math.min(1,Light.dark||0)),fk=.88+.12*Math.sin(vt*31)*Math.sin(vt*19);ctx.setTransform(1,0,0,1,0,0);ctx.globalCompositeOperation='lighter';
    let n=0,sx=0,sy=0,h=0;for(const p of this.P)if(p.h<1){n++;sx+=p.x;sy+=p.y}if(n>3){sx/=n;sy/=n;h=Math.min(1,n/30);const X=Iso.sx(sx,sy),Y=Iso.sy(sx,sy),R=pc*(3.2+dark*3.4)*fk;ctx.globalAlpha=h*(.3+.5*dark);ctx.drawImage(G,X-R,Y-R*.55,R*2,R*1.1)}
    for(const l of this.L){const X=Iso.sx(l.m.x,l.m.y),Y=Iso.sy(l.m.x,l.m.y)-l.m.h*pc,R=pc*.62*fk,Q=pc*(1.7+dark*1.6)*fk;ctx.globalAlpha=.5;ctx.drawImage(H,X-R,Y-R,R*2,R*2);ctx.globalAlpha=.3+.35*dark;ctx.drawImage(G,X-Q,Y-Q,Q*2,Q*2)}
    ctx.globalAlpha=1;if(dark>.05){ctx.globalCompositeOperation='source-over';ctx.save();const P=this.P;this.sprites2(pc,dark);ctx.restore()}ctx.globalCompositeOperation='source-over'},
  /* at night the darkness lies over the flames as over all else: they are laid on again above it */
  sprites2(pc,d){const S=this.build();for(const p of this.P){const u=p.age/p.life,X=Iso.sx(p.x,p.y),Y=Iso.sy(p.x,p.y)-p.h*pc,r=(p.r+p.g*Math.pow(u,.72))*pc;if(r<.7||u>.8)continue;ctx.globalAlpha=d*.6*(1-u);ctx.setTransform(1,0,0,1,X,Y);ctx.rotate(p.rot);ctx.drawImage(S[Math.min(this.N-1,Math.pow(u,.8)*this.N|0)][p.k],-r,-r,r*2,r*2)}ctx.setTransform(1,0,0,1,0,0)}
};
/* its pictures as they lie in the common store */
if(LEAN)DragonArt.S=new Proxy({},{get:(o,q)=>Sheets.S['dragon_'+String(q)],has:(o,q)=>'dragon_'+String(q)in Sheets.S,ownKeys:()=>Object.keys(Sheets.S).filter(q=>q.startsWith('dragon_')).map(q=>q.slice(7)),getOwnPropertyDescriptor:(o,q)=>{const s=Sheets.S['dragon_'+String(q)];return s?{value:s,enumerable:true,configurable:true}:undefined},deleteProperty:(o,q)=>{Sheets.drop('dragon_'+String(q));return true}});
{/* the hoard stays in the lair while its owner is away */
 const C=TitanArt.collect;TitanArt.collect=function(vis,x0,x1,y0,y1){for(const T of Titans.live('dragon')){const L=T.lair;if(!L||!(L.x>x0-3&&L.x<x1+3&&L.y>y0-3&&L.y<y1+3)||!(T.gold>0))continue;const h={x:L.x,y:L.y-.02,bld:1,titan:3,k:'hoard',T};Animals.screen(h);vis.push(h)}return C.apply(this,arguments)};
 const P=TitanArt.paint;TitanArt.paint=function(g,T,pc,bone){if(T.k==='hoard'){const X=Iso.sx(T.x,T.y),Y=Iso.sy(T.x,T.y);DragonArt.hoard(g,T.T,X,Y,pc,false);if(Math.hypot(T.T.x-T.x,T.T.y-T.y)>.7||T.T.z>.2)DragonArt.hoard(g,T.T,X,Y,pc,true);g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;return}if(T.k!=='dragon')return P.call(this,g,T,pc,bone);if(!bone){DragonArt.paint(g,T,pc);return}const a=DragonArt.corpse(g,T,pc);if(a===1)return;if(a===false||a===0)return P.call(this,g,T,pc,bone);
    /* the last day: the body goes, the bones stay */g.save();P.call(this,g,T,pc,bone);g.restore();DragonArt.corpse(g,T,pc)};
 const O=TitanArt.over;TitanArt.over=function(pc){DragonArt.tend();/* its breath is DragonFire's; the old sparks are only for a dragon whose pictures are not there */
    const L=[];if(DragonArt.ready())for(const T of Titans.live('dragon'))if(T.breathT){L.push([T,T.breathT]);T.breathT=0}try{O.call(this,pc)}finally{for(const[T,b]of L)T.breathT=b}ctx.setTransform(1,0,0,1,0,0);DragonFire.draw(pc)};
 /* the stones where a dragon is given what it is owed (sim/appease.js): a slab on the height, lights round it while they pray */
 const C2=TitanArt.collect;TitanArt.collect=function(vis,x0,x1,y0,y1){for(const S of Appease.stones)if(S.n>0||Appease.runs.some(r=>r.x===S.x&&r.y===S.y))if(S.x>x0-3&&S.x<x1+3&&S.y>y0-3&&S.y<y1+3){const h={x:S.x,y:S.y-.05,bld:1,titan:4,k:'stone',S};Animals.screen(h);vis.push(h)}return C2.apply(this,arguments)};
 const P2=TitanArt.paint;TitanArt.paint=function(g,T,pc,bone){if(T.k!=='stone')return P2.call(this,g,T,pc,bone);const k='dolmen_offering',M=BuildArt.img[k],D=CIV_SPRITES[k],X=Iso.sx(T.x,T.y),Y=Iso.sy(T.x,T.y);if(!M||!D)return;const w=pc*1.55,h=w*D.h/D.w;let l=M.length-1;while(l>0&&M[l].height<h)l--;g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;if(TreeSprites.shadow){g.globalAlpha=.45;g.drawImage(TreeSprites.shadow,X-w*.62,Y-w*.2,w*1.24,w*.42);g.globalAlpha=1}g.drawImage(M[l],X-w*D.ax,Y-h*D.ay,w,h);
   const R=Appease.runs.find(r=>r.x===T.S.x&&r.y===T.S.y&&(r.st==='rite'||r.st==='call'));if(!R||pc<9)return;const G=TreeSprites.shadow;g.globalCompositeOperation='lighter';for(let i=0;i<7;i++){const a=.35+i*.41,x=X+Math.cos(a)*pc*.92,y=Y+Math.sin(a)*pc*.36+pc*.05,f=.8+.2*Math.sin(vt*9+i*2.1),r=pc*.3*f,q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,'rgba(255,190,96,.62)');q.addColorStop(.3,'rgba(255,140,50,.22)');q.addColorStop(1,'rgba(255,120,40,0)');g.fillStyle=q;g.fillRect(x-r,y-r,r*2,r*2);g.fillStyle='#fff0c0';g.beginPath();g.ellipse(x,y-pc*.02,Math.max(.7,pc*.012),Math.max(1.2,pc*.034*f),0,0,7);g.fill()}g.globalCompositeOperation='source-over'};
 const H=DisasterFX.hot;DisasterFX.hot=function(){return DragonFire.on()||H.call(this)};
 const G=DisasterFX.glow;DisasterFX.glow=function(pc){G.call(this,pc);DragonFire.glow(pc)};
 const K=TitanArt.pick;TitanArt.pick=function(sx,sy,pc){for(const T of Titans.live('dragon')){const X=Iso.sx(T.x,T.y)/dpr,Y=(Iso.sy(T.x,T.y)-(T.z||0)*pc*1.15)/dpr,r=pc/dpr,up=T.z>.3?1.7:0;if(Math.abs(sx-X)<r*2.1&&sy<Y-(up-.3)*r&&sy>Y-(up+(T.st==='sleep'?1.5:2.4))*r)return T}return K.call(this,sx,sy,pc)}}
DV.on('worldReset',()=>{DragonFire.P=[]});

;
