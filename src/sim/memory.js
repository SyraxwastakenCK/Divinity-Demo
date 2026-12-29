/* ---- src/sim/memory.js ---- */
'use strict';
/* ===== Phase 4.7: World Memory & Divine History =====
   The lasting record of what happened in the world, and what it left behind.
   Where the records come from (nothing is written that did not happen in the simulation):
     - the world's events (events.js) when they end, if they mattered (importance 2 and up): disasters, climate,
       sickness, wars, risings, migrations, discoveries, faiths... (WorldEvents keeps at most 600; the memory keeps the
       important ones for good)
     - the god's interventions (divine.js) when their effect is over, if they did anything: what was destroyed, who
       died, who was healed, who saw it
   Each record: name, type, year, place (and where it was), the peoples it touched, its cause, what it did at once,
   what came of it later (long-term consequences, added as they happen), the intervention it came from, how each
   people read it, and how much it mattered (importance 1..5: minor, notable, important, great, legendary).
   What memory changes in the world (WorldMemory.* below):
     - ruins: a settlement wrecked by a disaster or a divine blow is remembered by its survivors and their
       descendants. If they read it as a curse, an enemy's work or an angry god, it is forbidden ground: they will not
       settle near it. If they took it as the god's own will (a trial, a devout people's god), it is sacred ground:
       a holy place they make pilgrimages to (creed.js).
     - feared lands: a people remembers the regions where calamities struck it (drought, flood, fire, quake,
       sickness, famine...). Each memory fades (half of it in about six years). It weighs against settling there
       (Folk.siteScore), and a people living in a land of repeated calamity leaves it for a better one.
     - the god remembered: a people that has seen a power of the god before and knew whose hand it was knows it
       again (Influence.read), and says so.
     - lineage: a people that splits off keeps the memory of the people it came from.
     - links: what an event led to is written on it: a holy day kept for a gift, a tradition begun, a cursed or holy
       place, a reformation after a crisis, a migration, the events it set off.
   Kept in the Phase 4 save (Divine.save). A save without memory rebuilds it from its world events and its divine
   record. */
