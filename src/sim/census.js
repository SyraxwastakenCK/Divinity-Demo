/* ---- src/sim/census.js ---- */
'use strict';
/* ===== Counting the world =====
   Once a year the world and every people are counted, and the row is kept for ever (when a list grows past its limit
   every second old row is dropped, so the far past stays, only coarser). The almanac draws its charts from these rows
   and nothing else; between two counts births, deaths and moves are added up in Census.now(t). */
const CENSUS_KEYS=['year','pop','born','died','infant','imm','emi','life','young','old','gini','days','treasury','land','morale','techs','urban','soldiers','price','sick'];
const CENSUS_WORLD=['year','pop','peoples','born','died','infant','life','animals','species','wars','trades','techs','urban','temp','trees','gini','moves','morale','era','faiths'];
const Census={
  world:[],N:null,last:0,acc:0,tr0:0,MAX:420,
  reset(){this.world=[];this.N=null;this.last=Folk.year?Folk.year():0;this.acc=0;this.tr0=0;this.W0=this.blank()},
  blank(){return{born:0,died:0,infant:0,imm:0,emi:0,ages:[]}},
  now(t){return t.cen||(t.cen=this.blank())},
  /* mean age at death over the last sixty deaths: what a life is worth in years */
  life(o){const A=o.ages;return A&&A.length>4?A.reduce((a,b)=>a+b,0)/A.length:null},
  push(L,row){L.push(row);if(L.length>this.MAX){const cut=this.MAX>>1;for(let i=cut-1;i>0;i-=2)L.splice(i,1)}},
  gini(w){if(w.length<2)return 0;w.sort((a,b)=>a-b);let s=0,c=0;for(let i=0;i<w.length;i++){s+=w[i];c+=w[i]*(i+1)}return s>0?cl(2*c/(w.length*s)-(w.length+1)/w.length):0},
  row(t,y){const C=this.now(t),ppl=Folk.member(t),n=ppl.length||1,w=[];for(const b of Settle.of(t))if(b.hh&&b.hh.w!=null)w.push(b.hh.w);const life=this.life(C),r=v=>Math.round(v*100)/100;
    const R=[y,ppl.length,C.born,C.died,C.infant,C.imm,C.emi,life==null?0:r(life),r(ppl.filter(p=>p.age<15).length/n),r(ppl.filter(p=>p.age>=55).length/n),r(this.gini(w)),r(Econ.days(t)),r(t.treasury||0),t.land||0,r(t.morale==null?.6:t.morale),Object.keys(t.knows).length,t.camp.kind==='village'||t.camp.kind==='permanent'?1:0,ppl.filter(p=>p.role==='soldier'||p.sol).length,r(t.mkt?t.mkt.px*(t.mkt.p.food||1):1),ppl.filter(p=>p.sick>0).length];
    this.push(t.hist||(t.hist=[]),R);C.born=C.died=C.infant=C.imm=C.emi=0;return R},
  year(y){let gi=0,gn=0,mo=0,urb=0,k=0,best=1,tech=new Set(),F=new Set();const T=[...Folk.tribes.values()],r=v=>Math.round(v*100)/100;
    for(const t of T){const R=this.row(t,y);gi+=R[10]*R[1];mo+=R[14]*R[1];gn+=R[1];if((t.era||1)>=2&&R[1]>=40)urb+=R[1];best=Math.max(best,t.era||1);for(const id in t.knows)tech.add(id);if(t.faith&&t.faith.rid)F.add(t.faith.rid);if(typeof Market!=='undefined')Market.record(t);if(typeof Ages!=='undefined')Ages.year(t)}
    const G=this.W0||(this.W0=this.blank()),life=this.life(G),sp=new Set();for(const a of Eco.list)if(!a.dead)sp.add(a.spId);let trees=0;for(const c of W.veg.chunks)trees+=c.trees.length;let tr=0;for(const t of T)tr+=t.stats.trades||0;
    this.push(this.world,[y,Folk.list.length,T.length,G.born,G.died,G.infant,life==null?0:r(life),Eco.list.length,sp.size,War.list.filter(w=>War.live(w)).length,Math.max(0,tr-this.tr0),tech.size,gn?r(urb/gn):0,Math.round((typeof Cosmos!=='undefined'?Cosmos.dT:0)*1000)/1000,trees,gn?r(gi/gn):0,G.imm,gn?r(mo/gn):0,best,F.size]);
    this.tr0=tr;G.born=G.died=G.infant=G.imm=0},
  col(L,keys,k){const i=keys.indexOf(k);return L.map(r=>[r[0],r[i]])},
  step(sd){this.acc+=sd;if(this.acc<DAY/4)return;this.acc=0;const y=Folk.year();if(y!==this.last){this.last=y;if(Folk.list.length||this.world.length)this.year(y)}},
};
DV.on('worldReset',()=>Census.reset());
DV.on('simStep',sd=>{if(W&&Folk.tribes&&Env.G)Census.step(sd)});
DV.on('personBorn',c=>{const t=Folk.tribes.get(c.tribe);if(t)Census.now(t).born++;(Census.W0||(Census.W0=Census.blank())).born++});
DV.on('personDied',p=>{const t=Folk.tribes.get(p.tribe),L=[Census.W0||(Census.W0=Census.blank())];if(t)L.push(Census.now(t));for(const C of L){C.died++;if(p.age<1)C.infant++;C.ages.push(Math.round(p.age*10)/10);if(C.ages.length>60)C.ages.shift()}});

;
