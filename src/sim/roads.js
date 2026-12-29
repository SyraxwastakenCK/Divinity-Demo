/* ---- src/sim/roads.js ---- */
'use strict';
/* ===== Roads and refugees (Phase 3.9) =====
   Roads: every trader's journey is remembered step by step. When the traders of two villages have walked between them
   often enough, their path wears into a road across the land, drawn with the footpaths (render/trails.js) but never
   growing over; between two medieval villages that know stone building it is paved. A road makes the trade between
   its two ends brisker and more welcome.
   Refugees: when a village starves while a neighbour has full stores, families set out to beg a place among them.
   The neighbours take them in or turn them away, by their laws, their ruler and their stores; the newcomers join the
   tribe that takes them, and the two peoples remember it. */
/* one event that belongs to two tribes: in both chronicles, once in the world's log */
Folk.event2=function(a,b,s,k){this.event(a,s,k);const e=a.history&&a.history[a.history.length-1];if(b&&b.history&&e&&e.text===s){b.history.push(e);if(b.history.length>400)b.history.splice(0,b.history.length-400)}};
const Roads={
  list:[],
  reset(){this.list=[]},
  key(a,b){return Math.min(a,b)+'-'+Math.max(a,b)},
  between(a,b){return this.list.find(r=>r.k===this.key(a.id,b.id))},
  of(t){return this.list.filter(r=>r.a===t.id||r.b===t.id)},
  /* the trader's footsteps (from Trails.step) */
  trace(p){const T=p.trade;if(!T)return;const P=T.path||(T.path=[]),l=P[P.length-1];if(!l||(p.x-l[0])**2+(p.y-l[1])**2>.5){if(P.length<900)P.push([p.x,p.y])}},
  /* a trip home (Trade.end): count it, and at the third the path becomes a road */
  trip(t,p){const T=p.trade;if(!T||!T.path||T.path.length<6||T.stage!=='back')return;const o=Folk.tribes.get(T.to);if(!o)return;
    const k=this.key(t.id,o.id);let r=this.list.find(q=>q.k===k);if(!r){r={k,a:t.id,b:o.id,n:0,road:0,paved:0,since:0};this.list.push(r)}r.n++;
    const paved=(t.era||1)>=3&&(o.era||1)>=3&&Tech.has(t,'masonry')&&Tech.has(o,'masonry');
    if(!r.road&&r.n>=3){r.road=1;r.since=W.time;const s='The path the traders of the '+t.name+' and the '+o.name+' had walked between '+t.camp.name+' and '+o.camp.name+' wore into a road.';Folk.event2(t,o,s,'economy')}
    if(r.road&&paved&&!r.paved){r.paved=1;const s='The road between '+t.camp.name+' and '+o.camp.name+' was laid with stones.';Folk.event2(t,o,s,'economy')}
    if(r.road)this.stamp(T.path,r.paved)},
  stamp(P,paved){if(typeof Trails==='undefined'||!Trails.RD)return;for(let i=1;i<P.length;i++){const[a,b]=P[i-1],[c,d]=P[i],n=Math.ceil(Math.hypot(c-a,d-b)/.22);for(let k=0;k<=n;k++){const u=k/n;Trails.road(a+(c-a)*u,b+(d-b)*u,paved)}}},
  /* the trade worth of a road between two villages (Trade.plan) */
  boost(t,o){const r=this.between(t,o);return r&&r.road?(r.paved?1.55:1.35):1},
};
const Migrate={
  gid:1,
  /* every day: hungry villages send families to a neighbour with full stores */
  daily(){for(const t of Folk.tribes.values()){const n=t.members.size;if(n<8||t.moving||W.time<(t.refNext||0))continue;
      const ppl=Folk.member(t,p=>!p.dead&&!p.refuge&&!p.war&&!p.trade&&!p.away&&!p.ship&&!p.crew);const starving=ppl.filter(p=>p.hunger>.55).length;
      if(t.store>n*.3||starving<ppl.length*.3)continue;t.refNext=W.time+DAY*(starving>ppl.length*.6?1.5:4);
      let host=null,bs=0;for(const o of Folk.tribes.values()){if(o===t||o.moving||o.members.size<6)continue;const d=Math.hypot(o.camp.x-t.camp.x,o.camp.y-t.camp.y);if(d>48||typeof Way!=='undefined'&&!Way.joined(t.camp.x,t.camp.y,o.camp.x,o.camp.y))continue;
        const per=Econ.days(o)*.67;if(per<1.6)continue;if(typeof Polity!=='undefined'&&Polity.feud(t,o)||typeof War!=='undefined'&&War.enemy(t,o)||typeof Plague!=='undefined'&&Plague.closed(o))continue;
        const sc=per/(1+d/30)+(typeof Statecraft!=='undefined'?Statecraft.rel(t,o)/40:0);if(sc>bs){bs=sc;host=o}}
      if(!host)continue;
      /* a family: a hungry adult, their partner and their children */
      const lead=ppl.filter(p=>p.age>=18&&p.age<55&&p.id!==t.chief&&p.hp>.4).sort((a,b)=>b.hunger-a.hunger)[0];if(!lead)continue;
      const fam=[lead];const pa=Folk.byId.get(lead.partner);if(pa&&!pa.dead&&pa.tribe===t.id&&pa.id!==t.chief)fam.push(pa);
      for(const p of ppl)if(!fam.includes(p)&&(p.mother===lead.id||p.mother===(pa&&pa.id)||p.father===lead.id)&&p.age<16)fam.push(p);
      const g=this.gid++;for(const p of fam.slice(0,7)){p.refuge={from:t.id,to:host.id,t0:W.time,g,lead:lead.id};p.hunger=Math.min(p.hunger,.4);   /* the last scraps, and what they find on the way */Folk.done(p);p.think=0}
      Folk.event(t,'Hunger drove '+lead.name+(fam.length>1?' and '+(fam.length-1)+' of '+(lead.sex==='F'?'her':'his')+' family':'')+' from '+t.camp.name+' to beg bread of the '+host.name+'.','life')}},
  /* a refugee's day (Folk.decide, beside the trader's): true when handled */
  decide(p,t,c){const R=p.refuge;if(!R)return false;if(p.role==='infant')return false;const o=Folk.tribes.get(R.to);
    if(!o||W.time-R.t0>DAY*8){p.refuge=null;return false}
    if(p.thirst>.7)return false;if(R.prov==null)R.prov=.9;if(p.hunger>.55&&R.prov>0){const k=Math.min(R.prov,p.hunger-.15);R.prov-=k;p.hunger-=k}   /* the last bread from home, then what the wayside bears */
    if(p.hunger>.72&&p.age>=5&&!c.night){if(p.state==='gather'&&p.desp&&p.stT<30)return true;if(Folk.forage(p,t))return true}if(c.night&&p.energy<.2){if(p.state!=='sleep')Folk.set(p,'sleep');return true}
    const d=Math.hypot(p.x-o.camp.x,p.y-o.camp.y);if(d<3.2){this.arrive(p,t,o);return true}
    if(p.state!=='roam'||Math.hypot(p.tx-o.camp.x,p.ty-o.camp.y)>3){const a=(p.id*1.3)%6.283;Folk.set(p,'roam',o.camp.x+Math.cos(a)*1.8,o.camp.y+Math.sin(a)*1.2)}p.commit=25;return true},
  arrive(p,t,o){const R=p.refuge,grp=Folk.list.filter(q=>!q.dead&&q.refuge&&q.refuge.g===R.g);
    if(R.back||o.id===R.from){for(const q of grp){q.refuge=null;Folk.done(q)}return}   /* home again, turned away */
    if(R.asked)return;for(const q of grp)q.refuge.asked=1;
    const L=o.laws||[],T=typeof Statecraft!=='undefined'?Statecraft.traits(o):[],per=Econ.days(o)*.67;
    let ch=.35+(L.includes('hospitality')?.3:0)+(L.includes('sanctuary')?.2:0)+(T.includes('generous')||T.includes('kind')||T.includes('just')?.2:0)-(T.includes('cruel')||T.includes('greedy')?.3:0)
      +(typeof Statecraft!=='undefined'?Statecraft.rel(o,t)/80:0)+(per>3?.15:0)-(o.members.size>60?.25:0)+(t.lang&&o.lang&&t.lang.name===o.lang.name?.15:0);
    const lead=Folk.byId.get(R.lead)||p,n=grp.length;
    if(Math.random()<ch){for(const q of grp){Folk.join(q,o);q.refuge=null;q.home=0;Folk.done(q);Folk.note(q,'Was taken in by the '+o.name)}
      const s='The '+o.name+' took in '+lead.name+(n>1?' and '+(n-1)+' more':'')+', who had fled the hunger at '+t.camp.name+'.';Folk.event2(o,t,s,'life');
      this.rel(t,o,8);if(typeof Statecraft!=='undefined')Statecraft.mem(o,'commons',-1)}
    else{for(const q of grp){q.refuge.to=q.refuge.from;q.refuge.back=1;q.refuge.t0=W.time;Folk.done(q)}
      const s='The '+o.name+' turned away '+lead.name+(n>1?' and '+(n-1)+' more':'')+', hungry from '+t.camp.name+'.';Folk.event2(o,t,s,'life');this.rel(t,o,-6)}},
  rel(t,o,v){const a=t.rel||(t.rel={});a[o.id]=Math.max(-100,Math.min(100,(a[o.id]||0)+v))},
};
/* laws that come with walls, plagues and roads */
Object.assign(POLITY_LAWS,{
  plague_law:{name:'Plague law',text:'In time of sickness the gates are shut and the sick kept apart from the well.',era:2,w:t=>t.plagueMem?1.3:0,mod:{content:-.005}},
  wall_watch:{name:'The wall watch',text:'Every household sends someone to stand watch on the wall by turns.',era:2,w:t=>t.fort&&t.fort.done?1.1:0,mod:{content:-.01}},
  road_toll:{name:'Road tolls',text:'Traders who come by the road pay a toll at the gate.',era:3,w:t=>Roads.of(t).some(r=>r.road)?1:0,mod:{trade:-.05}},
});
Object.assign(LAW_FAC,{plague_law:{elders:6,merchants:-8,priests:-2},wall_watch:{warriors:10,commons:-6},road_toll:{elders:6,merchants:-10,commons:2}});
for(const id of['plague_law','wall_watch','road_toll'])POLITY_LAWS[id].fac=LAW_FAC[id];
DV.on('worldBuilt',()=>{Roads.reset();Plague.reset();if(typeof War!=='undefined'){War.list=[];War.battles=[]}});
DV.on('simStep',sd=>{if(!W||!Folk.tribes)return;Migrate.acc=(Migrate.acc||0)+sd;if(Migrate.acc>=DAY){Migrate.acc=0;Migrate.daily()}});

;