const MEM_IMP=['','minor','notable','important','great','legendary'];
const MEM_CALAMITY={drought:1,flood:1,fire:1,quake:1,eruption:1,impact:1,famine:1,epidemic:1,locusts:1,winter:1,heatwave:1,storm:1,epizootic:.5,collapse_eco:.5,war:.5};
const WorldMemory={
  VERSION:1,list:[],nid:1,places:[],queue:[],pend:{},acc:0,
  reset(){this.list=[];this.nid=1;this.places=[];this.queue=[];this.pend={};this.acc=0},
  impName(i){return MEM_IMP[Math.max(1,Math.min(5,i|0))]},
  byRef(src,ref){for(let k=this.list.length-1;k>=0;k--){const m=this.list[k];if(m.src===src&&m.ref===ref)return m}return null},
  /* the peoples a people comes from (a split keeps the memory of its parent) */
  lineage(t){if(t._lin&&t._linT===W.time&&t._linP===t.parent)return t._lin;const L=[t.id];let p=t.parent,k=0;while(p&&k++<8){L.push(p);const q=Folk.tribes.get(p)||(Folk.graveyard||[]).find(o=>o.id===p);p=q&&q.parent}t._lin=L;t._linT=W.time;t._linP=t.parent;return L},   /* asked many times in one step (siteScore): kept for the step */
  of(t){const L=this.lineage(t);return this.list.filter(m=>m.peoples.some(id=>L.includes(id)))},
  names(ids){return ids.map(id=>{const t=Folk.tribes.get(id)||(Folk.graveyard||[]).find(o=>o.id===id);return t?t.name:''}).filter(Boolean)},
  where(x,y){return x==null?'':typeof WorldEvents!=='undefined'?WorldEvents.place(x,y):''},

  /* ---------- writing a record ---------- */
  add(m){m.id=this.nid++;m.long=m.long||[];m.year=Folk.year(m.at);this.list.push(m);
    const P=this.pend[m.src+':'+m.ref];if(P){for(const x of P)m.long.push(x);delete this.pend[m.src+':'+m.ref]}
    this.prune();DV.emit('memory',m);return m},
  prune(){if(this.list.length<=900)return;const L=this.list.slice().sort((a,b)=>a.importance-b.importance||a.at-b.at);for(const m of L.slice(0,this.list.length-900))this.list.splice(this.list.indexOf(m),1)},
  fromEvent(E){if(!E||E.mem||!E.done)return null;const K=WORLD_EVENTS[E.type]||{};if(K.trivial&&K.trivial(E))return null;const imp=E.importance||WorldEvents.weigh(E);
    if(imp<2&&!(K.obs&&E.sev>=2))return null;E.mem=1;
    const im=[];if(E.summary&&E.summary!=='No harm was done.')im.push(E.summary);for(const n of(E.secondary||[]).slice(0,4))if(n.text&&!im.includes(n.text))im.push(n.text);
    const reads={};for(const id in(E.interp||{}))reads[id]=E.interp[id].how;
    const m=this.add({src:'event',ref:E.id,name:E.name,type:E.type,cat:E.cat||K.cat||'natural',at:E.start!=null?E.start:E.at!=null?E.at:W.time,end:E.end||W.time,when:E.startYear||E.endYear||Folk.when(),
      x:E.x,y:E.y,r:E.r||0,where:this.where(E.x,E.y),peoples:E.peoples.slice(),names:this.names(E.peoples),cause:E.cause||'',immediate:im,
      divine:E.rid?{rid:E.rid,name:(Divine.log.find(R=>R.id===E.rid)||{}).name||''}:null,importance:Math.max(1,Math.min(5,imp-1)),sev:E.sev||1,reads,dmg:Object.assign({},E.dmg||{})});
    if(E.parent)this.linkRef('event',E.parent,'It led to '+E.name.charAt(0).toLowerCase()+E.name.slice(1)+' ('+(E.endYear||Folk.when())+').');   /* kept until the parent is written, if it is not yet */
    this.after(m,E.tribes||{},E.interp?id=>E.interp[id]&&E.interp[id].how:()=>'');return m},
  /* how much an intervention mattered: what it did, and to how many peoples */
  weighDivine(R){const D=R.dmg||{},k=(D.killed||0)+(D.starved||0),ru=(D.ruined||0)+(D.buildings||0)*.5,g=(D.healed||0)+(D.cured||0)+(D.spared||0)*3+(D.born||0)+(D.conceived||0),
      tp=Object.keys(R.civs||{}).filter(id=>R.civs[id].touched).length,seen=Object.keys(R.civs||{}).length;
    let i=1+Math.min(2,(k+ru*1.5)/6)+Math.min(1.5,g/8)+Math.min(1,tp/2)+(R.power==='meteor'||R.power==='volcano'?1:0)+(R.intensity>=3?.5:0);
    if(!k&&!ru&&!g&&!tp&&!seen&&!(D.burned||D.animals||D.trees||D.fields))return 0;return Math.max(1,Math.min(5,Math.round(i)))},
  fromDivine(R){if(!R||R.mem)return null;const imp=this.weighDivine(R);if(!imp)return null;R.mem=1;const d=DIVINE_POWERS[R.power]||{};
    const peoples=[...new Set(Object.keys(R.civs||{}).map(Number).concat(Object.keys(R.tribes||{}).map(Number)))].filter(id=>id>0);
    const reads={};for(const id in(R.civs||{}))if(R.civs[id].reading)reads[id]=R.civs[id].reading.to;
    const im=[];const sum=typeof DD!=='undefined'?(typeof Miracles!=='undefined'&&(d.cat==='life'||d.cat==='miracle')?Miracles.sum(R):DD.sum(R)):'';if(sum&&sum!=='No harm was done.')im.push(sum);
    for(const n of(R.immediate||[]).slice(0,3))if(n.text)im.push(n.text);
    const harm=d.cat==='ruin'||d.cat==='curse';
    const m=this.add({src:'divine',ref:R.id,name:R.name+' '+this.where(R.x,R.y),type:R.power,cat:'divine',at:R.start,end:R.end||W.time,when:R.year||Folk.when(R.start),x:R.x,y:R.y,r:R.r||0,where:this.where(R.x,R.y),
      peoples,names:this.names(peoples),cause:'An intervention of the god: '+(d.name||R.power).toLowerCase()+(R.intensity>1?' (intensity '+R.intensity+')':'')+'.',immediate:im,
      divine:{rid:R.id,name:R.name,power:R.power,harm},importance:imp,reads,dmg:Object.assign({},R.dmg||{})});
    this.after(m,R.tribes||{},id=>R.civs&&R.civs[id]&&R.civs[id].reading&&R.civs[id].reading.to);return m},
  /* a consequence that came later, written on the record (or kept until the record is written) */
  link(m,text,quiet){if(!m||!text)return;if(m.long.some(x=>x.text===text))return;m.long.push({at:W.time,when:Folk.when(),text});if(m.long.length>12)m.long.shift()},
  linkRef(src,ref,text){const m=this.byRef(src,ref);if(m)return this.link(m,text);const k=src+':'+ref,P=this.pend[k]||(this.pend[k]=[]);if(!P.some(x=>x.text===text))P.push({at:W.time,when:Folk.when(),text})},
  /* the latest record of some kinds that touched a people */
  lastOf(t,f,span){const L=this.lineage(t);for(let k=this.list.length-1;k>=0;k--){const m=this.list[k];if(span&&W.time-m.at>span)break;if(m.peoples.some(id=>L.includes(id))&&f(m))return m}return null},

  /* ---------- what a record leaves in the world ---------- */
  after(m,losses,readOf){
    /* feared lands: the calamity is remembered where it struck */
    const cal=m.cat==='divine'?(m.divine&&m.divine.harm?1:0):(MEM_CALAMITY[m.type]||0);
    if(cal&&m.x!=null&&typeof WorldEvents!=='undefined'&&WorldEvents.clim){const regs=new Set();const add=(x,y)=>{const g=WorldEvents.regionAt(x,y);if(g&&g.land>.2)regs.add(g.i)};add(m.x,m.y);
      if(m.r>12)for(let a=0;a<6.28;a+=1.05)add(m.x+Math.cos(a)*m.r*.6,m.y+Math.sin(a)*m.r*.6);
      for(const id of m.peoples){const t=Folk.tribes.get(id);if(!t)continue;const hit=losses[id]||(m.reads[id]!=null);if(!hit&&!(Math.hypot(t.camp.x-m.x,t.camp.y-m.y)<=m.r+6))continue;
        const L=t.landMem||(t.landMem={});for(const i of regs){const o=L[i]||(L[i]={v:0,n:0,kinds:{},last:0});o.v=this.fade(o)+cal*m.importance;o.n++;o.kinds[m.type]=(o.kinds[m.type]||0)+1;o.last=W.time;o.ids=(o.ids||[]).concat(m.id).slice(-6)}}}
    /* ruins: a settlement wrecked */
    for(const id in losses){const t=Folk.tribes.get(+id),D=losses[id];const gone=!t&&(Folk.graveyard||[]).some(o=>o.id===+id);const T=t||(Folk.graveyard||[]).find(o=>o.id===+id);if(!T||!T.camp)continue;
      const ru=(D.ruined||0)+(D.buildings||0),had=t?Settle.of(t).filter(b=>b.kind!=='field').length+ru:ru;
      if(!(gone&&(D.killed||0)>=3||ru>=3&&ru>=had*.5))continue;
      const how=readOf(+id)||'',anger=/blame|unseen|enemy|doom|ruler|god/.test(how),devout=t&&t.faith&&t.faith.dev>=.6;
      const kind=how==='trial'||how==='test'||how==='god'&&devout?'sacred':anger||gone||!how?'forbidden':'forbidden';
      this.ruin(T,kind,m,gone)}},
  fade(o){if(!o)return 0;const age=(W.time-(o.last||0))/YEAR;return o.v*Math.pow(.5,age/6)},
  ruin(t,kind,m,gone){const x=t.camp.x,y=t.camp.y;if(this.places.some(p=>Math.hypot(p.x-x,p.y-y)<5))return null;
    const P={id:this.places.length+1,kind,x,y,r:6,name:t.camp.name,tribe:t.id,tname:t.name,mid:m.id,at:W.time,when:Folk.when(),what:m.name};this.places.push(P);
    const s=kind==='forbidden'?'The ruins of '+t.camp.name+' became forbidden ground: the '+t.name+(gone?'\'s kin':'')+' will not settle there again.':'The ruins of '+t.camp.name+' became sacred ground to the '+t.name+', who make pilgrimages there.';
    this.link(m,s);if(!gone){Folk.event(t,s,'faith');if(t.percept&&kind==='sacred')t.percept.places.push({kind:'holy',x,y,at:W.time,when:Folk.when(),what:'the ruins of '+t.camp.name})}
    if(typeof History!=='undefined')History.add(gone?null:t,s,'event');return P},
  /* who knows a place: the people that lived there and its descendants */
  feared(t,x,y){if(!t||!t.landMem||typeof WorldEvents==='undefined'||!WorldEvents.clim)return 0;const g=WorldEvents.regionAt(x,y);if(!g)return 0;let v=0;for(const id of this.lineage(t)){const q=id===t.id?t:Folk.tribes.get(id)||(Folk.graveyard||[]).find(o=>o.id===id);const o=q&&q.landMem&&q.landMem[g.i];if(o)v+=this.fade(o)*(id===t.id?1:.6)}return v},
  fearText(t,x,y){const g=WorldEvents.regionAt(x,y),o=g&&t.landMem&&t.landMem[g.i];if(!o)return'';const k=Object.entries(o.kinds).sort((a,b)=>b[1]-a[1]).map(([k,n])=>(WORLD_EVENTS[k]?WORLD_EVENTS[k].name.toLowerCase():DIVINE_POWERS[k]?DIVINE_POWERS[k].name.toLowerCase():k)+(n>1?' ×'+n:''));return k.join(', ')},
  /* a people living in a land of repeated calamity leaves it */
  leave(t){if(typeof Siege!=='undefined'&&Siege.shut(t))return null;if(t.moving||W.time-(t.lastMove||0)<YEAR*.5||W.time-(t.memLeaveT||-1e9)<YEAR)return null;const f=this.feared(t,t.camp.x,t.camp.y);
    const farms=Settle.of(t).some(b=>b.kind==='field'&&b.done),perm=t.camp.kind==='permanent'||t.camp.kind==='village';const built=perm?Settle.of(t).filter(b=>b.done&&!b.natural&&b.kind!=='field'&&(b.dmg||0)<.6).length:0;if(f<(farms||perm?8+built*1.3+((t.era||1)>=4?6:0):4))return null;   /* what stands holds people: a town is not left like a camp, unless little of it is left standing */   /* a band leaves after two great calamities it remembers there, a village with fields only after more */
    const g=WorldEvents.regionAt(t.camp.x,t.camp.y),o=g&&t.landMem[g.i];if(!o||o.n<2)return null;t.memLeaveT=W.time;
    const site=Folk.bestSite(t.camp.x,t.camp.y,14,45,t),cur=Folk.siteScore(t.camp.x,t.camp.y,t);if(!site||site.s<cur+.5)return null;   /* only for a clearly better land */const g2=WorldEvents.regionAt(site.x,site.y);if(g2&&g&&g2.i===g.i)return null;
    const ppl=Folk.member(t,p=>!p.dead),feat=Folk.feature(site.x,site.y),nm=Folk.placeName(t,feat==='hill'?'camp':feat),old=t.camp.name;const pk=Settle.leave(t);
    const recs=(o.ids||[]).map(id=>this.list.find(m=>m.id===id)).filter(Boolean),why='they remembered '+this.fearText(t,t.camp.x,t.camp.y)+' there'+(recs.length?' ('+[...new Set(recs.map(m=>'Year '+m.year))].join(', ')+')':'');
    Folk.event(t,'The '+t.name+' moved to '+nm+', because '+why+'.'+pk,'migration');
    t.camp={x:site.x,y:site.y,since:W.time,name:nm,feature:feat,kind:'camp'};t.areas={};Settle.claim(t);Folk.clearCamp(t.camp);t.lastMove=W.time;t.moving=1;t.store*=.8;t.carcass=0;t.hunt=null;for(const p of ppl)Folk.done(p);
    for(const m of recs)this.link(m,'Remembering it, the '+t.name+' left '+old+' for '+nm+'.');return{from:old,to:nm,why}},
  /* the god's deed recognised from memory */
  recall(t,d){const L=this.lineage(t);for(let k=this.list.length-1;k>=0;k--){const m=this.list[k];if(m.src!=='divine'||!m.divine||m.divine.power!==d.id)continue;
      for(const id of L)if(m.reads[id]==='unseen'||m.reads[id]==='trial'&&m.divine)return m}return null},

  /* ---------- the day ---------- */
  step(sd){this.acc+=sd;if(this.acc<1)return;this.acc=0;const now=W.time;
    for(let k=0;k<this.queue.length;k++){const q=this.queue[k];if(now<q.due)continue;this.queue.splice(k--,1);   /* in the order they ended */
      if(q.src==='divine'){const R=Divine.log.find(R=>R.id===q.ref);if(R&&R.done)this.fromDivine(R)}else{const E=WorldEvents.rec(q.ref);if(E)this.fromEvent(E)}}
    this.dayAcc=(this.dayAcc||0)+1;if(this.dayAcc*1>=DAY*.5){this.dayAcc=0;for(const t of Folk.tribes.values())this.leave(t)}},
  /* ---------- the tribe panel: what this people remembers ---------- */
  panel(t){const M=this.of(t);let h='';if(M.length){const top=M.slice().sort((a,b)=>b.importance-a.importance||b.at-a.at).slice(0,6).sort((a,b)=>a.at-b.at);
      h+='<span>What they remember</span><b class="gods">'+top.map(m=>'<div><b>Year '+m.year+': '+m.name+'</b><span> &middot; '+this.impName(m.importance)+(m.long.length?'; '+m.long[m.long.length-1].text:'')+'</span></div>').join('')+(M.length>6?'<div><span>and '+(M.length-6)+' more in the world memory</span></div>':'')+'</b>'}
    const L=this.lineage(t),P=this.places.filter(p=>L.includes(p.tribe));if(P.length)h+='<span>Ground they remember</span><b>'+P.map(p=>(p.kind==='forbidden'?'forbidden: ':'sacred: ')+'the ruins of '+p.name+' ('+p.when+')').join('; ')+'</b>';
    if(t.landMem&&typeof WorldEvents!=='undefined'&&WorldEvents.clim){const R=Object.entries(t.landMem).map(([i,o])=>[+i,this.fade(o),o]).filter(x=>x[1]>=2).sort((a,b)=>b[1]-a[1]).slice(0,3);
      if(R.length)h+='<span>Lands they fear</span><b>'+R.map(([i,v,o])=>{const g=WorldEvents.clim.R[i];const here=WorldEvents.regionAt(t.camp.x,t.camp.y)===g;return(here?'their own land':'the land '+WorldEvents.place(g.cx,g.cy))+' ('+Object.entries(o.kinds).map(([k,n])=>((WORLD_EVENTS[k]||DIVINE_POWERS[k]||{}).name||k).toLowerCase()+(n>1?' ×'+n:'')).join(', ')+')'}).join('; ')+'</b>'}
    return h},
  /* ---------- keeping ---------- */
  save(){const lore={};for(const t of Folk.tribes.values())if(t.landMem)lore[t.id]=t.landMem;
    return JSON.parse(JSON.stringify({v:this.VERSION,list:this.list,nid:this.nid,places:this.places,queue:this.queue,pend:this.pend,lore}))},
  load(S){this.reset();if(!S||typeof S!=='object'||!Array.isArray(S.list)){this.rebuild();return}
    const D={long:[],peoples:[],names:[],immediate:[],reads:{},importance:1,cause:'',where:''};this.list=S.list.filter(m=>m&&typeof m==='object');for(const m of this.list)for(const k in D)if(m[k]==null)m[k]=JSON.parse(JSON.stringify(D[k]));   /* missing fields: safe defaults */this.nid=Math.max(S.nid|0,1,...this.list.map(m=>m.id+1));
    this.places=Array.isArray(S.places)?S.places:[];this.queue=Array.isArray(S.queue)?S.queue:[];this.pend=S.pend&&typeof S.pend==='object'?S.pend:{};
    for(const id in(S.lore||{})){const t=Folk.tribes.get(+id);if(t)t.landMem=S.lore[id]}},
  /* a save from before 4.7: the memory is written again from the events and interventions it holds */
  rebuild(){if(typeof WorldEvents!=='undefined')for(const E of WorldEvents.list.slice().sort((a,b)=>(a.end||0)-(b.end||0)))if(E.done){E.mem=0;this.fromEvent(E)}
    for(const R of Divine.log)if(R.done){R.mem=0;this.fromDivine(R)}this.list.sort((a,b)=>a.at-b.at)},
};
/* ---------------- hooks ---------------- */
DV.on('worldBuilt',()=>WorldMemory.reset());
DV.on('worldEvent',(E,what)=>{if(what==='end')WorldMemory.queue.push({src:'event',ref:E.id,due:W.time+DAY*.02})});
Divine.on('end',R=>{if(R)WorldMemory.queue.push({src:'divine',ref:R.id,due:W.time+DAY*.05})});
Divine.on('cast',(R,d,E)=>{if(R&&!E)WorldMemory.queue.push({src:'divine',ref:R.id,due:W.time+DAY*.05})});   /* an instant power: it is over when cast (its reactions come within the hour) */
DV.on('simStep',sd=>WorldMemory.step(sd));
/* a people that splits off carries the memory of its people: their feared lands, as their own */
DV.on('tribeFounded',t=>{const P=t.parent&&Folk.tribes.get(t.parent);if(P&&P.landMem){t.landMem={};for(const i in P.landMem){const o=P.landMem[i];t.landMem[i]={v:WorldMemory.fade(o)*.7,n:o.n,kinds:Object.assign({},o.kinds),last:W.time,ids:(o.ids||[]).slice()}}}});
/* settling: forbidden ground is shunned by those who remember it, sacred ground drawn to; feared lands weigh against */
{const S0=Folk.siteScore;Folk.siteScore=function(x,y,self){let v=S0.apply(this,arguments);if(!self||!self.id)return v;
  if(WorldMemory.places.length){const L=WorldMemory.lineage(self);for(const P of WorldMemory.places){if(!L.includes(P.tribe))continue;const d=Math.hypot(P.x-x,P.y-y);if(d>=P.r+2)continue;if(P.kind==='forbidden')v-=10*(1-d/(P.r+2));else if(d>2.5)v+=.8*(1-d/(P.r+2))}}
  if(self.landMem){const f=WorldMemory.feared(self,x,y);if(f>0)v-=Math.min(6,f*.5)}return v}}
