/* ---- src/sim/captives.js ---- */
'use strict';
/* ===== The unfree =====
   In hard ages the winners of a battle lead people away. A captive walks to a foreign village, works there for others and
   owns nothing. How it goes on is open:
     ransom     their own people buy them back, if they can pay and are not at war any more
     flight     by night, on foot, home; the captors go after them if they notice
     rising     where many are unfree and treated badly, they rise together
     freedom    given for years of work, by a kind master, or to all at once by a ruler or a law
     war        a people may go to war to bring its own home
   Whether a people does this at all depends on its laws (Bondage, or No one is owned) and on its ruler. */
Object.assign(POLITY_LAWS,{
  bondage:{name:'Bondage',text:'Captives and debtors may be kept to work, and their work belongs to others.',era:2,gov:['chiefdom','lordship','kingdom'],w:t=>(t.rulerTraits||[]).some(k=>k==='cruel'||k==='greedy')&&!(t.laws||[]).includes('no_bondage')?1.1:0,mod:{content:-.02}},
  no_bondage:{name:'No one is owned',text:'Whoever sets foot in this land is free.',era:3,w:t=>(t.laws||[]).includes('bondage')?0:(t.rulerTraits||[]).some(k=>k==='just'||k==='wise'||k==='generous')||((t.knows||{}).philosophy?1:0)?1.2:.1,mod:{content:.04}},
});
const Captives={
  RISE:0,   /* 1: captives also flee from and rise against the people that holds them. Now they do so only on the chain of a slave master (slavers.js) */
  acc:0,stats:{taken:0,ransomed:0,fled:0,freed:0,risings:0},
  reset(){this.acc=0;this.stats={taken:0,ransomed:0,fled:0,freed:0,risings:0}},
  of(t){return Folk.member(t,p=>p.thrall)},
  allowed(t){const L=t.laws||[],T=t.rulerTraits||[];if(L.includes('no_bondage')||(t.era||1)>=6)return false;return L.includes('bondage')||T.includes('cruel')||T.includes('greedy')||(t.era||1)<=2&&t.members.size<30},
  bind(p,t,from,why){p.thrall={from:from.id,fn:from.name,at:W.time,by:t.id};if(p.sol)Military.discharge(Folk.tribes.get(p.tribe),p);p.home=0;Psyche.remember(p,'Lost their freedom '+(why||''),-.9);Psyche.feel(p,'grief',.5);Folk.note(p,'Lost their freedom '+(why||''))},
  /* after a battle: the winners lead some away */
  lead(att,def){if(!this.allowed(att)||def.members.size<10)return;const n=1+Math.floor(Math.random()*Math.min(3,def.members.size*.06+1)),L=Folk.member(def,p=>Doings.free(p)&&p.age>=12&&p.age<45&&p.id!==def.chief&&!(p.preg>0)&&Math.hypot(p.x-def.camp.x,p.y-def.camp.y)<18).sort(()=>Math.random()-.5).slice(0,n);if(!L.length||!Way.joined(def.camp.x,def.camp.y,att.camp.x,att.camp.y))return;
    for(const p of L){const pr=p.partner&&Folk.byId.get(p.partner);if(pr){Folk.note(pr,p.name+' was led away by the '+att.name);Psyche.feel(pr,'grief',.5)}Journey.start(p,def,'settle',att.camp.x,att.camp.y,{to:att.id,fam:[p.id],captive:1,max:YEAR});p.capt=att.id;this.stats.taken++}
    Folk.event2(def,att,'The '+att.name+' led '+L.map(p=>p.name).join(L.length>2?', ':' and ')+' away from '+def.camp.name+' as captive'+(L.length>1?'s':'')+'.','war')},
  release(p,why){p.thrall=null;this.stats.freed++;Marks.give(p,'freed');Psyche.feel(p,'joy',.8);Psyche.remember(p,'Became free',.9);Folk.note(p,why||'Became free')},
  home(p,t,o){/* walks back to their own people */p.thrall=null;Journey.start(p,t,'settle',o.camp.x,o.camp.y,{to:o.id,fam:[p.id],max:YEAR});Marks.give(p,'freed')},
  daily(){for(const t of Folk.tribes.values()){const L=this.of(t);if(!L.length)continue;
      if(!this.allowed(t)&&!L.some(p=>p.thrall.from===t.id)){for(const p of L)this.release(p,'Was set free with all the others at '+t.camp.name);Folk.event(t,'All who had been held at '+t.camp.name+' were set free.','justice');if(typeof Statecraft!=='undefined')Statecraft.mem(t,'commons',5);continue}
      for(const p of L){if(!p.mood)continue;p.mood.h=Math.min(p.mood.h,.52);const o=Folk.tribes.get(p.thrall.from),y=(W.time-p.thrall.at)/YEAR,own=p.thrall.from===t.id;
        if(o&&!own&&!War.at(t,o)&&(o.treasury||0)>9&&Math.random()<.02*(p.kids.some(k=>o.members.has(k))||p.partner&&o.members.has(p.partner)?3:1)){o.treasury-=6;t.treasury=(t.treasury||0)+6;this.stats.ransomed++;this.home(p,t,o);Folk.event2(o,t,'The '+o.name+' paid the '+t.name+' a ransom, and '+p.name+' came home.','politics');continue}
        if(y>2&&Math.random()<.004*(y+1)){this.release(p,'Was given freedom after '+Math.round(y)+' years');continue}
        if(this.RISE&&!p.thrall.sold&&o&&!own&&Doings.free(p)&&p.hp>.6&&p.hunger<.5&&(p.trait.brave||.5)>.4&&Math.random()<.02*(p.trait.brave||.5)*(t.watching?.5:1)){this.stats.fled++;this.home(p,t,o);p.fledT=W.time;Folk.event(t,p.name+', a captive from the '+o.name+', was gone in the morning.','justice');continue}}
      /* the rising */
      const A=L.filter(p=>p.age>=15&&!p.jail&&!p.trip);if(this.RISE&&A.length>=4&&A.length>t.members.size*.13&&Math.random()<.012*(2-(t.morale||.5))&&!(t.riseT>W.time-YEAR*2))this.rise(t,A)}},
  rise(t,A){t.riseT=W.time;this.stats.risings++;const lead=A.sort((a,b)=>b.trait.lead+b.trait.brave-a.trait.lead-a.trait.brave)[0],G=Folk.member(t,p=>!p.thrall&&p.age>=16&&p.age<55&&Doings.free(p)&&p.hp>.5).sort(()=>Math.random()-.5).slice(0,A.length+2);Folk.event(t,'The captives of '+t.camp.name+' rose under '+lead.name+': '+A.length+' of them, with tools in their hands.','war');History.add(t,'The captives of the '+t.name+' rose under '+lead.name+'.','war');
    A.forEach((p,i)=>{const g=G[i%Math.max(1,G.length)];if(g){p.inside=0;p.stand=g.id;p.standT=W.time;Folk.done(p);p.commit=0;g.inside=0;g.stand=p.id;g.standT=W.time;Folk.done(g);g.commit=0}});t.rising={L:A.map(p=>p.id),at:W.time,lead:lead.id}},
  settle(t){const R=t.rising;if(!R||W.time-R.at<18)return;t.rising=null;const L=R.L.map(i=>Folk.byId.get(i)).filter(p=>p&&!p.dead&&p.tribe===t.id&&p.thrall),n=R.L.length,ok=L.length>n*.5&&L.reduce((s,p)=>s+p.hp,0)/L.length>.5;if(!L.length){Folk.event(t,'The rising was drowned in blood.','war');return}
    if(ok){const lead=L.find(p=>p.id===R.lead)||L[0];/* they march out: a people of the free */for(const p of L){this.release(p,'Fought their way to freedom')}if(L.length>=4&&Folk.placeFree(L,lead,t))return;for(const p of L){Outlaws.cast(p,t,'broke free')}Folk.event(t,'They fought their way out, and no one dared to follow.','war')}
    else{for(const p of L)if(p.id===R.lead)Folk.die(p,'put to death for the rising');Folk.event(t,'The rising was put down. '+L.length+' went back to work.','war');if(typeof Statecraft!=='undefined')Statecraft.mem(t,'commons',-4)}},
};
Folk.placeFree=function(L,lead,t){const s=this.newLand(t)||this.bestSite(t.camp.x,t.camp.y,16,34);if(!s||!Way.joined(t.camp.x,t.camp.y,s.x,s.y))return false;for(const p of L)Outlaws.out(p,t);const n=this.spawnTribe(s.x,s.y,0,null,L,Lang.derive(t.lang,this.seed+this.ntid*7919));if(!n)return false;n.store=Math.min(t.store*.15,L.length*3);t.store-=n.store;for(const p of L){p.role='';p.band=0;this.done(p)}this.roles(n);this.event(n,'The '+n.name+' were captives of the '+t.name+' until they rose under '+lead.name+' and walked out together.','founding');Migrate.rel(n,t,-70);Migrate.rel(t,n,-40);return true};
/* the road into captivity, and what waits at its end */
{const S=Journey.settled;Journey.settled=function(p,t,T){const o=Folk.tribes.get(T.to);const r=S.apply(this,arguments);if(p.capt){const c=p.capt;p.capt=0;if(o&&p.tribe===o.id&&o.id===c)Captives.bind(p,o,t,'to the '+o.name);else Folk.note(p,'Got away on the road')}return r};
 const A=War.after;War.after=function(w,att,def,win){const r=A.apply(this,arguments);if(win&&Math.random()<.6)Captives.lead(att,def);if(win){/* they bring their own home */for(const p of Captives.of(def))if(p.thrall.from===att.id&&Math.random()<.7){Captives.home(p,def,att);w.freedN=(w.freedN||0)+1}}return r};
 const M=War.motive;War.motive=function(a,b){const m=M.call(this,a,b);if(m&&m.goal==='raid'){const n=Captives.of(b).filter(p=>p.thrall.from===a.id).length;if(n){m.score+=6+n*5;if(m.score>=50)m.goal='captives'}}return m};
 WAR_GOALS.captives={name:'war for their captives',won:'brought their people home'};
 const L=Psyche.leave;Psyche.leave=function(t,ppl){return L.call(this,t,ppl.filter(p=>!p.thrall&&!p.jail))};
 const C=Polity.choose;Polity.choose=function(t,cands,old){const L=cands.filter(p=>!p.thrall&&!p.jail&&!p.brk);return C.call(this,t,L.length?L:cands,old)}}
DV.on('worldReset',()=>Captives.reset());
DV.on('simStep',sd=>{if(!W||!Folk.tribes||!Env.G)return;Captives.acc+=sd;for(const t of Folk.tribes.values())if(t.rising)Captives.settle(t);if(Captives.acc>=DAY){Captives.acc=0;Captives.daily()}});

;
