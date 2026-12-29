/* ---- src/sim/divine.js ---- */
'use strict';
/* ===== Phase 4.1: the Divine Power Framework =====
   One pipeline for every power the player can wield:
     1 select a power (Divine Powers tab)        2 pick a target or a place (the tool's click, with the brush as radius)
     3 validate (target, cooldown, energy, the power's own conditions)     4 execute: pay, start the record
     5 apply the effect in the simulation (an Effect: immediate, over a duration, delayed, or lasting)
     6 connected systems react (Divine.on listeners: witnesses, faith, chronicles; later phases add more)
     7 record the consequences (Divine.log: one record per intervention, with what happened and to whom)
     8 show it (each power draws its own effect where it acts, Divine.glow)
   Powers are data (DIVINE_POWERS, added with Divine.add, see src/content/divine_powers.js). An effect is plain data
   ({power, targets, start, end, ...}) driven by its power's tick() and end(), so it can be saved and resumed.
   Peoples never learn who acted: they see a light, a healing, a sign, and read it through their own faith (faith.js,
   the domain 'unseen' and the others). How each people interprets it in depth is Phase 4.4 and 4.6.
   Divine energy: the player's power is fed by worship. It refills each day by a little, more the more devout people
   live in the world (Faith: t.faith.dev x members). Every power costs energy; strong ones cost more.
   Save/load: the game has no world save yet (see docs/PHASE4_PLAN.md). Divine.save() / Divine.load() hold everything
   this module keeps, as plain JSON, ready for when a world save exists; load() fills in defaults for missing fields. */
