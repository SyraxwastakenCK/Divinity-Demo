/* ---- src/sim/siren.js ---- */
'use strict';
/* ===== Sirens =====
   Up to three in a world, and no two alike. They are not beasts: each has her own mind.
     the hunter    hunger grows in her; she looks for a place by the rocks where ships pass, lies in wait, sings, and takes those who come
     the guardian  keeps a region of the sea; she sings at whoever enters it, and lets go whoever turns round
     the curious   is drawn to people: she comes near their harbours at dusk and sings softly, hardly ever does harm, and has been known to bring
                   a drowning sailor to the shore
   THE SONG works on everyone aboard, and on everyone differently (p.sng, 0..1.4):
     far (11-17 cells) a faint tune; middle (6-11) a lovely song; near (3-6) it warps; very near (< 3) it is no human voice any more
     from .25 they listen, from .5 they have left their work and stand at the rail, from .8 they fight each other or climb the rail, past 1 they leap
     against it: will, years at sea, a crew that trusts each other, knowing the voice, a rite before sailing; stopped ears; ropes; wind, storm
   THE SHIP: hands that listen do not sail her. If the captain is lost she steers for the voice, and between her and the voice are the rocks (reefs.js).
     A captain who keeps his head has the ears stopped, the men tied, or turns her round. Most ships come away; not all, and not all of them whole.
   WHO COMES BACK is not by chance: how long they heard her, whether they saw her, how many they lost, how firm they are.
     Most who were close carry it for life: the song (they hear it for years), the fear (they never sail again), the calling (they think she speaks
     to them). A few come back whole and know the voice.
   What is written here is the truth, and only the god is told it. What the peoples make of it stands in siren_lore.js.
   Saved: the module; p.sng p.sngT p.scar p.sirK p.sirW with the person; t.sirX (waters they shun) t.sirKn (what they know of it) with the people; s.sir with the ship. */
const SIREN_NATURE={
  hunter:{name:'the hunter',art:'a',txt:'She hunts. When she is hungry she lies in wait where ships pass, and sings.',sing:1,rate:1},
  guardian:{name:'the guardian',art:'b',txt:'She keeps this part of the sea. Who turns round, she lets go.',sing:.95,rate:.85},
  curious:{name:'the curious one',art:'c',txt:'People draw her. She comes near their harbours at dusk to hear them, and sings back.',sing:.55,rate:.35}};
