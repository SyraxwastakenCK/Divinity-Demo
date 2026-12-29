/* ---- src/sim/encounters.js ---- */
'use strict';
/* ===== Encounters: people and wild animals =====
   Neither side does the other's bidding, and what happens depends on who meets whom, where and in what state.
     keeping apart   game notices people by eye, ear and nose like any hunter (instinct.js) and lets them no nearer than
                     its own experience of them allows: shy where it is hunted, almost tame where it is left alone
     warnings        a bear surprised at close quarters, a mother with young, a bison crowded too much first shows what it
                     could do: it stands, roars, rushes and stops short. Whoever backs off goes home; whoever does not
                     may be struck down
     manhunt         a hunter that is starving, lame or has done it before may take a lone person, a child first. It weighs
                     hunger and habit against numbers, fire, dogs and daylight. Seen in time, a shout brings others with
                     spears, and it usually breaks off
     wounds          are not over with the fight: they bleed, lame for days, fester into fever
     the foe         an animal that killed one of them gets a name, and the hunters go after that one animal until it is
                     dead or forgotten
     raids           by night bears, raccoons and foxes come for the stores, wolves and lions for the pens, boar, deer and
                     hares for the fields. Watchmen, towers, fences, dogs and people awake stop most of them; one that
                     got its fill comes back
     the kill of another   three hunters with spears can drive wolves or a lion off a carcass and take the meat
     stampede        who stands in the way of a bolting herd is trampled
     dogs            wolves that live off a camp's refuse lose their fear; a pup is brought in and raised, and its young
                     are dogs: they eat scraps, bark at what comes by night, go out with the hunters and hold the quarry */