/* the god's deed recognised: they have seen this before */
{const R0=Influence.read;Influence.read=function(R,d,t,c){const rd=R0.apply(this,arguments);if(rd.to==='unseen'||rd.to==='trial')return rd;const m=WorldMemory.recall(t,d);
  if(m&&Math.random()<.65){c.recall=m;return{to:'unseen',p:Math.max(rd.p||0,.7),recall:m.id}}return rd}}
{const A0=Influence.after;Influence.after=function(R,d,t,c,rd){const r=A0.apply(this,arguments);if(rd&&rd.recall){const m=WorldMemory.list.find(x=>x.id===rd.recall);if(m){const s='The '+t.name+' knew it at once: the hidden power had done it before ('+m.name+', Year '+m.year+').';Divine.note(R,s,true);Folk.event(t,s,'faith')}}return r}}
/* sacred ruins are holy places to walk to */
if(typeof Creed!=='undefined'){const H0=Creed.holyPlaces;Creed.holyPlaces=function(t){const L=H0.apply(this,arguments);const lin=WorldMemory.lineage(t);
  for(const P of WorldMemory.places)if(P.kind==='sacred'&&lin.includes(P.tribe)&&!L.some(q=>Math.hypot(q.x-P.x,q.y-P.y)<4)){const d=Math.hypot(P.x-t.camp.x,P.y-t.camp.y);if(d>4&&d<55&&this.reach(t.camp.x,t.camp.y,P.x,P.y))L.push({x:P.x,y:P.y,what:'the ruins of '+P.name,owner:t.id,ruin:P.id})}return L}}
