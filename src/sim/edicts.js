/* ---- src/sim/edicts.js ---- */
'use strict';
/* ===== Edicts =====
   Orders with a price. A law (polity.js) lasts for generations; an edict lasts a year or two and changes what people do in
   the meantime. Rulers issue them by themselves when they see a reason, and a god can whisper one to a ruler (Divine powers,
   Presence). Every edict has someone who likes it and someone who does not. */
const EDICTS={
  rations:{name:'Rationing',years:.6,text:'Everyone gets three quarters. The stores last longer, and no one is happy.',when:t=>Econ.days(t)<2.2&&t.members.size>=10?2:0,start(t){Statecraft.mem(t,'commons',-6)},no:t=>Econ.days(t)>8?'Their stores are full.':null,said:'had the stores locked and gave out the food by the bowl'},
  levy:{name:'Every hand to the spear',years:.6,text:'More people under arms than the fields can spare.',when:t=>War.of(t).length&&(t.era||1)>=2?1.2:0,start(t){Statecraft.mem(t,'commons',-9);Statecraft.mem(t,'warriors',8)},no:t=>t.members.size<14?'They are too few.':null,said:'called up everyone who can hold a spear'},
  curfew:{name:'Curfew',years:.8,text:'No one leaves the house after dark. Fewer thefts, fewer lovers, no songs.',when:t=>(t.crime||0)>.35||(t.pale||0)>4?1.4:0,start(t){Statecraft.mem(t,'commons',-5)},no:t=>/^(village|permanent)$/.test(t.camp.kind)?null:'They have no doors to stay behind.',said:'ordered every door shut after dark'},
  festival:{name:'A week of feasting',years:.12,text:'Food and drink for everyone, whatever it costs.',when:t=>Econ.days(t)>5&&(t.content||.5)<.5?1.2:0,start(t){t.store*=.82;Statecraft.mem(t,'commons',10);for(const p of Folk.member(t)){Psyche.feel(p,'joy',.3);if(p.fun!=null)p.fun=1}},no:t=>Econ.days(t)<2.5?'They have nothing to feast on.':null,said:'opened the stores for a week of feasting'},
  gates:{name:'Open gates',years:1.2,text:'Whoever wants to come may come: more hands, more strangers, more thieves.',when:t=>t.members.size<Settle.cap(t)*.7&&Econ.days(t)>4?.7:0,start(t){Statecraft.mem(t,'elders',-6);Statecraft.mem(t,'merchants',6)},no:t=>t.members.size>=64?'They are full.':null,said:'let it be known that strangers are welcome'},
  closed:{name:'Closed gates',years:1,text:'No one comes in, no one goes out. It keeps sickness away, and trade.',when:t=>[...Folk.tribes.values()].some(o=>o!==t&&Plague.in(o))&&!Plague.in(t)?1.6:0,start(t){t.quar=W.time+YEAR;Statecraft.mem(t,'merchants',-10)},no:t=>null,said:'closed the gates to everyone from outside'},
  woods:{name:'The forest is sacred',years:1.5,text:'No living tree may be cut. Building slows down; the woods, and what lives in them, come back.',when:t=>Urban.woods(t)<14&&t.faith?.7:0,start(t){Statecraft.mem(t,'priests',7)},no:t=>null,said:'forbade the felling of any living tree'},
  game:{name:'A year without hunting',years:1,text:'No one hunts. The herds recover, and the hunters grumble.',when:t=>Divine.animalsNear(t.camp.x,t.camp.y,18).filter(a=>!a.fly&&!a.owner).length<4&&Econ.days(t)>4&&(t.knows||{}).farming?.9:0,start(t){Statecraft.mem(t,'warriors',-4)},no:t=>(t.knows||{}).farming||(t.knows||{}).herding?null:'They live by the hunt.',said:'forbade all hunting for a year'},
  rest:{name:'A day of rest',years:2,text:'One day in eight no one works. Less is done, and people laugh more.',when:t=>(t.content||.5)<.45&&(t.era||1)>=2?.8:0,start(t){Statecraft.mem(t,'commons',8);Statecraft.mem(t,'priests',4)},no:t=>null,said:'gave everyone one day in eight for themselves'},
  toil:{name:'Longer days',years:.6,text:'Work begins before the sun and ends after it. More is done, and people break.',when:t=>t.project&&(t.rulerTraits||[]).includes('cruel')?.8:0,start(t){Statecraft.mem(t,'commons',-12)},no:t=>null,said:'made the working day longer'},
  alms:{name:'Bread for the poor',years:1.2,text:'The rich give, the poor eat. Fewer people steal.',when:t=>(t.urb&&t.urb.gini||0)>.4?.8:0,start(t){Statecraft.mem(t,'commons',8);Statecraft.mem(t,'elders',-6)},no:t=>null,said:'had bread given to the poor at the gate every morning'},
  bounty:{name:'A price on every outlaw',years:1,text:'Gold for the head of any robber: hunters of men go out.',when:t=>Outlaws.list.some(b=>!b.over&&b.mark===t.id&&b.raids>=2)&&(t.treasury||0)>5?1.6:0,start(t){for(const b of Outlaws.list)if(!b.over&&b.mark===t.id)b.angry=Math.max(b.angry||0,3)},no:t=>Outlaws.list.some(b=>!b.over&&b.mark===t.id)?null:'No outlaws trouble them.',said:'put a price on the head of every outlaw'},
};
const Edicts={
  acc:0,reset(){this.acc=0},
  on(t,id){return!!(t&&t.edicts&&t.edicts[id]>W.time)},
  of(t){return t.edicts?Object.keys(t.edicts).filter(k=>t.edicts[k]>W.time&&EDICTS[k]):[]},
  issue(t,id,quiet){const E=EDICTS[id];if(!E||this.on(t,id)||E.no(t))return null;(t.edicts||(t.edicts={}))[id]=W.time+YEAR*E.years;if(id==='gates')delete t.edicts.closed;if(id==='closed')delete t.edicts.gates;if(id==='rest')delete t.edicts.toil;if(id==='toil')delete t.edicts.rest;E.start(t);const ch=Folk.byId.get(t.chief);t.edictT=W.time;if(!quiet)Folk.event(t,(ch?ch.name+' of the '+t.name:'The '+t.name)+' '+E.said+'.','politics');return E.said},
  daily(){for(const t of Folk.tribes.values()){if(t.edicts)for(const k in t.edicts)if(t.edicts[k]<=W.time){delete t.edicts[k];if(EDICTS[k]&&!/festival|gates/.test(k))Statecraft.mem(t,'commons',/rations|levy|curfew|toil/.test(k)?4:0)}
      if(W.time-(t.edictT||-1e9)>YEAR*.8&&t.members.size>=9&&this.of(t).length<2&&Math.random()<.06){const id=Doings.weigh(Object.keys(EDICTS).filter(k=>!this.on(t,k)&&!EDICTS[k].no(t)),k=>EDICTS[k].when(t));if(id)this.issue(t,id)}
      if(this.on(t,'gates')&&t.members.size<64&&Econ.days(t)>1.5&&Math.random()<.12){const p=STcome(t,0,15+Math.random()*30);if(p){t.cameIn=(t.cameIn||0)+1;if(Math.random()<.2)p.trait.greed=.9;Doings.say(t,'gates',YEAR,'New faces every week at '+t.camp.name+': the gates stand open.','migration')}}
      if(this.on(t,'alms')){const poor=Folk.member(t,p=>p.hunger>.4);for(const p of poor)p.hunger*=.7;t.crime=(t.crime||0)*.97}
      if(this.on(t,'curfew'))t.crime=(t.crime||0)*.95;if(this.on(t,'toil'))for(const p of Folk.member(t))if(p.age>=14&&Math.random()<.4)Psyche.feel(p,'anger',.05)}},
  day8(){return Math.floor(W.time/DAY)%8===7},
  tick(sd){this.acc+=sd;if(this.acc>=DAY){this.acc=0;this.daily()}},
};
/* what they change in the day of a people */
{const N=Folk.needs;Folk.needs=function(p,dt){const t=p.tribe&&Folk.tribes.get(p.tribe);if(t&&t.edicts&&t.edicts.rations>W.time){const h=p.hunger;N.call(this,p,dt);if(!p.dead&&p.hunger>h)p.hunger=h+(p.hunger-h)*.75;return}return N.call(this,p,dt)};
 const M=Military.want;Military.want=function(t,A,d){const r=M.apply(this,arguments);if(Edicts.on(t,'levy')&&r.part>0)r.part=Math.min(A*.55,r.part*1.5+1);return r};
 const H=Folk.set;Folk.set=function(p,st,x,y,run){if(p.tribe&&/^(tryst|drinkale|dice|sing|harken|theatre|cheer|stars)$/.test(st)){const t=Folk.tribes.get(p.tribe),h=hourAt();if(t&&t.edicts&&t.edicts.curfew>W.time&&(h>20||h<5))return H.call(this,p,'idle')}if(p.tribe&&(st==='chop'||st==='hunt')){const t=Folk.tribes.get(p.tribe);if(t&&t.edicts&&(st==='chop'?t.edicts.woods:t.edicts.game)>W.time&&!t.moving&&!(st==='hunt'&&p.hunger>.6)){return H.call(this,p,'idle')}}return H.apply(this,arguments)}}