Object.assign(STATE_LABEL,{manhunt:'Stalking a person',bluff:'Threatening, standing its ground',raid:'Raiding a camp'});
SP('dog','Dog',Object.assign({},DOM,{tameOnly:1,kind:'dog',anims:{M:'dog',juv:'dog_pup'},breeds:{hound:{M:'hound',juv:'hound_pup'}},diet:'omnivore',food:{carrion:1,insects:.1,fruit:.1},hunts:{rabbit:1,hare:1,deer:1,fawn:1,boar:.6,goat:.5,sheep:.5,squirrel:.4},huntAt:2,h:.5,mass:1.5,speed:1.05,run:3.5,endure:14,vision:9,hunger:.35,thirst:.6,life:5,mature:.4,gest:.16,breed:[0,1,2,3],litter:[1,4],cool:.8,cold:-.1,heat:.95,aggr:.5,reach:2,ford:1,hab:{grass:1,forest:1,taiga:1,savanna:1},products:['guarding','hunting'],dens:0}));
const FOE_NAMES=['Old Scar','the Grey Death','Red Jaw','the Night Walker','Bone Breaker','the Silent One','Black Tooth','the Limping One','the Shadow by the Water','One Ear'];
const RAID={brown_bear:{store:1,pen:.5},black_bear:{store:1},raccoon:{store:1.2},red_fox:{store:.7},arctic_fox:{store:.7},badger:{store:.4},wolf:{pen:1},arctic_wolf:{pen:1},lion:{pen:1},boar:{field:1.3},deer:{field:.9},hare:{field:.8},rabbit:{field:.8},goat:{field:.6},sheep:{field:.5},bison:{field:.5},horse_spotted:{field:.4},horse_saddled:{field:.4}};
const Encounters={
  rT:0,sT:0,
  stat(k){const S=Folk.stats.beasts||(Folk.stats.beasts={});S[k]=(S[k]||0)+1},
  nm(b){return b.sp.name.toLowerCase()},
  ev(t,key,txt,every,kind){if(!t)return;const R=t.beastEv||(t.beastEv={});if(W.time-(R[key]||-1e9)<(every||DAY*4))return;R[key]=W.time;Folk.event(t,txt,kind||'hunt')},
  dogs(t){if(!this.dgN||Math.abs(W.time-this.dgT)>2){this.dgT=W.time;this.dgN={};for(const a of Eco.list)if(a.spId==='dog'&&a.owner&&!a.dead)this.dgN[a.owner]=(this.dgN[a.owner]||0)+1}return this.dgN[t.id]||0},
  /* ---------- how game takes the sight of people (from Eco.threat) ---------- */
  scare(a){if(!Folk.cells||!Folk.list.length||a.owner)return null;const sp=a.sp;if(sp.hunts&&sp.mass>=2)return null;   /* the big hunters weigh people up themselves (beasts) */
    const V=Math.min(9,sp.vision*a.g.vision),hum=a.hum||0;let best=null,bd=1e9,eye=null,ed=1e9;
    Folk.near(a,V,(q,d2)=>{if(q.age<6||q.inside||q.state==='sleep')return;const d=Math.sqrt(d2);if(q.state==='tame'&&d>.25)return;   /* a herder moves slowly and calmly among the animals */
      const after=q.state==='hunt'&&!q.stalk,g=Eco.perceive(a,q,d);a.aw=Math.min(1.6,(a.aw||0)+g*.8);if(a.aw<.55&&!(after&&g>.1)&&d>.9)return;
      const f=(2.1+(PREY[a.spId]?1:.2)+Math.min(1,sp.run*.2))*(1-hum*.7)*(after?1.7:q.stalk?.78:1)*(a.hunger>.85?.6:1)*(a.vig>W.time?1.25:1);
      if(d<f){if(d2<bd){bd=d2;best=q}}else if(d2<ed){ed=d2;eye=q}});
    if(best){/* the strong do not simply run */
      if(sp.aggr>.5&&sp.mass>=3&&!Eco.juv(a)&&best.state!=='hunt'&&bd<4.4&&a.hp>.5&&!(a.blT>W.time)&&!sp.hunts){this.bluff(a,best);return null}
      return{x:best.x,y:best.y,id:-1,state:best.state==='hunt'&&best.run?'hunt':'',charge:best.run?1:0,sp:HUMAN,age:99,g:{size:1}}}
    return eye?{eye:1,x:eye.x,y:eye.y,id:-eye.id,state:'',sp:HUMAN}:null},
  /* ---------- the watch over all of it (each step of the peoples) ---------- */
  step(dt){if(!Eco.list||!Eco.ctx)return;for(const t of Folk.tribes.values())t.watching=0;for(const q of Folk.list)if(q.state==='watch'){const t=Folk.tribes.get(q.tribe);if(t)t.watching=1}
    if(!Folk.list.length)return;const now=W.time;
    for(const b of Eco.list){if(b.dead||b.fam)continue;
      if(b.sp.hunts&&b.sp.mass>=2&&!b.owner&&!b.sp.fly){if((b.pxT||0)<=now){b.pxT=now+.5+Math.random()*.3;this.weigh(b)}}
      else if(b.sp.mass>=3.5&&(b.state==='flee'||b.state==='protect')&&b.v>1.1&&b.moving)this.trample(b)}
    if((this.rT+=dt)>=2){this.rT=0;const hr=hourAt(),dark=hr<5.5||hr>20,dusk=hr<7||hr>18.5;for(const t of Folk.tribes.values()){if(t.camp&&!t.moving&&dusk)this.raids(t,dark);this.camp(t)}}},
  /* a hunter and the people it has come across */
  weigh(b){const st=b.state;if(st==='manhunt'||st==='bluff'||st==='raid'||st==='hibernate'||st==='down'||st==='flee')return;const L=[];Folk.near(b,7,(q,d2)=>{if(!q.dead&&!q.inside&&q.state!=='carried')L.push([q,Math.sqrt(d2)])});if(!L.length)return;
    L.sort((x,y)=>x[1]-y[1]);const night=Folk.ctx?Folk.ctx.night:false;let pick=null,pv=-1e9,near=L[0];
    if(st==='sleep'||st==='rest'){if(near[1]<1.3&&Math.random()<.4){b.state='idle';b.think=0;b.energy=Math.max(b.energy,.3)}else return}
    let arms=0,adults=0;for(const[q,d]of L)if(d<4.2&&q.age>=15&&q.role!=='elder'){adults++;if(q.role==='hunter'||q.role==='chief'||q.role==='warrior'||q.state==='defend')arms++}
    const tp=Folk.tribes.get(near[0].tribe);if(tp&&b.hunger>.7&&(tp.camp.x-b.x)**2+(tp.camp.y-b.y)**2<144)tp.beastAt=W.time;
    let pack=0,cub=null;Eco.near(b,6,a=>{if(a.group&&a.group===b.group&&!Eco.juv(a))pack++;if(a.mother===b.id&&Eco.juv(a)&&Math.hypot(a.x-b.x,a.y-b.y)<4)cub=a});
    /* on a kill: spears in number take it over */
    if(st==='feed'||st==='scavenge'){if(near[1]<3.2&&arms>=2+pack&&arms>=3-(b.hp<.6?1:0)){const c=Eco.corpses.find(c=>c.id===b.tgt);Eco.flee(b,near[0]);b.fail=8;Eco.regard(b,-.1);if(c){c.guard=null;if(tp&&c.meat>.3){tp.carcass=c.id;this.stat('robbed');this.ev(tp,'rob','Hunters of the '+tp.name+' drove '+(pack?'a pack of '+Social.pl(this.nm(b)):Social.an(this.nm(b)))+' off a dead '+c.sp.name.toLowerCase()+' and carried the meat home.',DAY*10)}}}return}
    if(cub&&near[1]<3.4&&b.sp.mass>=2&&near[0].age>=5){this.bluff(b,near[0],1);return}
    for(const[q,d]of L){if(q.age<2||q.state==='sleep'&&q.tribe&&tp&&Math.hypot(q.x-tp.camp.x,q.y-tp.camp.y)<5)continue;const kid=q.age<14||q.age>62,t=Folk.tribes.get(q.tribe),dc=t?Math.hypot(q.x-t.camp.x,q.y-t.camp.y):99;
      let n=0;Folk.near(q,3.6,o=>{if(o.age>=15&&!o.inside)n+=o.role==='hunter'||o.role==='chief'||o.role==='warrior'?1.4:1});
      const res=.8+n*.5+(q.age>=15&&!kid?.3:0)+(dc<5.5?.9:0)+(t&&(t.tower||t.watching)&&dc<10?.5:0)+(q.state==='hunt'?.3:0),bold=.1+b.hunger*.85+(b.hum||0)*.35+((b.bold||.5)-.5)*.7+(b.lame>W.time||b.hp<.6?.25:0)+Math.min(3,b.man||0)*.25+pack*.22+(kid?.35:0)+(night?.18:0)+(b.sp.aggr-.6)*.5;
      const v=bold-res-d*.03;if(v>pv){pv=v;pick=q}}
    if(pick&&pv>0&&b.hunger>.55&&!(b.mhT>W.time)){this.stalk(b,pick);return}
    if(near[1]<2.5&&b.sp.aggr>=.6&&!(b.blT>W.time)&&Math.random()<.4){this.bluff(b,near[0]);return}
    if(near[1]<4.6&&st!=='hunt'){const an=Math.atan2(b.y-near[0].y,b.x-near[0].x)+(Math.random()-.5)*.6;if(arms>=2||near[0].state==='hunt'&&near[0].tgt===b.id)Eco.flee(b,near[0]);else Eco.set(b,'shift',b.x+Math.cos(an)*4,b.y+Math.sin(an)*4,.35);b.think=1.2}},
  stalk(b,p){Eco.set(b,'manhunt',p.x,p.y,0);b.tgtP=p.id;b.seen=0;b.charge=0;b.mhS=W.time;b.bite=0;b.mhT=W.time+DAY*.6;this.stat('stalked');
    if(b.group)Eco.near(b,8,a=>{if(a.group===b.group&&!Eco.juv(a)&&a.hunger>.4&&a.state!=='manhunt'){Eco.set(a,'manhunt',p.x,p.y,0);a.tgtP=p.id;a.seen=0;a.charge=0;a.mhS=W.time;a.bite=.5;a.mhT=W.time+DAY*.6}})},
  bluff(b,p,real){Eco.set(b,'bluff',p.x,p.y,0);b.tgtP=p.id;b.blS=W.time;b.blT=W.time+DAY*.25;b.blR=real?1:0;b.blH=0;b.face=(p.x-p.y)>(b.x-b.y)?1:-1;Social.call(b,'roar');this.stat('warned');p.think=0;p.commit=0},
  leave(b,p,why){b.state='idle';b.charge=0;b.raid=null;if(p)Eco.flee(b,{x:p.x,y:p.y,id:-1,state:'',sp:HUMAN,age:99,g:{size:1}});b.think=1.5;b.fail=6;if(why)Eco.regard(b,why)},
  /* ---------- what they do about it (from Eco.act) ---------- */
  act(b,dt,wx){const st=b.state;if(st==='raid')return this.raidAct(b,dt,wx);const p=Folk.byId.get(b.tgtP);
    if(!p||p.dead||p.inside){b.state='idle';b.think=0;b.charge=0;return}const d=Math.hypot(p.x-b.x,p.y-b.y),t=Folk.tribes.get(p.tribe);
    if(st==='bluff'){const T=W.time-b.blS;b.face=(p.x-p.y)>(b.x-b.y)?1:-1;if(d>4.6||T>7){Eco.set(b,'shift',b.x+(b.x-p.x),b.y+(b.y-p.y),0);if(T<=7)this.stat('backed off');return}
      if(T>1&&T<2.6&&d>1.35){Eco.move(b,dt,p.x,p.y,1,wx,.8);return}   /* the rush that stops short */
      if(T>2.9&&d<1.55&&!b.blH&&Math.random()<dt*(b.blR?.55:.3)*b.sp.aggr){b.blH=1;b.lunge=.3;this.hurt(p,b,(.1+.1*Math.random())*Math.sqrt(b.sp.mass/4)*(b.sp.hunts?1.2:1),b.sp.hunts?'mauled':'gored');if(b.blR&&Math.random()<.5)b.blH=0}
      return}
    /* manhunt */
    if(d>13||W.time-b.mhS>28||b.hp<.5){this.leave(b,p);return}
    if(!b.seen){let g=(1-d/8)*(Folk.ctx&&Folk.ctx.night?.35:.9)*(b.moving?1:.4)*(p.state==='sleep'?.1:1);if(t){Eco.near(p,6,a=>{if(a.spId==='dog'&&a.owner===t.id)g=2})}if(Math.random()<dt*g*.7){b.seen=1;p.think=0;p.commit=0;this.cry(p,b)}}
    if(!b.charge&&(d<2.8||b.seen&&d<5)){b.charge=1;if(!b.seen){b.seen=1;this.cry(p,b)}}
    if(b.seen&&!b.charge&&Math.random()<dt*.35){this.stat('gave up');this.leave(b,p,-.03);return}
    let help=0;Folk.near(b,2.4,q=>{if(q.state==='defend')help++});if(help>=2&&Math.random()<dt*.45*(help-1)*(1.2-(b.bold||.5))*(b.man?.6:1)){this.stat('driven off');if(t)this.ev(t,'off','The people of the '+t.name+' drove off '+Social.an(this.nm(b))+' that had gone for '+p.name+'.',DAY*5);this.leave(b,p,-.25);return}
    if(d>.85){Eco.move(b,dt,p.x,p.y,b.charge?1:0,wx,b.charge?.85:.6);return}
    b.bite-=dt;if(b.bite>0)return;b.bite=1+Math.random()*.5;b.lunge=.3;if(Math.random()<.62-(p.skill&&p.skill.hunt||0)*.25){this.hurt(p,b,.15*Math.sqrt(b.sp.mass/2.6)*(p.age<14?1.5:1)*(.7+Math.random()*.6),'killed');
      if(p.dead){b.hunger=Math.max(0,b.hunger-.5);b.man=(b.man||0)+1;Eco.regard(b,.3);b.state='rest';b.think=6}}},
  /* a shout: whoever is near with a spear in hand comes running, the children run home */
  cry(p,b){const L=[];Folk.near(p,7,(q,d2)=>{if(q.dead||q.inside&&Math.random()<.5||q.age<15||q.hp<.4||q.war||q.role==='elder'||q.state==='defend')return;if(q.state==='sleep'&&Math.random()<.5)return;L.push([d2,q])});L.sort((x,y)=>x[0]-y[0]);
    for(const[,q]of L.slice(0,b.sp.mass>=2?6:2)){q.inside=0;Folk.drop(q);Folk.set(q,'defend',b.x,b.y,1);q.tgt=b.id}},
  hurt(p,b,dm,how){if(p.dead)return;const n=this.nm(b);p.hp-=dm;p.bleed=(p.bleed||0)+dm*.55;p.hit=.35;p.hurtBy=(how==='gored'?'gored by ':'killed by ')+Social.an(n);this.stat(how==='trampled'?'trampled':'wounded');if(how==='trampled')p.hurtBy='trampled by a herd';
    if(typeof FX!=='undefined'&&FX.near(p.x,p.y))FX.blood(p.x,p.y,[p.x-b.x,p.y-b.y],5);
    if(p.hp<=0){const t=Folk.tribes.get(p.tribe);Folk.die(p,p.hurtBy);if(t&&how!=='trampled')this.foe(t,b,p);return}
    if(!(p.beT>W.time)){p.beT=W.time+DAY;Folk.note(p,how==='trampled'?'Was trampled by a bolting herd and lived':'Was '+(how==='gored'?'gored':'mauled')+' by '+Social.an(n)+' and lived')}
    if(dm>.08&&Math.random()<.4)p.limp=W.time+DAY*(1+Math.random()*2.5);if(Math.random()<dm*1.3&&!p.sick){p.sick=.35+Math.random()*.35;Folk.note(p,'The wound festered')}   /* wounds go bad */
    p.think=0;p.commit=0},
  trample(b){if((b.trT||0)>W.time)return;let hit=null;Folk.near(b,.6,q=>{if(!q.inside&&q.age>=2&&!q.ride&&!hit)hit=q});if(!hit)return;b.trT=W.time+1.2;if(Math.random()<(hit.age<10||hit.age>60?.7:.4)){this.hurt(hit,b,.05+.045*Math.sqrt(b.sp.mass)*Math.random(),'trampled')}else{hit.x+=(Math.random()-.5)*.4;hit.y+=(Math.random()-.5)*.4}},
  /* ---------- the foe ---------- */
  foe(t,b,p){if(t.foe&&t.foe.id===b.id){t.foe.n++;t.foe.names.push(p.name);this.ev(t,'foe'+b.id+t.foe.n,cap(t.foe.name)+' has killed again: '+t.foe.names.slice(-3).join(', ')+'.',1,'tragedy');return}
    if(t.foe){const o=Eco.byId.get(t.foe.id);if(o&&!o.dead)return}
    const used=[...Folk.tribes.values()].map(x=>x.foe&&x.foe.name),N=FOE_NAMES.filter(x=>!used.includes(x)),name=b.nick||N[(b.id*7)%N.length]||'the Killer';b.nick=name;t.foe={id:b.id,name,sp:this.nm(b),n:1,names:[p.name],since:W.time};
    Folk.event(t,'The '+t.name+' gave the '+this.nm(b)+' that killed '+p.name+' a name, '+name+', and the hunters swore to bring it down.','tragedy');for(const o of Folk.member(t))o.commit=Math.min(o.commit||0,2)},
  /* a hunter's day begins: is there a foe to go after, or another's kill to take? */
  quest(p,t){if(!t||p.age<16||p.hp<.6||p.hunger>.7||!Folk.ctx||Folk.ctx.night)return false;
    const F=t.foe;if(F){const b=Eco.byId.get(F.id);if(!b||b.dead){return false}if(W.time-F.since>YEAR*1.5){Folk.event(t,'No one had seen '+F.name+' for a long time, and the '+t.name+' stopped looking.','hunt');t.foe=null;return false}
      const ready=Folk.member(t,q=>(q.role==='hunter'||q.role==='chief')&&q.age>=16&&q.hp>.55&&!q.war&&q.hunger<.75);if(ready.length>=2&&Math.hypot(b.x-t.camp.x,b.y-t.camp.y)<34&&Eco.region(b.x,b.y)===Eco.region(p.x,p.y)){Folk.set(p,'hunt',b.x,b.y);p.tgt=b.id;p.huntT=0;t.hunt={tgt:b.id,until:W.time+DAY*1.2,by:p.id};return true}}
    if(!t.carcass&&Math.random()<.5){let c0=null,bd=13*13;for(const c of Eco.corpses){if(c.meat<.8||c.t>DAY*.8||c.sp.hunts)continue;const d=(c.x-p.x)**2+(c.y-p.y)**2;if(d<bd&&Eco.region(c.x,c.y)===Eco.region(p.x,p.y)){bd=d;c0=c}}
      if(c0){const g=c0.guard&&c0.guard.t>W.time-4?c0.guard.m:0,n=Folk.member(t,q=>(q.role==='hunter'||q.role==='chief')&&q.age>=16&&q.hp>.5&&Math.hypot(q.x-p.x,q.y-p.y)<10&&!/^(hunt|butcher|haul|return|sleep)$/.test(q.state));if(g<n.length*2.6){t.carcass=c0.id;for(const q of n.slice(0,g?4:2)){Folk.set(q,'haul',c0.x,c0.y);q.tgt=c0.id}return n.includes(p)}}}
    return false},
  /* ---------- raids on camps, pens and fields ---------- */
  guard(t){return(t.watching?1:0)+(t.tower?.7:0)+Math.min(3,this.dogs(t))*.9+(typeof Fort!=='undefined'&&Fort.blocks&&t.wallDone?.8:0)},
  raids(t,dark){if(t.raided>W.time)return;const c=t.camp,G=this.guard(t),fields=Settle.of(t).filter(b=>b.kind==='field'&&b.done&&!b.fence&&(b.stage==='ripe'||b.stage==='growing'&&b.grow>.25)),pens=typeof Herd!=='undefined'?Herd.of(t).filter(a=>a.spId!=='dog'):[];
    Eco.near({x:c.x,y:c.y},17,a=>{if(a.owner||a.raid||a.sp.fly||Eco.juv(a)||a.hunger<.35||/^(sleep|hibernate|hunt|manhunt|bluff|flee|feed|down|fight|display|hide)$/.test(a.state))return;const R=RAID[a.spId];if(!R||a.failR>W.time)return;
      let k='';if(R.field&&fields.length&&Math.random()<.5)k='field';else if(R.pen&&pens.length&&dark)k='pen';else if(R.store&&t.store>1.5&&dark)k='store';if(!k)return;
      const w=R[k]*(k==='field'?.05:.035)*(.4+a.hunger)*(1+(a.hum||0)*.9)*(a.bold||.5)*2/(1+G*(k==='field'?.6:1.4));if(Math.random()>w)return;
      let q=null;if(k==='field')q=fields[Math.random()*fields.length|0];else if(k==='pen')q=pens.sort((x,y)=>Math.hypot(x.x-a.x,x.y-a.y)-Math.hypot(y.x-a.x,y.y-a.y))[0];else q={x:c.x+(Math.random()-.5)*2.4,y:c.y+(Math.random()-.5)*1.6};
      t.raided=W.time+DAY*.3;const go=b=>{Eco.set(b,'raid',q.x,k==='field'?q.y-.7:q.y,0);b.raid={k,tid:t.id,id:q.id||0,until:W.time+38,got:0};b.tx=q.x+(Math.random()-.5)*.5;b.ty=(k==='field'?q.y-.7:q.y)+(Math.random()-.5)*.4};go(a);this.stat('raid '+k);
      if(k!=='store'&&a.group)Eco.near(a,6,b=>{if(b.group===a.group&&!Eco.juv(b)&&b.state!=='raid'&&b.state!=='sleep')go(b)});return false})},
  raidAct(b,dt,wx){const R=b.raid,t=R&&Folk.tribes.get(R.tid);if(!R||!t||W.time>R.until){this.leave(b,t&&t.camp);return}
    const d=Math.hypot(b.tx-b.x,b.ty-b.y);
    /* does anyone notice? dogs first */
    b.ntT=(b.ntT||0)-dt;if(b.ntT<=0){b.ntT=.6;let who=null,dog=null;Eco.near(b,7.5,a=>{if(a.spId==='dog'&&a.owner===t.id&&!dog&&Math.random()<.6)dog=a});Folk.near(b,dog?8:4.4,(q,q2)=>{if(who||q.age<8||q.inside&&!dog)return;const sl=q.state==='sleep'||q.inside;if(Math.random()<(sl?(dog?.35:.0015+(b.raid.got?.004*Math.sqrt(b.sp.mass):0)):(q.state==='watch'?.5:.14)*(1.1-Math.sqrt(q2)/5)))who=q});
      if(dog){Social.call(dog,'alarm');t.barkT=W.time;Eco.set(dog,'defend',b.x,b.y,1,b.id)}
      if(who){who.inside=0;if(who.state==='sleep')Folk.done(who);this.stat('raid seen');this.cry(who,b);if(who.age>=15){Folk.set(who,'defend',b.x,b.y,1);who.tgt=b.id}
        const stand=b.sp.aggr*(b.hunger>.7?1.2:.8)*(b.bold||.5)*2;if(stand<1.05||Math.random()<.5){this.end(b,t);this.leave(b,who,-.06);b.failR=W.time+DAY*(.6+Math.random());return}}}
    if(R.k==='pen'){const a=Eco.byId.get(R.id);if(!a||a.dead){const c=Eco.corpses.find(c=>c.of===R.id);if(c&&c.meat>.05&&b.hunger>.1){b.tx=c.x;b.ty=c.y;if(d<.6){const k=Math.min(c.meat,dt*.1*b.sp.mass*.3);c.meat-=k;b.hunger=Math.max(0,b.hunger-k/(b.sp.mass*.3));R.got+=k;return}}else{this.end(b,t);this.leave(b,t.camp,.12);return}}
      else{b.tx=a.x;b.ty=a.y;if(d<.6+a.sp.h*.3){b.bite=(b.bite||0)-dt;if(b.bite<=0){b.bite=1.1;b.lunge=.3;if(Math.random()<.6){Eco.wound(a,cl(.13*Math.sqrt(b.sp.mass/a.sp.mass),.05,.5),b,'predation');if(a.dead){b.kills++;this.stat('livestock killed')}}}return}}}
    if(d>.35){Eco.move(b,dt,b.tx,b.ty,d>9?.7:d>3?.4:0,wx,.95);return}
    if(R.k==='store'){const k=Math.min(t.store,dt*.08*Math.sqrt(b.sp.mass));t.store-=k;R.got+=k;b.hunger=Math.max(0,b.hunger-k/(b.sp.mass*.22+.12));if(Math.random()<dt*.2)b.lunge=.2;if(b.hunger<.06||t.store<.2||R.got>.35*Math.sqrt(b.sp.mass)){this.end(b,t);this.leave(b,t.camp,.2)}}
    else if(R.k==='field'){const f=Settle.byId.get(R.id);if(!f||f.stage!=='ripe'&&f.stage!=='growing'){this.leave(b,t.camp);return}const k=dt*.006*Math.sqrt(b.sp.mass);R.got+=k;b.hunger=Math.max(0,b.hunger-dt*.05);if(f.stage==='growing')f.grow=Math.max(.05,f.grow-k);else f.eaten=Math.min(.8,(f.eaten||0)+k);f.loss=(f.loss||0)+k;f.wantFence=1;if(b.hunger<.05||R.got>.16){this.end(b,t);this.leave(b,t.camp,.15)}}},
  /* what the raid cost, told once in a while */
  end(b,t){const R=b.raid,n=this.nm(b);if(!R)return;b.raid=null;if(R.k==='store'&&R.got>.12){t.raidLost=(t.raidLost||0)+R.got;this.stat('store robbed');t.beastAt=W.time;this.ev(t,'store',cap(Social.an(n))+' got into the stores of the '+t.name+' by night and ate its fill.',DAY*6)}
    else if(R.k==='field'&&R.got>.04){this.stat('field eaten');this.ev(t,'field',(n==='wild boar'?'Wild boar':n.charAt(0).toUpperCase()+n.slice(1)+(n==='deer'||n==='bison'||n==='sheep'?'':'s'))+' trampled and ate the grain at '+t.camp.name+' in the night.',DAY*8,'economy')}
    else if(R.k==='pen'&&R.got>.02)this.ev(t,'pen',cap(Social.an(n))+' broke into the pen at '+t.camp.name+' and killed an animal.',DAY*5,'economy')},
  /* ---------- dogs ---------- */
  /* the hunt for the foe is called by day: the bravest who are free go together */
  party(t){const F=t.foe,b=F&&Eco.byId.get(F.id);if(!b||b.dead||!Folk.ctx||Folk.ctx.night||Folk.ctx.storm)return;const c=t.camp;if(Math.hypot(b.x-c.x,b.y-c.y)>34||Folk.member(t,q=>q.state==='hunt'&&q.tgt===b.id).length>=2)return;
    const L=Folk.member(t,q=>q.age>=16&&q.age<55&&q.hp>.6&&q.hunger<.65&&q.thirst<.6&&!q.war&&!q.trade&&!q.away&&!q.ship&&!q.crew&&!q.pilgrim&&!q.refuge&&!(q.preg>0)&&/^(idle|chat|gather|scout|roam|tend|play|chop|teach)$/.test(q.state)&&Eco.region(q.x,q.y)===Eco.region(b.x,b.y)).sort((x,y)=>y.skill.hunt+y.trait.brave-x.skill.hunt-x.trait.brave).slice(0,5);if(L.length<2)return;
    t.hunt={tgt:b.id,until:W.time+DAY*1.2,by:L[0].id};for(const q of L){Folk.drop(q);Folk.set(q,'hunt',b.x,b.y);q.tgt=b.id;q.huntT=0}},
  camp(t){const c=t.camp;if(!c)return;if(t.foe&&!t.moving&&Math.random()<.12)this.party(t);if(Math.random()>.25)return;let pup=null;
    Eco.near({x:c.x,y:c.y},16,a=>{if(a.owner||a.dead)return;if(a.sp.kind==='wolf'||a.sp.kind==='arctic_wolf'||/fox|raccoon/.test(a.spId)){if(t.store>2&&!(t.hunt&&t.hunt.tgt===a.id))Eco.regard(a,.006);if(/wolf/.test(a.spId)&&Eco.juv(a)&&(!pup||a.age<pup.age))pup=a}});   /* scraps at the edge of camp: they get used to people */
    if(pup&&!t.dogs&&t.store>1.5&&!t.moving&&(!t.foe||!/wolf/.test(t.foe.sp))&&Math.random()<.012*(1+(pup.hum||0)*3))this.adopt(t,pup)},
  /* open, dry country breeds long-legged sighthounds that run game down; woods and hills the sturdy, watchful yellow dog */
  breedOf(t){const c=t.camp,N=W.N;let o=0,n=0;for(let y=-12;y<=12;y+=4)for(let x=-12;x<=12;x+=4){const X=(c.x+x)|0,Y=(c.y+y)|0;if(X<0||Y<0||X>=N||Y>=N)continue;const h=HAB[Env.hk[Y*N+X]];n++;if(h==='savanna'||h==='steppe'||h==='desert'||h==='grass'&&W.T[Y*N+X]>.55)o++}return o>n*.45?'hound':''},
  adopt(t,w,how){if(!SPECIES.dog||w.dead)return;const kid=Folk.member(t,p=>p.age>=6&&p.age<15&&!p.dead)[0]||Folk.member(t,p=>p.age>=15)[0];if(!kid)return;const mk=(a,x,y)=>{Eco.leave(a);const m=Eco.byId.get(a.mother);if(m&&m.kids)m.kids=m.kids.filter(id=>id!==a.id);Object.assign(a,{spId:'dog',sp:SPECIES.dog,cls:'domestic',owner:t.id,tame:1,mother:0,father:0,x,y,home:null,hum:1,state:'idle',think:.5,grown:1,raid:null,nick:null,breed:this.breedOf(t),life:SPECIES.dog.life*(.85+Math.random()*.3),age:Math.min(a.age,SPECIES.dog.mature*.5),route:null})};
    const x=t.camp.x+1.2,y=t.camp.y+.6;mk(w,x,y);const o=Eco.spawn('dog',x+.4,y+.2,{age:w.age*.9,sex:w.sex==='F'?'M':'F',owner:t.id,genes:w.g});if(o){o.owner=t.id;o.tame=1;o.hum=1;o.grown=1;o.breed=w.breed}
    t.dogs=W.time;Folk.note(kid,'Raised a wolf pup by hand');Folk.event(t,(how||kid.name+' of the '+t.name+' carried two wolf pups home from the edge of the camp')+' and fed them by the fire. They grew up tame: the first dogs of the '+t.name+'.','discovery');if(typeof History!=='undefined')History.add(t,'The '+t.name+' raised wolf pups: the first dogs.','discovery');this.stat('dogs')},
  /* a dog's day: scraps, the hearth, the hunt, the watch (from Eco.decide) */
  dog(a,s,hr,juv){const t=Folk.tribes.get(a.owner);if(!t){Object.assign(a,{spId:'wolf',sp:SPECIES.wolf,cls:'wild',owner:null,tame:0,hum:.6});return false}const i=Eco.idx(a),c=t.camp,dc=Math.hypot(a.x-c.x,a.y-c.y),night=hr<5.5||hr>20.5;
    if(a.state==='hunt'||a.state==='defend'&&a.stT<4)return true;
    if(a.thirst>.55){if(Eco.atWater(i)){Eco.set(a,'drink');return true}const w=Eco.downhill(i,a.sp);Eco.set(a,'seekWater',w[0],w[1],.3);return true}
    /* something is out there */
    let foe=null;Eco.near(a,8.5,(b,d2)=>{if(b.owner||b.dead||b.sp.fly||!b.sp.hunts&&b.state!=='raid'||b.state==='sleep'||b.sp.mass<.7)return;if(Math.hypot(b.x-c.x,b.y-c.y)>14)return;if(Eco.perceive(a,b,Math.sqrt(d2))>.25&&(!foe||b.sp.mass>foe.sp.mass))foe=b});
    if(foe&&!juv){Social.call(a,'alarm');t.barkT=W.time;let n=1;Eco.near(a,6,b=>{if(b.owner===a.owner&&b.spId==='dog')n++});if(foe.state!=='manhunt'&&(foe.sp.mass<a.sp.mass*1.3||n>=3||foe.hp<.5)){Eco.set(a,'defend',foe.x,foe.y,1,foe.id);if(foe.state!=='raid')Eco.flee(foe,a)}else{a.face=(foe.x-foe.y)>(a.x-a.y)?1:-1;Eco.set(a,'alert');a.think=.8}return true}
    if(a.hunger>.4&&dc<7&&t.store>.8){const k=Math.min(.12,a.hunger);t.store-=k*.16;a.hunger-=k;Eco.set(a,'eat');a.think=1.5;return true}
    if(a.hunger>.4&&a.hunger<.9){if(dc>2.5){Eco.set(a,'home',c.x+(a.id%7-3)*.35,c.y+(a.id%5-2)*.3,.4);a.state='follow';a.tgt=0;return true}}
    /* out with the hunters */
    if(!juv&&!night){let m=a.mstr&&Folk.byId.get(a.mstr);if(!m||m.dead||!(m.state==='hunt'||m.state==='scout'||m.state==='butcher'||m.state==='haul')||m.tribe!==t.id){m=null;for(const id of t.members){const p=Folk.byId.get(id);if(p&&(p.state==='hunt'||p.state==='scout')&&Math.hypot(p.x-a.x,p.y-a.y)<18){m=p;break}}a.mstr=m?m.id:0}
      if(m){const g=m.state==='hunt'&&Eco.byId.get(m.tgt),d=Math.hypot(m.x-a.x,m.y-a.y);if(g&&!g.dead&&!g.owner&&(g.state==='flee'||g.hp<.8||g.state==='down')&&Math.hypot(g.x-a.x,g.y-a.y)<7&&!a.fail){Eco.startHunt(a,g);a.charge=1;a.huntT=1;return true}
        if(d>1.4){Eco.set(a,'follow',m.x+(a.id%3-1)*.7,m.y+(a.id%2?.5:-.5),d>4?1:.4);return true}Eco.set(a,'idle');a.think=.6;return true}}
    if(Eco.canMate(a)&&a.sex==='M'&&Social.mate(a))return true;
    if(dc>6){Eco.set(a,'follow',c.x+(Math.random()-.5)*3,c.y+(Math.random()-.5)*2,dc>12?1:.4);return true}
    if(a.energy<.35||night&&a.energy<.9){Eco.set(a,'sleep');return true}
    if(Eco.leisure(a,s,juv))return true;if(Math.random()<.5){Eco.set(a,Math.random()<.5?'rest':'idle');a.think=2+Math.random()*3;return true}
    const an=Math.random()*6.283,r=1+Math.random()*3.4,x=c.x+Math.cos(an)*r,y=c.y+Math.sin(an)*r*.8;if(Eco.walkable(x,y,a.sp))Eco.set(a,'explore',x,y,0);else Eco.set(a,'idle');return true},
};
Folk.scare=a=>Encounters.scare(a);
Folk.predators=function(dt){Encounters.step(dt)};
/* what frightens a person: a beast that has marked them, one that threatens, one that prowls too close */
Folk.danger=function(p){let best=null,bd=1e9;const kid=p.age<14||p.role==='elder';Eco.near(p,5,(b,d2)=>{if(b.dead||b.owner||b.fam&&!Familiar.feared())return;const s=b.state,on=b.tgtP===p.id&&(s==='bluff'||s==='manhunt'&&b.seen);
    if(!on){if(d2>(kid?12.5:3.6))return;const big=b.sp.hunts&&b.sp.mass>=2;if(!(s==='manhunt'&&b.seen||(s==='defend'||s==='protect')&&b.sp.mass>=2&&d2<4||big&&s!=='sleep'&&s!=='rest'&&s!=='hibernate'&&s!=='shift'&&s!=='flee'&&(b.hunger>b.sp.huntAt*.9||d2<3)))return}
    if(!on&&d2>2.2&&(p.thirst>.72||p.hunger>.9))return;   /* someone parched drinks beside a beast that has not marked them: a lion resting at the bank used to keep people from the water until they died */
    if(d2<bd){bd=d2;best=b}});return best};
{const G0=Folk.goHunt;Folk.goHunt=function(p,t){if(Encounters.quest(p,t))return;return G0.apply(this,arguments)};
 const F0=Folk.fair;Folk.fair=function(p,t,b){if(b.hid||b.spId==='dog')return false;return F0.apply(this,arguments)};
 const M0=Eco.canMate;Eco.canMate=function(a){if(a.spId==='dog'){const t=a.owner&&Folk.tribes.get(a.owner);if(!t||Encounters.dogs(t)>=Math.max(2,t.members.size/5))return false}return M0.apply(this,arguments)};
 const R0=Eco.reset;Eco.reset=function(){const r=R0.apply(this,arguments);this.cap.dog=300;return r};
 const H0=Herd.of;Herd.of=function(t){return H0.call(this,t).filter(a=>a.spId!=='dog')};
 const S0=Herd.steer;Herd.steer=function(a,s,hr,wx){if(a.spId==='dog')return Encounters.dog(a,s,hr,Eco.juv(a));return S0.apply(this,arguments)}}
