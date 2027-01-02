/* ---- src/sim/intrigue.js ---- */
'use strict';
/* ===== What is done in the dark =====
   Secrets     a married person falls for someone else and they meet by night; a child may not be its father's; someone
               knows about a theft or a murder that no one else knows of. A secret can come out: then love turns to hate,
               couples part, and people take revenge.
   Schemes     whoever hates enough, or wants a seat enough, begins to plan: against a rival, a faithless partner, a ruler
               who stands in the way, the ruler of a hostile people. A scheme takes weeks: the schemer looks for helpers
               (they meet at night and can be seen), and with every day it can be betrayed. Then comes the night itself:
               a knife or poison, and it succeeds or it does not. A schemer who knows a secret can also blackmail.
   Justice     whoever is caught stands before the ruler or the judges. What happens then depends on the law and on who
               sits in the seat: pardon, a fine, the gaol, banishment, bondage, death. In the gaol people sit until their
               time is up, eat from the common store, and try to break out. The banished become outlaws (outlaws.js).
   A murder ordered by one people in another's house is a reason for war. */
Object.assign(SHELTER,{gaol:{name:'Gaol',cat:'hall',cap:0,cost:{stone:12,metal:1,wood:3},work:70,foot:2.2,light:1,lightY:.5,fn:'Those who broke the law sit here until their time is up. Fewer dare to steal where one stands; some break out.'}});
const CRIMES={theft:{name:'theft',sev:1},violence:{name:'violence',sev:2},murder:{name:'murder',sev:4},plot:{name:'plotting murder',sev:3},treason:{name:'plotting against the seat',sev:4},mockery:{name:'mocking the ruler',sev:1.4},affair:{name:'breaking a marriage',sev:.8},witch:{name:'dark arts',sev:3},outlaw:{name:'robbery on the roads',sev:3},piracy:{name:'piracy',sev:4}};
PSY_GOALS.revenge={name:'avenge a murder',w:p=>p.avenge&&Folk.byId.has(p.avenge)?5:0,done:p=>!!p.avenge&&!Folk.byId.has(p.avenge),joy:.4};
const Intrigue={
  list:[],nid:1,acc:0,stats:{murders:0,foiled:0,affairs:0,trials:0},
  reset(){this.list=[];this.nid=1;this.acc=0;this.stats={murders:0,foiled:0,affairs:0,trials:0}},
  of(p){return this.list.find(s=>s.by===p.id&&!s.over)},
  title(t,p){return'the '+(Polity.title(t,p)||'chief')+' '+p.name},
  /* ---------- once a day ---------- */
  daily(){for(const t of Folk.tribes.values()){if(t.moving||t.members.size<9)continue;const ppl=Folk.member(t);this.hearts(t,ppl);this.brood(t,ppl);this.cells(t,ppl)}
    for(const s of this.list)if(!s.over)this.step(s);if(this.list.length>90)this.list=this.list.filter(s=>!s.over||W.time-s.over<YEAR*8).slice(-80)},
  /* love where it should not be */
  hearts(t,ppl){for(const p of ppl){if(p.age<18||p.age>55||!p.mood)continue;
      if(p.lover){const q=Folk.byId.get(p.lover);if(!q||q.dead||q.tribe!==t.id||!p.partner&&!q.partner){p.lover=0;if(q)q.lover=0;continue}if(p.id<q.id){Psyche.bond(p,q,.04);Psyche.bond(q,p,.04);if(Math.random()<.035)this.exposed(t,p,q);else if(Math.random()<.015){p.lover=q.lover=0;Folk.note(p,'Ended it with '+q.name)}}continue}
      if(!p.partner||!Doings.free(p)||Math.random()>.009)continue;const h=Folk.byId.get(p.partner);if(!h||h.tribe!==t.id)continue;const v=Psyche.like(p,h);if(v>.32||(p.trait.loyalty||.5)>.72)continue;
      const q=Doings.pick(ppl.filter(q=>q.sex!==p.sex&&q.id!==h.id&&!q.lover&&q.age>=18&&Math.abs(q.age-p.age)<14&&!Folk.kin(p,q)&&Doings.free(q)&&Psyche.suit(p,q)>.18));if(!q||Math.random()>.35+(.4-v)*.5)continue;p.lover=q.id;q.lover=p.id;Psyche.bond(p,q,.4);Psyche.bond(q,p,.4);this.stats.affairs++;Psyche.feel(p,'joy',.35);Psyche.feel(q,'joy',.35);Folk.note(p,'Fell in love with '+q.name+', in secret');Folk.note(q,'Fell in love with '+p.name+', in secret')}},
  exposed(t,p,q){p.lover=q.lover=0;const wr=[p,q].map(a=>[a,a.partner&&Folk.byId.get(a.partner)]).filter(x=>x[1]&&!x[1].dead);for(const[a,h]of wr){const o=a===p?q:p;Psyche.bond(h,a,-.7);Psyche.bond(h,o,-.8);Psyche.feel(h,'grief',.4);Psyche.feel(h,'anger',.6);Psyche.remember(h,'Learned about '+a.name+' and '+o.name,-.7,a.id);
      if((h.trait.kind||.5)<.62||Math.random()<.4){h.partner=0;a.partner=0;t.partings=(t.partings||0)+1;Folk.note(h,'Left '+a.name)}if((h.trait.temper||.5)>.6)h.quar=o.id}
    Folk.note(p,'The secret with '+q.name+' came out');Folk.note(q,'The secret with '+p.name+' came out');Folk.event(t,'It came out at '+t.camp.name+' that '+p.name+' and '+q.name+' had been meeting in secret.'+(wr.length?' '+wr.map(x=>x[1].name).join(' and ')+' will not forget it.':''),'love')},
  /* who begins to plan */
  brood(t,ppl){const law=(t.laws||[]).includes('law_code')?.6:1;for(const p of ppl){if(p.age<17||p.age>66||!Doings.free(p)||this.of(p)||!p.bonds)continue;const T=p.trait,cold=(1-(T.kind||.5))*.6+(T.ambition||.5)*.5+(1-(T.loyalty||.5))*.3;if(cold<.72)continue;
      let foe=null,b=-.62;for(const k in p.bonds)if(p.bonds[k]<b){const q=Folk.byId.get(+k);if(q&&!q.dead&&q.tribe===t.id&&q.age>=15&&!q.jail){b=p.bonds[k];foe=q}}
      if(foe&&Math.random()<.02*cold*law){this.begin(p,foe,foe.id===t.chief?'seat':'hate',t);continue}
      const ch=Folk.byId.get(t.chief);if(ch&&ch!==p&&(T.ambition||.5)>.78&&(T.lead||.5)>.55&&cold>.85&&Math.random()<.004*law&&Psyche.like(p,ch)<.25)this.begin(p,ch,'seat',t)}
    /* rulers against rulers */
    const ch=Folk.byId.get(t.chief);if(ch&&(t.era||1)>=3&&(ch.trait.kind||.5)<.48&&!this.of(ch)&&Math.random()<.006)for(const o of Folk.tribes.values()){if(o===t||Statecraft.rel(t,o)>-35||Math.hypot(o.camp.x-t.camp.x,o.camp.y-t.camp.y)>75)continue;const v=Folk.byId.get(o.chief);if(v){this.begin(ch,v,'realm',t);break}}},
  begin(p,q,why,t){const s={id:this.nid++,by:p.id,byn:p.name,tg:q.id,tgn:q.name,t:t.id,o:q.tribe,why,prog:0,help:[],at:W.time,heat:0,how:Math.random()<.5?'poison':'knife',over:0};this.list.push(s);Folk.note(p,why==='realm'?'Began to think that '+q.name+' of the '+(Folk.tribes.get(q.tribe)||{}).name+' should not live':'Began to plan something against '+q.name);return s},
  end(s,res){s.over=W.time;s.res=res;const p=Folk.byId.get(s.by);if(p)p.think=0},
  step(s){const p=Folk.byId.get(s.by),q=Folk.byId.get(s.tg),t=Folk.tribes.get(s.t);if(!p||p.dead||!t||p.tribe!==t.id&&s.why!=='realm'){this.end(s,'the schemer is gone');return}if(!q||q.dead){this.end(s,'the victim died before it');return}if(s.why!=='realm'&&q.tribe!==t.id||p.jail){this.end(s,'it came to nothing');return}if(s.why!=='realm'&&Psyche.like(p,q)>-.15&&s.why==='hate'){this.end(s,'the hate passed');Folk.note(p,'Let go of the plan against '+q.name);return}
    const T=p.trait;s.prog+=(.05+(T.tact||.5)*.06+s.help.length*.03+(Marks.has(p,'silver')?.03:0)+(Marks.has(p,'genius')?.03:0))*(.6+Math.random()*.8);
    /* helpers */
    if(s.help.length<3&&Math.random()<.16){const c=Doings.pick(Folk.member(t,x=>x!==p&&x!==q&&x.age>=17&&Doings.free(x)&&!s.help.includes(x.id)&&Psyche.like(x,q)<.1&&(Psyche.like(x,p)>.2||(x.trait.greed||.5)>.65)));if(c){if((c.trait.loyalty||.5)>.68&&Psyche.like(c,p)<.35){this.betrayed(s,t,p,q,c);return}s.help.push(c.id);Folk.note(c,'Was drawn into something against '+q.name)}}
    s.heat=.007+s.help.length*.006+(t.watch||0)*.01;if(Math.random()<s.heat){this.betrayed(s,t,p,q,null);return}
    if(s.prog>=1)this.strike(s,t,p,q)},
  betrayed(s,t,p,q,who){this.end(s,'found out');this.stats.foiled++;const v=Folk.tribes.get(q.tribe);if(s.why==='realm'){if(v){Folk.event2(t,v,'A plot of '+this.title(t,p)+' against the life of '+q.name+' of the '+v.name+' was found out.','politics');Migrate.rel(v,t,-22);Migrate.rel(t,v,-6)}return}
    Folk.event(t,(who?who.name+' went to the ruler: ':'It was found out in time: ')+p.name+(s.help.length?' and '+(s.help.length===1?'a helper':s.help.length+' helpers')+' had meant to kill '+q.name+'.':' had meant to kill '+q.name+'.'),'justice');Psyche.bond(q,p,-.9);this.sentence(p,t,q.id===t.chief?'treason':'plot');for(const id of s.help){const h=Folk.byId.get(id);if(h&&h.tribe===t.id)this.sentence(h,t,'violence')}},
  strike(s,t,p,q){const v=Folk.tribes.get(q.tribe)||t,realm=s.why==='realm',luck=Marks.has(q,'lucky')?.25:0,ok=Math.random()<.44+(p.trait.tact||.5)*.24+s.help.length*.06-(q.id===v.chief?.1:0)-luck,known=Math.random()<(ok?.42:.75)-(p.trait.tact||.5)*.2;this.end(s,ok?'done':'failed');const chief=q.id===v.chief,how=s.how==='poison'?'poisoned':s.how==='dart'?'struck by a small dart out of the dark':'stabbed in the night';
    if(ok){this.stats.murders++;q.murder={by:p.id,known};if(chief&&!realm&&known===false||chief&&!realm&&Math.random()<.5){/* the seat is taken over the body */t.usurpedAt=W.time;p.__how='murder';t.__noChoose=1;Folk.die(q,'murdered: '+how,p);t.__noChoose=0;Polity.enthrone(t,p,'murder',q);Folk.event(t,q.name+' was found dead one morning, '+how+'. Before the day was over '+p.name+' sat in the seat.','politics');History.add(t,q.name+' of the '+t.name+' was murdered; '+p.name+' took the seat.','politics')}
      else Folk.die(q,'murdered: '+how,p);
      Folk.note(p,'Killed '+q.name+(known?'':', and no one knows'));Marks.give(p,Folk.kin(p,q)?'kinslayer':'haunted');Psyche.feel(p,'fear',.3);
      if(known&&!(p.id===t.chief)){Folk.event(v,'The hand behind the death of '+q.name+' was '+p.name+(realm?' of the '+t.name:'')+'.','justice');if(!realm)this.sentence(p,t,'murder')}
      if(realm&&known){Migrate.rel(v,t,-60);Migrate.rel(t,v,-10);v.bloodOf={t:t.id,name:q.name,at:W.time};Folk.event2(v,t,'The '+v.name+' know now that '+this.title(t,p)+' of the '+t.name+' had '+q.name+' killed.','politics')}
      for(const c of(q.kids||[]).map(i=>Folk.byId.get(i)))if(c&&known&&!realm){Psyche.bond(c,p,-1);c.avenge=p.id;c.aim='revenge';c.aimed=0;Folk.note(c,'Swore to avenge '+q.name)}}
    else{q.hp=Math.max(.15,q.hp-.3);if(s.how==='poison')Marks.give(q,'poisoned','Survived a poisoned cup');else Marks.give(q,'scarred',s.how==='dart'?'Survived a dart out of the dark':'Survived a knife in the dark');Psyche.feel(q,'fear',.6);if(known){Psyche.bond(q,p,-1);if(realm){Migrate.rel(v,t,-40);Folk.event2(v,t,'Someone tried to kill '+q.name+' of the '+v.name+'. The trail led to the '+t.name+'.','politics')}else{Folk.event(t,p.name+' tried to kill '+q.name+' and was caught.','justice');this.sentence(p,t,chief?'treason':'plot')}}else Folk.event(v,'Someone tried to kill '+q.name+'. No one knows who.','justice')}},
  /* ---------- justice ---------- */
  sentence(p,t,crime){if(!p||p.dead||p.jail||p.tribe!==t.id)return;const C=CRIMES[crime]||CRIMES.theft,ch=Folk.byId.get(t.chief),T=t.rulerTraits||[],L=t.laws||[],G=Doings.has(t,'gaol'),e=t.era||1;this.stats.trials++;t.crime=(t.crime||0)+.5;
    if(p.id===t.chief)return;const like=ch?Psyche.like(ch,p):0,soft=(T.includes('just')?-.05:0)+(T.includes('generous')?.2:0)+(T.includes('cruel')?-.4:0)+like*.5+((ch&&ch.trait.kind||.5)-.5)*.5;const o=[['pardon',C.sev<4&&soft>.15?soft*2:0],['fine',C.sev<=2&&e>=2?1.4:0],['gaol',G?1.6+C.sev*.3:0],['banish',C.sev>=1.3?1.1+C.sev*.1:.05],['bond',L.includes('bondage')&&C.sev>=1?1:0],['death',C.sev>=3.5?(L.includes('blood_price')?.5:1.4)*(1-soft):C.sev>=3?.5*(1-soft)*(T.includes('cruel')?2:1):0]],k=(typeof Institutions!=='undefined'&&Institutions.pun(t,C,o),Doings.weigh(o,x=>x[1])||['fine'])[0];
    const by=e>=3||L.includes('elders_judge')?'The judges of '+t.camp.name:ch?ch.name:'The elders',b=p.home&&Settle.byId.get(p.home);Folk.note(p,'Stood before the judges for '+C.name);
    if(k==='pardon'){Folk.event(t,by+' let '+p.name+' go, though everyone knew it was '+C.name+'.','justice');if(typeof Statecraft!=='undefined')Statecraft.mem(t,'commons',-2)}
    else if(k==='fine'){if(b&&b.hh){const v=b.hh.w*.45;b.hh.w-=v;t.treasury=(t.treasury||0)+v*2}Psyche.feel(p,'anger',.3);Doings.say(t,'fine',YEAR,p.name+' paid dearly for '+C.name+' before the judges of '+t.camp.name+'.','justice')}
    else if(k==='gaol'){this.lock(p,t,G,C.sev*DAY*(4+Math.random()*4),crime);Folk.event(t,p.name+' was locked up in the gaol of '+t.camp.name+' for '+C.name+'.','justice')}
    else if(k==='bond'&&typeof Captives!=='undefined'){Captives.bind(p,t,t,'for '+C.name);Folk.event(t,p.name+' lost their freedom for '+C.name+'.','justice')}
    else if(k==='death'){Folk.event(t,by+' found '+p.name+' guilty of '+C.name+'.','justice');Folk.die(p,'put to death for '+C.name)}
    else{Folk.event(t,p.name+' was driven out of '+t.camp.name+' for '+C.name+'.','justice');if(Math.random()<.55||!Journey.exile(p,t)){if(typeof Outlaws!=='undefined')Outlaws.cast(p,t,'driven out for '+C.name)}}},
  lock(p,t,G,dur,crime){p.jail={b:G.id,until:W.time+dur,for:crime,at:W.time};p.carry=0;p.pen=null;p.opus=null;p.insp=null;if(p.role==='chief')return;if(p.sol&&Military.discharge)Military.discharge(t,p);Folk.done(p);p.commit=0},
  free(p,why){p.jail=null;p.inside=0;Folk.done(p);if(why)Folk.note(p,why)},
  cells(t,ppl){for(const p of ppl){const J=p.jail;if(!J)continue;const b=Settle.byId.get(J.b);if(!b||b.abandoned||b.gone){this.free(p,'The gaol fell, and no one stopped them');continue}if(W.time>J.until){this.free(p,'Was let out of the gaol');Psyche.remember(p,'Sat in the gaol of '+t.camp.name,-.4);if((p.trait.loyalty||.5)<.4&&Math.random()<.3&&typeof Outlaws!=='undefined')Outlaws.cast(p,t,'came out of the gaol with nothing');continue}
      if(p.hp>.5&&Math.random()<.012+(p.trait.brave||.5)*.012-(t.watch||[]).length*.01){this.free(p,'Broke out of the gaol');Folk.event(t,p.name+' broke out of the gaol of '+t.camp.name+' by night.','justice');if(typeof Outlaws!=='undefined')Outlaws.cast(p,t,'broke out of the gaol')}}},
  /* what is known about someone, for the panel (the god sees everything) */
  html(p){let s='';if(p.jail)s+='<span>In gaol</span><b>for '+(CRIMES[p.jail.for]||{name:'a crime'}).name+', '+Math.max(1,Math.ceil((p.jail.until-W.time)/DAY))+' more days</b>';if(p.lover){const q=Folk.byId.get(p.lover);if(q)s+='<span>Secret</span><b class="secret">loves '+PeopleUI.who(q.id)+'</b>'}const S=this.of(p);if(S){const q=Folk.byId.get(S.tg);s+='<span>Scheming</span><b class="secret">against '+(q?PeopleUI.who(q.id):S.tgn)+' ('+Math.min(99,Math.round(S.prog*100))+'%'+(S.help.length?', '+S.help.length+' in on it':'')+')</b>'}
    const A=this.list.find(x=>!x.over&&x.tg===p.id);if(A)s+='<span>In danger</span><b class="secret">'+PeopleUI.who(A.by)+' wishes them dead</b>';return s},
};
/* locked up */
Doings.add('jailed',{name:'Sitting in the gaol',commit:10,sit:1,work(p,t,dt){p.thirst=Math.min(p.thirst,.3);if(p.hunger>.45&&t&&t.store>.4){t.store-=.35;p.hunger-=.35}p.energy=Math.min(1,p.energy+dt/DAY*.6);p.warmth=Math.max(p.warmth,.5);if(p.fun!=null)p.fun=Math.min(p.fun,.2);if(p.stT>10)Folk.done(p)},why:p=>'Counts the days.'});
Doings.drive((p,t,c)=>{if(!p.jail)return false;const b=Settle.byId.get(p.jail.b);if(!b||!t){p.jail=null;return false}const d=Settle.door(b);if(Math.hypot(p.x-d[0],p.y-d[1])>1&&p.inside!==b.id){if(p.state==='jailed'&&p.moving)return true;p.inside=0;Folk.set(p,'jailed',d[0],d[1]);if(W.time-p.jail.at>DAY*.4){p.x=d[0];p.y=d[1]}return true}if(p.state!=='jailed'||p.stT>9){Folk.set(p,'jailed');p.inside=b.id}else p.inside=b.id;return true});
/* lovers and plotters meet when others sleep */
Doings.add('tryst',{name:'Meeting someone in secret',commit:14,work(p,t,dt){const q=Folk.byId.get(p.tgt);if(!q||q.dead){Folk.done(p);return}Leisure.joy(p,dt*.03);if(p.stT>15)Folk.done(p)},why:p=>{const q=Folk.byId.get(p.tgt);return q?'No one may know about '+q.name+'.':''}});
Doings.add('whisper',{name:'Whispering in the dark',commit:12,work(p,t){if(p.stT>13)Folk.done(p)},why:p=>{const s=Intrigue.of(p)||Intrigue.list.find(x=>!x.over&&x.help.includes(p.id));return s?'It is about '+s.tgn+'.':''}});
Doings.drive((p,t,c)=>{if(!t||!c||!(p.lover||p.id===t.chief||p.bonds)||!Doings.free(p)||p.hunger>.6||p.thirst>.55||c.storm)return false;if((p.state==='tryst'||p.state==='whisper')&&p.stT<13)return true;if(c.hr<21||c.hr>23.4||p.metD===Math.floor(W.time/DAY)||p.energy<.15)return false;p.metD=Math.floor(W.time/DAY);
  if(p.lover&&Math.random()<.35){const q=Folk.byId.get(p.lover);if(q&&Doings.free(q)&&Math.hypot(q.x-p.x,q.y-p.y)<24){const s=Doings.spot(t.camp.x,t.camp.y,6,10);if(s){q.metD=p.metD;q.inside=0;p.inside=0;Folk.set(p,'tryst',s[0],s[1]);p.tgt=q.id;Folk.set(q,'tryst',s[0]+.5,s[1]+.1);q.tgt=p.id;return true}}}
  const S=Intrigue.of(p);if(S&&S.help.length&&Math.random()<.5){const s=Doings.spot(t.camp.x,t.camp.y,5,9);if(s){p.inside=0;Folk.set(p,'whisper',s[0],s[1]);S.help.forEach((id,i)=>{const h=Folk.byId.get(id);if(h&&Doings.free(h)&&Math.hypot(h.x-s[0],h.y-s[1])<26){h.inside=0;h.metD=p.metD;Folk.set(h,'whisper',s[0]+Math.cos(i*2+1)*.7,s[1]+Math.sin(i*2+1)*.45)}});return true}}
  return false});
