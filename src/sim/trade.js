/* ---- src/sim/trade.js ---- */
'use strict';
/* ===== Phase 3.4b: barter between neighbouring villages =====
   Settled tribes (a permanent camp or a village) that live within a few days' walk of one another trade what they have
   too much of for what they lack. Every few days a tribe looks at its stores: what it keeps for itself (Trade.keep),
   what it is short of (Trade.need), and the same for each neighbour. When one has a surplus of something the other is
   short of, and the other has something in return, a trader sets out with the goods on his back and provisions for the
   road. At the neighbour's fire the goods are bartered at their worth (TRADE_VAL) and he walks home with what he got.
   Nothing is moved by magic: what does not reach the other camp is not traded, and a trader who finds the other side
   no longer has what was hoped for comes back with less and the rest of his own goods.
   Peoples who trade often (Trade.ties) learn from each other as if they lived side by side (Tech.teacher), and the
   chronicle and the History window remember the first barter in the world.
   Adding a good: give it a worth in TRADE_VAL, a name in TRADE_NAME, and a line in keep() and need(). */

Object.assign(FOLK_STATE,{trade:'Trading'});
Object.assign(COMMIT,{trade:400});
const TRADE_VAL={food:1,grain:1.1,wood:.8,stone:1,thatch:.4,hides:1.6,wool:1.8,tools:3,pots:2.6,clay:.6,ore:1.8,metal:5,gold:11};
const TRADE_NAME={food:'smoked meat and dried fruit',grain:'grain',wood:'timber',stone:'stone',thatch:'thatch',hides:'hides',wool:'wool',tools:'tools',pots:'pots',clay:'clay',ore:'ore',metal:'metal',gold:'gold'};
const TRADE_CARRY={food:'meat',grain:'plants',wood:'wood',stone:'stone',thatch:'thatch',hides:'hides',wool:'hides',tools:'stone',pots:'clay',clay:'clay',ore:'ore',metal:'ore',gold:'gold'};
const Trade={
  RANGE:80, EVERY:3, MAXV:10,
  ok(t){return!!t&&(t.camp.kind==='permanent'||t.camp.kind==='village')&&t.members.size>=5&&!t.moving},
  have(t,k){return k==='food'?t.store:(t.res[k]||0)},
  add(t,k,v){if(k==='food')t.store+=v;else{t.res[k]=(t.res[k]||0)+v;if(typeof Econ!=='undefined'&&GOODS[k])Econ.flow(t,k,v)}},
  /* what the tribe needs of a good for itself */
  need(t,k){const n=t.members.size,K=t.knows||{},S=Settle.of(t),has=kind=>S.some(b=>b.kind===kind&&b.done);
    switch(k){case'food':return n*.67*6;case'grain':return K.farming?n*1.5:n*.8;case'wood':return 6+n*.35;case'stone':return 3+(K.masonry?6:0);
      case'thatch':return 3;case'hides':return 1+n*.2;case'wool':return n*.25;case'tools':return n*.7;case'pots':return n*.3;
      case'clay':return has('kiln_house')?6:0;case'ore':return K.smelting&&has('smithy')?6:0;case'metal':return K.smelting||K.bronze?n*.15:0;case'gold':return n*((t.era||1)>=3?.08:(t.era||1)>=2?.05:.02)}return Market.need(t,k)},   /* everybody wants a little gold */
  surplus(t,k){return this.have(t,k)-this.need(t,k)*1.25},
  short(t,k){return Math.max(0,this.need(t,k)-this.have(t,k))},
  /* what t could spare for o: its true surplus, or, between two peoples who both lack much, a third of what t holds
     clearly more of than the other. The poor barter too: hides for grain, clay for flint. Food only when the store is safe. */
  spare(t,o,k){const s=this.surplus(t,k),h=this.have(t,k);if(s>=.8||h<1.2)return s;if(k==='food'&&Econ.days(t)<2.5||k==='grain'&&Econ.days(t)<1.5)return s;const a=h/Math.max(.5,this.need(t,k)),b=this.have(o,k)/Math.max(.5,this.need(o,k));return a>b*1.5+.08?h*.35:s},
  /* every few days: is there a neighbour to trade with, and something worth the walk? */
  plan(t){if(t.tradeOut){const q=Folk.byId.get(t.tradeOut);if(!q||q.dead||!q.trade||q.tribe!==t.id)t.tradeOut=0}
    if(!this.ok(t)||t.tradeOut||W.time<(t.tradeNext||0))return;if(typeof Plague!=='undefined'&&Plague.closed(t))return;   /* a village shut against the plague sends no one out */const B=typeof Town!=='undefined'?Town.boost(t):{range:1,every:1,load:1};t.tradeNext=W.time+DAY*this.EVERY*B.every*(Mining.coin(t)?.7:1)*(.8+Math.random()*.4);   /* a town with a market trades further, more often, in bigger loads */
    const days=Econ.days(t);if(days<1)return;   /* nobody leaves while the camp goes hungry */
    let best=null;
    for(const o of Folk.tribes.values()){if(o===t||!this.ok(o)||!Explore.met(t,o))continue;const dp=Diplomacy.trade(t,o)*(Ethnos.taboo(o,'strangers')?.75:1);if(!dp)continue;if(typeof Plague!=='undefined'&&Plague.closed(o))continue;if(typeof Polity!=='undefined'&&Polity.feud(t,o))continue;if(typeof Statecraft!=='undefined'&&Statecraft.rel(t,o)<-30)continue;   /* no trade with a people at feud */const d=Math.hypot(o.camp.x-t.camp.x,o.camp.y-t.camp.y);if(d>this.RANGE*B.range*(dp>1?1.25:1)*(1+(typeof Polity!=='undefined'?Polity.mod(t,'trade'):0)))continue;
      const S1=[],S2=[];for(const k in TRADE_VAL){const pr=Market.deal(t,o,k),s1=this.spare(t,o,k),w2=this.short(t,k);if(s1>=.4){const w1=this.short(o,k);if(w1>=.5)S1.push([k,Math.min(s1,w1)*pr])}if(w2>=.4){const s2=this.spare(o,t,k);if(s2>=.4)S2.push([k,Math.min(s2,w2)*pr])}}
      for(const[k1,m1]of S1){
        for(const[k2,m2]of S2){if(k2===k1)continue;
          const v=Math.min(m1,m2,this.MAXV*B.load*(Mining.coin(t)&&Mining.coin(o)?1.5:1));if(v<.8)continue;
          const sc=v*dp*Market.gain(t,o,k1,k2)*(1+Math.min(6,((t.ties||{})[o.id]||0)*.08))/(1+d/40)*(typeof Roads!=='undefined'?Roads.boost(t,o):1);if(!best||sc>best.sc)best={o,k1,k2,v,sc}}}}
    if(!best)return;
    const p=Folk.member(t,q=>q.age>=17&&q.age<52&&q.hp>.7&&!q.preg&&!q.crew&&!q.pilgrim&&!q.trade&&!q.escort&&!q.away&&!q.ship&&q.id!==t.chief&&!/^(shaman|elder|soldier|infant|child|smith|scribe)$/.test(q.role)&&!(t.builders&&t.builders.has(q.id)))
      .sort((a,b)=>(b.trait.social||b.trait.kind||0)-(a.trait.social||a.trait.kind||0))[0];
    if(!p)return;
    const a1=best.v/Market.deal(t,best.o,best.k1),a2=best.v/Market.deal(t,best.o,best.k2),prov=Math.min(t.store*.25,1.6+Math.hypot(best.o.camp.x-t.camp.x,best.o.camp.y-t.camp.y)*.05);   /* food for the way there and back */
    this.add(t,best.k1,-a1);t.store-=prov;
    /* the pack animal that walks with the trader: a camel where the road crosses dry land, a donkey elsewhere */
    const dry=c=>{const i=Eco.idx(c),h=HAB[Env.hk[i]];return h==='desert'||h==='savanna'||(Veg.DD&&Veg.DD[i]<=9)};
    p.trade={to:best.o.id,k1:best.k1,a1,k2:best.k2,a2,stage:'go',t0:W.time,prov,beast:dry(t.camp)||dry(best.o.camp)?'camel':'donkey'};p.pk=null;t.tradeOut=p.id;Folk.done(p);
    Folk.note(p,'Set out to trade with the '+best.o.name)},
  /* the trader's day (called from Folk.decide, step 1b): true when handled */
  decide(p,t,c){const T=p.trade;if(!T)return false;
    const o=Folk.tribes.get(T.to);
    if(T.stage==='go'&&(!o||!this.ok(o)||W.time-T.t0>DAY*9)){T.stage='back';T.ret=T.a1;T.a2=0}   /* the other camp is gone, or too far: turn back */
    if(W.time-T.t0>DAY*18){this.end(p,t);return false}
    if(p.thirst>.7)return false;                                                    /* water first, wherever it is */
    if(p.hunger>.5&&T.prov>0){const k=Math.min(T.prov,p.hunger-.1);T.prov-=k;p.hunger-=k}  /* provisions from home */
    /* nothing left in the bag: a guest is fed at the other fire; near home they go in to eat; on the open road they look for berries and roots (traders starved on the way while both villages had full stores) */
    if(p.hunger>.5&&!(T.prov>0)){if(o&&o.store>1&&Math.hypot(p.x-o.camp.x,p.y-o.camp.y)<4){const k=Math.min(o.store*.2,p.hunger);o.store-=k;p.hunger-=k;const b=Math.min(o.store*.08,1.2);o.store-=b;T.prov=(T.prov||0)+b}
      else if(p.hunger>.6&&t.store>.5&&Math.hypot(p.x-t.camp.x,p.y-t.camp.y)<10)return false;
      else if(p.hunger>.6&&!c.night){if(p.state==='gather'&&p.desp&&p.stT<45)return true;p.carry=0;if(Folk.forage(p,t))return true}}
    if(c.night&&(p.energy<.35||p.state==='sleep'&&p.energy<.95)){if(p.state!=='sleep')Folk.set(p,'sleep');return true}
    const C=T.stage==='go'?o.camp:t.camp,a=(p.id*1.7)%6.283;
    p.carry=T.beast?0:1;p.carryKind=TRADE_CARRY[T.stage==='go'?T.k1:T.k2]||'plants';   /* the goods ride on the pack animal */
    Folk.set(p,'trade',C.x+Math.cos(a)*1.4,C.y+Math.sin(a)*.9);return true},
  /* at the end of a leg of the journey (people.js work: case 'trade') */
  arrive(p,t){const T=p.trade;if(!T)return;Folk.done(p);
    if(T.stage==='go'){const o=Folk.tribes.get(T.to);if(!o){T.stage='back';T.ret=T.a1;T.a2=0;return}
      /* what the other side can still give; the goods are weighed against each other at their worth */
      const can=Math.max(0,Math.min(T.a2,this.have(o,T.k2)*.98,Math.max(this.have(o,T.k2)-this.need(o,T.k2)*.9,this.spare(o,t,T.k2)*1.15))),got=can>=T.a2*.25?can:0,give=got?Math.min(T.a1,got*Market.deal(t,o,T.k2)/Market.deal(t,o,T.k1)):0;
      T.ret=T.a1-give;T.a2=got;T.stage='back';
      if(!got){Folk.note(p,'The '+o.name+' had nothing to give in return');return}
      Market.sale(t,T.k1,give);Market.sale(o,T.k2,got);Explore.meet(t,o,p);
      this.add(o,T.k1,give);this.add(o,T.k2,-got);if((o.laws||[]).includes('road_toll')&&typeof Roads!=='undefined'&&Roads.between(t,o)){o.treasury=(o.treasury||0)+.6}
      const ty=t.ties||(t.ties={}),oy=o.ties||(o.ties={});ty[o.id]=(ty[o.id]||0)+1;oy[t.id]=(oy[t.id]||0)+1;
      t.stats.trades=(t.stats.trades||0)+1;o.stats.trades=(o.stats.trades||0)+1;
      const n=ty[o.id],amt=(v,k)=>(v<1.5?'a little':v<4?'some':v<8?'a load of':'a great load of')+' '+TRADE_NAME[k];
      const same=t.lang&&o.lang&&(t.lang.name===o.lang.name),kin=t.lang&&o.lang&&(t.lang.family||t.lang.name)===(o.lang.family||o.lang.name);
      Folk.note(p,'Bartered '+TRADE_NAME[T.k1]+' for '+TRADE_NAME[T.k2]+' with the '+o.name);
      if(n===1||n%6===0){
        const tongue=n>1?'':same?'':kin?' Their tongues were close enough to haggle in.':' Neither spoke the other\'s tongue: they bargained with signs and fingers.';
        Folk.event(t,(n===1?'For the first time the '+t.name+' traded with the '+o.name+': ':'')+p.name+' carried '+amt(give,T.k1)+' to '+o.camp.name+' and bartered it for '+amt(got,T.k2)+'.'+tongue,'economy');
        if(n===1)Folk.event(o,'A trader of the '+t.name+', '+p.name+', came to '+o.camp.name+' with '+TRADE_NAME[T.k1]+' and left with '+TRADE_NAME[T.k2]+'.','economy')}
      if(!this.firstDone&&typeof History!=='undefined'){this.firstDone=1;History.add(t,'The '+t.name+' and the '+o.name+' bartered '+TRADE_NAME[T.k1]+' for '+TRADE_NAME[T.k2]+': the first trade between two villages in the world.','economy')}
      return}
    /* home again */
    this.end(p,t)},
  /* the journey is over: home, or given up on the road; whatever is carried goes on the tribe's pile */
  /* a breeding pair: a people with no wild herds near it gets its first animals from a neighbour that keeps them, and
     learns the keeping with them (so herding, the plough and the wheel spread over the land with the traders) */
  stock(p,t,o){if(!o||o.gone||!/^(village|permanent)$/.test(t.camp.kind)||Herd.of(t).length>=2)return;const H=Herd.of(o).filter(a=>a.spId!=='dog'&&!a.dead&&!a.led&&a.age>.3);if(H.length<6||Math.random()>.55)return;
    const c={};for(const a of H)c[a.spId]=(c[a.spId]||0)+1;const k=Object.keys(c).sort((a,b)=>c[b]-c[a])[0],S=H.filter(a=>a.spId===k),f=S.find(a=>a.sex==='F'),m=S.find(a=>a.sex==='M'),P=[f,m].filter(Boolean);if(!f||P.length<2)return;
    P.forEach((a,i)=>{if(a.group)Eco.leave(a);a.owner=t.id;a.tame=1;a.mother=0;a.x=a.tx=t.camp.x+1+i*.5;a.y=a.ty=t.camp.y+1.2});Econ.res(t);Econ.res(o);const g=Math.min(4,t.res.grain||0);t.res.grain-=g;o.res.grain+=g;if(!t.knows.herding)Tech.learn(t,'herding',o);
    Folk.event2(t,o,p.name+' came home from the '+o.name+' driving a pair of '+(k==='sheep'?'sheep':k==='goat'?'goats':k==='cow'?'cattle':k==='pig'?'pigs':'horses')+', the first herd of the '+t.name+'.','economy')},
  end(p,t){const T=p.trade;if(T&&T.stage==='back')this.stock(p,t,Folk.tribes.get(T.to));if(T&&typeof Roads!=='undefined')Roads.trip(t,p);if(T){if(T.stage==='go')this.add(t,T.k1,T.a1);else{if(T.a2>0)this.add(t,T.k2,T.a2);if(T.ret>0)this.add(t,T.k1,T.ret)}}
    if(T&&T.prov>0)t.store+=T.prov*.5;p.trade=null;p.carry=0;p.carryKind='';if(t.tradeOut===p.id)t.tradeOut=0;Folk.done(p)},
  /* who this tribe trades with, most often first (for the tribe panel) */
  partners(t){const ty=t.ties||{};return Object.keys(ty).map(id=>[Folk.tribes.get(+id),ty[id]]).filter(x=>x[0]).sort((a,b)=>b[1]-a[1])}
};

;
