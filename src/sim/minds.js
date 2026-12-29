/* ---- src/sim/minds.js ---- */
'use strict';
/* ===== What makes one person unlike another, and what breaks and lifts them =====
   Marks        what someone is born with (quick, strong, a genius, sickly, barren...), and what life leaves on them
                (a scar, a lame leg, the horrors of war, a taste for drink). Inborn marks pass from parent to child. Every
                mark does something: in the walk, in a fight, at work, in the cradle, at the sickbed (MARKS.mod).
   Breaking     a person can carry only so much. Hunger, grief, fear and lonely days add up; below a line the mind gives
                way: small things first (sulking, bingeing, insults), worse further down (smashing, running wild, a
                stupor), and at the very bottom a blind rage. Afterwards comes a calm, for a while.
   Inspiration  happy people have days when everything succeeds: a frenzy of work, a hunter who cannot miss, a tongue of
                gold, a craftsman with something in mind that has never been made (relics.js), a song (letters.js). */
const MARKS={
  /* born */
  quick:{name:'Quick',txt:'walks and runs faster than others',born:3,mod:{spd:1.18}},slow:{name:'Slow of foot',txt:'never in a hurry',born:2,mod:{spd:.87}},
  strong:{name:'Strong as an ox',txt:'hits harder, carries more',born:3,mod:{fight:1.3,work:1.12}},frail:{name:'Frail',txt:'falls ill easily',born:3,mod:{fight:.8,sick:1.7}},
  giant:{name:'A giant',txt:'a head taller than anyone, and as strong as two',born:.6,mod:{fight:1.55,spd:.95,work:1.1,size:1.24}},small:{name:'Small',txt:'half a head shorter than others, hard to hit',born:1.5,mod:{fight:.88,size:.86}},
  genius:{name:'Brilliant',txt:'thinks further than the wise of the people',born:1,mod:{lore:1}},dull:{name:'Slow-witted',txt:'learns little, worries less',born:1.4,mod:{lore:-.2,joy:.05}},
  deft:{name:'Deft hands',txt:'what they make is made well',born:2.2,mod:{craft:1,work:1.1}},green:{name:'Green fingers',txt:'whatever they plant grows',born:2,mod:{farm:1.25}},
  fair:{name:'Beautiful',txt:'many want to marry them',born:2.4,mod:{love:.35}},plain:{name:'Hard to look at',txt:'love comes to them slowly',born:1.6,mod:{love:-.22}},
  hale:{name:'Never ill',txt:'fevers pass them by',born:2,mod:{sick:.3}},longlived:{name:'Of a long-lived line',txt:'grows older than others',born:1.6,mod:{life:.5}},
  fertile:{name:'Blessed with children',txt:'has many children',born:1.5,mod:{fert:1}},barren:{name:'Childless',txt:'cannot have children',born:1.2,mod:{fert:-1}},
  lucky:{name:'Lucky',txt:'comes through what would kill another',born:1.3,mod:{luck:1}},silver:{name:'Silver-tongued',txt:'talks anyone round',born:1.8,mod:{talk:1}},
  beastfriend:{name:'Friend of beasts',txt:'animals do not fear them',born:1.3,mod:{beast:1}},nightowl:{name:'Night owl',txt:'awake when others sleep, tired by day',born:1,mod:{}},
  gloomy:{name:'Gloomy',txt:'sees the dark side first',born:2.2,mod:{joy:-.09}},sunny:{name:'Sunny',txt:'hard to sadden',born:2.4,mod:{joy:.09}},iron:{name:'Iron nerves',txt:'nothing breaks them',born:1.2,mod:{nerve:.16}},thin:{name:'Thin-skinned',txt:'breaks easily',born:1.6,mod:{nerve:-.09}},
  /* made by life */
  scarred:{name:'Scarred',txt:'wears the marks of a wound',mod:{fight:1.05,love:-.05}},lame:{name:'Lame',txt:'a wound that healed badly',mod:{spd:.78,fight:.85}},oneeyed:{name:'One-eyed',txt:'lost an eye',mod:{fight:.86,work:.95}},
  haunted:{name:'War-haunted',txt:'sees the battle again at night',mod:{joy:-.08,nerve:-.05,fight:.95}},steeled:{name:'Steeled',txt:'has been through the worst and stands',mod:{nerve:.12,fight:1.1}},
  drinker:{name:'A drinker',txt:'cannot pass the alehouse',mod:{work:.88}},broken:{name:'Broken',txt:'never quite came back from the dark days',mod:{joy:-.1,work:.85}},
  survivor:{name:'Came through the plague',txt:'the sickness cannot take them again',mod:{sick:.5}},kinslayer:{name:'Kinslayer',txt:'killed one of their own; no one forgets it',mod:{love:-.3,joy:-.05}},
  revered:{name:'Revered',txt:'people come from far to hear them',mod:{talk:.6,joy:.05}},poisoned:{name:'Weakened by poison',txt:'lived, but was never as strong again',mod:{fight:.75,work:.8,sick:1.4}},
  freed:{name:'Freed',txt:'was once held captive',mod:{}},champion:{name:'Champion',txt:'won the games before the whole people',mod:{fight:1.12,love:.1}},hexbitten:{name:'Touched by the dark',txt:'something bit them, and they lived',mod:{joy:-.04}},
};
const Marks={
  BORN:Object.keys(MARKS).filter(k=>MARKS[k].born),
  against:{quick:'slow',strong:'frail',giant:'small',genius:'dull',fair:'plain',hale:'frail',fertile:'barren',gloomy:'sunny',iron:'thin'},
  clash(L,k){return L.some(q=>q===k||this.against[q]===k||this.against[k]===q)},
  of(p){if(p.marks)return p.marks;const L=p.marks=[],m=Folk.byId.get(p.mother),f=Folk.byId.get(p.father);
    for(const a of[m,f])if(a&&a.marks)for(const k of a.marks)if(MARKS[k]&&MARKS[k].born&&Math.random()<(k==='fertile'?.25:.4)&&!this.clash(L,k)&&L.length<3)L.push(k);
    if(Math.random()<.3-.1*L.length){const k=Doings.weigh(this.BORN,q=>MARKS[q].born);if(!this.clash(L,k))L.push(k)}return L},
  /* the blessed with children live on the same land and nurse as long as others: until V101 they bore without regard to either, and as the mark
     runs in families a third of the women of an old world had it, and the land filled far beyond what it carries */
  room(t){return typeof Landfull!=='undefined'?Landfull.births(t):1},
  rested(w,t){const r=this.room(t);let y=99;for(const id of w.kids){const k=Folk.byId.get(id);if(k&&k.age<y)y=k.age}return y>=1.2+(r<1?Math.min(12,1.5/r-1.5):0)},
  has(p,k){return!!p.marks&&p.marks.includes(k)},
  /* a number made of all of someone's marks: factors multiply, the rest add up */
  mul(p,k){const L=p.marks;if(!L||!L.length)return 1;let v=1;for(const q of L){const m=MARKS[q]&&MARKS[q].mod[k];if(m)v*=m}return v},
  sum(p,k){const L=p.marks;if(!L||!L.length)return 0;let v=0;for(const q of L){const m=MARKS[q]&&MARKS[q].mod[k];if(m)v+=m}return v},
  give(p,k,why){this.of(p);if(!MARKS[k]||p.marks.includes(k))return false;p.marks.push(k);if(p.marks.length>7)p.marks.splice(p.marks.findIndex(q=>!MARKS[q]||!MARKS[q].born)>=0?p.marks.findIndex(q=>!MARKS[q]||!MARKS[q].born):0,1);if(why)Folk.note(p,why);return true},
  drop(p,k){if(p.marks)p.marks=p.marks.filter(q=>q!==k)},
  html(p){const L=(p.marks||[]).filter(k=>MARKS[k]);return L.length?'<span>Marks</span><b>'+L.map(k=>'<span class="mark" title="'+MARKS[k].txt+'">'+MARKS[k].name+'</span>').join(' ')+'</b>':''},
};
/* ---------- the breaks ---------- */
const BREAKS={
  sulk:{lv:1,name:'Shut away',w:p=>1.2-(p.trait.temper||.5),dur:.6,say:p=>'will not speak to anyone',state:'sulk'},
  binge:{lv:1,name:'Eating without end',w:(p,t)=>t&&t.store>t.members.size*1.5?.8+(p.trait.greed||.5)*.6:0,dur:.35,say:p=>'eats the store as if there were no tomorrow',state:'binge'},
  insult:{lv:1,name:'Insulting everyone',w:p=>(p.trait.temper||.5)*1.4+(1-(p.trait.tact||.5))*.7-.5,dur:.3,say:p=>'goes from one to the next with insults',state:'insult'},
  daze:{lv:1,name:'Wandering in a daze',w:p=>.8,dur:.5,say:p=>'walks about and hears no one',state:'daze'},
  smash:{lv:2,name:'Smashing things',w:p=>(p.trait.temper||.5)*1.5,dur:.18,say:p=>'smashes whatever stands in reach',state:'smash'},
  graveside:{lv:2,name:'Living among the graves',w:(p,t)=>(p.mood.grief||0)*2.4,dur:.8,say:p=>'will not leave the graves',state:'graveside'},
  wild:{lv:2,name:'Run wild',w:p=>.25+(1-(p.trait.loyalty||.5))*.9,dur:3,say:p=>'has run off into the wild',state:'runwild'},
  stupor:{lv:3,name:'In a stupor',w:p=>1.1,dur:1.4,say:p=>'lies with open eyes and answers no one',state:'stupor'},
  berserk:{lv:3,name:'In a blind rage',w:p=>.2+(p.trait.temper||.5)*1.3+(p.trait.brave||.5)*.3,dur:.12,say:p=>'went for whoever was nearest, in a blind rage',state:'berserk'},
};
const INSPIRED={
  work:{name:'Inspired: a frenzy of work',dur:2,w:p=>1,txt:'works like three people'},
  hunt:{name:'Inspired: cannot miss',dur:2,w:p=>/hunter|chief/.test(p.role)||p.sol?1.6:0,txt:'every throw finds its mark'},
  talk:{name:'Inspired: a golden tongue',dur:2,w:p=>.3+(p.trait.tact||.5)*.8,txt:'could make peace between fire and water'},
  heal:{name:'Inspired: healing hands',dur:2,w:p=>p.role==='shaman'||(p.trait.kind||.5)>.7?1.2:0,txt:'makes the sick feel better wherever they pass'},
  make:{name:'Inspired: something never made before',dur:3,w:p=>(p.skill.craft||0)>.35||/smith|potter|toolmaker|builder|miner/.test(p.role)?1.5:.15,txt:'has a thing in mind that no one ever made'},
  song:{name:'Inspired: a song is coming',dur:2,w:p=>.35+(p.trait.curiosity||.5)*.5,txt:'hums and beats time and hears nothing else'},
};
const Minds={
  acc:0,broke:0,rose:0,
  reset(){this.acc=0;this.broke=0;this.rose=0},
  /* how near the edge: the line lies higher for the thin-skinned, lower for those with iron nerves */
  line(p){return.3+((p.trait.temper||.5)-.5)*.08-((p.trait.brave||.5)-.5)*.08-Marks.sum(p,'nerve')},
  risk(p){const h=p.mood?p.mood.h:.6,L=this.line(p);return h<L-.2?3:h<L-.1?2:h<L?1:0},
  daily(){for(const p of Folk.list.slice()){if(p.dead)continue;Psyche.of(p);Marks.of(p);if(p.fun==null)p.fun=.6;p.fun=p.age<5?Math.max(.55,p.fun):Math.max(0,p.fun-.046);const m=p.mood,d=.5;
      m.h=cl(m.h+(p.fun-.45)*.016+Marks.sum(p,'joy')*.09);
      /* what wounds leave behind */
      if(p.hp<.3&&(p.bleed>.02||p.hurtBy)&&!p.scT&&Math.random()<.35){p.scT=W.time;const k=Doings.weigh(['scarred','lame','oneeyed'],q=>({scarred:5,lame:1.5,oneeyed:1})[q]);if(Marks.give(p,k,k==='lame'?'A wound healed badly: walks with a limp':k==='oneeyed'?'Lost an eye':'Carries a scar'))this.scars=(this.scars||0)+1}else if(p.hp>.9)p.scT=0;
      if(p.age<13){continue}
      if(p.brk){if(W.time>p.brk.until)this.recover(p);continue}
      if(p.insp&&W.time>p.insp.until)p.insp=null;
      if(!Doings.free(p)||W.time<(p.calmT||0))continue;
      if((m.fear||0)>.55&&p.fights>=2&&Math.random()<.012)Marks.give(p,p.trait.brave>.62?'steeled':'haunted',p.trait.brave>.62?'War has made them hard':'The war came home with them');
      const r=this.risk(p);if(r&&Math.random()<(r===3?.16:r===2?.07:.03)){this.snap(p,r);continue}
      if(!p.insp&&m.h>.66&&Math.random()<.004+(m.h-.66)*.03)this.lift(p)}},
  /* the mind gives way */
  snap(p,lv,kind){const t=Folk.tribes.get(p.tribe)||null,c=Object.keys(BREAKS).filter(k=>BREAKS[k].lv===Math.max(1,lv-(Math.random()<.35?1:0))),k=kind||Doings.weigh(c,q=>BREAKS[q].w(p,t));if(!k)return false;const B=BREAKS[k];
    const M=p.mem&&p.mem.filter(x=>x.v<0).sort((a,b)=>a.v-b.v)[0],why=p.hunger>.7?'Hunger':M?M.text:p.mood.grief>.4?'Grief':p.mood.fear>.4?'Fear':p.fun<.15?'Endless days of toil':'It had all been too much';
    p.brk={k,at:W.time,until:W.time+B.dur*DAY*(.7+Math.random()*.6),why};p.insp=null;this.broke++;Folk.note(p,'Broke down: '+B.name.toLowerCase()+' ('+why.charAt(0).toLowerCase()+why.slice(1)+')');p.commit=0;p.think=0;p.carry=0;
    if(t&&(B.lv>=2||t.members.size<28))Folk.event(t,p.name+' '+B.say(p)+'. '+why+(/[.!?]$/.test(why)?'':'.'),B.lv>=3?'tragedy':'life');return true},
  recover(p){const B=BREAKS[p.brk.k]||{lv:1},t=Folk.tribes.get(p.tribe);p.brk=null;p.calmT=W.time+DAY*(4+B.lv*2);if(p.mood){p.mood.h=Math.max(p.mood.h,.42);p.mood.grief*=.5;p.mood.anger*=.3;p.mood.fear*=.6}Psyche.remember(p,'Came back to themselves after dark days',.25);if(B.lv===3&&Math.random()<.18)Marks.give(p,Math.random()<.5?'broken':'steeled');Folk.done(p);p.state='idle';
    if(t&&typeof Letters!=='undefined'&&Math.random()<.1)this.lift(p,'song')},
  lift(p,kind){const t=Folk.tribes.get(p.tribe),k=kind||Doings.weigh(Object.keys(INSPIRED),q=>INSPIRED[q].w(p));if(!k)return false;p.insp={k,until:W.time+INSPIRED[k].dur*DAY};this.rose++;Folk.note(p,'Woke with a light in the eyes: '+INSPIRED[k].txt);if(t&&t.members.size<22)Doings.say(t,'insp',DAY*3,p.name+' '+INSPIRED[k].txt+'.');return true},
  on(p,k){return!!p.insp&&p.insp.k===k&&W.time<p.insp.until},
  words(p){let s='';if(p.brk)s+='<span>Mind</span><b style="color:#ff8a6a">'+BREAKS[p.brk.k].name+'</b>';else{const r=p.mood&&p.age>=13?this.risk(p):0;if(r)s+='<span>Mind</span><b style="color:#e0b45a">'+['','on edge','close to breaking','about to break'][r]+'</b>'}if(p.insp)s+='<span>Mind</span><b style="color:#9fe0a0">'+INSPIRED[p.insp.k].name+'</b>';return s+(p.fun!=null&&p.age>=5?'<span>Leisure</span>'+PeopleUI.bar(p.fun,'#d79be0'):'')},
};
/* ---------- the states of a broken mind ---------- */
Doings.add('sulk',{name:'Shut away at home',commit:20,sit:1,why:p=>p.brk?p.brk.why+'. Wants to see no one.':''});
Doings.add('binge',{name:'Eating without end',commit:14,sit:1,work(p,t,dt){if(t){const k=Math.min(t.store,dt*.09);t.store-=k;p.hunger=Math.max(0,p.hunger-k)}if(p.stT>14)Folk.done(p)},why:p=>'Eats to forget.'});
Doings.add('insult',{name:'Picking quarrels',commit:9,work(p,t){const q=Folk.byId.get(p.tgt);if(!q||q.dead){Folk.done(p);return}p.tx=q.x;p.ty=q.y;if(Folk.arrived(p,1)){if(p.stT>2.5){Psyche.bond(q,p,-.22);Psyche.feel(q,'anger',.18);Psyche.feel(q,'grief',.05);if(q.age>=15&&(q.trait.temper||.5)>.62&&Math.random()<.3)q.quar=p.id;Folk.done(p)}}else if(p.stT>9)Folk.done(p)},why:p=>'Has had enough of everyone, and says so.'});
Doings.add('daze',{name:'Wandering in a daze',commit:9,work(p){if(Folk.arrived(p,.6)||p.stT>12)Folk.done(p)},why:p=>'Does not know where they are going.'});
Doings.add('smash',{name:'Smashing things',commit:12,work(p,t){const b=Settle.byId.get(p.tgt);if(!b||b.gone||b.abandoned){Folk.done(p);return}if(Folk.arrived(p,1.3)){if(p.cool<=0){p.cool=1.6;p.lunge=.35;p.atk='melee';p.atkT=W.time;b.dmg=Math.min(.9,(b.dmg||0)+.07);if(typeof FX!=='undefined'&&FX.dust)FX.dust(b.x,b.y,.4)}if(p.stT>9)Folk.done(p)}else if(p.stT>14)Folk.done(p)},why:p=>'Something has to break.'});
Doings.add('graveside',{name:'Sitting by the graves',commit:30,sit:1,why:p=>'Would rather be with the dead.'});
Doings.add('runwild',{name:'Living wild',commit:14,work(p){if(Folk.arrived(p,.8)||p.stT>18)Folk.done(p)},why:p=>'Has turned away from people.'});
Doings.add('stupor',{name:'Lying in a stupor',commit:40,sit:1,why:p=>'Nothing reaches them.'});
Doings.add('berserk',{name:'In a blind rage',commit:4,work(p,t){const q=Folk.byId.get(p.tgt);if(!q||q.dead||q.inside){Folk.done(p);return}p.tx=q.x;p.ty=q.y;p.run=1;if(Math.hypot(q.x-p.x,q.y-p.y)<1.1&&p.cool<=0){p.cool=1.5;p.lunge=.35;p.atk='melee';p.atkT=W.time;const v=(.06+Math.random()*.12)*Marks.mul(p,'fight');q.hp-=v;q.hit=.35;q.bleed=(q.bleed||0)+v*.4;q.hurtBy='murdered by '+p.name+' in a blind rage';Psyche.bond(q,p,-.4);
    if(q.hp<=0){Folk.die(q,'murdered by '+p.name+' in a blind rage',p);Marks.give(p,Folk.kin(p,q)?'kinslayer':'haunted');p.fame=Math.max(-1,(p.fame||0)-.6);if(p.brk)p.brk.until=0}
    /* the others hold the raging one down */
    let hold=0;Folk.near(p,2.4,o=>{if(o.age>=16&&o.hp>.4&&!o.inside)hold++});if(hold>=3&&Math.random()<.35){p.hp=Math.max(.12,p.hp-.1);if(p.brk)p.brk.until=0;Folk.done(p)}}},why:p=>'Sees only enemies.'});