Doings.idea((p,t,c)=>{if(!t||!t.edicts)return false;if(t.edicts.rest>W.time&&Edicts.day8()&&!c.night&&p.age>=5){if(typeof Leisure!=='undefined'&&Math.random()<.5&&Leisure.go(p,t,c))return true;if(p.fun!=null)p.fun=Math.min(1,p.fun+.05);Folk.set(p,'chat');p.commit=6;return true}return false});
/* a god may whisper one */
const WHISPER_EDICT=()=>{for(const id in EDICTS){const E=EDICTS[id];MIR({id:'edict_'+id,cat:'presence',name:E.name,icon:'scale',target:'point',dom:'sun',awe:.35,dur:.25,cost:o=>6+4*o.intensity,cool:.6,desc:'Whisper an edict to a ruler. '+E.text,
  validate(T){const t=Miracles.tribeAt(T);if(!t)return'There is no settlement here: choose a place by a people\'s camp.';const c=Folk.byId.get(t.chief);return!c||c.dead?'The '+t.name+' have no ruler to hear you.':Edicts.on(t,id)?'This is their law already.':E.no(t)},
  apply(R,o,T){const t=Miracles.tribeAt(T),c=Folk.byId.get(t.chief);Psyche.of(c);R.tid=t.id;Divine.touched(R,c);Miracles.touch(R,t,1);Divine.note(R,'A voice spoke to '+c.name+' of the '+t.name+' in the night.');return{dur:.25,tid:t.id,pid:c.id,n:o.intensity,x:c.x,y:c.y,r:3}},
  end(X,R){const t=Folk.tribes.get(X.tid),c=Folk.byId.get(X.pid);if(!t||!c||c.dead)return;const p=cl(.3+(c.trait.spirit||.5)*.35+X.n*.14+(E.when(t)>0?.2:0),.1,.96);if(Math.random()>p||!Edicts.issue(t,id)){Divine.note(R,c.name+' heard it, thought it over, and did nothing ('+Math.round(p*100)+' chances in 100).',true);Miracles.close(this,R,'a voice in the night');return}R.outcome='heeded';Divine.note(R,c.name+' '+E.said+'.',true)}});DIVINE_NATURE['edict_'+id]={kind:'sign',u:.4}}};
DV.on('worldReset',()=>Edicts.reset());
DV.on('simStep',sd=>{if(W&&Folk.tribes)Edicts.tick(sd)});

;