const SIREN_NAMES=['Aglaïra','Molpeia','Thelxane','Ligure','Peisione','Himerope','Rhadne','Leukaia','Neraphe','Ismarë','Caligane','Ondrelle'];
const SIREN_FAR=17;
const Sirens={
  list:[],wat:[],heat:{},log:[],acc:0,dacc:0,ok:0,nid:1,
  st:{met:0,away:0,wreck:0,leapt:0,taken:0,drowned:0,saved:0,fight:0,scar:0,whole:0},
  reset(){this.list=[];this.wat=[];this.heat={};this.log=[];this.acc=0;this.dacc=0;this.ok=0;this.nid=1;this.st={met:0,away:0,wreck:0,leapt:0,taken:0,drowned:0,saved:0,fight:0,scar:0,whole:0}},
  get(id){return this.list.find(s=>s.id===id)||null},
  nat(S){return SIREN_NATURE[S.nat]},
  seaAt(x,y){return x>2&&y>2&&x<W.N-2&&y<W.N-2&&W.H[(y|0)*W.N+(x|0)]<W.sea&&!!W.O[(y|0)*W.N+(x|0)]},
  write(text,x,y){this.log.push({t:W.time,when:Folk.when(),text,x:x==null?null:+x.toFixed(1),y:y==null?null:+y.toFixed(1)});if(this.log.length>70)this.log.shift()},
  hurt(p){return p.scar&&p.scar.k},
  /* ---------- where they live ---------- */
  homes(){const A=[];if(Folk.tribes)for(const t of Folk.tribes.values())if(t.camp)A.push([t.camp.x,t.camp.y]);for(const b of Settle.list)if(b.pier&&!b.abandoned)A.push([b.pier.x,b.pier.y]);return A},
  lairs(far){const E=Sea.EDGE()+5,H=this.homes(),L=[];for(const g of Reefs.groups){if(g.k==='rock')continue;if(Sea.rim(g.x,g.y)<E)continue;L.push({x:g.x,y:g.y,g:g.id,w:g.k==='reef'?3:1.6})}
    /* lonely islands */
    const G=Sea.grid(),n=G.n,C={};for(let y=2;y<n-2;y++)for(let x=2;x<n-2;x++){const i=y*n+x;if(G.nav[i])continue;const b=G.body[i];if(G.lsize[b]>40||G.lsize[b]<3)continue;const c=C[b]||(C[b]=[0,0,0]);c[0]+=x;c[1]+=y;c[2]++}
    for(const b in C){const c=C[b],X=c[0]/c[2]*2+1,Y=c[1]/c[2]*2+1;if(Sea.rim(X,Y)<E||Reefs.near(X,Y,4))continue;const r=Math.sqrt(c[2])*1.2+2.5;for(let k=0;k<12;k++){const a=k*.524,x=X+Math.cos(a)*r,y=Y+Math.sin(a)*r;if(Sea.open(x,y)){L.push({x,y,g:0,w:2});break}}}
    return L.filter(q=>H.every(h=>Math.hypot(h[0]-q.x,h[1]-q.y)>far))},
  place(){this.ok=1;if(this.list.length||!W||!W.O)return;let wet=0;for(let i=0;i<W.O.length;i+=5)if(W.O[i])wet++;wet*=5;const n=wet<2500?0:wet<6500?1:wet<14000?2:3;if(!n)return;
    const K=['hunter','guardian','curious'].sort(()=>Math.random()-.5);if(n===1&&K[0]==='curious')K.reverse();
    for(let i=0;i<n;i++)this.raise(K[i])},
  raise(nat,at){let q=at;if(!q){let L=this.lairs(nat==='curious'?16:26);if(!L.length)L=this.lairs(14);L=L.filter(l=>this.list.every(s=>Math.hypot(s.lair.x-l.x,s.lair.y-l.y)>18));if(!L.length)return null;let r=Math.random()*L.reduce((a,l)=>a+l.w,0);q=L[L.length-1];for(const l of L)if((r-=l.w)<=0){q=l;break}}
    const p=this.free(q.x,q.y,6);if(!p)return null;const U=new Set(this.list.map(s=>s.name)),N=SIREN_NAMES.filter(n=>!U.has(n)),S={id:this.nid++,nat,k:SIREN_NATURE[nat].art,v:Math.random()*5|0,name:N[Math.random()*N.length|0]||'Ondrelle',x:p[0],y:p[1],f:1,st:'rest',t:0,until:W.time+DAY*(1+Math.random()*4),hp:1,hun:.25+Math.random()*.35,lair:{x:p[0],y:p[1],g:q.g||0},song:0,sink:1,ph:Math.random()*6.28,wary:0,won:0,lost:0,gift:0};this.list.push(S);this.write(S.name+', '+SIREN_NATURE[nat].name+', lives in these waters.',S.x,S.y);return S},
  free(x,y,r){if(this.seaAt(x,y)&&!Reefs.near(x,y,.5))return[x,y];for(let d=.8;d<=r;d+=.7)for(let k=0;k<10;k++){const a=k*.628+d,X=x+Math.cos(a)*d,Y=y+Math.sin(a)*d;if(this.seaAt(X,Y)&&!Reefs.near(X,Y,.5))return[X,Y]}return null},
  /* ---------- she moves: under water, between the rocks, round the land ---------- */
  straight(x0,y0,x1,y1){const d=Math.hypot(x1-x0,y1-y0),n=Math.ceil(d/.7);for(let k=1;k<=n;k++)if(!this.seaAt(x0+(x1-x0)*k/n,y0+(y1-y0)*k/n))return false;return true},
  go(S,x,y,v,dt){const d=Math.hypot(x-S.x,y-S.y);if(d<.3)return true;let q=[x,y];
    if(S.pt&&Math.hypot(S.pt[0]-x,S.pt[1]-y)>1.5)S.path=null;if(!S.path&&d>2&&(S.rT||0)<W.time&&!this.straight(S.x,S.y,x,y)){S.path=Sea.route(S.x,S.y,x,y,1);S.pi=0;S.pt=[x,y];S.rT=W.time+2;if(!S.path)return true}
    if(S.path){while(S.pi<S.path.length&&Math.hypot(S.path[S.pi][0]-S.x,S.path[S.pi][1]-S.y)<.8)S.pi++;if(S.pi<S.path.length)q=S.path[S.pi];else S.path=null}
    const dx=q[0]-S.x,dy=q[1]-S.y,l=Math.hypot(dx,dy)||1,s=Math.min(v*dt,l),nx=S.x+dx/l*s,ny=S.y+dy/l*s;if(this.seaAt(nx,ny)){S.x=nx;S.y=ny}else if(!S.path){S.rT=0;const w=this.free(S.x,S.y,3);if(w&&!this.seaAt(S.x,S.y)){S.x=w[0];S.y=w[1]}if((S.stk=(S.stk||0)+dt)>4){S.stk=0;return true}}
    const u=dx-dy;if(Math.abs(u)>.15)S.f=u>0?1:-1;S.mv=1;return false},
  face(S,x,y){const u=(x-S.x)-(y-S.y);if(Math.abs(u)>.2)S.f=u>0?1:-1},
  become(S,st,o){S.st=st;S.t=0;S.path=null;if(o)Object.assign(S,o)},
  dur(S,a){const A=typeof SIREN_ANIMS!=='undefined'&&SIREN_ANIMS[S.k]&&SIREN_ANIMS[S.k][a];return A?A.n/A.fps:1.2},
  /* ---------- ships and where they pass ---------- */
  prey(s){return!s.dead&&(s.st==='sail'||s.st==='work')&&Sea.people(s).some(p=>p.aboard)},
  sample(){for(const k in this.heat){this.heat[k]*=.985;if(this.heat[k]<.05)delete this.heat[k]}for(const s of Sea.ships)if(this.prey(s)){const k=(s.x/8|0)+','+(s.y/8|0);this.heat[k]=(this.heat[k]||0)+1}},
  warm(x,y,r){let v=0;for(const k in this.heat){const[a,b]=k.split(','),d=Math.hypot(a*8+4-x,b*8+4-y);if(d<r)v+=this.heat[k]*(1-d/r)}return v},
  ground(S){let b=null,bs=0;const L=Reefs.groups.map(g=>[g.x,g.y,g.k==='rock'?.6:1]).concat([[S.lair.x,S.lair.y,.8]]);for(const[x,y,w]of L){const d=Math.hypot(x-S.lair.x,y-S.lair.y);if(d>55||Sea.rim(x,y)<Sea.EDGE()+2)continue;if(this.homes().some(h=>Math.hypot(h[0]-x,h[1]-y)<9))continue;const v=this.warm(x,y,15)*w*(1-d/90)*(S.bad&&Math.hypot(S.bad[0]-x,S.bad[1]-y)<12?.3:1);if(v>bs){bs=v;b=[x,y]}}return b},
  /* no ship has passed her rocks for a long time: she goes to others, where they do (a guardian takes those waters for her own) */
  leave(S){let b=null,bs=.4;const B=Sea.body(S.x,S.y),H=this.homes();for(const g of Reefs.groups){const d=Math.hypot(g.x-S.lair.x,g.y-S.lair.y);if(d<12||d>260||H.some(h=>Math.hypot(h[0]-g.x,h[1]-g.y)<11)||this.list.some(o=>o!==S&&Math.hypot(o.lair.x-g.x,o.lair.y-g.y)<26))continue;const v=this.warm(g.x,g.y,S.nat==='guardian'?11:18)*(g.k==='rock'?.7:1)/(1+d/120);if(v>bs){const p=this.free(g.x,g.y,7);if(p&&Sea.body(p[0],p[1])===B){bs=v;b=[p,g]}}}
    if(!b)return false;S.lair={x:b[0][0],y:b[0][1],g:b[1].id};S.bad=null;this.write(S.name+' left her rocks, and went to waters where ships pass.',S.x,S.y);DV.emit('sirenLeaves',S);this.become(S,'swim',{gx:S.lair.x,gy:S.lair.y,nx:'rest'});return true},
  /* the rock between her and the ship */
  perch(S,s){const R=Reefs.list.filter(r=>Math.hypot(r.x-S.x,r.y-S.y)<7);if(!R.length)return[S.x,S.y];let b=null,bd=1e9;for(const r of R){const a=Math.atan2(r.y-s.y,r.x-s.x),x=r.x+Math.cos(a)*(r.w*.32+1),y=r.y+Math.sin(a)*(r.w*.32+1),d=Math.hypot(x-S.x,y-S.y);if(d<bd&&this.seaAt(x,y)){bd=d;b=[x,y]}}return b||[S.x,S.y]},
  sense(S,r){let b=null,bs=-1e9;for(const s of Sea.ships){if(!this.prey(s)||s.sir&&s.sir.over)continue;const d=Math.hypot(s.x-S.x,s.y-S.y);if(d>r)continue;const n=Sea.people(s).length,v=-d-(Sea.K(s).use==='war'?5:0)-Math.max(0,n-5)*.5-(s.sir&&s.sir.id!==S.id?30:0);if(v>bs){bs=v;b=s}}return b},
  /* ---------- her day ---------- */
  mind(S,dt){S.t+=dt;S.mv=0;const N=this.nat(S),hr=hourAt(),dusk=hr>=17.5||hr<5;S.hun=Math.min(1.2,S.hun+dt/(YEAR*(S.nat==='hunter'?.55:2.2)));if(S.hp<1)S.hp=Math.min(1,S.hp+dt/(YEAR*.4));let want=0,up=0;const s=S.tgt?Sea.get(S.tgt):null;
    switch(S.st){
    case'rest':up=S.t%47>30&&S.t%47<41?1:0;if(Math.hypot(S.x-S.lair.x,S.y-S.lair.y)>1.5)this.go(S,S.lair.x,S.lair.y,1.1,dt);if(W.time<S.wary)break;
      if(S.nat==='guardian'){const q=this.sense(S,13);if(q&&Math.hypot(q.x-S.lair.x,q.y-S.lair.y)<14)this.start(S,q);if(S.hun>.95&&W.time>S.until){S.until=W.time+DAY*6;this.leave(S)}break}
      if(W.time<S.until)break;S.until=W.time+DAY*(1+Math.random()*2);
      if(S.nat==='hunter'){if(S.hun>.6){const g=this.ground(S);if(g)this.become(S,'swim',{gx:g[0],gy:g[1],nx:'lurk'});else if(S.hun>.85)this.leave(S)}}
      else{const q=this.harbour(S);if(q&&dusk)this.become(S,'swim',{gx:q[0],gy:q[1],nx:'serenade',hx:q[2],hy:q[3]});else if(!q)S.until=W.time+DAY*4}break;
    case'swim':up=S.t%9<3?1:0;if(this.go(S,S.gx,S.gy,1.9,dt))this.become(S,S.nx||'rest',{until:W.time+DAY*(2+Math.random()*2)});break;
    case'lurk':{up=.0;const q=this.sense(S,SIREN_FAR);if(q)this.start(S,q);else if(W.time>S.until){S.bad=[S.x,S.y];this.become(S,'rest',{until:W.time+DAY*2})}break}
    case'song':{up=1;want=N.sing;if(!s||s.dead||s.st==='moored'||s.st==='kraken'){this.cease(S,s);break}const d=Math.hypot(s.x-S.x,s.y-S.y);this.face(S,s.x,s.y);
      if(s.st==='sink'){if(this.wat.some(w=>Math.hypot(w.x-S.x,w.y-S.y)<11))this.become(S,'rush');else if(S.t>1)this.cease(S,s);break}
      if(S.nat==='guardian'&&s.sir&&(d>10.5&&S.t>8||s.sir.away&&d>7)){this.cease(S,s);break}if(d>SIREN_FAR+2||S.t>55){this.cease(S,s);break}
      if(S.nat!=='curious'){/* she comes to meet them, but lets the rocks lie between */const P=S.pr||(S.pr=this.perch(S,s));if(Math.hypot(P[0]-S.x,P[1]-S.y)>.5&&S.t<9){if(!this.go(S,P[0],P[1],1.5,dt))want*=.6}else if(d>7&&d<15&&!Reefs.near(S.x,S.y,3))this.go(S,s.x,s.y,.55,dt);
        this.face(S,s.x,s.y);if(d<2.4&&S.t>2&&W.time>(S.atk||0))this.lunge(S,s);else if(this.wat.some(w=>!w.held&&Math.hypot(w.x-S.x,w.y-S.y)<9)&&S.hun>.35)this.become(S,'rush')}break}
    case'serenade':{up=1;want=N.sing;if(S.t>3&&S.t-dt<=3)DV.emit('sirenShore',S);this.face(S,S.hx,S.hy);if(!dusk||W.time>S.until||S.scare){S.scare=0;this.become(S,'rest',{until:W.time+DAY*(3+Math.random()*6)});break}if(S.t>DAY*.28){this.become(S,'rest',{until:W.time+DAY*(2+Math.random()*5)});break}this.ashore(S,dt);break}
    case'rush':{up=S.t%2<1?1:.4;want=N.sing*.7;const w=this.wat.filter(w=>!w.held).sort((a,b)=>Math.hypot(a.x-S.x,a.y-S.y)-Math.hypot(b.x-S.x,b.y-S.y))[0];if(!w||Math.hypot(w.x-S.x,w.y-S.y)>12||S.t>20){this.cease(S,s);break}
      if(Math.hypot(w.x-S.x,w.y-S.y)<.9||this.go(S,w.x,w.y,2.1,dt)){w.held=S.id;this.become(S,S.nat==='curious'?'carry':'grab',{vic:w.id})}break}
    case'lunge':up=1;want=N.sing*.5;if(S.t>this.dur(S,'attack'))this.become(S,'song');break;
    case'grab':{up=1;const w=this.wat.find(w=>w.id===S.vic),p=w&&Folk.byId.get(w.id);if(!w||!p||p.dead){this.cease(S,s);break}w.x=S.x;w.y=S.y;if(S.t>this.dur(S,'grab')){/* mates with clear heads and long oars */const m=Sea.ships.find(o=>!o.dead&&o.st!=='sink'&&Math.hypot(o.x-S.x,o.y-S.y)<3.2&&Sea.people(o).filter(q=>q.aboard&&(q.sng||0)<.35).length>=2);if(m&&Math.random()<.35){w.held=0;S.hp-=.15;this.haul(w,m);this.cease(S,s)}else this.become(S,'drag',{vic:w.id})}break}
    case'drag':up=1;if(S.t>this.dur(S,'drag')){this.take(S);break}break;
    case'carry':{/* the curious one, with a drowning man, to the nearest shore */up=1;const w=this.wat.find(w=>w.id===S.vic),p=w&&Folk.byId.get(w.id);if(!w||!p||p.dead){this.cease(S,null);break}const g=S.bg||(S.bg=Sea.beach(w.x,w.y,26)),v=g&&Sea.water(g[0],g[1],4);if(!g||!v||S.t>60){w.held=0;S.bg=null;this.cease(S,null);break}w.x=S.x;w.y=S.y;if(this.go(S,v[0],v[1],1.2,dt)||Math.hypot(S.x-g[0],S.y-g[1])<2.2){S.bg=null;S.gift++;this.land(w,g,1);this.cease(S,null)}break}
    case'flee':up=0;if(this.go(S,S.lair.x,S.lair.y,2.4,dt)||S.t>60)this.become(S,'rest',{until:W.time+DAY*(8+Math.random()*10)});break;
    case'called':up=1;want=N.sing;if(Math.hypot(S.gx-S.x,S.gy-S.y)>.6)this.go(S,S.gx,S.gy,2.4,dt);{const q=this.sense(S,SIREN_FAR);if(q){this.face(S,q.x,q.y);if(S.t>2)this.start(S,q)}}if(S.t>DAY*.9)this.become(S,'rest',{until:W.time+DAY});break;
    default:this.become(S,'rest')}
    S.song+=(want-S.song)*Math.min(1,dt*(want>S.song?.55:.22));if(S.song<.01&&!want)S.song=0;S.sink+=((1-up)-S.sink)*Math.min(1,dt*1.3)},
  start(S,s){this.become(S,'song',{tgt:s.id,pr:null,n0:Sea.people(s).length});if(!s.sir||s.sir.over){s.sir={id:S.id,t0:W.time,n0:Sea.people(s).length,w:{},q:0};this.st.met++}DV.emit('sirenSings',S,s)},
  cease(S,s){const fed=S.got||0;S.got=0;S.tgt=0;S.pr=null;if(S.nat==='hunter'&&fed){S.hun=0;this.become(S,'flee')}else if(S.nat==='hunter')this.become(S,S.hp<.6?'flee':'lurk',{until:W.time+DAY*(1+Math.random()*2)});else this.become(S,'rest',{until:W.time+DAY*(S.nat==='curious'?4:.5),wary:W.time+DAY*.25})},
  /* a harbour worth listening to */
  harbour(S){const L=[];for(const t of Folk.tribes.values()){const P=Sea.pier(t),c=P?P.pier:null;if(!c||Math.hypot(c.x-S.x,c.y-S.y)>75)continue;L.push([t,c])}const e=L[Math.random()*L.length|0];if(!e)return null;const c=e[1],B=Sea.body(c.x+c.dx*5,c.y+c.dy*5);for(let k=0;k<14;k++){const a=Math.atan2(c.dy,c.dx)+(Math.random()-.5)*1.7,r=9+Math.random()*3.5,x=c.x+Math.cos(a)*r,y=c.y+Math.sin(a)*r;if(this.seaAt(x,y)&&Sea.rim(x,y)>Sea.EDGE()+1&&(B<0||Sea.body(x,y)===B)&&Reefs.shore(x,y,4)>=4)return[x,y,c.x,c.y]}return null},
  /* those ashore who hear her */
  ashore(S,dt){if((S.at=(S.at||0)-dt)>0)return;S.at=2.5;Folk.near({x:S.hx,y:S.hy},9,p=>{if(p.dead||p.inside||p.age<7||p.state==='sleep'||p.ship)return;const d=Math.hypot(p.x-S.x,p.y-S.y);if(d>15)return;const w=this.will(p,Folk.tribes.get(p.tribe),null);p.sng=Math.min(.6,(p.sng||0)+.05*(1-w*.85));p.sngT=W.time;const W1=p.sirW||(p.sirW={at:W.time,x:S.x,y:S.y,e:0,far:1});W1.e=Math.max(W1.e,p.sng);if(p.mood)Psyche.feel(p,'joy',.02);
      /* they stop, and look out over the water */if(p.sng>.25&&!p.war&&/^(idle|play|talk|walk|fish|wander)$/.test(p.state)&&Math.random()<.4)Folk.set(p,'idle',p.x,p.y)})},
  /* ---------- the song on board ---------- */
  will(p,t,s){const T=p.trait||{};let v=.2+(T.brave==null?.5:T.brave)*.36+Math.min(.15,(p.sailed||0)*.016)+(p.age>32?.04:0)-(p.age<17?.08:0)+(p.sirK||0)*.2+((t&&t.sirKn)||0)*.1;if(t&&t.sirRite>W.time)v+=.12;if(p.scar)v-=p.scar.k==='called'?.35:p.scar.k==='song'?.2:.05;if(p.mood)v-=p.mood.fear*.08;
    if(s){const L=Sea.people(s);let b=0;for(const q of L)if(q!==p)b+=Psyche.like(p,q);v+=Math.min(.16,Math.max(-.1,b/Math.max(1,L.length-1)*.3+(L.length>2?.02:0)))}return cl(v,.05,.93)},
  air(x,y){const i=(y|0)*W.N+(x|0),w=Env.weatherAt(i);return(w.shelter?.45:/fog|mist/i.test(w.name||'')?1.25:1)*(hourAt()<5||hourAt()>20?1.15:1)},
  hear(s,S,dt){const m=s.sir,t=Folk.tribes.get(s.tribe),d=Math.hypot(s.x-S.x,s.y-S.y),band=d<3?3:d<6?2:d<11?1:0,rate=[.009,.032,.08,.18][band]*S.song*this.nat(S).rate*this.air(s.x,s.y)*(1+(S.hun||0)*.15);m.band=band;m.d=d;m.heard=1;if(band>1)m.close=(m.close||0)+dt;const L=Sea.people(s).filter(p=>p.aboard),cap=this.captain(s,L);let n1=0,n2=0,n3=0;
    for(const p of L){let w=m.w[p.id];if(w==null)w=m.w[p.id]=this.will(p,t,s);p.sng=Math.min(1.35,(p.sng||0)+rate*dt*(1-w*.85)*(m.ears&&m.ears[p.id]?.12:m.plan==='row'?.72:1));p.sngT=W.time;const k=p.sirW&&p.sirW.at>m.t0-1?p.sirW:(p.sirW={at:W.time,x:S.x,y:S.y,e:0,s:s.id});k.e=Math.max(k.e,p.sng);k.x=S.x;k.y=S.y;if(band>=2&&!k.seen&&Math.random()<dt*(band>2?.5:.12)){k.seen=1;k.w=w}if(p.sng>.25)n1++;if(p.sng>.5)n2++;if(p.sng>.8)n3++}
    if(!m.ear&&n1>0){m.ear=1;if(d>7){const q=L.find(p=>p.sng>.25);if(q)DV.emit('sirenHeard',S,s,q)}}m.n1=n1;m.n2=n2;m.n3=n3;m.n=L.length;
    /* the captain: does he understand in time? */
    if(!m.plan&&cap&&(n1>0||band>0)&&(m.ask=(m.ask||0)-dt)<=0){m.ask=3.5;const T=cap.trait,c=(cap.sng||0)<.5?.1+Math.min(.28,(cap.sailed||0)*.035)+((t&&t.sirKn)||0)*.35+(cap.sirK||0)*.25+(T.lead-.5)*.3+(m.w[cap.id]-.4)*.4:0;if(Math.random()<c)this.order(s,S,t,cap,L)}
    if(cap&&(cap.sng||0)>=.5&&!m.lost){/* another takes the helm */const q=L.find(p=>p!==cap&&(p.sng||0)<.42&&p.age>=16&&m.w[p.id]>.44);if(q&&!m.mate){m.mate=1;s.cap=q.id;this.write(q.name+' took the helm of the '+s.name+' when '+cap.name+' no longer answered.',s.x,s.y);if(!m.plan)this.order(s,S,t,q,L)}else if(!q){m.lost=1;m.dst=this.dest(s);s.path=null;this.write('Nobody steers the '+s.name+' any more but the voice.',s.x,s.y);DV.emit('sirenTakes',S,s)}}
    /* what it makes of them */
    for(const p of L){if(p.sng<.8||m.tied&&m.tied[p.id])continue;if(p.sng>1&&Math.random()<dt*.3){this.over(p,s,'leapt');continue}
      if(Math.random()<dt*.05){const q=L[Math.random()*L.length|0];if(q&&q!==p&&!q.dead&&p.ship===s.id){this.st.fight++;m.fight=(m.fight||0)+1;q.hp-=.12+Math.random()*.3;Psyche.bond(q,p,-.3);p.tap=vt;if(q.hp<=0){Folk.die(q,'killed by a shipmate in a madness at sea');this.clean();Folk.note(p,'Killed '+q.name+' aboard the '+s.name+', and does not know why');this.write(p.name+' killed '+q.name+' aboard the '+s.name+'.',s.x,s.y)}else if(Math.random()<.3)this.over(q,s,'fell')}}}},
  captain(s,L){return L.find(p=>p.id===s.cap)||(L.length?(s.cap=L.slice().sort((a,b)=>(b.sailed||0)+b.trait.lead-(a.sailed||0)-a.trait.lead)[0].id,L.find(p=>p.id===s.cap)):null)},
  dest(s){const P=s.path;return P&&P.length?P[P.length-1].slice(0,2):s.sir&&s.sir.dst||null},
  /* stop the ears, tie them down, or pull for their lives */
  order(s,S,t,cap,L){const m=s.sir,kn=((t&&t.sirKn)||0)+(cap.sirK||0)*.6,r=Math.random();m.plan=r<.25+kn*.55?'ears':r<.62+kn*.3?'tied':'row';if(m.plan==='ears'){m.ears={};for(const p of L)if((p.sng||0)<.55)m.ears[p.id]=1}if(m.plan!=='row'){m.tied={};for(const p of L)if(p!==cap&&(p.sng||0)>(m.plan==='tied'?.2:.5))m.tied[p.id]=1}
    m.dst=m.dst||this.dest(s);m.away=1;s.path=null;this.write(cap.name+' aboard the '+s.name+(m.plan==='ears'?' had wax pressed into every ear.':m.plan==='tied'?' had the men tied to the mast and the benches.':' shouted at the men to pull, and turned the ship.'),s.x,s.y);DV.emit('sirenDefied',S,s,cap)},
  /* ---------- she steers, or she is steered: true when the song has the ship ---------- */
  helm(s,dt){const m=s.sir;if(!m||m.over)return 0;const S=this.get(m.id);if(!S||s.st==='sink')return 0;
    if(m.lost){if(S.song<.05&&m.q>2){const c=this.captain(s,Sea.people(s).filter(p=>p.aboard));if(c&&(c.sng||0)<.45){m.lost=0;this.resume(s);return 0}s.v*=1-Math.min(1,dt);return 1}
      if(!m.in&&Math.hypot(S.x-s.x,S.y-s.y)<1.1){s.v*=1-Math.min(1,dt*2);return 1}const a=Math.atan2(S.y-s.y,S.x-s.x);let da=a-s.h;while(da>Math.PI)da-=6.2832;while(da<-Math.PI)da+=6.2832;s.h+=Math.max(-dt*1.1,Math.min(dt*1.1,da));s.v+=(Sea.K(s).spd*.72*(.5+.5*s.hp)-s.v)*Math.min(1,dt*.7);const x=s.x+Math.cos(s.h)*s.v*dt,y=s.y+Math.sin(s.h)*s.v*dt,u=Math.cos(s.h)-Math.sin(s.h);if(Math.abs(u)>.35)s.face=u>0?1:-1;s.path=null;
      if(Sea.open(x,y)&&Sea.rim(x,y)>Sea.EDGE()+.5){s.x=x;s.y=y}else if(W.time>(m.hitT||0)){m.hitT=W.time+2.2;if(Reefs.near(x,y,1.4)){this.strike(s,S)}else{/* aground */s.hp-=.07;s.shake=1;s.v=0;if(s.hp<.05)Sea.sink(s,'broken on the shore')}}return 1}
    if(m.away&&!m.ran){if(!s.path||W.time>(m.rc||0)){m.rc=W.time+4;let b=null,bs=-1e9;for(let k=0;k<12;k++){const a=k*.5236,x=s.x+Math.cos(a)*13,y=s.y+Math.sin(a)*13;if(!Sea.open(x,y)||Sea.rim(x,y)<Sea.EDGE()+2||Sea.body(x,y)!==Sea.body(s.x,s.y))continue;const v=Math.hypot(x-S.x,y-S.y)+(m.dst?-.25*Math.hypot(x-m.dst[0],y-m.dst[1]):0)-(Sea.clear(s.x,s.y,x,y)?0:5);if(v>bs){bs=v;b=[x,y]}}if(b)Sea.course(s,b[0],b[1]);if(!s.path){m.ran=1;this.resume(s)}}if(Math.hypot(S.x-s.x,S.y-s.y)>SIREN_FAR-1||S.song<.05){m.ran=1;this.resume(s)}}
    return 0},
  strike(s,S){if(Reefs.strike(s,.1+Math.random()*.2,'broken on the rocks')&&s.st==='sink')return;const m=s.sir,A=Sea.people(s).filter(p=>p.aboard),L=A.filter(p=>(p.sng||0)>.5);if(L.length&&Math.random()<.4){const q=L.splice(Math.random()*L.length|0,1)[0];this.over(q,s,'fell')}
    /* the blow wakes some of them: the firmer, the sooner */for(const p of A)if(p.ship===s.id&&p.sng&&Math.random()<.35+(m&&m.w[p.id]||.4)*.7)p.sng*=.45;const c=A.filter(p=>p.ship===s.id&&(p.sng||0)<.42&&p.age>=16).sort((a,b)=>(a.sng||0)-(b.sng||0))[0];
    if(m&&m.lost&&c){m.lost=0;m.hits=(m.hits||0)+1;s.cap=c.id;this.write('When the '+s.name+' struck, '+c.name+' came to, and took the helm.',s.x,s.y);this.order(s,S,Folk.tribes.get(s.tribe),c,A.filter(p=>p.ship===s.id));m.ran=0}},
  resume(s){const m=s.sir;s.path=null;if(m&&m.dst&&s.job){const J=s.job;if(s.st==='work')return;if(!Sea.course(s,m.dst[0],m.dst[1])&&J.stage!=='back'){const t=Folk.tribes.get(s.tribe);if(t)Sea.goHome(t,s)}}},
  /* how much of the crew is still at work */
  hands(s){const m=s.sir;if(!m||m.over||!m.n)return 1;const tied=m.tied?Object.keys(m.tied).length/Math.max(1,m.n):0;return Math.max(.18,1-(m.n1-m.n2)/m.n*.25-m.n2/m.n*.7-tied*.25)},
  lunge(S,s){this.become(S,'lunge');S.atk=W.time+7;const K=Sea.K(s),L=Sea.people(s).filter(p=>p.aboard),clear=L.filter(p=>(p.sng||0)<.45&&p.age>=16);if(clear.length>=2&&Math.random()<.10+clear.length*.06+(K.atk?.25:0)){/* spears and oars */S.hp-=.25+Math.random()*.25;S.wary=W.time+DAY*6;this.write('They struck '+S.name+' from the '+s.name+'.',S.x,S.y);S.hurtAt=vt;if(S.hp<.45){S.lost++;const m=s.sir;if(m)m.q=9;S.tgt=0;S.pr=null;this.become(S,'flee');DV.emit('sirenHurt',S,s);return}}
    s.hp-=.1/K.hp;s.shake=1;if(K.hp<2.3&&L.length){const e=L.slice().sort((a,b)=>(b.sng||0)-(a.sng||0))[0];if(!(s.sir&&s.sir.tied&&s.sir.tied[e.id])&&Math.random()<.45)this.over(e,s,'pulled')}if(s.hp<.05){Sea.sink(s,'lost at sea')}},
  /* ---------- in the water ---------- */
  over(p,s,how){if(!p||p.dead||p.sea)return;s.crew=s.crew.filter(i=>i!==p.id);s.pass=s.pass.filter(i=>i!==p.id);p.sea=1;p.ship='sea';p.aboard=1;p.state='aboard';p.inside=-1;p.commit=1e9;p.path=null;p.moving=0;const a=Math.random()*6.283,r=Sea.K(s).len*.3+.3;p.x=s.x+Math.cos(a)*r;p.y=s.y+Math.sin(a)*r;if(!this.seaAt(p.x,p.y)){p.x=s.x;p.y=s.y}this.wat.push({id:p.id,x:p.x,y:p.y,t:0,ship:s.id,sid:s.sir?s.sir.id:0,how,held:0,f:1});if(how==='leapt'){this.st.leapt++;DV.emit('sirenLeapt',p,s)}if(s.sir)s.sir.gone=(s.sir.gone||0)+1;if(typeof FX!=='undefined'&&FX.near(p.x,p.y))FX.splash(p.x,p.y,1.3);this.write(p.name+(how==='leapt'?' leapt into the sea from the ':how==='pulled'?' was pulled from the ':how==='wreck'?' was in the water when they lost the ':' fell from the ')+s.name+'.',p.x,p.y)},
  out(w){this.wat=this.wat.filter(q=>q!==w);const p=Folk.byId.get(w.id);if(p){p.sea=0}},
  clean(){const B=Folk.bodies;if(B&&B.length&&W.H[(B[B.length-1].y|0)*W.N+(B[B.length-1].x|0)]<W.sea)B.pop()},
  haul(w,o){const p=Folk.byId.get(w.id);this.out(w);if(!p||p.dead)return;p.ship=o.id;o.pass.push(p.id);Sea.board(p,o);p.sng=Math.min(p.sng||0,.6);if(o.sir){o.sir.gone=Math.max(0,(o.sir.gone||0)-1);if(o.sir.tied||o.sir.plan)(o.sir.tied||(o.sir.tied={}))[p.id]=1}this.st.saved++;Folk.note(p,'Was pulled out of the sea by the crew of the '+o.name);this.write('They pulled '+p.name+' back aboard the '+o.name+'.',o.x,o.y)},
  land(w,g,by){const p=Folk.byId.get(w.id);this.out(w);if(!p||p.dead)return;const t=Folk.tribes.get(p.tribe);p.hp=Math.max(.15,p.hp-.25);let at=g;if(t&&Eco.region(g[0],g[1])!==Eco.region(t.camp.x,t.camp.y))at=Sea.gateOf(t)||[t.camp.x,t.camp.y];Sea.release(p,at[0],at[1]);this.st.saved++;const k=p.sirW||(p.sirW={at:W.time,x:w.x,y:w.y,e:p.sng||.3});if(by){k.by=1;k.seen=1}Folk.note(p,by?'Lay on the shore one morning, and did not know how':'Swam ashore from a lost ship');this.write(by?this.list.find(S=>S.vic===p.id).name+' carried '+p.name+' to the shore.':p.name+' swam ashore.',g[0],g[1]);
    if(t&&by)Folk.event(t,p.name+', whom they had given up, lay alive on the shore. Nobody can say how '+(p.sex==='F'?'she':'he')+' came there.','sea')},
  take(S){const w=this.wat.find(w=>w.id===S.vic),p=w&&Folk.byId.get(w.id);if(w)this.out(w);S.got=(S.got||0)+1;S.won++;this.st.taken++;if(p&&!p.dead){this.write(S.name+' took '+p.name+' into the deep.',S.x,S.y);DV.emit('sirenTook',S,p);p.x=S.x;p.y=S.y;Folk.die(p,'lost at sea');this.clean()}
    if(S.got>=2||S.hun<.5||!this.wat.some(q=>Math.hypot(q.x-S.x,q.y-S.y)<9)||Math.random()<.4)this.cease(S,null);else this.become(S,'rush')},
  swim(dt){for(const w of this.wat.slice()){const p=Folk.byId.get(w.id);if(!p||p.dead){this.wat=this.wat.filter(q=>q!==w);continue}w.t+=dt;if(w.held){const S=this.get(w.held);if(!S||S.vic!==w.id||!/^(grab|drag|carry)$/.test(S.st))w.held=0;p.x=w.x;p.y=w.y;continue}
      const S=w.sid&&this.get(w.sid),o=Sea.get(w.ship),there=o&&!o.dead&&o.st!=='sink'&&o.st!=='kraken';let tx=null,ty,v=.3;if(S&&S.song>.1&&(p.sng||0)>.55&&Math.hypot(S.x-w.x,S.y-w.y)<14){tx=S.x;ty=S.y;v=.42}else if(there&&Math.hypot(o.x-w.x,o.y-w.y)<8){tx=o.x;ty=o.y;v=.5}else{if(w.g===undefined)w.g=Sea.beach(w.x,w.y,13)||null;if(w.g){tx=w.g[0];ty=w.g[1];v=.45}}
      if(tx!=null){const d=Math.hypot(tx-w.x,ty-w.y)||1,x=w.x+(tx-w.x)/d*v*dt,y=w.y+(ty-w.y)/d*v*dt,u=(tx-w.x)-(ty-w.y);if(Math.abs(u)>.2)w.f=u>0?1:-1;if(w.g&&tx===w.g[0]&&d<1.3){this.land(w,w.g,0);continue}if(this.seaAt(x,y)){w.x=x;w.y=y}else if(w.g&&d<3){this.land(w,w.g,0);continue}}p.x=w.x;p.y=w.y;
      if(there&&Math.hypot(o.x-w.x,o.y-w.y)<Sea.K(o).len*.5+1.1){const c=Sea.people(o).filter(q=>q.aboard&&(q.sng||0)<.45).length;if(c&&Math.random()<dt*.14*Math.min(3,c)){this.haul(w,o);continue}}
      /* cold, waves, heavy clothes */const cold=(typeof Env.temp==='function'?Env.temp(Eco.idx(w),true):.5)<.35?2:1,st=Env.weatherAt(Eco.idx(w)).shelter?2:1;if(w.t>12&&Math.random()<dt*.022*cold*st){const c=this.list.find(q=>q.nat==='curious'&&q.hp>.6&&!/^(carry|flee|song)$/.test(q.st)&&Math.hypot(q.x-w.x,q.y-w.y)<26);if(c&&Math.random()<.6&&Sea.beach(w.x,w.y,26)){c.tgt=0;this.become(c,'rush');if(Math.hypot(c.x-w.x,c.y-w.y)>10){const q=this.free(w.x+6,w.y,5);if(q){c.x=q[0];c.y=q[1];c.sink=1}}continue}
        this.out(w);this.st.drowned++;this.write(p.name+' drowned.',w.x,w.y);Folk.die(p,'lost at sea');this.clean()}}},
  /* ---------- afterwards ---------- */
  after(s,dt){const m=s.sir;if(!m||m.over)return;const S=this.get(m.id),on=S&&S.song>.06&&Math.hypot(S.x-s.x,S.y-s.y)<SIREN_FAR+1;m.q=on?0:(m.q||0)+dt;if(m.q<6&&s.st!=='sink')return;if(m.lost&&s.st!=='sink'&&m.q<30)return;if(m.lost){m.lost=0;if(s.st!=='sink')this.resume(s)}else if(m.away&&!m.ran&&s.st!=='sink'){m.ran=1;this.resume(s)}m.over=1;m.end=W.time;
    const L=Sea.people(s);if(s.st!=='sink')this.st.away++;if(s.st==='sink')this.st.wreck++;this.write('The '+s.name+(s.st==='sink'?' is gone.':m.gone?' came away with '+(L.length)+' of '+m.n0+'.':' came away whole.'),s.x,s.y);DV.emit('sirenOver',S,s,m);
    /* she remembers how it went */if(S&&s.st!=='sink'&&!m.gone)S.bad=[S.x,S.y]},
  /* what it left in one who came back (not by chance: how long, how near, how many were lost, how firm) */
  judge(p){const k=p.sirW;if(!k||k.done)return;k.done=1;const T=p.trait||{},w=k.w!=null?k.w:this.will(p,Folk.tribes.get(p.tribe),null),e=k.e||0,lost=k.lost||0,t=Folk.tribes.get(p.tribe);if(k.far){p.sirK=Math.max(p.sirK||0,.15);return'far'}const s=e*.8+(k.seen?.26:0)+Math.min(.3,lost*.09)+(k.by?.1:0)-w*.62;k.s=s;p.sirK=Math.max(p.sirK||0,k.seen?.8:.45);if(s<.08){if(k.seen||e>.5){this.st.whole++;p.fame=(p.fame||0)+1;Folk.note(p,'Came back from a voice at sea, and sleeps well')}return'whole'}
    if(s<.3){if(p.mood){Psyche.feel(p,'fear',.3);Psyche.feel(p,'grief',.15)}Psyche.remember(p,'A voice over the water',-.5);return'shaken'}
    const c={song:.35+(T.curiosity==null?.5:T.curiosity)*.7,fear:.3+(1-(T.brave==null?.5:T.brave))*1+lost*.2,called:.1+Math.max(0,(T.spirit==null?.5:T.spirit)-.35)*1.7+(t&&t.sir||0)*.6+(k.by?.8:0)};let r=Math.random()*(c.song+c.fear+c.called),o='song';for(const q in c)if((r-=c[q])<=0){o=q;break}if(p.scar&&p.scar.k==='called')o='called';
    p.scar={k:o,at:W.time,v:cl(s*1.3,.35,1)};this.st.scar++;if(p.mood){Psyche.feel(p,'fear',o==='fear'?.6:.25);Psyche.feel(p,'grief',.25)}Psyche.remember(p,o==='song'?'The song, every night':o==='fear'?'What sang over the water':'She called me by my name',o==='called'?.6:-.9);Folk.note(p,o==='song'?'Hears a song at night that nobody else hears':o==='fear'?'Will not go near the sea again':'Says a voice in the sea speaks to '+(p.sex==='F'?'her':'him'));if(o==='called')DV.emit('sirenCalled',p);return o},
  SCAR:{song:'hears the same song every night',fear:'is afraid of the sea',called:'believes a voice in the sea speaks to them'},
  /* ---------- the clock ---------- */
  step(dt){for(const S of this.list)this.mind(S,dt);
    for(const s of Sea.ships){if(s.dead)continue;if(s.sir&&!s.sir.over)this.after(s,dt);if(!this.prey(s))continue;for(const S of this.list){if(S.song<.06||S.st==='serenade')continue;if(Math.hypot(s.x-S.x,s.y-S.y)>SIREN_FAR)continue;if(!s.sir||s.sir.over&&W.time-s.sir.end>DAY*.3)s.sir={id:S.id,t0:W.time,n0:Sea.people(s).length,w:{},q:0};if(!s.sir.over&&s.sir.id===S.id){this.hear(s,S,dt);break}}}
    if(this.wat.length)this.swim(dt);this.acc+=dt;if(this.acc>=1){const a=this.acc;this.acc=0;for(const p of Folk.list)if(p.sng>0&&W.time-p.sngT>1.5)p.sng=Math.max(0,p.sng-.03*a)}},
  tick(dt){if(dt<=0||!W||!Folk.tribes)return;if(!this.ok){if(!Folk.tribes.size&&W.time<DAY*.5)return;this.place()}if(!this.list.length&&!this.wat.length)return;const n=Math.max(1,Math.min(8,Math.ceil(dt/.3)));for(let k=0;k<n;k++)this.step(dt/n);this.dacc+=dt;if(this.dacc>=DAY/2){this.dacc-=DAY/2;this.sample()}},
};
SAVE_MODS.Sirens=[()=>Sirens,'acc SCAR'];
DV.on('worldReset',()=>Sirens.reset());
{const sail=Sea.sailOn;Sea.sailOn=function(s,dt){if(s.sir&&!s.sir.over){if(Sirens.helm(s,dt))return false;return sail.call(this,s,dt*Sirens.hands(s))}return sail.apply(this,arguments)};
 const fish=Sea.fish;Sea.fish=function(t,s,J,dt){if(s.sir&&!s.sir.over){const m=s.sir;if(m.lost){Sirens.helm(s,dt);return}if(m.away&&!m.ran){Sea.goHome(t,s);m.dst=Sirens.dest(s);return}return fish.call(this,t,s,J,dt*Sirens.hands(s))}return fish.apply(this,arguments)};
 const hand=Sea.hand;Sea.hand=function(p){if(p.sea){if(Sirens.wat.some(w=>w.id===p.id))return true;p.sea=0}return hand.apply(this,arguments)};
 const tick=Sea.tick;Sea.tick=function(dt){const r=tick.apply(this,arguments);try{Sirens.tick(dt)}catch(e){if(!Sirens.err){Sirens.err=1;console.error('Sirens',e)}}return r};
 /* a ship that goes down near her: some are in the water, and she is there */
 const sink=Sea.sink;Sea.sink=function(s,how){const S=s.sir&&!s.sir.over&&Sirens.get(s.sir.id);if(S&&s.st!=='sink'&&s.st!=='kraken'&&!s.dead&&Math.hypot(S.x-s.x,S.y-s.y)<12&&S.nat!=='curious'){const L=Sea.people(s).filter(p=>p.aboard).sort((a,b)=>(b.sng||0)-(a.sng||0)),n=Math.min(4,Math.ceil(L.length*.6));for(const p of L.slice(0,n))Sirens.over(p,s,'wreck')}return sink.apply(this,arguments)};
 /* the sea is not for everyone any more */
 const hands=Sea.hands;Sea.hands=function(t,ppl,n,o){const f=t.sirF||0,own=f>.02||t.sirScar;if(!own)return hands.apply(this,arguments);const d=Math.floor(W.time/DAY);return hands.call(this,t,ppl.filter(p=>!(p.scar&&p.scar.k==='fear')&&!(f>.02&&!(o&&o.war)&&((p.id*2654435761+d*40503)>>>0)%1000/1000<f*(1.15-(p.trait.brave||.5))*.6)),n,o)}}