Doings.drive((p,t,c)=>{const b=p.brk;if(!b)return false;if(W.time>b.until){Minds.recover(p);return false}
  /* the body still asks for water and food; only the raging do not hear it */
  if(b.k!=='berserk'&&(p.thirst>.62||p.hunger>.8||c.night&&b.k!=='runwild'&&b.k!=='wild'||p.state==='drink'&&p.stT<1.6||p.state==='eat'&&p.stT<1.3||p.state==='seekWater'&&p.stT<30))return false;
  const s=BREAKS[b.k].state;if(p.state===s&&p.stT<(COMMIT[s]||0))return true;const h=p.home&&Settle.byId.get(p.home),C=t&&t.camp;
  switch(b.k){
    case'sulk':case'stupor':{const d=h&&h.done?Settle.door(h):[p.x,p.y];if(Math.hypot(d[0]-p.x,d[1]-p.y)>.8&&b.k==='sulk'&&p.stT>1){Folk.set(p,s,d[0],d[1])}else{Folk.set(p,s);if(h&&h.done&&Math.hypot(d[0]-p.x,d[1]-p.y)<.8)p.inside=h.id}return true}
    case'binge':if(!C||t.store<1){b.until=0;return false}Folk.set(p,s,C.x+(Math.random()-.5),C.y+(Math.random()-.5)*.6);return true;
    case'insult':{const q=Folk.closest(p,14,q=>q.age>=10&&!q.inside&&q.id!==b.last);if(!q){Folk.set(p,'daze',p.x+(Math.random()-.5)*6,p.y+(Math.random()-.5)*4);return true}b.last=q.id;Folk.set(p,s,q.x,q.y);p.tgt=q.id;return true}
    case'daze':{const q=Doings.spot(C?C.x:p.x,C?C.y:p.y,2,9);if(q)Folk.set(p,s,q[0],q[1]);return!!q}
    case'smash':{const L=t?Settle.of(t).filter(x=>x.done&&!x.abandoned&&!x.natural&&x.kind!=='field'&&Math.hypot(x.x-p.x,x.y-p.y)<14):[];const x=Doings.pick(L);if(!x){b.k='daze';return false}const d=Settle.door(x);Folk.set(p,s,d[0],d[1],1);p.tgt=x.id;return true}
    case'graveside':{const g=t&&(t.graves||[]).slice(-1)[0]||t&&Settle.of(t).find(x=>x.kind==='burial_mound'&&x.done);const q=g&&Doings.spot(g.x,g.y,.8,1.8);if(!q){b.k='sulk';return false}Folk.set(p,s,q[0],q[1]);return true}
    case'wild':{const q=Doings.spot(p.x,p.y,5,13);if(!q)return false;if(C&&Math.hypot(q[0]-C.x,q[1]-C.y)<Math.hypot(p.x-C.x,p.y-C.y)&&Math.hypot(p.x-C.x,p.y-C.y)<22&&Math.random()<.7)return true;if(p.hunger>.4){Folk.forage(p,t);return true}if(C&&Math.hypot(p.x-C.x,p.y-C.y)>30){b.until=0;return false}Folk.set(p,s,q[0],q[1]);return true}
    case'berserk':{const q=Folk.closest(p,9,q=>!q.inside&&q.age>=6);if(!q){b.until=0;return false}Folk.set(p,s,q.x,q.y,1);p.tgt=q.id;return true}}
  return false});
