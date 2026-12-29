/* ---- src/sim/plague.js ---- */
'use strict';
/* ===== Plagues (Phase 3.9) =====
   Now and then a sickness breaks out in a crowded or hungry village: a cough, a flux, a pox, a sweating sickness, in
   the medieval towns a great pestilence. It passes from person to person by closeness (round the fire, in the house,
   at the market), so it travels with traders, raiders and refugees to the neighbours and burns through a village until
   those left have had it and cannot catch it again. The very young, the old and the hungry die of it most; a healer
   saves many. A ruler may shut the village to strangers (no trade goes in or out until it passes); the people pray,
   blame the gods or the strangers. Each outbreak is named and remembered in the chronicle.
   The sicknesses are data (PLAGUE_KINDS) and can be added to. */
const PLAGUE_KINDS={
  cough:{name:'grey cough',spread:1,lethal:1.4,dur:1,era:1,w:3,young:1.3,old:1.8,
    first:'A hard grey cough went round the fire at {camp}.'},
  flux:{name:'bloody flux',spread:.8,lethal:1.9,dur:.9,era:1,w:2,hungry:1.8,young:1.7,old:1.4,
    first:'A flux of the bowels broke out at {camp}: the water was blamed.'},
  pox:{name:'spotted pox',spread:1.25,lethal:2.1,dur:1.1,era:2,w:1.5,young:1.6,old:1.3,
    first:'Red spots and fever appeared at {camp}: the pox had come.'},
  sweat:{name:'sweating sickness',spread:1.1,lethal:1.7,dur:.6,era:2,w:1.2,young:.8,old:1.2,
    first:'People at {camp} fell down sweating and shaking, healthy one morning and dying by night.'},
  pest:{name:'great pestilence',spread:1.35,lethal:3,dur:1,era:3,w:.5,town:1,young:1.4,old:1.8,
    first:'Black swellings and fever: a great pestilence broke out in {camp}.'},
};
const Plague={
  list:[],nid:1,acc:0,dayAcc:0,
  reset(){this.list=[];this.nid=1;this.acc=0;this.dayAcc=0},
  get(id){return this.list.find(o=>o.id===id)},
  active(){return this.list.filter(o=>!o.over)},
  in(t){return this.active().find(o=>o.cases[t.id]>0&&o.now[t.id]>0)},
  /* a person falls ill */
  infect(p,O,from){if(p.dead||p.plague||(p.imm&&p.imm[O.kind]))return false;const K=PLAGUE_KINDS[O.kind];
    p.plague=O.id;p.sick=Math.max(p.sick||0,.55+Math.random()*.35)*K.dur;O.total++;
    const t=Folk.tribes.get(p.tribe);if(t){O.cases[t.id]=(O.cases[t.id]||0)+1;O.now[t.id]=(O.now[t.id]||0)+1;
      if(!O.tribes.includes(t.id)){O.tribes.push(t.id);if(O.tribes.length>1){const src=from&&Folk.tribes.get(from.tribe);
        Folk.event(t,O.name.charAt(0).toUpperCase()+O.name.slice(1)+' reached '+t.camp.name+(src&&src!==t?', brought by '+(from.trade?'a trader':from.war?'a warrior':'a stranger')+' of the '+src.name:'')+'.','epidemic');this.react(t,O)}}}
    Folk.note(p,'Fell ill with the '+K.name);return true},
  /* the outbreak starts */
  start(t,kind){const K=PLAGUE_KINDS[kind];const ppl=Folk.member(t,p=>!p.dead&&!(p.imm&&p.imm[kind]));if(!ppl.length)return null;
    const O={id:this.nid++,kind,name:'the '+K.name+' of '+t.camp.name,origin:t.id,since:W.time,tribes:[],cases:{},now:{},dead:{},total:0,deaths:0,over:0};this.list.push(O);
    const p0=ppl[Math.floor(Math.random()*ppl.length)];
    Folk.event(t,K.first.replace('{camp}',t.camp.name),'epidemic');if(typeof History!=='undefined'&&(K.lethal>2.5||!this.firstDone)){this.firstDone=1;History.add(t,'The '+K.name+' broke out at '+t.camp.name+'.','epidemic')}
    this.infect(p0,O,null);O.tribes.length||O.tribes.push(t.id);this.react(t,O);return O},
  /* how a village meets it: prayer, a closed gate, blame */
  react(t,O){if(typeof Faith!=='undefined'&&t.faith){Faith.feel(t,'death',2,'the sickness');t.faith.dev=Math.min(1,(t.faith.dev||0)+.08)}
    if(typeof Statecraft!=='undefined')Statecraft.mem(t,'commons',-4);
    const T=typeof Statecraft!=='undefined'?Statecraft.traits(t):[];const r=Folk.byId.get(t.chief);
    if(r&&!r.dead&&(t.era||1)>=2&&(T.includes('wise')||T.includes('cautious')||Math.random()<.55)){t.quar=W.time+DAY*8;
      Folk.event(t,r.name+' closed '+t.camp.name+' to strangers while the '+PLAGUE_KINDS[O.kind].name+' lasts: no trader may come or go.','politics')}},
  closed(t){return!!(t&&t.quar>W.time)},
  /* a death from it (people.js health) */
  cause(p){const O=this.get(p.plague);return O?'the '+PLAGUE_KINDS[O.kind].name:'fever'},
  harm(p){const O=this.get(p.plague);if(!O)return 1;const K=PLAGUE_KINDS[O.kind];
    return Math.min(3.4,K.lethal*(p.age<5?K.young||1:p.age>55?K.old||1:1)*(p.hunger>.6?K.hungry||1.15:1))},
  recover(p){const O=this.get(p.plague);if(O){(p.imm||(p.imm={}))[O.kind]=1;const t=Folk.tribes.get(p.tribe);if(t&&O.now[t.id]>0)O.now[t.id]--}p.plague=0},
  died(p,t){const O=this.get(p.plague);if(!O||p.plCounted)return;p.plCounted=1;O.deaths++;if(t){O.dead[t.id]=(O.dead[t.id]||0)+1;if(O.now[t.id]>0)O.now[t.id]--}},
  /* every second of the world: the sickness passes between people close together */
  step(dt){const A=this.active();if(!A.length)return;
    const sick=[];for(const p of Folk.list)if(p.plague&&!p.dead)sick.push(p);
    for(const p of sick){const O=this.get(p.plague);if(!O||O.over){p.plague=0;continue}const K=PLAGUE_KINDS[O.kind],t=Folk.tribes.get(p.tribe);
      if(p.sick<=0){this.recover(p);continue}
      const r=p.state==='sleep'?1.2:1.6,c=.022*K.spread*dt*(t&&this.closed(t)?.6:1)*(p.state==='sleep'?1.4:1);
      Folk.near(p,r,q=>{if(q.plague||q.dead)return;if(q.tribe!==p.tribe){const o=Folk.tribes.get(q.tribe);if(o&&this.closed(o))return}if(Math.random()<c)this.infect(q,O,p)})}
    /* an outbreak is over when no one has it any more */
    for(const O of A){let n=0;for(const p of sick)if(p.plague===O.id&&!p.dead)n++;if(n===0&&W.time-O.since>DAY*.5)this.end(O)}},
  end(O){O.over=1;O.end=W.time;for(const id of O.tribes){const t=Folk.tribes.get(id);if(!t)continue;const d=O.dead[id]||0,c=O.cases[id]||0;
      (t.plagueMem||(t.plagueMem={}))[O.kind]=W.time;t.quar=0;if(typeof Urban!=='undefined')Urban.of(t).midden=1;
      Folk.event(t,'The '+PLAGUE_KINDS[O.kind].name+' passed from '+t.camp.name+'. '+c+' fell ill'+(d?' and '+d+' died':', and all lived')+'.','epidemic')}
    if(O.deaths>=12&&typeof History!=='undefined'){const t=Folk.tribes.get(O.origin)||Folk.tribes.get(O.tribes[0]);if(t)History.add(t,'The '+O.name+' killed '+O.deaths+' in '+O.tribes.length+' village'+(O.tribes.length>1?'s':'')+'.','epidemic')}},
  /* every day: a new outbreak in a crowded, hungry or dirty place */
  daily(){if(this.active().length>=2)return;
    for(const t of Folk.tribes.values()){const n=t.members.size;if(n<10||t.moving||this.in(t))continue;
      const hungry=t.store<n*.4,town=(t.era||1)>=3,well=Settle.of(t).some(b=>b.done&&/^well/.test(b.kind));
      const ch=.0011*Math.pow(n/20,1.25)*(town?1.6:1)*(hungry?1.6:1)*(well?.75:1.15)*(typeof Urban!=='undefined'?.45+Urban.of(t).filth*1.7:1)*(typeof Faith!=='undefined'?Faith.mod(t,'sick'):1)*(typeof WorldEvents!=='undefined'?WorldEvents.sickMul(t):1);   /* a flood fouls the water, hunger weakens (events.js) */
      if(Math.random()>ch)continue;
      const K=Object.entries(PLAGUE_KINDS).filter(([id,k])=>(t.era||1)>=k.era&&(!k.town||town&&n>=24)&&!(t.plagueMem&&W.time-(t.plagueMem[id]||-1e9)<YEAR*4));
      if(!K.length)continue;let s=K.reduce((a,[,k])=>a+k.w,0)*Math.random(),pick=K[0][0];for(const[id,k]of K){s-=k.w;if(s<=0){pick=id;break}}
      this.start(t,pick);return}},
  describe(t){const O=this.in(t);const past=this.list.filter(o=>o.over&&o.tribes.includes(t.id)).slice(-4);
    return{now:O?{name:PLAGUE_KINDS[O.kind].name,sick:O.now[t.id]||0,dead:O.dead[t.id]||0,cases:O.cases[t.id]||0}:null,closed:this.closed(t),past:past.map(o=>({name:PLAGUE_KINDS[o.kind].name,dead:o.dead[t.id]||0,cases:o.cases[t.id]||0}))}},
};
DV.on('simStep',sd=>{if(!W||!Folk.list)return;Plague.acc+=sd;if(Plague.acc>=1){const d=Plague.acc;Plague.acc=0;Plague.step(d)}Plague.dayAcc+=sd;if(Plague.dayAcc>=DAY){Plague.dayAcc=0;Plague.daily()}});

;