const DIVINE_CATS=[
  {id:'life',name:'Life & Creation',icon:'leaf'},
  {id:'ruin',name:'Destruction',icon:'bolt'},
  {id:'miracle',name:'Miracles & Blessings',icon:'sun'},
  {id:'curse',name:'Curses',icon:'skull'},
  {id:'presence',name:'Divine Presence',icon:'eye'},
];
const DIVINE_POWERS={};
const Divine={
  VERSION:1,
  energy:60,max:100,log:[],active:[],cool:{},nid:1,eid:1,hooks:{},acc:0,
  reset(){this.energy=60;this.log=[];this.active=[];this.cool={};this.nid=1;this.eid=1;this.acc=0},
  /* ---------- the registry ---------- */
  add(d){if(!d.id||DIVINE_POWERS[d.id])throw new Error('Divine.add: missing or duplicate id '+d.id);if(!DIVINE_CATS.some(c=>c.id===d.cat))throw new Error('Divine.add: unknown category '+d.cat);
    if(!/^(person|animal|creature|point|area)$/.test(d.target))throw new Error('Divine.add: bad target '+d.target);if(typeof d.apply!=='function')throw new Error('Divine.add: '+d.id+' has no apply()');
    d.intensity=d.intensity||[1,1,1];d.cool=d.cool||0;DIVINE_POWERS[d.id]=d;return d},
  powers(cat){return Object.values(DIVINE_POWERS).filter(d=>!cat||d.cat===cat)},
  /* ---------- the consequence bus ---------- */
  on(ev,fn){(this.hooks[ev]||(this.hooks[ev]=[])).push(fn)},
  emit(ev,...a){for(const f of this.hooks[ev]||[])try{f(...a)}catch(e){console.error('Divine.'+ev,e)}},
  /* ---------- divine energy, fed by worship ---------- */
  worship(){let w=0;for(const t of Folk.tribes.values())w+=(t.faith?t.faith.dev||0:0)*t.members.size;return w},
  regen(){return 3+Math.min(12,this.worship()/6)},   /* energy a day */
  cost(d,o){return Math.round(typeof d.cost==='function'?d.cost(o):d.cost||0)},
  cooldown(id){return Math.max(0,(this.cool[id]||0)-W.time)},
  /* ---------- 2: what is under the hand ---------- */
  /* the one under the pointer (o.pick, from the sprite the player clicked on) wins; else the nearest under the brush */
  target(d,x,y,r,pk){const R=r+.5,okT=t=>d.target===t||d.target==='creature',asT=(e,t)=>t==='person'?{type:'person',id:e.id,name:e.name,x:e.x,y:e.y}:{type:'animal',id:e.id,name:(e.sp&&e.sp.name||e.spId),x:e.x,y:e.y};
    if(pk&&okT(pk.type)){const e=this.entity(pk);if(e&&(e.x-x)**2+(e.y-y)**2<(R+3)**2)return asT(e,pk.type)}
    if(d.target==='person'||d.target==='animal'||d.target==='creature'){let best=null,bt=null,bd=R*R;
      const scan=(L,t)=>{for(const e of L){if(e.dead)continue;const q=(e.x-x)**2+(e.y-y)**2;if(q<=bd){bd=q;best=e;bt=t}}};
      if(okT('person'))scan(this.peopleNear(x,y,R),'person');if(okT('animal'))scan(this.animalsNear(x,y,R),'animal');if(best)return asT(best,bt)}
    if(d.target==='point')return{type:'point',x,y};
    if(d.target==='area')return{type:'area',x,y,r};
    return null},
  peopleNear(x,y,r){const L=[];if(Folk.cells)Folk.near({x,y},r,p=>{if(!p.dead)L.push(p)});else for(const p of Folk.list)if(!p.dead&&(p.x-x)**2+(p.y-y)**2<=r*r)L.push(p);return L},
  animalsNear(x,y,r){const L=[];if(Eco.cells)Eco.near({x,y},r,a=>{if(!a.dead)L.push(a)});else for(const a of Eco.list)if(!a.dead&&(a.x-x)**2+(a.y-y)**2<=r*r)L.push(a);return L},
  entity(T){if(!T)return null;if(T.type==='person'){const p=Folk.byId.get(T.id);return p&&!p.dead?p:null}if(T.type==='animal'){const a=Eco.byId.get(T.id);return a&&!a.dead?a:null}return null},
  /* ---------- 3: may it be done? (null = yes, else the reason) ---------- */
  check(d,T,o){if(!d)return'No power chosen.';if(!W||!Folk.tribes)return'There is no world.';
    if(!T)return d.target==='person'?'No one is there.':d.target==='animal'?'No animal is there.':d.target==='creature'?'No living creature is there.':'Choose a place on the land.';
    if(T.x<0||T.y<0||T.x>=W.N||T.y>=W.N)return'That is beyond the world.';
    const cd=this.cooldown(d.id);if(cd>0)return d.name+' can be used again in '+Divine.span(cd)+'.';
    const c=this.cost(d,o);if(c>this.energy)return'Not enough divine energy ('+c+' needed, '+Math.floor(this.energy)+' held).';
    return d.validate?d.validate(T,o)||null:null},
  span(t){const d=t/DAY;return d>=1?(Math.round(d*10)/10)+' day'+(d>=1.05?'s':''):Math.max(1,Math.round(d*24))+' hour'+(Math.round(d*24)>1?'s':'')},
  /* ---------- 4-8: the cast ---------- */
  cast(id,x,y,opts){const d=DIVINE_POWERS[id],o=Object.assign({r:2,intensity:d?d.intensity[2]:1},opts||{});o.intensity=Math.max(d?d.intensity[0]:1,Math.min(d?d.intensity[1]:1,o.intensity));
    if(d&&d.area)o.r=d.area(o);   /* powers whose reach is wider than the brush */
    const T=d&&this.target(d,x,y,o.r,o.pick),why=this.check(d,T,o);if(why)return{ok:false,why};
    const cost=this.cost(d,o);this.energy-=cost;this.cool[d.id]=W.time+(typeof d.cool==='function'?d.cool(o):d.cool)*DAY;
    const R={id:this.nid++,power:d.id,cat:d.cat,name:d.name,target:T,x:T.x,y:T.y,r:d.target==='area'||d.target==='point'?o.r:0,intensity:o.intensity,cost,
      start:W.time,end:null,year:Folk.when?Folk.when():'',immediate:[],secondary:[],entities:[],civs:{},significance:0,done:0};
    this.log.push(R);if(this.log.length>400)this.log.splice(0,this.log.length-400);
    const E=d.apply(R,o,T);   /* 5: the power acts; it may return an effect that goes on over time */
    if(E){E.id=this.eid++;E.rid=R.id;E.power=d.id;E.start=W.time+(E.delay||0)*DAY;E.end=E.dur==null?null:E.start+E.dur*DAY;E.t=0;this.active.push(E);R.end=E.end}else{R.end=W.time;R.done=1}
    this.emit('cast',R,d,E);   /* 6: connected systems react */
    return{ok:true,rec:R}},
  /* a line of what happened, for the record (immediate: at the moment; secondary: what followed) */
  note(R,text,later){if(!R)return;(later?R.secondary:R.immediate).push({at:W.time,text});if(R.immediate.length+R.secondary.length>40)R.secondary.splice(0,1)},
  touched(R,e,kind){if(!R||!e)return;const k=(kind||(e.spId?'animal':'person'))+':'+e.id;if(!R.entities.includes(k))R.entities.push(k)},
  civ(R,t,k,n){if(!R||!t)return;const c=R.civs[t.id]||(R.civs[t.id]={id:t.id,name:t.name,witnesses:0,touched:0});c[k]=(c[k]||0)+(n==null?1:n)},
  rec(id){return this.log.find(r=>r.id===id)},
  /* ---------- the world's clock drives the effects ---------- */
  tick(sd){if(!W||!Folk.tribes)return;this.energy=Math.min(this.max,this.energy+this.regen()*sd/DAY);
    if(!this.active.length)return;const now=W.time;
    for(const E of this.active.slice()){const d=DIVINE_POWERS[E.power],R=this.rec(E.rid);if(!d){this.active.splice(this.active.indexOf(E),1);continue}
      if(now<E.start)continue;
      if(!E.begun){E.begun=1;if(d.begin)d.begin(E,R)}
      E.t+=sd;if(d.tick)d.tick(E,sd,R);
      if(E.stop||E.end!=null&&now>=E.end){this.active.splice(this.active.indexOf(E),1);if(d.end)d.end(E,R);if(R){R.done=1;R.end=now}this.emit('end',R,d,E)}}},
  effectsOf(rid){return this.active.filter(E=>E.rid===rid)},
  /* ---------- 8: what is seen ---------- */
  glow(pc){if(!this.active.length||typeof ctx==='undefined')return;for(const E of this.active){const d=DIVINE_POWERS[E.power];if(d&&d.draw&&W.time>=E.start)try{d.draw(E,pc)}catch(e){}}},
  /* the pointer's preview while a power is in hand: what it would take, and if it may (drawn in screen space) */
  preview(pc){if(typeof DivineUI==='undefined'||tool!==DivineUI.tool||!hov||!W)return;const d=DIVINE_POWERS[DivineUI.pow];if(!d)return;
    const x=hov[0]+.5,y=hov[1]+.5,o={r:brush,intensity:DivineUI.int[d.id]||d.intensity[2],pick:DivineUI.under(d)};if(d.area)o.r=d.area(o);const T=this.target(d,x,y,o.r,o.pick),why=this.check(d,T,o),col=why?'rgba(255,110,90,.95)':'rgba(255,230,150,.95)';
    ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.lineWidth=2*dpr;ctx.strokeStyle=col;ctx.fillStyle=col;ctx.font=(12*dpr)+'px Inter,system-ui,sans-serif';ctx.textAlign='center';
    let X,Y,lab;
    if(T&&(T.type==='person'||T.type==='animal')){const e=this.entity(T);if(e){X=Iso.sx(e.x,e.y);Y=Iso.sy(e.x,e.y);const rr=pc*.5;ctx.beginPath();ctx.ellipse(X,Y,rr,rr*.5,0,0,6.283);ctx.stroke();lab=why||e.name||T.name}}
    else if(T&&T.type==='area'){X=Iso.sx(x,y);Y=Iso.sy(x,y);const Rr=(o.r+.5)*Math.SQRT2*ISO_C*pc;ctx.setLineDash([6*dpr,5*dpr]);ctx.beginPath();ctx.ellipse(X,Y,Rr,Rr/2,0,0,6.283);ctx.stroke();ctx.setLineDash([]);const n=d.count?d.count(T,o):null;lab=why||(n!=null?n+' '+(d.countLabel||'reached'):'')}
    else if(T&&T.type==='point'){X=Iso.sx(x,y);Y=Iso.sy(x,y);ctx.beginPath();ctx.ellipse(X,Y,pc*.6,pc*.3,0,0,6.283);ctx.stroke();lab=why||''}
    else{X=Iso.sx(x,y);Y=Iso.sy(x,y);lab=why}
    if(lab&&X!=null){const w=ctx.measureText(lab).width+12*dpr;ctx.fillStyle='rgba(20,18,14,.8)';const ly=Y-Math.min(pc*1.1,60*dpr);ctx.fillRect(X-w/2,ly-14*dpr,w,18*dpr);ctx.fillStyle=col;ctx.fillText(lab,X,ly)}
    ctx.restore()},
  /* ---------- keeping (for a world save; see the header) ---------- */
  save(){return JSON.parse(JSON.stringify({v:this.VERSION,energy:this.energy,log:this.log,active:this.active,cool:this.cool,nid:this.nid,eid:this.eid,disaster:typeof Disaster!=='undefined'?Disaster.save():null}))},
  load(S){this.reset();if(!S||typeof S!=='object')return;const num=(v,d)=>typeof v==='number'&&isFinite(v)?v:d;
    this.energy=Math.max(0,Math.min(this.max,num(S.energy,60)));this.nid=num(S.nid,1);this.eid=num(S.eid,1);this.cool=S.cool&&typeof S.cool==='object'?Object.assign({},S.cool):{};
    this.log=(Array.isArray(S.log)?S.log:[]).filter(r=>r&&r.power).map(r=>Object.assign({immediate:[],secondary:[],entities:[],civs:{},significance:0,done:0,end:null},r));
    this.active=(Array.isArray(S.active)?S.active:[]).filter(E=>E&&DIVINE_POWERS[E.power]).map(E=>Object.assign({t:0,targets:[]},E));
    if(typeof Disaster!=='undefined')Disaster.load(S.disaster||null);
    for(const R of this.log){this.nid=Math.max(this.nid,R.id+1);if(!R.done&&!this.active.some(E=>E.rid===R.id)){R.done=1;if(R.end==null)R.end=R.start||0}}for(const E of this.active)this.eid=Math.max(this.eid,E.id+1)},
};
/* ===== 6: the reactions every power shares ===== */
/* who saw it: awake people within sight of the place (their tribes are the peoples touched by it) */
Divine.SIGHT=10;
Divine.witness=function(R,x,y,r,o){const seen=new Set(o&&o.seen||[]);let n=0;
  for(const p of this.peopleNear(x,y,(r||0)+this.SIGHT)){if(seen.has(p.id)||p.state==='sleep'&&!(o&&o.wake))continue;seen.add(p.id);n++;const t=Folk.tribes.get(p.tribe);if(t)this.civ(R,t,'witnesses')}
  return{n,seen:[...seen]}};