/* links: later consequences written on the record they came from */
if(typeof Creed!=='undefined'){
  {const C0=Creed.commemorate;Creed.commemorate=function(t,e,R){const f=C0.apply(this,arguments);if(f&&(e.rid||R))WorldMemory.linkRef('divine',e.rid||R.id,'The '+t.name+' made it a holy day: '+f.name+', kept every '+SEASON_NAMES[f.season].toLowerCase()+'.');return f}}
  {const T0=Creed.tradition;Creed.tradition=function(t,id,why){const ok=T0.apply(this,arguments);if(ok){const tx='A tradition began among the '+t.name+': '+CREED_TRAD[id].name.toLowerCase()+'.';
      if(id==='anointed'&&Creed.lastSaved)WorldMemory.linkRef('divine',Creed.lastSaved,tx);   /* written when the protection's record is */
      else{const m=WorldMemory.lastOf(t,m=>m.type==='epidemic',YEAR*2);if(m)WorldMemory.link(m,tx)}}return ok}}
  {const S0=Creed.rulerSaved;Creed.rulerSaved=function(p,t,R){if(R)Creed.lastSaved=R.id;return S0.apply(this,arguments)}}
  {const F0=Creed.reform;Creed.reform=function(t,force){const R=F0.apply(this,arguments);if(R){const m=WorldMemory.lastOf(t,m=>m.importance>=2&&(m.cat!=='divine'||m.divine&&m.divine.harm)&&m.type!=='reformation',YEAR*3);
      if(m)WorldMemory.link(m,'In its wake the faith of the '+t.name+' was reformed ('+R.name+').')}return R}}}
