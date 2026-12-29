/* ---- src/sim/succour.js ---- */
'use strict';
/* ===== Bread for a friend: help between peoples in a hungry year (Phase 7.9) =====
   A people whose stores are nearly empty is seen by those who know it. Whoever has enough and wishes it well weighs it once a
   day: goodwill, alliance, the bond of lord and vassal, treaties, how much they live by its trade, the same gods, the heart of the
   ruler; against it distance, old wrongs and their own children. Who sends help sends real people with real food on the road; it
   can be lost on the way. It is remembered for a long time (Diplomacy.remember), and it goes into the book of the world.
   Succour.off=1: no one helps unless a treaty says so. */
const Succour={
  off:0,acc:0,at:{},stats:{asked:0,sent:0,came:0,food:0},NEED:15,
  reset(){this.acc=0;this.at={};for(const k in this.stats)this.stats[k]=0},
  /* how badly t needs it, 0..1 */
  want(t){if(t.moving||t.members.size<8||!Polity.settled(t))return 0;const d=Econ.days(t);if(d>=1.3)return 0;let h=0,n=0;for(const p of Folk.member(t)){h+=p.hunger;n++}return cl((1.3-d)/1.3*.6+cl((h/Math.max(1,n)-.3)*1.4)*.6)},
  /* what f can give without going hungry */
  can(f){const n=f.members.size*.67,x=(Econ.days(f)-4.2)*n;return x>0?Math.min(20,x*.35):0},
  /* what is sent: from the store, or grain (one sack feeds as much as 2.6 of the rest) */
  what(f){return((f.res&&f.res.grain)||0)*2.6>f.store?'grain':'food'},
  /* why f would help t: [points, reason] */
  why(f,t){const R=[],add=(n,s)=>{if(Math.abs(n)>.5)R.push([n,s])},v=Statecraft.rel(f,t);add(v*.55,v>0?'they wished them well':'they did not wish them well');if(f.allies&&f.allies[t.id]||Diplomacy.pact(f,t,'def'))add(12,'they were allies');if(t.overlord===f.id)add(11,'they were their vassals');else if(f.overlord===t.id)add(5,'they were their lords');
    if(!Treaty.off&&Treaty.pair(f,t).some(q=>/^(trade|access|open|guar|emb)$/.test(q.k)))add(5,'there was a treaty between them');const d=Commerce.dep(f,t);add(Math.min(10,d*45),'they lived by their trade');if(f.faith&&t.faith&&f.faith.rid&&f.faith.rid===t.faith.rid)add(4,'they prayed to the same gods');
    const T=Statecraft.traits(f);if(T.includes('generous'))add(8,'an open-handed ruler');if(T.includes('just'))add(3,'a just ruler');if(T.includes('greedy'))add(-6,'a greedy ruler');if(T.includes('cruel'))add(-7,'a hard ruler');if(Diplomacy.claim(f,t)||Diplomacy.claim(t,f))add(-8,'there was a quarrel about land');add(-Math.max(0,War.dist(f,t)-18)*.12,'it was far');return R.sort((a,b)=>Math.abs(b[0])-Math.abs(a[0]))},
  daily(){for(const t of Folk.tribes.values()){const w=this.want(t);if(w<.25||(t.id in this.at)&&W.time-this.at[t.id].t<DAY*3)continue;const A=this.at[t.id]={t:W.time,l:(this.at[t.id]||{}).l||{}};this.stats.asked++;let left=2;const L=[];
      for(const f of Folk.tribes.values()){if(f===t||!Explore.met(f,t)||!Polity.settled(f)||War.at(f,t)||Diplomacy.pact(f,t,'embargo')||W.time-(A.l[f.id]||-1e9)<YEAR*.5||Folk.tribes.get(f.id)!==f||f.under&&f.under.kind==='occ')continue;const v=this.can(f);if(v<3||!Way.joined(f.camp.x,f.camp.y,t.camp.x,t.camp.y)||War.dist(f,t)>110||Plague.closed(f)||Plague.closed(t))continue;const R=this.why(f,t),s=R.reduce((a,r)=>a+r[0],0)+w*6;if(s>=this.NEED)L.push([s,f,R,v])}
      for(const[s,f,R,v]of L.sort((a,b)=>b[0]-a[0])){if(!left)break;if(this.send(f,t,Math.min(v,t.members.size*.67*4),R[0]?R[0][1]:'')){A.l[f.id]=W.time;left--}}}
    for(const i in this.at)if(!Folk.tribes.get(+i)||W.time-this.at[i].t>YEAR*3)delete this.at[i]},
  send(f,t,v,why){const p=Treaty.carrier(f);if(!p||v<2)return false;const k=this.what(f),q=k==='grain'?Math.min(v/2.6,f.res.grain*.5):Math.min(v,f.store*.5),prov=Math.min(f.store*.2,1.6+War.dist(f,t)*.05);if(q<.8)return false;Trade.add(f,k,-q);f.store-=prov;p.trade={to:t.id,k1:k,a1:q,k2:k,a2:0,stage:'go',t0:W.time,prov,beast:Treaty.dry(f.camp)||Treaty.dry(t.camp)?'camel':'donkey',pact:-1,aid:1,why};p.pk=null;Folk.done(p);this.stats.sent++;Folk.note(p,'Set out with food for the hungry '+t.name);
    if(!Worldbook.off&&Worldbook.ready&&!Worldbook.last({at:W.time,a:t.id,b:0},['crisis'],2,'a',c=>c.a===t.id))Worldbook.put({k:'crisis',sub:'hunger',at:W.time,a:t.id,b:0,imp:2,text:'There was hunger among the '+t.name+'.',why:War.of(t).length?'war had emptied the stores':t.ecri?t.ecri.why:'the stores were empty'});
    Folk.event2(f,t,p.name+' of the '+f.name+' set out for '+t.camp.name+' with food, for they had heard of the hunger there'+(why?'; '+why:'')+'.','diplomacy');return true},
  came(p,f,T){const t=Folk.tribes.get(T.to),v=T.a1;T.stage='back';T.ret=0;if(!t||t.gone||War.at(f,t)){T.ret=v;T.a1=0;return}T.a1=0;Trade.add(t,T.k1,v);this.stats.came++;this.stats.food+=v*(T.k1==='grain'?2.6:1);Diplomacy.remember(t,f,'fed us when we were hungry',9);Statecraft.mem(t,'commons',3);Relate.known(f,'fed the hungry',2);Folk.note(p,'Brought food to the hungry '+t.name);
    Folk.event2(t,f,'The food of the '+f.name+' reached '+t.camp.name+'. '+(Econ.days(t)<2?'It was gone in a few days, and it was not forgotten.':'It was not forgotten.'),'diplomacy');Worldbook.helped(f,t,T.k1==='grain'?'grain':'food')},
  mend(){const num=v=>typeof v==='number'&&isFinite(v),ob=o=>o&&typeof o==='object'&&!Array.isArray(o);if(!num(this.acc))this.acc=0;if(!ob(this.at))this.at={};for(const i in this.at)if(!ob(this.at[i])||!num(this.at[i].t)||!ob(this.at[i].l))delete this.at[i];if(!ob(this.stats))this.stats={};for(const k of['asked','sent','came','food'])if(!num(this.stats[k]))this.stats[k]=0}
};
SAVE_MODS.Succour=[()=>Succour,'off NEED'];
DV.on('worldReset',()=>Succour.reset());
DV.on('simStep',sd=>{if(!W||!Folk.tribes||Succour.off)return;Succour.acc+=sd;if(Succour.acc<DAY)return;Succour.acc=0;Succour.daily()});
{const A0=Trade.arrive;Trade.arrive=function(p,t){const T=p.trade;if(!T||!T.aid||T.stage!=='go')return A0.apply(this,arguments);Folk.done(p);Succour.came(p,t,T)};
 const U0=SaveGame.unpack;SaveGame.unpack=function(){const r=U0.apply(this,arguments),f=()=>{try{Succour.mend()}catch(e){console.warn(e)}};if(r&&r.then)return r.then(x=>{f();return x});f();return r}}

;