/* the tribes that saw it remember it: a hidden power (faith.js 'unseen') and the power's own domain; a line in their chronicle */
Divine.react=function(R,d,how){for(const k in R.civs){const c=R.civs[k],t=Folk.tribes.get(+k);if(!t||!c.witnesses&&!c.touched)continue;
    const w=Math.min(1,(c.witnesses+c.touched*2)/5),v=(d.awe||1)*R.intensity*w*.5;
    if(typeof Faith!=='undefined'&&v>0){Faith.feel(t,'unseen',v,how&&how.why?how.why(t,c):null);if(d.dom)Faith.feel(t,d.dom,v*.5);const F=Faith.of(t);F.dev=Math.min(1,(F.dev||0)+.02*v)}
    if(how&&how.text){const s=how.text(t,c);if(s){Folk.event(t,s,'faith');this.note(R,s,true)}}
    R.significance=Math.max(R.significance,Math.min(3,Math.floor(v*2)))}
  if(R.significance>=3&&typeof History!=='undefined'){const t=Folk.tribes.get(+Object.keys(R.civs)[0]);if(t)History.add(t,R.secondary.length?R.secondary[R.secondary.length-1].text:R.name,'faith')}};
DV.on('simStep',sd=>Divine.tick(sd));
DV.on('worldBuilt',()=>Divine.reset());

;
