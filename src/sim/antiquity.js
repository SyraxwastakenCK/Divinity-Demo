/* ---- src/sim/antiquity.js ---- */
'use strict';
/* ===== Antiquity =====
   Between the last of the Stone Age and the Early Medieval age lies the time of the first writing and the first bronze: the tablets, the first smiths, laws, coin and high roofs.
   It is a part of the second age (t.era stays 2, so everything that counts ages goes on as before): t.anc is the time a people entered it.
     Antiquity.in(t)      does this people live in it now?          Antiquity.stage(t)   its age as a number: 1, 2, 2.5, 3, 4
     Antiquity.label(t)   the name of the age for the panels
   A people enters with a village of fourteen, writing and smelted metal; it leaves with the Early Medieval age (tech.js, ages.js). Its houses are three kinds of their own
   (AGE_HOMES); a people builds them if somebody has drawn them for its manner of building: today the peoples of the east (easthouse.js). */
Object.assign(SHELTER,{
  ant_farmhouse:{name:'Farmhouse of the ancients',cat:'shelter',cap:7,warm:.85,cost:{wood:6,thatch:4,clay:2},work:44,foot:3.05,era:2.5,fn:'Rammed earth between timber posts, under a roof weighted with poles and stones.'},
  ant_storey:{name:'Storeyed house of the ancients',cat:'shelter',cap:8,warm:.85,cost:{wood:9,thatch:4},work:50,foot:2.95,era:2.5,fn:'The family sleeps above; below stand the jars, the tools and what is for sale.'},
  ant_court:{name:'Courtyard house of the ancients',cat:'shelter',cap:9,warm:.9,cost:{wood:7,thatch:3,clay:5},work:58,foot:3.15,era:2.5,fn:'Two houses, one gate and a wall of earth around the yard: three generations live here.'}});
Object.assign(SKIN_DEFAULT,{ant_farmhouse:'thatch_lodge',ant_storey:'two_storey_hut',ant_court:'hut_compound'});
const AGE_HOMES=['ant_farmhouse','ant_storey','ant_court'];
const Antiquity={off:0,D:-1e9,NAMES:['the Bronze Morning','the Years of the First Tablets','the Days of Reed and Bronze'],
  in(t){return!!t&&!!t.anc&&t.era===2},
  stage(t){return this.in(t)?2.5:t&&t.era||1},
  label(t){return this.in(t)?'Antiquity':ERAS[t.era||1].name},
  called(){return this.NAMES[(Times.h()+2)%3]},
  ripe(t){const K=t.knows;return t.era===2&&!t.anc&&vil(t)&&!!K.writing&&!!K.smelting&&t.members.size>=14},
  enter(t){const first=![...Folk.tribes.values(),...(Folk.graveyard||[])].some(o=>o.anc||(o.era||1)>=3);t.anc=W.time;
    Folk.event(t,'The '+t.name+' entered the time they call '+this.called()+'. They write, and they pour metal: '+t.camp.name+' is no longer a village like the others.'+(first?' They are the first people in the world to do so.':''),'discovery');
    History.add(t,'The '+t.name+' entered the time they call '+this.called()+'.','era');for(const id of t.members){const p=Folk.byId.get(id);if(p)p.sprRole=''}},
  /* does this people build the houses of antiquity? (whoever has drawn houses for a manner of building answers here) */
  homes(t){return false},
  /* the one of them least seen in the village, among those it can pay for */
  home(t,M){const R=t.res||{},c=k=>M.filter(b=>b.kind===k).length,L=AGE_HOMES.filter(k=>Object.entries(SHELTER[k].cost).every(([q,n])=>q==='wood'||q==='thatch'||(R[q]||0)>=n*.5));return(L.length?L:AGE_HOMES.slice(1,2)).slice().sort((a,b)=>c(a)-c(b)||(AGE_HOMES.indexOf(a)+t.id)%3-(AGE_HOMES.indexOf(b)+t.id)%3)[0]},
  /* a world from before: who has lived in it for years is not told of it today */
  mend(){if(!this.off)for(const t of Folk.tribes.values())if(!t.gone&&t.camp&&this.ripe(t))t.anc=Math.max(+t.knows.writing||0,+t.knows.smelting||0,t.eraAt||0)||W.time},
  tick(){if(this.off)return;for(const t of Folk.tribes.values())if(!t.gone&&t.camp&&this.ripe(t))this.enter(t)}};
DV.on('worldReset',()=>{Antiquity.D=-1e9});
DV.on('simStep',()=>{if(!W||!Folk.tribes||W.time-Antiquity.D<DAY&&W.time>=Antiquity.D)return;Antiquity.D=W.time;try{Antiquity.tick()}catch(e){console.error('antiquity: '+(e.stack||e))}});
/* the houses of the older age give way in antiquity too, and a new family gets the house of its time */
{const O=Renewal.old;Renewal.old=function(b,t){return O.apply(this,arguments)||Antiquity.in(t)&&Antiquity.homes(t)&&this.home(b)&&!this.SHY.test(b.kind)&&this.age(b.kind)<2.5};
 const K=Renewal.kinds;Renewal.kinds=function(t,M){if(!Antiquity.in(t)||!Antiquity.homes(t))return K.apply(this,arguments);const k=Antiquity.home(t,M);return[k,...AGE_HOMES.filter(q=>q!==k)]};
 const S=Settle.start;Settle.start=function(t,kind){if(t&&!Renewal.go&&Antiquity.in(t)&&Renewal.TWO.test(kind)&&Antiquity.homes(t)){const a=Array.from(arguments);a[1]=Antiquity.home(t,Settle.of(t));const b=S.apply(this,a);if(b)return b}return S.apply(this,arguments)}}
{const U=SaveGame.unpack;SaveGame.unpack=function(){const r=U.apply(this,arguments);Antiquity.D=W.time;try{Antiquity.mend()}catch(e){console.error('antiquity: '+(e.stack||e))}return r}}