/* holy and cursed places made by a people's reading (influence.js) */
{const X0=Influence.experience;Influence.experience=function(t,e,R){const P=Influence.of(t),n0=P.places.length;const r=X0.apply(this,arguments);if(P.places.length>n0&&e.rid){const q=P.places[P.places.length-1];
  WorldMemory.linkRef('divine',e.rid,'The '+t.name+' made the place '+(q.kind==='holy'?'holy':'cursed')+'.')}return r}}
/* in the save */
{const S0=Divine.save,L0=Divine.load;Divine.save=function(){const o=S0.apply(this,arguments);o.memory=WorldMemory.save();return o};Divine.load=function(S){const r=L0.apply(this,arguments);WorldMemory.load(S&&S.memory);return r}}
/* the marks of memory on the land: forbidden ground (dark stones) and sacred ground (a ring of standing stones) */
const MemFX={draw(pc){if(!WorldMemory.places.length)return;for(const P of WorldMemory.places){if(!Iso.on(P.x,P.y,pc*4))continue;const x=Iso.sx(P.x,P.y),y=Iso.sy(P.x,P.y),r=pc*.55;ctx.setTransform(1,0,0,1,0,0);
  const sac=P.kind==='sacred';for(let k=0;k<7;k++){const a=k/7*6.283+.3,sx=x+Math.cos(a)*r*1.6,sy=y+Math.sin(a)*r*.8,h=r*(sac?.75:.45)*(1+((k*37)%5)/10);
    ctx.fillStyle=sac?'#cfc6b2':'#3c3833';ctx.fillRect(sx-r*.12,sy-h,r*.24,h);ctx.fillStyle=sac?'#efe8d6':'#59524a';ctx.fillRect(sx-r*.12,sy-h,r*.24,r*.06)}
  if(sac){ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.25+.1*Math.sin(vt*1.5+P.x);ctx.drawImage(Light.glowSprite('#ffe9b0'),x-r*1.8,y-r*1.4,r*3.6,r*2);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over'}
  else{ctx.strokeStyle='rgba(30,26,22,.55)';ctx.lineWidth=Math.max(1,r*.08);ctx.beginPath();ctx.ellipse(x,y,r*2,r,0,0,6.283);ctx.stroke()}}}};

;