DV.on('animalDied',(a,cause)=>{if(!W||!a||!Folk.tribes)return;const man=/hunted by humans|killed by humans/.test(cause);
  if(man)for(const p of Folk.list)if(p.tgt===a.id&&p.tribe){const t=Folk.tribes.get(p.tribe);if(t&&/wolf/.test(a.spId)&&!t.dogs&&a.kids){const w=a.kids.map(id=>Eco.byId.get(id)).find(k=>k&&!k.dead&&Eco.juv(k)&&Math.hypot(k.x-a.x,k.y-a.y)<14);if(w&&Math.random()<.55)Encounters.adopt(t,w,'The hunters of the '+t.name+' killed a she-wolf and brought her pups home')}break}
  for(const t of Folk.tribes.values())if(t.foe&&t.foe.id===a.id){const F=t.foe;t.foe=null;let h=null;if(man)for(const p of Folk.list)if(p.tribe===t.id&&p.tgt===a.id&&(!h||p.skill.hunt>h.skill.hunt))h=p;
    if(h){Folk.note(h,'Killed '+F.name+', the '+F.sp+' that had taken '+F.names.join(', '));Folk.event(t,h.name+' killed '+F.name+', the '+F.sp+' that had taken '+F.names.join(', ')+'. Its skin hangs in '+t.camp.name+'.','hunt');if(typeof History!=='undefined')History.add(t,h.name+' of the '+t.name+' killed '+F.name+', the man-eating '+F.sp+'.','hunt');Encounters.stat('foe slain')}
    else Folk.event(t,cap(F.name)+', the '+F.sp+' that had taken '+F.names.join(', ')+', was found dead.','hunt')}});

;
