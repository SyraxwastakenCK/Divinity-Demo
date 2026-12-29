/* ---- src/sim/civic.js ---- */
'use strict';
/* ===== Phase 8.6: what a town does for those who live in it =====
   Wells, middens, markets, inns, granaries, schools, bath houses, the night watch and the town wardens were there, each for
   itself. Here they are looked at together, as services with a reach:
     CIVIC     each service: which buildings give it, how many people one of them can serve, how far it reaches, what it costs
     t.civ     {S:{service:{c share of people served, cap, need, n buildings, k condition}}, F how much of the cost is met,
               Q all in all 0..1, lo what is missing most, cost, L log}
     b.civ     for every house: which services reach it (a bit each). A house far from the guard post is far from the guard post
     the cost  is taken from the treasury every day; before there is coin the people do the work themselves, less well.
               Unpaid and unrepaired, a well silts up and a drain clogs: condition falls, fewer are served
     new       the public fountain, the covered drain, the infirmary (someone who can heal, beds, broth) and the guard post.
               They are built where most people are not served, if there is stone, wood and coin for it
   Civic.off=1: nothing of this happens. */
Object.assign(SHELTER,{
  fountain:{name:'Public fountain',cat:'infra',cap:0,cost:{stone:9,wood:1},work:48,foot:1.7,fn:'Water led through pipes into a basin on the street: many can draw at once, and it does not stand still and foul.'},
  drain:{name:'Covered drain',cat:'infra',cap:0,cost:{stone:7},work:44,foot:1.5,fn:'A stone channel under the lane that carries off rain and slops. The houses along it stay drier and cleaner.'},
  infirmary:{name:'Infirmary',cat:'hall',cap:0,cost:{stone:9,wood:8},work:80,foot:3.05,fn:'Beds, broth and someone who knows wounds and fevers. Many who come here walk out again.'},
  guard_post:{name:'Guard post',cat:'tower',cap:0,cost:{wood:7,stone:3},work:42,foot:1.5,fn:'A few men, a horn and a lamp. In the lanes around it thieves think twice.'},
});
SHELTER.fountain.water=1;
Object.assign(BUILD_PRI,{fountain:58,drain:57,infirmary:56,guard_post:55});
Object.assign(SKIN_DEFAULT,{infirmary:'stone_hall',guard_post:'lookout'});for(const k of['stone_hall','lookout'])if(!SKIN_ART.includes(k))SKIN_ART.push(k);
Object.assign(DesertTown.WORK,{fountain:['d_fountain','d_fountain'],drain:['d_drain','d_drain'],infirmary:['d_terraced_house','dh_vine'],guard_post:['g_guard_post','g_guard_post']});
if(typeof BIG_OWN!=='undefined')Object.assign(BIG_OWN,{infirmary:1.32,fountain:1.15,drain:1.1,guard_post:1.2});
{const water='#5fa7b8',mk=(st,lo,hi)=>I=>{const a=I.pen(230,240,115,150),g=a.g;a.shade(-.1,0,1.1,1.1,.35);const c=a.P(.5,.5,0),el2=(z,rx,f,l)=>{g.beginPath();g.ellipse(c[0],c[1]-z,rx,rx*.52,0,0,6.3);if(f){g.fillStyle=f;g.fill()}if(l!==0){g.strokeStyle='#2b2019';g.lineWidth=2.4;g.stroke()}};
   el2(-6,84,lo);const R=72,h=26;g.beginPath();g.moveTo(c[0]-R,c[1]);g.ellipse(c[0],c[1],R,R*.52,0,Math.PI,0,true);g.lineTo(c[0]+R,c[1]-h);g.ellipse(c[0],c[1]-h,R,R*.52,0,0,Math.PI);g.closePath();const gr=g.createLinearGradient(c[0]-R,0,c[0]+R,0);gr.addColorStop(0,hi);gr.addColorStop(.45,st);gr.addColorStop(1,lo);g.fillStyle=gr;g.fill();g.strokeStyle='#2b2019';g.lineWidth=2.4;g.stroke();g.strokeStyle='rgba(30,20,14,.35)';g.lineWidth=1.6;for(let i=1;i<9;i++){const t=Math.PI*i/9,x=c[0]-Math.cos(t)*R,y=c[1]+Math.sin(t)*R*.52;g.beginPath();g.moveTo(x,y);g.lineTo(x,y-h);g.stroke()}
   el2(h,R,hi);el2(h-1,R-12,water);g.strokeStyle='rgba(225,245,250,.75)';g.lineWidth=2;for(const[x,y,w]of[[-34,6,16],[20,14,20],[-6,-14,14]]){g.beginPath();g.moveTo(c[0]+x,c[1]-h+y);g.lineTo(c[0]+x+w,c[1]-h+y);g.stroke()}
   const col=(w,z0,z1)=>{const q=g.createLinearGradient(c[0]-w,0,c[0]+w,0);q.addColorStop(0,hi);q.addColorStop(1,lo);g.fillStyle=q;g.beginPath();g.rect(c[0]-w,c[1]-z1,w*2,z1-z0);g.fill();g.strokeStyle='#2b2019';g.lineWidth=2.2;g.stroke()};
   col(10,h-2,78);el2(78,30,st);el2(82,30,hi);el2(82,23,water);col(6,80,108);g.beginPath();g.arc(c[0],c[1]-112,9,0,7);g.fillStyle=hi;g.fill();g.stroke();
   g.strokeStyle='rgba(205,236,245,.92)';g.lineWidth=3.4;g.lineCap='round';for(const s of[-1,1]){g.beginPath();g.moveTo(c[0]+s*24,c[1]-82);g.quadraticCurveTo(c[0]+s*46,c[1]-80,c[0]+s*46,c[1]-h+4);g.stroke()}g.beginPath();g.moveTo(c[0]-3,c[1]-72);g.quadraticCurveTo(c[0]-8,c[1]-50,c[0]-10,c[1]-h+18);g.stroke();return a.c};
 const dr=(st,lo,hi)=>I=>{const a=I.pen(260,150,130,56),g=a.g;a.ground(-.7,.1,1.7,.9,lo);for(let i=0;i<7;i++){const x=-.7+i*.34,q=[a.P(x,.24,.04),a.P(x+.31,.24,.04),a.P(x+.31,.76,.04),a.P(x,.76,.04)];a.poly(q,a.tone(i%2?st:hi,.96+((i*37)%5)*.02))}
   a.poly([a.P(.1,.32,.05),a.P(.86,.32,.05),a.P(.86,.68,.05),a.P(.1,.68,.05)],'#20303a');g.strokeStyle='#58636a';g.lineWidth=4;for(let i=0;i<5;i++){const x=.18+i*.15,p=a.P(x,.32,.06),q=a.P(x,.68,.06);g.beginPath();g.moveTo(p[0],p[1]);g.lineTo(q[0],q[1]);g.stroke()}
   const p=a.P(1.68,.5,.02);g.fillStyle='#4e7f8c';g.beginPath();g.ellipse(p[0]-4,p[1]+4,15,7,.5,0,7);g.fill();return a.c};
 Object.assign(IndustryArt.kinds,{fountain:mk('#a9a49a','#6f6a62','#cfc9bd'),d_fountain:mk('#d0a872','#94714a','#ecd0a0'),drain:dr('#9a958a','#6b675d','#b9b3a6'),d_drain:dr('#cfa874','#a5835a','#e4c796')});
 for(const k of['fountain','d_fountain','drain','d_drain'])IndustryArt.kinds[k].id=k;for(const k of['d_fountain','d_drain'])if(!SKIN_ART.includes(k))SKIN_ART.push(k)}
