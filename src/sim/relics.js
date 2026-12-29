/* ---- src/sim/relics.js ---- */
'use strict';
/* ===== Things with a name =====
   Now and then a craftsman is seized by something that has never been made. They take over a workshop, ask for what they
   need and work without a word. If the people cannot give them the stuff in time, the mind gives way (minds.js); if they
   can, there is a new thing in the world with a name of its own, a maker, a picture on it of something that really
   happened to that people, and a power that is real:
     sword, spear, axe   strike harder in the hand that bears them        shield, mail   turn blows
     crown               a ruler who wears it sits firmer                 ring           opens doors and hearts
     amulet              keeps fevers off                                 harp           songs lift people higher
     idol                belongs to the whole people: their faith grows   cloak          keeps out the cold
   Such a thing is worn, inherited, buried with its owner, given to seal a peace, stolen, carried off as plunder, lost on a
   battlefield, and found again by a child a hundred years later. Peoples have gone to war for less.
   Hoards: when war comes near, the rich bury what they have. If they do not come back for it, it lies there. */
const RELIC_KINDS={
  sword:{name:'Sword',mats:['metal','ore'],w:t=>(t.knows||{}).smelting?1.6:0,eff:'strikes a third harder'},spear:{name:'Spear',mats:['wood','stone'],w:t=>1,eff:'strikes harder'},axe:{name:'Axe',mats:['stone','wood'],w:t=>.8,eff:'strikes harder'},
  shield:{name:'Shield',mats:['wood','hides'],w:t=>.8,eff:'turns blows'},mail:{name:'Mail',mats:['metal','metal'],w:t=>(t.knows||{}).ironworking?.9:0,eff:'turns blows'},
  crown:{name:'Crown',mats:['gold','metal'],w:t=>(t.era||1)>=2?1:0,eff:'a ruler who wears it sits firmer'},ring:{name:'Ring',mats:['gold','gold'],w:t=>(t.era||1)>=2?.9:.2,eff:'opens hearts'},
  amulet:{name:'Amulet',mats:['stone','hides'],w:t=>1.2,eff:'keeps fevers off'},harp:{name:'Harp',mats:['wood','hides'],w:t=>1,eff:'makes every song better'},drum:{name:'Drum',mats:['hides','wood'],w:t=>(t.era||1)<3?1:.3,eff:'makes every song better'},
  idol:{name:'Idol',mats:['clay','stone'],w:t=>1.1,eff:'the faith of the whole people grows'},cup:{name:'Cup',mats:['clay','gold'],w:t=>.8,eff:'whoever drinks from it is glad'},cloak:{name:'Cloak',mats:['hides','hides'],w:t=>.9,eff:'keeps out the cold'},
};
const RELIC_Q=['','fine','finely made','superb','masterful','peerless'],MAT_ADJ={iron:['of star iron','of grey sky iron'],metal:['of dark steel','of bright steel','of blued iron'],ore:['of star-iron','of raw copper'],wood:['of black yew','of ash wood','of carved oak'],stone:['of green stone','of flint','of white marble'],gold:['of red gold','of beaten gold'],hides:['of wolf hide','of white leather'],clay:['of glazed clay','of fired clay'],silver:['of silver']};
const Relics={
  list:[],hoards:[],nid:1,acc:0,
  reset(){this.list=[];this.hoards=[];this.nid=1;this.acc=0},
  get(id){return this.list.find(r=>r.id===id)},
  of(p){return this.list.filter(r=>r.own.k==='person'&&r.own.id===p.id)},
  ofTribe(t){return this.list.filter(r=>r.own.k==='tribe'&&r.own.id===t.id||r.own.k==='person'&&t.members.has(r.own.id))},
  /* the strength of one kind a person carries */
  pow(p,re){if(!p.relic)return 0;let v=0;for(const r of this.list)if(r.own.k==='person'&&r.own.id===p.id&&re.test(r.kind))v=Math.max(v,r.q);return v},
  where(r){const o=r.own;if(o.k==='person'){const p=Folk.byId.get(o.id);if(!p)return'lost';const t=Folk.tribes.get(p.tribe);return'carried by '+p.name+(t?' of the '+t.name:'')}if(o.k==='tribe'){const t=Folk.tribes.get(o.id);return t?'kept by the '+t.name+' at '+t.camp.name:'lost'}if(o.k==='grave')return'in the grave of '+o.name;if(o.k==='beast')return'in the hoard of '+o.name;return'lost, no one knows where'},
  log(r,s){r.hist.push({at:W.time,text:s});if(r.hist.length>24)r.hist.splice(1,1)},
  /* what is shown on it: something that happened to them */
  scene(t,p){const H=t?t.history.filter(e=>/^(war|leader|founding|tragedy|faith|fame|split|discovery|famine|epidemic|migration)$/.test(e.kind)&&e.text.length<150):[],e=Doings.pick(H);if(e&&Math.random()<.75)return'It shows this: '+e.text;const g=t&&typeof Faith!=='undefined'&&t.faith&&t.faith.gods&&Doings.pick(t.faith.gods);if(g&&g.name)return'It shows '+g.name+(g.title?', '+g.title:'')+', looking down on the '+t.name+'.';const L=p&&p.life&&p.life.length?p.life[p.life.length-1]:null;return Doings.pick(['Beasts chase each other round it, and none catches the one ahead.','It shows the sun and the moon, and a hand between them.','It shows a woman carrying a fire through snow.','A river runs round it, and all along it people wave.'])},
  title(t,k,mat){const L=t&&t.lang,w=L?cap(Lang.word(L,2+Math.floor(Math.random()*2))):'Nameless',a=Doings.pick(['Red','Silent','Last','Weeping','Bright','Hungry','Winter','Laughing','Hollow','Sleepless','Ninth','Faithful','Dawn','Bitter']);return w+', the '+a+' '+RELIC_KINDS[k].name},
  make(p,t,o){o=o||{};const k=RELIC_KINDS[o.kind]?o.kind:Doings.weigh(Object.keys(RELIC_KINDS),q=>RELIC_KINDS[q].w(t||{})*(this.list.some(r=>r.kind===q&&r.tn===(t&&t.name))?.35:1)),K=RELIC_KINDS[k],m=o.mat||K.mats[0],q=o.q||Math.max(1,Math.min(5,Math.round(1.4+(p?p.skill.craft||0:1)*2+(p&&Marks.has(p,'deft')?1:0)+Math.random()*1.3)));
    const r={id:this.nid++,name:this.title(t,k,m),kind:k,mat:Doings.pick(MAT_ADJ[m]||['of old make']),q,maker:p?p.name:'no one knows who',mid:p?p.id:0,tn:t?t.name:'',tid:t?t.id:0,at:W.time,scene:o.scene||this.scene(t,p),own:{k:'lost',x:p?p.x:W.N/2,y:p?p.y:W.N/2,at:W.time},hist:[]};
    this.list.push(r);if(this.list.length>160)this.thin();this.log(r,o.why?cap(o.why)+'.':'Made by '+r.maker+(t?' of the '+t.name+' at '+t.camp.name:'')+'.');
    if(p)this.give(r,k==='idol'&&t?{k:'tribe',id:t.id}:{k:'person',id:p.id},'',1);return r},
  thin(){const i=this.list.findIndex(r=>r.own.k!=='person'&&r.own.k!=='tribe'&&r.q<3);this.list.splice(i<0?0:i,1)},
  give(r,own,why,quiet){const o=r.own;if(o.k==='person'){const p=Folk.byId.get(o.id);r.own=own;if(p)p.relic=this.of(p).length}r.own=own;own.at=W.time;if(own.k==='person'){const p=Folk.byId.get(own.id);if(p)p.relic=this.of(p).length}if(why)this.log(r,why)},
  /* ---------- the seizure ---------- */
  begin(p,t){const mats=t.res||{},k=Doings.weigh(Object.keys(RELIC_KINDS),q=>RELIC_KINDS[q].w(t)*(RELIC_KINDS[q].mats.every(m=>(mats[m]||0)>=1.5)?3:.25));const sh=Settle.of(t).filter(b=>b.done&&!b.abandoned&&SHELTER[b.kind].cat==='workshop'),b=Doings.pick(sh);
    p.opus={k,need:RELIC_KINDS[k].mats.slice(),got:0,at:W.time,b:b?b.id:0,prog:0};p.insp=null;Doings.say(t,'opus',DAY*6,p.name+' of the '+p.clan+' has shut themselves in'+(b?' the '+SHELTER[b.kind].name.toLowerCase():'')+', speaks to no one and asks for '+[...new Set(p.opus.need)].join(' and ')+'.','craft');Folk.note(p,'Was seized by something that has never been made')},
  opus(p,t){const O=p.opus;if(!t||!O){p.opus=null;return false}
    while(O.got<O.need.length){const m=O.need[O.got];if((t.res[m]||0)>=1.5){t.res[m]-=1.5;O.got++}else break}
    if(O.got<O.need.length){if(W.time-O.at>DAY*2.2){const m=O.need[O.got];p.opus=null;Folk.note(p,'There was no '+m+' for the thing in their mind');Folk.event(t,'No one could bring '+p.name+' the '+m+' they asked for. Something in them broke.','tragedy');p.mood.h=Math.min(p.mood.h,.12);Minds.snap(p,3);return false}}
    const b=O.b&&Settle.byId.get(O.b),d=b?Settle.door(b):[t.camp.x+1.2,t.camp.y-.3];if(p.state==='opus'&&p.stT<12)return true;Folk.set(p,'opus',d[0]+.2,d[1]+.1);return true},
  finish(p,t){const O=p.opus;p.opus=null;const r=this.make(p,t,{kind:O.k});p.calmT=W.time+DAY*30;Psyche.feel(p,'joy',.9);Psyche.remember(p,'Made '+r.name,1);Psyche.fame(p,.3+r.q*.08,'making '+r.name);p.skill.craft=Math.min(1,(p.skill.craft||0)+.2);Folk.event(t,p.name+' of the '+p.clan+' came out with '+r.name+', '+RELIC_Q[r.q]+', '+r.mat+'. '+r.scene,'fame');History.add(t,p.name+' of the '+t.name+' made '+r.name+'.','craft');
    /* a gift for the ruler from the loyal; the proud keep it */
    const ch=Folk.byId.get(t.chief);if(r.own.k==='person'&&ch&&ch!==p&&/crown|sword|cup|cloak/.test(r.kind)&&(r.kind==='crown'||(p.trait.loyalty||.5)>.5)){this.give(r,{k:'person',id:ch.id},p.name+' gave it to '+ch.name+', '+(Polity.title(t,ch)||'chief')+' of the '+t.name+'.');Psyche.bond(ch,p,.4);if(p.home){const h=Settle.byId.get(p.home);if(h&&h.hh)h.hh.w+=1.5}}},
  /* ---------- when the owner dies ---------- */
  died(p,cause){const L=this.of(p);if(!L.length)return;const t=Folk.tribes.get(p.tribe)||null,far=!t||Math.hypot(p.x-t.camp.x,p.y-t.camp.y)>14;
    for(const r of L){if(/^killed|in battle|by the .* of|by raiders|outlaw/.test(cause)&&p.lastFoe){const k=Folk.byId.get(p.lastFoe);if(k&&!k.dead){this.give(r,{k:'person',id:k.id},k.name+' took it from the dead hands of '+p.name+'.');continue}}
      if(far&&!/old age/.test(cause)){r.own={k:'lost',x:p.x,y:p.y,at:W.time};this.log(r,'Lost when '+p.name+' '+(/^(killed|gored|murdered|burned|struck|swallowed|crushed|drowned|lost at sea|taken)/.test(cause)?'was '+cause:'died')+', far from home.');continue}
      const heirs=(p.kids||[]).map(i=>Folk.byId.get(i)).filter(q=>q&&!q.dead&&q.tribe===p.tribe).sort((a,b)=>b.age-a.age),kin=heirs[0]||Folk.byId.get(p.partner)||t&&Folk.member(t,q=>q.clan===p.clan&&q.id!==p.id&&q.age>=16).sort((a,b)=>b.age-a.age)[0];
      if(t&&r.kind!=='crown'&&(Math.random()<.22||!kin)&&t.graves!==undefined){r.own={k:'grave',name:p.name,x:p.x,y:p.y,at:W.time,tid:t.id};r.own.pend=p.id;this.log(r,'Laid in the grave with '+p.name+'.');continue}
      if(kin){this.give(r,{k:'person',id:kin.id},'Passed from '+p.name+' to '+kin.name+(heirs[0]===kin?', '+(kin.sex==='F'?'daughter':'son')+' of '+p.name:'')+'.');const o=heirs[1];if(o&&r.q>=3&&(o.trait.greed||.5)>.62){Psyche.bond(o,kin,-.35);Folk.note(o,'Thinks '+r.name+' should have been theirs')}}
      else r.own={k:'lost',x:p.x,y:p.y,at:W.time}}},
  /* ---------- plunder, theft, finds ---------- */
  plunder(att,def,lead,w){const L=this.ofTribe(def);if(!L.length)return;const want=w&&w.relic&&L.find(r=>r.id===w.relic),r=want||(Math.random()<.4?L.sort((a,b)=>b.q-a.q)[0]:null);if(!r)return;const to=r.kind==='idol'?{k:'tribe',id:att.id}:lead&&!lead.dead?{k:'person',id:lead.id}:{k:'person',id:att.chief};this.give(r,to,'Carried off by the '+att.name+' from '+def.camp.name+'.');r.stolen={from:def.id,by:att.id,at:W.time};if(want)w.relicGot=1;
    Folk.event2(att,def,'The '+att.name+' carried '+r.name+' away from '+def.camp.name+'.','war');for(const p of Folk.member(def))Psyche.feel(p,'anger',.1)},
  claim(a,b){return this.list.find(r=>r.stolen&&r.stolen.from===a.id&&(r.own.k==='tribe'&&r.own.id===b.id||r.own.k==='person'&&b.members.has(r.own.id)))},
  daily(){for(const t of Folk.tribes.values()){if(t.moving)continue;const ppl=Folk.member(t);
      for(const p of ppl){if(Minds.on(p,'make')&&!p.opus&&Doings.free(p)&&p.age>=15&&Doings.lasting(t))this.begin(p,t);
        const L=p.relic?this.of(p):null;if(L)for(const r of L){Psyche.fame(p,.004*r.q);if(r.kind==='crown'&&p.id===t.chief&&typeof Statecraft!=='undefined')Statecraft.mem(t,'commons',.08*r.q);if(r.kind==='cup')Psyche.feel(p,'joy',.02*r.q);if(r.kind==='cloak')p.warmth=Math.min(1,p.warmth+.1);
          /* envy */
          if(Math.random()<.006*r.q){const th=ppl.filter(q=>q.id!==p.id&&q.age>=16&&Doings.free(q)&&(q.trait.greed||.5)>.72&&(q.trait.loyalty||.5)<.5&&!Folk.kin(p,q)),q=Doings.pick(th);if(q)this.steal(q,p,r,t)}}}
      for(const r of this.list)if(r.own.k==='tribe'&&r.own.id===t.id&&t.faith){t.morale=Math.min(1,(t.morale||.5)+.004*r.q);if(t.faith.dev!=null)t.faith.dev=Math.min(1,t.faith.dev+.0006*r.q)}
      this.bury(t,ppl)}
    for(const r of this.list){const o=r.own;if(o.k==='grave'&&o.pend){const t=Folk.tribes.get(o.tid),g=t&&(t.graves||[]).find(g=>g.pid===o.pend);if(g){o.x=g.x;o.y=g.y;o.pend=0}else if(W.time-o.at>DAY*3)o.pend=0}
      if(o.k==='person'&&!Folk.byId.has(o.id))r.own={k:'lost',x:W.N/2,y:W.N/2,at:W.time,far:1};if(o.k==='tribe'&&!Folk.tribes.has(o.id)){const g=(Folk.graveyard||[]).find(x=>x.id===o.id);r.own={k:'lost',x:g?g.camp.x:W.N/2,y:g?g.camp.y:W.N/2,at:W.time};this.log(r,'Left behind when its people were gone.')}
      if(r.own.k==='lost'&&W.time-r.own.at>DAY*2)this.find(r)}
    for(const h of this.hoards)if(!h.found&&W.time-h.at>DAY)this.unearth(h)},
  steal(q,p,r,t){this.give(r,{k:'person',id:q.id},'Stolen from '+p.name+' by '+q.name+'.');Folk.note(q,'Stole '+r.name+' from '+p.name);if(Math.random()<.55){this.give(r,{k:'person',id:p.id},'Found on '+q.name+' and given back.');Psyche.bond(p,q,-.7);q.fame=Math.max(-1,(q.fame||0)-.5);Folk.event(t,q.name+' stole '+r.name+' from '+p.name+' and was found out.','justice');if(typeof Intrigue!=='undefined')Intrigue.sentence(q,t,'theft');}else Folk.event(t,r.name+', is gone. '+p.name+' suspects everyone.','justice')},
  find(r){const o=r.own;let f=null;Folk.near({x:o.x,y:o.y,id:0},1.6,q=>{if(!f&&!q.dead&&q.age>=5&&!q.risen)f=q});if(!f&&!(o.far&&Math.random()<.004))return;if(!f)f=Doings.pick(Folk.list.filter(q=>q.age>=8&&q.tribe));if(!f)return;const t=Folk.tribes.get(f.tribe),y=Math.round((W.time-o.at)/YEAR);this.give(r,{k:'person',id:f.id},f.name+' found it'+(y>=1?' after '+y+' years':'')+'.');Psyche.feel(f,'joy',.6);Psyche.remember(f,'Found '+r.name,.7);if(t)Folk.event(t,f.name+(f.age<14?', a child,':'')+' found '+r.name+(y>=1?', lost for '+y+' year'+(y>1?'s':''):'')+'. '+(r.tn&&r.tn!==t.name?'The '+r.tn+' made it once.':''),'fame')},
  /* ---------- hoards ---------- */
  bury(t,ppl){if(!War.of(t).length||(t.res.gold||0)+(t.treasury||0)<6||t.hoardT&&W.time-t.hoardT<YEAR*3||Math.random()>.12)return;const p=ppl.find(q=>q.id===t.chief)||ppl[0],q=Doings.spot(t.camp.x,t.camp.y,6,14);if(!p||!q)return;t.hoardT=W.time;const g=Math.min((t.res.gold||0)*.4,8),c=Math.min((t.treasury||0)*.4,20);t.res.gold=(t.res.gold||0)-g;t.treasury=(t.treasury||0)-c;this.hoards.push({x:q[0],y:q[1],g,c,by:p.name,bid:p.id,t:t.id,tn:t.name,at:W.time,found:0});Folk.note(p,'Buried a hoard outside '+t.camp.name+' before the war came')},
  unearth(h){const t=Folk.tribes.get(h.t),p=Folk.byId.get(h.bid);if(t&&p&&p.tribe===t.id){if(!War.of(t).length&&Math.random()<.4){t.res.gold=(t.res.gold||0)+h.g;t.treasury=(t.treasury||0)+h.c;h.found=W.time;Folk.note(p,'Dug the hoard up again')}return}
    let f=null;Folk.near({x:h.x,y:h.y,id:0},.9,q=>{if(!f&&!q.dead&&q.tribe)f=q});if(!f||Math.random()>.2)return;h.found=W.time;const o=Folk.tribes.get(f.tribe);if(!o)return;o.res.gold=(o.res.gold||0)+h.g;o.treasury=(o.treasury||0)+h.c;Psyche.feel(f,'joy',.7);Folk.event(o,f.name+' dug up a hoard of gold that '+h.by+' of the '+h.tn+' had buried '+Math.max(1,Math.round((W.time-h.at)/YEAR))+' years before, and never came back for.','fame')},
  html(p){const L=p.relic?this.of(p):[];return L.length?'<span>Carries</span><b class="relic">'+L.map(r=>'<span title="'+esc(RELIC_Q[r.q]+', '+r.mat+'. '+r.scene)+'">'+esc(r.name)+'</span>').join('<br>')+'</b>':''},
  /* a glint where one lies in the grass */
  glow(pc){if(pc<18)return;for(const r of this.list){const o=r.own;if(o.k!=='lost'||o.far||!Iso.on(o.x,o.y,pc))continue;const u=.5+.5*Math.sin(vt*2.4+r.id);if(u<.55)continue;const s=pc*.28*u;ctx.setTransform(1,0,0,1,0,0);ctx.globalCompositeOperation='lighter';ctx.globalAlpha=u*.8;ctx.drawImage(Light.glowSprite('#ffe08a'),Iso.sx(o.x,o.y)-s,Iso.sy(o.x,o.y)-s,s*2,s*2);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over'}},
};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
Doings.add('opus',{name:'Making something never made before',commit:12,work(p,t,dt){if(!p.opus||!t){Folk.done(p);return}if(Folk.arrived(p,.8)){if((p.stT%1.2)<dt)p.lunge=.3;if(p.opus.got>=p.opus.need.length){p.opus.prog+=dt/DAY;if(p.opus.prog>.55){Relics.finish(p,t);Folk.done(p);return}}}if(p.stT>14)Folk.done(p)},why:p=>p.opus&&p.opus.got<p.opus.need.length?'Waits for '+p.opus.need[p.opus.got]+' and will hear of nothing else.':'It is almost there.'});
Doings.idea((p,t,c)=>p.opus?Relics.opus(p,t):false);
{const B=Military.blow;Military.blow=function(p,q,shot){const r=B.call(this,p,q,shot);if(p.relic){const v=Relics.pow(p,/sword|spear|axe/);if(v)r[1]*=1+.08*v}if(q.relic){const v=Relics.pow(q,/shield|mail/);if(v)r[1]*=1-.07*v}q.lastFoe=p.id;return r};
 const S=War.str;War.str=function(p,t){return S.call(this,p,t)*(p.relic?1+.05*(Relics.pow(p,/sword|spear|axe/)+Relics.pow(p,/shield|mail/)):1)};
 const A=War.after;War.after=function(w,att,def,win,ka,kd,lead,seen){const r=A.apply(this,arguments);if(win)Relics.plunder(att,def,lead,w);return r};
 const M=War.motive;War.motive=function(a,b){const m=M.call(this,a,b);if(!m||m.goal==='freedom')return m;const r=Relics.claim(a,b);if(r){m.score+=16+r.q*3;if(m.score>=50&&m.goal==='raid'){m.goal='relic';m.relicId=r.id;m.placeName=r.name}}else{const T=this.rulerT(a);if(T.includes('greedy')||T.includes('ambitious')){const e=Relics.ofTribe(b).find(x=>x.q>=4);if(e){m.score+=7;if(m.score>=50&&m.goal==='raid'){m.goal='relic';m.relicId=e.id;m.placeName=e.name}}}}return m};
 const D=War.declare;War.declare=function(a,b,goal,m){const w=D.apply(this,arguments);if(w&&goal==='relic'&&m)w.relic=m.relicId;return w};
 const J=War.judge;War.judge=function(w,a,b){if(w.relicGot&&!w.over&&a&&b&&this.peace){w.relicGot=0;w.score=Math.max(w.score,2)}return J.apply(this,arguments)};
 WAR_GOALS.relic={name:'war over a treasure',won:'brought home what they came for'};
 const K=Folk.die;Folk.die=function(p,cause,killer){const h=!p.dead&&p.relic;if(h&&killer&&killer.id)p.lastFoe=killer.id;const r=K.apply(this,arguments);if(h&&p.dead)Relics.died(p,cause);return r};
 const N=Folk.needs;Folk.needs=function(p,dt){N.call(this,p,dt);if(p.relic&&!p.dead&&p.sick>0&&Relics.pow(p,/amulet/))p.sick=Math.max(.001,p.sick-dt/DAY*.3)};
 const P=Psyche.suit;Psyche.suit=function(p,q){const v=P.call(this,p,q);return q.relic&&Relics.pow(q,/ring/)?Math.min(1,v+.2):v}}
DV.on('worldReset',()=>Relics.reset());
DV.on('simStep',sd=>{if(!W||!Folk.tribes||!Env.G)return;Relics.acc+=sd;if(Relics.acc>=DAY/2){Relics.acc=0;Relics.daily()}});

;