/* thieves caught in the old way go before the judges now; murder in another's house is a reason for war */
{const X=Journey.exile;Journey.exile=function(p,t){if(!p.__sent&&p.thief>=3&&Doings.has(t,'gaol')){p.__sent=1;Intrigue.sentence(p,t,'theft');p.__sent=0;p.thief=1;return false}return X.call(this,p,t)};
 const M=War.motive;War.motive=function(a,b){const m=M.call(this,a,b);if(m&&a.bloodOf&&a.bloodOf.t===b.id&&W.time-a.bloodOf.at<YEAR*6&&m.goal!=='freedom'){m.score+=28;if(m.score>=50){m.goal='justice'}}return m};
 const D=War.declare;War.declare=function(a,b,goal,m){const w=D.apply(this,arguments);if(w&&goal==='justice')a.bloodOf=null;return w};
 WAR_GOALS.justice={name:'war of revenge for a murder',won:'had their revenge for a murder done in the dark'};
 const N=Town.need;Town.need=function(t,ppl,mine){const r=N.apply(this,arguments);if(r)return r;if(!/^(village|permanent)$/.test(t.camp.kind)||(t.era||1)<3||mine.some(b=>b.kind==='gaol')||t.noSite&&t.noSite.gaol&&W.time-t.noSite.gaol<YEAR*1.5)return null;return ppl.length>=36&&(t.crime||0)>=5?{kind:'gaol',why:'thieves and killers can no longer simply be sent away'}:null}}
DV.on('worldReset',()=>Intrigue.reset());
DV.on('simStep',sd=>{if(!W||!Folk.tribes||!Env.G)return;Intrigue.acc+=sd;if(Intrigue.acc>=DAY){Intrigue.acc=0;Intrigue.daily()}});

;