/* k: people one building serves; r: how far it reaches in cells; up: coin a day; w: weight; from: the age and the number of people it is looked at from */
const CIVIC={
  water:{name:'Clean water',icon:'well',col:'#3f8fb0',w:2,era:1,n:8,B:{well:[26,9,.003],second_well:[32,10,.005],fountain:[60,11,.012]},does:'the farther the water, the more fall ill'},
  waste:{name:'Refuse and drains',icon:'broom',col:'#8a7a3a',w:1.5,era:2,n:14,B:{midden:[46,14,.002],drain:[34,7,.008]},does:'filth breeds fevers and plague'},
  heal:{name:'Care of the sick',icon:'heart',col:'#c0503f',w:1.4,era:2,n:12,B:{infirmary:[70,22,.03],hospital:[110,30,.05]},does:'the sick get up again sooner'},
  bath:{name:'Baths',icon:'drop',col:'#5a9ac0',w:.6,era:4,n:36,B:{wash_house:[60,16,.02],sweat_lodge:[18,12,0]},does:'fewer lice, fewer fevers, better tempers'},
  market:{name:'Market',icon:'coins',col:'#c08a2a',w:1,era:3,n:20,B:{market_stall:[24,14,0],trading_post:[60,18,0],bazaar:[90,22,.004]},does:'what one house has too much of reaches the other'},
  store:{name:'Stores',icon:'wheat',col:'#b98a1e',w:1.2,era:2,n:10,B:{},does:'a bad year is survived out of a good one'},
  guard:{name:'Watch and guard',icon:'shield',col:'#5a6ea0',w:1.2,era:3,n:20,B:{guard_post:[46,10,.012],watchtower_prim:[12,9,0],stone_barracks:[40,13,0],soldiers_hall:[30,12,0]},does:'fewer thefts in the lanes nearby'},
  school:{name:'Lessons',icon:'lrn_book',col:'#7a5aa8',w:.8,era:3,n:30,B:{},does:'children learn to read'},
  altar:{name:'Place of worship',icon:'temple',col:'#a0782a',w:.7,era:1,n:14,B:{},does:'somewhere to go with grief and thanks'},
  inn:{name:'Beds for travellers',icon:'village',col:'#8a5a3a',w:.5,era:3,n:26,B:{inn:[1e4,60,0],inn_court:[1e4,60,0],alehouse:[1e4,60,0]},does:'traders stay, and come again'},
  office:{name:'Town office',icon:'seal',col:'#6a5a48',w:.7,era:3,n:36,B:{},does:'someone sees to it that all of this is mended'},
};
const CIV_K=Object.keys(CIVIC);for(const k of CIV_K)if(!Art.I[CIVIC[k].icon])CIVIC[k].icon='village';
INST.infirmary={name:'The infirmary',icon:'heart',era:3,head:'',up:.03,seat:/^(infirmary|hospital)$/,on:t=>!Civic.off&&Settle.of(t).some(b=>b.done&&/^(infirmary|hospital)$/.test(b.kind)),want:n=>1+Math.floor(n/80),fn:'Looks after those who lie ill, whoever they are.',nm:t=>t.inst.lg==='altar'?'The infirmary of the altar':'The infirmary'};
INST_PAID.splice(2,0,'infirmary');
const Civic={
  off:0,h:[],stats:{built:0,nursed:0,silted:0},
  reset(){this.h=[];for(const k in this.stats)this.stats[k]=0},
  of(t){return t.civ||(t.civ={S:{},F:.7,Q:.5,lo:'',cost:0,L:[],bT:-1e9})},
  c(t,k){const q=!this.off&&t&&t.civ&&t.civ.S[k];return q?q.c:.5},
  at(b,k){return!!(b&&b.civ&1<<CIV_K.indexOf(k))},
  log(I,k,x){I.L.push({k,x,at:W.time});if(I.L.length>16)I.L.shift()},
  on(t,k,n){const D=CIVIC[k];return(t.era||1)>=D.era&&n>=D.n},
  day(t){if(this.off||t.moving||!Society.settled(t))return;const I=this.of(t),n=t.members.size;if(n<8)return;const B=Settle.of(t).filter(b=>b.done&&!b.abandoned&&!b.gone),H=B.filter(b=>SHELTER[b.kind].cat==='shelter'&&b.res&&b.res.length),P=H.reduce((a,b)=>a+b.res.length,0),N=Math.max(1,P+(t.homeless||0)),e=t.era||1;
    /* what it costs, and who pays */
    let cost=0;for(const k in CIVIC)for(const b of B){const q=CIVIC[k].B[b.kind];if(q)cost+=q[2]}I.cost=+cost.toFixed(4);const w=Institutions.v(t,'town'),got=e>=3?Math.min(cost,(t.treasury||0)*.15):0;if(e>=3)t.treasury-=got;const f=e>=3?(cost?got/cost:1)*.8+w*.3:.62+Traditions.s(t,'help_build')*.2;I.F=+cl(I.F+(cl(f)-I.F)*.04).toFixed(4);
    const S={};for(const b of H)b.civ=0;
    for(let i=0;i<CIV_K.length;i++){const k=CIV_K[i],D=CIVIC[k];if(!this.on(t,k,n)){continue}const bit=1<<i;let c=0,cap=0,nb=0,kd=1;const V=[];for(const b of B){const q=D.B[b.kind];if(!q)continue;const cd=cl((1-(b.dmg||0))*(q[2]?.5+.5*I.F:.95));nb++;kd=Math.min(kd,cd);cap+=q[0]*cd;V.push({b,left:q[0]*cd,r:q[1]})}
      if(k==='store'){const r=Supply.room(t);cap=r/8;c=cl(cap/N);for(const b of H)b.civ|=bit;nb=B.filter(b=>Supply.ROOM[b.kind]).length}
      else if(k==='school'){const L=t.lrn,q=L&&L.c;let a=0,s=0;if(q)for(const x in q){s+=q[x];if(x!=='home')a+=q[x]}c=s?a/s:0;nb=B.filter(b=>INST.school.seat.test(b.kind)).length;cap=a}
      else if(k==='office'){c=Math.max(w,Institutions.v(t,'court')*.6);nb=w?1:0}
      else if(k==='altar'){const G=B.filter(b=>/^(temple|wonder|culture)$/.test(SHELTER[b.kind].cat)&&!/^(item_|banner|bone_rack|mask_rack)/.test(b.kind));nb=G.length;cap=G.length*30;c=cl((t.holy?.35:0)+cap/N*.7+Institutions.v(t,'temple')*.2);for(const b of H)b.civ|=bit}
      else if(k==='inn'){c=nb?1:0;if(nb)for(const b of H)b.civ|=bit}
      else{/* each house goes to the nearest that still has room */let s=0;if(k==='heal'&&t.shaman)V.push({b:t.camp,left:16,r:14});if(k==='guard'&&(t.watch||[]).length)V.push({b:t.camp,left:t.watch.length*15,r:13});
        const T=[];for(const b of H){if(k==='water'&&Env.Wd[Eco.idx(b)]<=3){b.civ|=bit;s+=b.res.length;continue}let d0=1e9;for(const v of V){const d=Math.hypot(b.x-v.b.x,b.y-v.b.y);if(d<d0)d0=d}T.push([d0,b])}T.sort((a,b)=>a[0]-b[0]);
        for(const[,b]of T){let m=null,md=1e9;for(const v of V){const d=Math.hypot(b.x-v.b.x,b.y-v.b.y);if(v.left>=b.res.length*.5&&d<=v.r&&d<md){md=d;m=v}}if(m){m.left-=b.res.length;b.civ|=bit;s+=b.res.length}}c=s/N;if(k==='water'&&!nb)cap=s}
      const o=I.S[k];S[k]={c:+(o?o.c+(c-o.c)*.25:c).toFixed(3),cap:Math.round(cap),need:N,n:nb,k:+kd.toFixed(2)};if(kd<.45&&!(o&&o.k<.45)&&nb){this.stats.silted++;this.log(I,'bad',D.name+': no one has mended it for a long time')}}
    I.S=S;let q=0,s=0,lo='',lm=9;for(const k in S){const D=CIVIC[k];q+=S[k].c*D.w;s+=D.w;const m=(S[k].c+.12)/D.w;if(m<lm&&S[k].c<.8){lm=m;lo=k}}I.Q=+(s?q/s:.5).toFixed(3);I.lo=lo;
    /* what follows from it */
    const U=Urban.of(t);if(S.waste)U.filth=cl(U.filth*(1-.03*S.waste.c*(I.F+.3))+(S.waste.c<.4&&n>24?.004:0));if(S.guard)t.crime=(t.crime||0)*(1-.018*S.guard.c);if(S.inn&&S.inn.n&&Math.random()<.2)Traditions.hit(t,'guests',.12);
    const fw=1<<CIV_K.indexOf('water'),bth=S.bath?S.bath.c:0;for(const b of H){const dry=S.water&&!(b.civ&fw);if(!dry&&!bth)continue;for(const i of b.res){const p=Folk.byId.get(i);if(!p||p.dead)continue;if(dry&&Math.random()<.0022*(.4+U.filth)*(p.age<8||p.age>55?1.8:1)){p.sick=Math.max(p.sick||0,.2);p.foul=1}if(bth&&this.at(b,'bath')&&p.mood&&Math.random()<.1)Psyche.feel(p,'joy',.04)}}},
  /* ---------- what is missing most is built, where it is missing ---------- */
  want(t,mine){const I=t.civ;if(this.off||!I||!I.S.water||W.time-I.bT<YEAR*.6)return null;const n=t.members.size,e=t.era||1,K=t.knows,C=k=>mine.filter(b=>b.kind===k).length,no=k=>t.noSite&&t.noSite[k]&&W.time-t.noSite[k]<YEAR*2,O=[],S=I.S,r=t.res||{},can=k=>{const c=SHELTER[k].cost;return!no(k)&&(r.wood||0)>=(c.wood||0)*.4&&(r.stone||0)>=(c.stone||0)*.3&&(e<3||(t.treasury||0)>1)};const add=(k,kind,max,why,ok)=>{if(ok!==false&&S[k]&&S[k].c<.72&&C(kind)<max&&can(kind))O.push([kind,(1-S[k].c)*CIVIC[k].w,k,why])};
    add('water','fountain',1+Math.floor(n/90),'the women stand in line at the wells before sunrise',e>=4&&!!K.masonry&&n>=36);add('water','second_well',1+Math.floor(n/34),'half the houses carry their water too far',C('well')+C('second_well')>0);
    add('waste','drain',1+Math.floor(n/36),'the slops stand in the lanes',e>=4&&!!K.masonry&&C('midden')>0);add('heal','infirmary',1,'the sick lie at home and nobody knows what to do for them',e>=4&&n>=32&&(!!K.medicine||!!K.herbs));
    add('guard','guard_post',1+Math.floor(n/70),'thieves come and go at the far end of the lanes',(t.crime||0)>.12||n>=46);
    if(!O.length)return null;O.sort((a,b)=>b[1]-a[1]);const[kind,,k,why]=O[0];if(!/^(drain|second_well|fountain|guard_post)$/.test(kind))return{kind,why};
    let x=0,y=0,m=0;for(const b of mine)if(b.done&&SHELTER[b.kind].cat==='shelter'&&b.res&&b.res.length&&!this.at(b,k)){x+=b.x*b.res.length;y+=b.y*b.res.length;m+=b.res.length}return m?{kind,why,at:[x/m,y/m]}:{kind,why}},
  yearly(y){const R={y,n:0,Q:0};const K={};for(const t of Folk.tribes.values()){const I=t.civ;if(!I||!I.S.water||t.members.size<14)continue;R.n++;R.Q+=I.Q;for(const k in I.S){const a=K[k]||(K[k]=[0,0]);a[0]++;a[1]+=I.S[k].c}}if(!R.n)return;R.Q=+(R.Q/R.n).toFixed(3);for(const k of['water','waste','heal','guard'])if(K[k])R[k]=+(K[k][1]/K[k][0]).toFixed(3);this.h.push(R);if(this.h.length>240)this.h=this.h.filter((x,i)=>i%2||i>this.h.length-40)},
  mend(){const num=v=>typeof v==='number'&&isFinite(v);if(!this.stats||typeof this.stats!=='object')this.stats={};for(const k of['built','nursed','silted'])if(!num(this.stats[k]))this.stats[k]=0;if(!Array.isArray(this.h))this.h=[];this.h=this.h.filter(r=>r&&num(r.y)&&num(r.Q));
    for(const t of Folk.tribes.values()){const I=t.civ;if(I==null)continue;if(typeof I!=='object'||!I.S||typeof I.S!=='object'||!num(I.F)||!num(I.Q)||!Array.isArray(I.L)){t.civ=null;continue}for(const k in I.S)if(!CIVIC[k]||!I.S[k]||!num(I.S[k].c))delete I.S[k];if(!num(I.bT))I.bT=-1e9;if(!num(I.cost))I.cost=0;I.L=I.L.filter(e=>e&&e.x);if(!CIVIC[I.lo])I.lo=''}for(const b of Settle.list)if(b.civ!=null&&!num(b.civ))b.civ=0},
};
DV.on('worldReset',()=>Civic.reset());
SAVE_MODS.Civic=[()=>Civic,'off'];
{const U=SaveGame.unpack;SaveGame.unpack=function(S){const r=U.apply(this,arguments);try{Civic.mend()}catch(e){console.warn('Civic',e)}return r}}
{const D=Society.day;Society.day=function(t){const r=D.apply(this,arguments);try{const y=Folk.year(),H=Civic.h;if(!Civic.off&&(!H.length||H[H.length-1].y<y))Civic.yearly(y);Civic.day(t)}catch(e){console.error('Civic',e)}return r};
 const N=Town.need;Town.need=function(t,ppl,mine){const r=N.apply(this,arguments);if(r)return r;return Civic.want(t,mine)};
 const Z=Town.zone;Town.zone=function(k){return k==='fountain'?'core':k==='infirmary'?'guild':k==='guard_post'||k==='drain'?'ring':Z.apply(this,arguments)};
 const F=Settle.finish;Settle.finish=function(b,t){const r=F.apply(this,arguments);if(b&&t&&/^(fountain|drain|infirmary|guard_post)$/.test(b.kind)){Civic.stats.built++;const I=Civic.of(t);I.bT=W.time;Civic.log(I,'new',SHELTER[b.kind].name+' built')}return r};
 const K=Urban.sick;Urban.sick=function(t){let v=K.apply(this,arguments);if(!Civic.off&&t&&t.civ&&t.civ.S.water)v*=(1.1-.2*t.civ.S.water.c)*(t.civ.S.bath?1.04-.12*t.civ.S.bath.c:1);return v};
 const C=Culture.healing;Culture.healing=function(t){return C.apply(this,arguments)*(!Civic.off&&t&&t.civ&&t.civ.S.heal?1+.22*t.civ.S.heal.c:1)};
 const M=Polity.mod;Polity.mod=function(t,k){let v=M.apply(this,arguments);if(k==='trade'&&!Civic.off&&t&&t.civ){const S=t.civ.S;if(S.market)v+=.04*(S.market.c-.4);if(S.inn)v+=S.inn.n?.03:-.01}return v};
 const P=Urban.pull;Urban.pull=function(t){const v=P.apply(this,arguments);return!Civic.off&&t&&t.civ&&t.civ.S.water?v+(t.civ.Q-.5)*.5:v};
 const W1=CampLife.water;CampLife.water=function(t){if(Settle.of(t).some(b=>b.kind==='fountain'&&b.done))return null;return W1.apply(this,arguments)};
 /* the great plagues ask for a well (plague.js): a fountain counts */}