DV.on('worldReset',()=>Minds.reset());
DV.on('simStep',sd=>{if(!W||!Folk.tribes||!Env.G)return;Minds.acc+=sd;if(Minds.acc>=DAY/2){Minds.acc=0;Minds.daily()}});
/* ---------- what the marks and the moods do ---------- */
const WORKING=/^(chop|quarry|mine|mineGold|pan|digClay|reeds|build|till|sow|harvest|craft|pots|arms|smelt|forge|goldwork|fence|shipbuild|delve|gather|write|milk|shear)$/;
{const M=Folk.move;Folk.move=function(p,dt){const k=p.marks&&p.marks.length?Marks.mul(p,'spd'):1;return M.call(this,p,k===1?dt:dt*k)};
 const K=Folk.work;Folk.work=function(p,dt){if(p.marks&&WORKING.test(p.state)){let k=Marks.mul(p,'work');if(/^(till|sow|harvest)$/.test(p.state))k*=Marks.mul(p,'farm');if(p.insp&&p.insp.k==='work')k*=2.2;if(p.brk)k*=.5;if(k!==1)dt*=k}return K.call(this,p,dt)};
 const S=War.str;War.str=function(p,t){return S.call(this,p,t)*Marks.mul(p,'fight')*(Minds.on(p,'hunt')?1.15:1)};
 const B=Military.blow;Military.blow=function(p,q,shot){const r=B.call(this,p,q,shot);r[1]*=Marks.mul(p,'fight');if(Minds.on(p,'hunt'))r[0]+=.25;if(Marks.has(q,'small'))r[0]-=.05;return r};
 const L=Tech.lore;Tech.lore=function(t,ppl){let g=0;for(const p of ppl||Folk.member(t))if(p.marks&&p.age>=15)g+=Marks.sum(p,'lore');return L.call(this,t,ppl)*(1+cl(g,-1,3)*.09)};
 const U=Psyche.suit;Psyche.suit=function(p,q){return cl(U.call(this,p,q)+(q.marks?Marks.sum(q,'love'):0)+(q.marks&&Marks.has(q,'silver')?.08:0),-1,1)};
 /* the sick, the lucky, the long-lived */
 const N=Folk.needs;Folk.needs=function(p,dt){N.call(this,p,dt);if(p.dead||!p.marks||!p.marks.length)return;if(p.sick>0){const s=Marks.mul(p,'sick');if(s<1)p.sick=Math.max(.001,p.sick-dt/DAY*.35*(1-s));else if(s>1)p.sick+=dt/DAY*.07*(s-1)}};
 const D=Folk.die;Folk.die=function(p,cause,killer){if(!p.dead&&p.marks&&p.marks.length){if(cause==='old age'&&Marks.has(p,'longlived')&&p.age<104&&Math.random()<.6)return;
     if(Marks.has(p,'lucky')&&/^(fever|cold|illness|wounds)$/.test(cause)&&Math.random()<.5){p.hp=Math.max(p.hp,.3);p.sick=0;p.bleed=0;p.warmth=Math.max(p.warmth,.4);Folk.note(p,'Should have died of '+(cause==='cold'?'the cold':cause==='illness'?'an illness':cause)+', and did not');return}}return D.call(this,p,cause,killer)};
 if(typeof Plague!=='undefined'&&Plague.recover){const R=Plague.recover;Plague.recover=function(p){const r=R.apply(this,arguments);if(p&&!p.dead&&Math.random()<.25)Marks.give(p,'survivor','Came through the sickness');return r}}
 /* cradles: the blessed and the childless */
 const T=Folk.tribeTick;Folk.tribeTick=function(t){T.call(this,t);if(t.gone)return;for(const id of t.members){const w=this.byId.get(id);if(!w||w.sex!=='F'||!w.marks||!w.marks.length)continue;const f=Marks.sum(w,'fert')+(w.partner&&Folk.byId.get(w.partner)&&Marks.has(Folk.byId.get(w.partner),'barren')?-1:0);
     if(f<0&&w.preg>0&&w.preg<.3){w.preg=0;if(w.life[w.life.length-1]&&/expecting/.test(w.life[w.life.length-1]))w.life.pop()}else if(f>0&&!w.preg&&w.partner&&w.age>=16&&w.age<44&&w.hunger<.5&&Math.random()<.02*Marks.room(t)&&Marks.rested(w,t))w.preg=.001}};
 /* a hunter's day of days */
 const H=Folk.hunt;Folk.hunt=function(p,t,dt){if(Minds.on(p,'hunt')){const s=p.skill.hunt;p.skill.hunt=Math.min(1.6,s+.6);H.call(this,p,t,dt);p.skill.hunt=Math.max(0,p.skill.hunt-.6)}else H.call(this,p,t,dt)}}
/* healing hands, a golden tongue: twice a day, for the people round them */
DV.on('simStep',sd=>{Minds.hAcc=(Minds.hAcc||0)+sd;if(Minds.hAcc<DAY/6)return;Minds.hAcc=0;for(const p of Folk.list){if(!p.insp||p.dead)continue;if(p.insp.k==='heal')Folk.near(p,5,q=>{if(q.sick)q.sick=Math.max(.001,q.sick-.12);q.hp=Math.min(1,q.hp+.06)});else if(p.insp.k==='talk'){Folk.near(p,5,q=>{if(q.mood){q.mood.anger*=.7;Psyche.feel(q,'joy',.03)}});const t=Folk.tribes.get(p.tribe);if(t&&t.rel&&(p.id===t.chief||Math.random()<.1))for(const id in t.rel)if(Folk.tribes.has(+id)&&t.rel[id]<40){t.rel[id]+=1;const o=Folk.tribes.get(+id);if(o.rel)o.rel[t.id]=Math.min(100,(o.rel[t.id]||0)+1)}}}});

;
