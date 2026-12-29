/* ---- src/sim/health.js ---- */
'use strict';
/* ===== Phase 8.8: public health =====
   Fevers, wounds, birth and old age (people.js), plagues that pass from one to the next (plague.js), filth and smoke
   (urban.js, services.js), wells, drains and infirmaries (civic.js), learned healers (learning.js) were there. No second
   sickness is added. Here is what a settlement as a whole does to them:
     living    six sides, each 0..1, from what is really there: food and how varied it is, water, cleanliness, roofs, room,
               care, and the air and the damp of the place. Together they make fevers likelier or rarer (Urban.sick), and small children live
               or die by them (Ages.mort)
     healing   what a people knows (t.hlt.K 0..1). It grows by treating the sick, by learned healers, by books, by neighbours who
               know more. It is forgotten when nobody practises it
     remedies  who has lived through a plague learns what helps against it (t.hlt.R): the next time fewer die. Never none
     the dead  are counted, by cause and age: the length of a life shown in the almanac is the one people really had
   Health.off=1: nothing of this happens. */
const HLT_SIDE={food:'Food',mix:'Variety',water:'Water',clean:'Cleanliness',roof:'Roofs',room:'Room',care:'Care',place:'The place itself'};
const HLT_CAUSE={age:'old age',fever:'fever',plague:'plague',birth:'weakness as a child',hunger:'hunger and thirst',cold:'cold',war:'war and violence',beast:'beasts',other:'mishap'};
const HLT_REM={flux:'boiled water and salt',pox:'keeping the sick apart, and those who had it as nurses',sweat:'rest, cool cloths and nothing heavy to eat',pest:'closed gates, burned bedding and masks of herbs',fever:'willow bark'};
const Health={
  off:0,h:[],stats:{found:0,shared:0,forgot:0},
  reset(){this.h=[];for(const k in this.stats)this.stats[k]=0},
  of(t){return t.hlt||(t.hlt={S:{},v:.5,K:.05,R:{},D:[],N:{},L:[]})},
  log(I,k,x){I.L.push({k,x,at:W.time});if(I.L.length>14)I.L.shift()},
  cause(c){c=String(c||'');return/old age/.test(c)?'age':/plague|pestilence|flux|pox|sweating/.test(c)?'plague':/fever/.test(c)?'fever':/illness|birth|childbed/.test(c)?'birth':/starv|thirst|hunger/.test(c)?'hunger':/cold|froz/.test(c)?'cold':/battle|war|killed|slain|arrow|siege|quarrel|put to death|sword|spear|outlaw|murder|fight/.test(c)?'war':/wolf|bear|lion|tiger|boar|bison|gored|croc|snake|beast|mauled|dragon/.test(c)?'beast':'other'},
  sides(t,ppl){const n=ppl.length,B=Settle.of(t),C=t.civ&&t.civ.S,q=(k,d)=>C&&C[k]?C[k].c:d,U=t.urb?t.urb.filth:.2,i=Eco.idx(t.camp),r={};for(const p of ppl)r[p.role]=(r[p.role]||0)+1;
    const src=(r.hunter?1:0)+(r.fisher?1:0)+(r.gatherer?1:0)+(r.farmer||(t.res&&t.res.grain>3)?1:0)+(r.herder||B.some(b=>SHELTER[b.kind].cat==='pen'&&b.done)?1:0)+(Object.keys(t.ties||{}).length>1?.5:0),T=Env.temp(i),wet=Settle.wetNear?Settle.wetNear(t.camp):2,home=ppl.filter(p=>p.age>=3&&p.home).length/Math.max(1,ppl.filter(p=>p.age>=3).length),dm=B.filter(b=>b.done&&SHELTER[b.kind].cat==='shelter'),bad=dm.length?dm.reduce((a,b)=>a+(b.dmg||0),0)/dm.length:0,cap=Math.max(1,Settle.cap(t));
    return{food:cl(Econ.days(t,n)/2.4),mix:cl(src/4),water:q('water',Env.Wd[i]<4?.7:.35),clean:cl(1-U*1.15),roof:cl(home*(1-bad*.8)),room:cl(1.55-n/cap*.75),care:cl(q('heal',t.shaman?.35:.08)*.6+this.of(t).K*.5),place:cl(1-(wet>7?.3:wet>4?.12:0)-(T>.82?.2:T<.2?.2:0)-(t.smog||0)*.5)}},
  day(t){if(this.off||t.moving)return;const ppl=Folk.member(t),n=ppl.length;if(n<7)return;const I=this.of(t),S=this.sides(t,ppl),W8={food:1.6,mix:.7,water:1.2,clean:1.2,roof:.9,room:.7,care:.8,place:.6};let v=0,w=0,lo='',lm=9;for(const k in W8){const o=I.S[k];S[k]=+(o==null?S[k]:o+(S[k]-o)*.18).toFixed(3);v+=S[k]*W8[k];w+=W8[k];const m=S[k]+.25/W8[k];if(m<lm&&S[k]<.75){lm=m;lo=k}}I.S=S;I.v=+(v/w).toFixed(3);I.lo=lo;
    /* knowledge: from the sick bed, from books, from others */
    let sick=0,heal=0;for(const p of ppl){if(p.sick>.1)sick++;if(p.id===t.shaman||p.post==='infirmary'||p.fld==='heal')heal++}I.sick=sick;const e=t.era||1,cap=cl(.22+(t.knows.herbs?.12:0)+(t.knows.writing?.1:0)+(t.knows.medicine?.22:0)+(t.knows.anatomy?.15:0)+(e-1)*.05),g=heal?(.0012+Math.min(.006,sick/n*.03)*Math.min(3,heal)+(Learning.f(t,'heal')?.0015:0))*(1+(t.knows.books?.4:0)):-.0016;let K=I.K+(g>0?g*Math.max(0,cap-I.K)*1.3:g);
    if(Math.random()<.15)for(const id in t.contact||{}){const o=Folk.tribes.get(+id);if(!o||!o.hlt||War.at(t,o))continue;if(o.hlt.K>K+.05&&Math.random()<.2)K+=(o.hlt.K-K)*.02;for(const k in o.hlt.R)if(o.hlt.R[k]>(I.R[k]||0)+.25&&Math.random()<.02){I.R[k]=+((I.R[k]||0)*.5+o.hlt.R[k]*.4).toFixed(3);this.stats.shared++;this.log(I,'told','Learned from the '+o.name+' what helps against the '+(PLAGUE_KINDS[k]?PLAGUE_KINDS[k].name:k)+': '+HLT_REM[k])}}
    I.K=+cl(K,0,Math.max(cap,.05)).toFixed(4);
    /* a remedy is found while people lie ill, kept while someone remembers */
    const O=typeof Plague!=='undefined'&&Plague.in(t);if(O&&heal&&HLT_REM[O.kind]){const q=I.R[O.kind]||0,m=q+(.012+I.K*.03+Math.min(.03,sick/n*.06))*(1-q);if(q<.3&&m>=.3){this.stats.found++;this.log(I,'found','Found what helps against the '+PLAGUE_KINDS[O.kind].name+': '+HLT_REM[O.kind]);Doings.say(t,'remedy',YEAR*3,'Those who nursed the sick at '+t.camp.name+' have seen what helps against the '+PLAGUE_KINDS[O.kind].name+': '+HLT_REM[O.kind]+'. It does not save everyone.','epidemic')}I.R[O.kind]=+m.toFixed(4)}
    for(const k in I.R){if(O&&O.kind===k)continue;I.R[k]=+(I.R[k]-(heal?(t.knows.writing?.0006:.0014):.005)).toFixed(4);if(I.R[k]<=.04){delete I.R[k];this.stats.forgot++;this.log(I,'lost','No one remembers any more what helped against the '+(PLAGUE_KINDS[k]?PLAGUE_KINDS[k].name:k))}}},
  /* what it does. 1 = as before for a middling place */
  ill(t){const I=!this.off&&t&&t.hlt;return I&&I.lo!=null?cl(1.42-I.v*.84,.62,1.35):1},
  kids(t,yr){const I=!this.off&&t&&t.hlt;if(!I||I.lo==null)return 1;const a=yr<5?.75:yr<15?.45:yr<45?.2:.1;return cl(1+(.55-I.v)*a-I.K*(yr<5?.25:.1),.6,1.3)},
  rem(t,k){const I=!this.off&&t&&t.hlt;return I?Math.min(.8,I.R[k]||0):0},
  dead(p,c){const t=Folk.tribes.get(p.tribe);if(!t||this.off)return;const I=this.of(t),k=p.plague?'plague':this.cause(c);I.D.push([Math.floor(p.age),k,Math.round(W.time)]);if(I.D.length>70)I.D.shift();I.N[k]=(I.N[k]||0)+1},
  /* how old people here really become, once childhood is behind them; and how many children die */
  span(t){const D=t.hlt?t.hlt.D.filter(d=>d[0]>=14):[];return D.length>=5?D.reduce((a,d)=>a+d[0],0)/D.length:null},
  yearly(y){const R={y,n:0,v:0,K:0},A=[];for(const t of Folk.tribes.values()){const I=t.hlt;if(!I||I.lo==null)continue;R.n++;R.v+=I.v;R.K+=I.K;for(const d of I.D)if(d[0]>=14&&W.time-d[2]<YEAR*4)A.push(d[0])}if(!R.n)return;R.v=+(R.v/R.n).toFixed(3);R.K=+(R.K/R.n).toFixed(3);if(A.length>8)R.a=+(A.reduce((a,b)=>a+b,0)/A.length).toFixed(1);this.h.push(R);if(this.h.length>240)this.h=this.h.filter((x,i)=>i%2||i>this.h.length-40)},
  mend(){const num=v=>typeof v==='number'&&isFinite(v);if(!this.stats||typeof this.stats!=='object')this.stats={};for(const k of['found','shared','forgot'])if(!num(this.stats[k]))this.stats[k]=0;if(!Array.isArray(this.h))this.h=[];this.h=this.h.filter(r=>r&&num(r.y)&&num(r.v));
    for(const t of Folk.tribes.values()){const I=t.hlt;if(I==null)continue;if(typeof I!=='object'||Array.isArray(I)||!num(I.K)||!num(I.v)||!Array.isArray(I.D)){t.hlt=null;continue}I.D=I.D.filter(d=>Array.isArray(d)&&num(d[0])&&HLT_CAUSE[d[1]]);for(const k of['S','R','N'])if(!I[k]||typeof I[k]!=='object')I[k]={};for(const k in I.R)if(!HLT_REM[k]||!num(I.R[k]))delete I.R[k];for(const k in I.S)if(!HLT_SIDE[k]||!num(I.S[k]))delete I.S[k];if(!Array.isArray(I.L))I.L=[];I.L=I.L.filter(e=>e&&e.x);if(I.lo&&!HLT_SIDE[I.lo])I.lo=''}},
};
DV.on('worldReset',()=>Health.reset());DV.on('personDied',(p,c)=>{try{Health.dead(p,c)}catch(e){console.warn('Health',e)}});
SAVE_MODS.Health=[()=>Health,'off'];
{const U=SaveGame.unpack;SaveGame.unpack=function(S){const r=U.apply(this,arguments);try{Health.mend()}catch(e){console.warn('Health',e)}return r}}
{const D=Society.day;Society.day=function(t){const r=D.apply(this,arguments);try{const y=Folk.year(),H=Health.h;if(!Health.off&&(!H.length||H[H.length-1].y<y))Health.yearly(y);Health.day(t)}catch(e){console.error('Health',e)}return r};
 const S=Urban.sick;Urban.sick=function(t){return S.apply(this,arguments)*Health.ill(t)};
 const M=Ages.mort;Ages.mort=function(t,yr){return M.apply(this,arguments)*Health.kids(t,yr)};
 const C=Culture.healing;Culture.healing=function(t){return C.apply(this,arguments)*(!Health.off&&t&&t.hlt?1+t.hlt.K*.3:1)};
 const H=Plague.harm;Plague.harm=function(p){const v=H.apply(this,arguments),O=this.get(p.plague),t=O&&Folk.tribes.get(p.tribe);return t?v*(1-Health.rem(t,O.kind)*.5):v}}

;