/* ---------- to be seen: the sick are brought in, someone sits with them ---------- */
Doings.add('nursed',{name:'Lying in the infirmary',commit:20,work(p,t,dt){const b=p.nrs&&Settle.byId.get(p.nrs);if(!b||b.gone||!t||p.thirst>.75||p.hunger>.8){p.nrs=0;p.inside=0;Folk.done(p);return}p.energy=Math.min(1,p.energy+dt*.004);const v=Institutions.v(t,'infirmary');if(p.sick>0)p.sick-=dt/DAY*(.12+.3*v);p.hp=Math.min(1,p.hp+dt/DAY*(.1+.25*v));if(p.bleed>0)p.bleed=Math.max(0,p.bleed-dt*.004);if(p.stT>4&&(p.sick||0)<=.02&&p.hp>.8){p.nrs=0;p.inside=0;Civic.stats.nursed++;Folk.note(p,'Was nursed in the infirmary of '+t.camp.name);Folk.done(p)}},why:()=>'Someone brings broth twice a day.'});
Doings.add('nurse',{name:'Looking after the sick',commit:10,work(p,t,dt){if((p.stT%2.2)<dt)p.lunge=.12;if(p.stT>12||p.hunger>.7||p.thirst>.65){p.dutyT=W.time;Folk.done(p)}},why:()=>'Turns pillows, boils water, listens.'});
Doings.ideas.unshift((p,t,c)=>{if(Civic.off||!t||!t.civ||c.storm&&Math.random()<.5)return false;const L=t.inst&&t.inst.k.infirmary;if(!L||!L.b)return false;const b=Settle.byId.get(L.b);if(!b||!b.done)return false;
  if(((p.sick||0)>.15||p.hp<.5)&&p.age>=5&&Doings.free(p)&&p.thirst<.6&&p.hunger<.65&&p.energy>.05){if(p.plague&&typeof Plague!=='undefined'&&Plague.closed(t))return false;let n=0;for(const i of t.members){const q=Folk.byId.get(i);if(q&&q.nrs===b.id)n++}if(n>=7)return false;const d=Settle.door(b),s=Folk.ok(d[0],d[1])?d:Doings.spot(d[0],d[1],.3,1.6);if(!s||Eco.region(s[0],s[1])!==Eco.region(p.x,p.y)||Math.hypot(s[0]-p.x,s[1]-p.y)>26)return false;p.nrs=b.id;Folk.set(p,'nursed',s[0]+((p.id%5)-2)*.25,s[1]+.2);return true}
  if(p.post==='infirmary'&&!c.night&&Doings.free(p)&&W.time-(p.dutyT||-1e9)>DAY*.3){const d=Settle.door(b),s=Doings.spot(d[0],d[1]+.3,.2,1.4);if(!s||Eco.region(s[0],s[1])!==Eco.region(p.x,p.y))return false;Folk.set(p,'nurse',s[0],s[1]);return true}return false});

;
