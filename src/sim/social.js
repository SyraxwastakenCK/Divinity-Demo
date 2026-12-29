/* ---- src/sim/social.js ---- */
'use strict';
/* ===== Social life of animals =====
   rank        standing in the group: body, prime of life, health, and the fights it has won
   leaders     herds follow their eldest strong female (the matriarch), packs their alpha male, prides their eldest lioness
   calls       alarm (the same kind bolts, other prey listens in), contact (a straggler calls, the leader waits),
               roar / howl (a territory is claimed), bellow (the rut), grief; drawn as rings over the caller
   dispersal   young males of herds join bachelor groups; young wolves leave to found packs; fox cubs leave the family;
               a young male lion is driven out of the pride; an overfull group splits around its second-ranked adult
   mates       males court the fittest receptive female near (not the nearest); a female turns a suitor down when a
               clearly stronger one is close; in the rut, stags (bulls, boars, camels) face off and fight, and the loser
               does not breed that season
   leadership  a strong young wolf can take the pack from an ageing or hurt leader
   territory   prides and packs keep a home range: a roar or howl warns intruders off, then the residents drive them out
   prides      lions: at most one adult male, two lionesses and a cub (or a third lioness); a nomad male takes a pride
               without a male or fights the resident, sometimes to the death; a lone lion is a poor hunter
   grief       a mother that loses her young stays by it a while, calls, then stays wary for days */
const Social={
  logs:[],last:{},
  log(text,key){const k=key||text;if(this.last[k]>W.time-DAY*.4)return;this.last[k]=W.time;this.logs.unshift({t:W.time,text});if(this.logs.length>40)this.logs.length=40;DV.emit('animalStory',text)},
  an(w){return(/^[aeiou]/i.test(w)?'an ':'a ')+w},
  pl(w){return/wolf$/.test(w)?w.replace(/wolf$/,'wolves'):/(deer|bison|sheep)$/.test(w)?w:/(x|s)$/.test(w)?w+'es':w+'s'},
  busy(a){const b=Eco.byId.get(a.tgt);return!!(b&&!b.dead&&(b.state==='display'||b.state==='fight')&&b.tgt===a.id&&(a.fT||0)<45)},
  call(a,kind){if(a.callT>W.time-1.5)return;a.callT=W.time;if(typeof Animals!=='undefined'&&Animals.call)Animals.call(a,kind)},
  adult(a){return!Eco.juv(a)},
  rank(a){const sp=a.sp,pr=a.age/a.life;return Eco.mass(a)*(a.g.size||1)*(.35+.65*a.hp)*(pr<.22?.55+pr*2:pr>.7?Math.max(.35,1.7-pr*1.4):1)*(1+Math.min(.6,(a.wins||0)*.12))},
  leadSex(sp){return sp.pride||sp.social==='herd'?'F':'M'},
  pickLeader(g){let best=null,bs=-1;const sp=SPECIES[g.spId]||null,want=sp?this.leadSex(sp):'M';
    for(const id of g.members){const b=Eco.byId.get(id);if(!b||b.dead||Eco.juv(b))continue;const s=this.rank(b)*(b.sex===want?1.6:1)*(1+Math.min(1,b.age/b.life));if(s>bs){bs=s;best=b}}
    return best},
  role(a){const g=Eco.groups.get(a.group);if(a.nomad)return a.sp.pride&&a.sex==='M'?'nomad male':'disperser, looking for a group';if(!g)return a.sp.social==='solitary'?'solitary':'alone';
    if(g.bach)return g.leader===a.id?'leads a bachelor group':'bachelor';if(g.leader===a.id)return a.sp.social==='herd'?'leads the herd (matriarch)':a.sp.pride?'leads the pride':'leader (alpha)';
    if(a.sp.pride&&a.sex==='M'&&!Eco.juv(a))return'pride male';if(a.harem>W.time)return'holds the rut';const r=this.place(a,g);return r?'rank '+r+' of '+g.members.size:'member'},
  place(a,g){const L=[];for(const id of g.members){const b=Eco.byId.get(id);if(b&&!Eco.juv(b))L.push(b)}L.sort((x,y)=>this.rank(y)-this.rank(x));const k=L.indexOf(a);return k<0?0:k+1},
  pride(g){let M=0,F=0,J=0;for(const id of g.members){const b=Eco.byId.get(id);if(!b||b.dead)continue;if(Eco.juv(b))J++;else if(b.sex==='M')M++;else F++}return{M,F,J,n:M+F+J}},
  prideFits(a,g){const c=this.pride(g);if(c.n>=4)return false;if(Eco.juv(a))return c.J<1;return a.sex==='M'?c.M===0:c.F<3&&c.F+c.J<3},
  home(g){if(!g.home){const L=Eco.byId.get(g.leader);if(L)g.home={x:L.x,y:L.y}}return g.home},

  /* ---------- alarm: a sentinel saw danger ---------- */
  alarm(a,th){if(a.alT>W.time-2)return;a.alT=W.time;this.call(a,'alarm');const sp=a.sp,R=Math.max(6,sp.vision*.9)*(a.group?1.2:1);
    Eco.near(a,R,(b,d2)=>{if(b===a||b.dead||b.owner||b.state==='flee'||b.state==='protect'||b.state==='down'||b.state==='hunt'||b.state==='fight')return;
      const same=b.sp.kind===sp.kind;if(!same&&(b.sp.hunts||!th.sp||!Eco.preyW(th,b)||d2>R*R*.45||Math.random()<.4))return;   /* other prey listen in: a deer's alarm puts the hares up too */
      if(b.sp.aggr>.5&&Eco.mass(b)*(1+b.hp)>Eco.mass(th)*1.1){b.face=(th.x-th.y)>(b.x-b.y)?1:-1;b.state='idle';b.think=.3;return}   /* the strong turn to face it */
      if(Eco.lieLow(b,th))return;Eco.flee(b,th);b.alT=W.time})},

  /* ---------- a death ---------- */
  onDeath(a,cause,killer){const g=Eco.groups.get(a.group);
    if(Eco.juv(a)&&a.mother){const m=Eco.byId.get(a.mother);if(m&&!m.dead&&Math.hypot(m.x-a.x,m.y-a.y)<24){m.mourn=W.time+DAY*(a.sp.mass>2?.4:.2);m.mournAt=[a.x,a.y];m.vig=W.time+DAY*3;m.cool=Math.max(m.cool||0,m.sp.cool*.35);
        if(m.sp.mass>=2&&m.sp.cls==='wild')this.log(m.name+', '+this.an(m.sp.name.toLowerCase())+', lost her young'+(killer&&killer.sp&&killer.sp!==a.sp&&killer.sp.name?' to '+this.an(killer.sp.name.toLowerCase()):'')+' and stays by it, calling.','grief'+m.id)}}
    if(g&&!Eco.juv(a))for(const id of g.members){const b=Eco.byId.get(id);if(b&&b!==a&&Math.hypot(b.x-a.x,b.y-a.y)<10)b.vig=W.time+DAY}   /* the group stays on edge */
    if(g&&g.leader===a.id&&g.members.size>2&&a.sp.mass>=2&&a.sp.cls==='wild')this.log('The '+({herd:'herd',pack:'pack'}[a.sp.social]||'group')+' of '+a.name+' ('+a.sp.name.toLowerCase()+') lost its leader.','lead'+a.spId)},

  /* ---------- decisions (from Eco.decide, after danger, thirst and hunger are seen to) ---------- */
  decide(a,s,hr,wx,i,juv){const sp=a.sp;
    /* grief */
    if(a.mourn>W.time&&a.mournAt){if(Math.hypot(a.mournAt[0]-a.x,a.mournAt[1]-a.y)>1.6){Eco.set(a,'mourn',a.mournAt[0]+(Math.random()-.5),a.mournAt[1]+(Math.random()-.5),0)}else{Eco.set(a,'mourn');a.think=2+Math.random()*2;if(Math.random()<.4)this.call(a,'grief')}return true}
    if(sp.social==='solitary'||sp.cls==='domestic'||a.owner)return false;
    const g=Eco.groups.get(a.group);
    /* coming of age */
    if(!juv&&!a.grown){a.grown=1;if(a.age<a.sp.mature*2.5&&this.disperse(a,g))return true}
    if(juv)return false;
    /* a straggler calls; the leader waits for it */
    if(g){const L=Eco.byId.get(g.leader);if(L&&L!==a){const d=Math.hypot(L.x-a.x,L.y-a.y);if(d>8&&d<30&&!(a.ctT>W.time-6)){a.ctT=W.time;this.call(a,'contact');g.waitT=W.time+4}}
      else if(L===a&&g.waitT>W.time&&a.state!=='flee'){Eco.set(a,'idle');a.think=1;if(Math.random()<.5)this.call(a,'contact');return true}}
    /* lions: prides and nomads */
    if(sp.pride&&this.lion(a,g))return true;
    /* the rut */
    if(sp.rut&&a.sex==='M'&&Eco.seasonOK(sp,s)&&!(a.lostT>W.time)&&!(a.rutT>W.time)&&a.hp>.6&&Math.random()<.12&&this.rut(a))return true;
    /* leadership */
    if(g&&sp.alpha&&a.sex==='M'&&g.leader!==a.id&&g.members.size>2&&Math.random()<.04&&this.challenge(a,g))return true;
    /* territory */
    if(g&&sp.territory&&(g.leader===a.id||sp.pride&&a.sex==='M')&&Math.random()<.2&&this.territory(a,g))return true;
    return false},

  /* the young leave home */
  disperse(a,g){const sp=a.sp;if(!g)return false;
    const go=(why)=>{a.natal=g.id;Eco.leave(a);a.nomad=1;const an=Math.random()*6.283,r=12+Math.random()*16;Eco.set(a,'roam',a.x+Math.cos(an)*r,a.y+Math.sin(an)*r,0);if(why)this.log(why,'disp'+sp.id);return true};
    if(sp.pride){if(a.sex==='M')return go('A young male '+sp.name.toLowerCase()+', '+a.name+', came of age and was driven out of the pride.');
      const c=this.pride(g);if(c.F>2)return go(null);return false}
    if(sp.social==='herd'&&sp.rut&&a.sex==='M'&&g.members.size>2&&!g.bach){a.natal=g.id;Eco.leave(a);this.bachelor(a);return true}
    if(sp.social==='pack'){let ad=0;for(const id of g.members){const b=Eco.byId.get(id);if(b&&!Eco.juv(b))ad++}if(ad>=4||Math.random()<.35)return go(ad>=4&&sp.mass>=2?'A young '+sp.name.toLowerCase()+', '+a.name+', left its pack to find a mate and a range of its own.':null);return false}
    if(sp.social==='family'){a.natal=g.id;Eco.leave(a);return true}   /* grown cubs leave the family and live alone */
    return false},
  bachelor(a){let best=null,bd=1e9;for(const G of Eco.groups.values()){if(!G.bach||G.spId!==a.sp.kind||G.members.size>=(a.sp.group[1]||5))continue;const L=Eco.byId.get(G.leader);if(!L)continue;const d=Math.hypot(L.x-a.x,L.y-a.y);if(d<30&&d<bd){bd=d;best=G}}
    if(best)Eco.join(a,best);else{const G=Eco.newGroup(a);G.bach=1}},

  /* lone adults of social kinds: find or found a group (replaces joining the nearest group) */
  groups(a,juv){const sp=a.sp;if(juv||sp.social==='solitary'||sp.cls==='domestic'||a.owner)return;
    if(!a.group){
      if(sp.pride)return;   /* see lion() */
      if(sp.social==='pack'){   /* a loner pairs with a loner of the other sex; small packs take a newcomer */
        let mate=null,pk=null;Eco.near(a,30,b=>{if(b===a||b.sp.kind!==sp.kind||Eco.juv(b)||b.dead)return;if(!b.group&&b.sex!==a.sex&&!mate)mate=b;else if(b.group&&b.group!==a.natal){const G=Eco.groups.get(b.group);if(G&&G.members.size<3&&!pk)pk=G}});
        if(mate){const G=Eco.newGroup(a);Eco.join(mate,G);a.nomad=mate.nomad=0;G.home={x:a.x,y:a.y};this.call(a,'roar');if(sp.mass>=2)this.log(a.name+' and '+mate.name+' ('+this.pl(sp.name.toLowerCase())+') paired up and founded a new pack.','pair'+sp.id);return}
        if(pk){Eco.join(a,pk);a.nomad=0;return}
        if(a.state!=='roam'&&Math.random()<.5){const an=Math.random()*6.283,r=10+Math.random()*14;Eco.set(a,'roam',a.x+Math.cos(an)*r,a.y+Math.sin(an)*r,0)}return}
      if(sp.social==='herd'&&sp.rut&&a.sex==='M'&&!Eco.seasonOK(sp,seasonAt())){this.bachelor(a);return}
      let g=null;Eco.near(a,12,b=>{const G=Eco.groups.get(b.group);if(b.sp.kind===sp.kind&&G&&!G.bach&&G.id!==a.natal&&G.members.size<(sp.groupMax||sp.group[1])){g=G;return false}});
      if(g){Eco.join(a,g);a.nomad=0}else if(sp.social!=='family'){Eco.newGroup(a);a.nomad=0}
      return}
    /* an overfull group splits: the second-ranked adult leads off those nearest to it, with their young */
    const G=Eco.groups.get(a.group);if(!G||sp.pride)return;const lim=sp.groupMax||Math.ceil(sp.group[1]*1.25);if(G.members.size<=lim||G.leader===a.id)return;
    const L=[];for(const id of G.members){const b=Eco.byId.get(id);if(b&&!Eco.juv(b))L.push(b)}L.sort((x,y)=>this.rank(y)-this.rank(x));const second=L.find(b=>b.id!==G.leader);if(second!==a)return;
    const lead=Eco.byId.get(G.leader),take=[...G.members].map(id=>Eco.byId.get(id)).filter(b=>b&&b!==a&&b!==lead&&(!lead||Math.hypot(b.x-a.x,b.y-a.y)<Math.hypot(b.x-lead.x,b.y-lead.y))).slice(0,Math.floor(G.members.size/2)-1);
    Eco.leave(a);const N=Eco.newGroup(a);N.bach=G.bach;for(const b of take){const kids=b.kids.map(id=>Eco.byId.get(id)).filter(k=>k&&!k.dead&&k.group===G.id);Eco.join(b,N);for(const k of kids)Eco.join(k,N)}
    for(const id of a.kids){const k=Eco.byId.get(id);if(k&&!k.dead&&k.group===G.id)Eco.join(k,N)}
    if(sp.mass>=2&&sp.cls==='wild'&&N.members.size>2)this.log('The '+sp.name.toLowerCase()+' '+(sp.social==='pack'?'pack':'herd')+' grew too big and split: '+a.name+' led '+(N.members.size-1)+' away.','split'+sp.id)},

  /* ---------- mates ---------- */
  /* a male courts the fittest receptive female near, not simply the nearest; in the rut only the holder (or a lucky
     sneak) gets near the females; lions mate within their own pride */
  mate(a){const sp=a.sp;if(a.sex!=='M')return false;
    if(sp.pride&&(a.nomad||!a.group))return false;
    if(sp.rut&&!(a.harem>W.time)){let rival=null;Eco.near(a,8,b=>{if(b!==a&&b.sp.kind===sp.kind&&b.sex==='M'&&!Eco.juv(b)&&!b.dead&&this.rank(b)>this.rank(a)&&!(b.lostT>W.time))rival=b});if(rival&&Math.random()>.15)return false}
    const R=Math.max(12,sp.vision*2.5);let best=null,bs=0;
    Eco.near(a,R,(b,d2)=>{if(b.sp.kind!==sp.kind||b.sex!=='F'||!Eco.canMate(b))return;if(sp.pride&&b.group!==a.group)return;
      const pr=b.age/b.life,s=b.hp*(pr>.2&&pr<.75?1:.6)*(b.g.size||1)/(1+Math.sqrt(d2)*.08);if(s>bs){bs=s;best=b}});
    if(best){Eco.set(a,'mate',best.x,best.y,0,best.id);if(sp.rut&&Math.random()<.5)this.call(a,'rut');return true}
    return false},
  /* the female's say: she turns a suitor away when a clearly stronger male is near and ready */
  accept(f,m){const sp=f.sp,rm=this.rank(m);let better=false;Eco.near(f,8,b=>{if(b!==m&&b.sp.kind===sp.kind&&b.sex==='M'&&!Eco.juv(b)&&!b.dead&&!b.preg&&!(b.cool>0)&&!(b.lostT>W.time)&&this.rank(b)>rm*1.3&&(!sp.pride||b.group===f.group)){better=true;return false}});
    return!better},

  /* ---------- contests ---------- */
  rut(a){const sp=a.sp;let rv=null,rd=1e9;Eco.near(a,7,(b,d2)=>{if(b===a||b.sp.kind!==sp.kind||b.sex!=='M'||Eco.juv(b)||b.dead||b.state==='fight'||b.state==='display'||b.lostT>W.time||b.hp<.6||b.owner)return;if(d2<rd){rd=d2;rv=b}});
    if(!rv||a.state==='display'||a.state==='fight')return false;if(this.rank(a)<this.rank(rv)*.6&&Math.random()<.7)return false;   /* a far weaker male keeps out of it */
    this.start(a,rv,'rut');return true},
  challenge(a,g){const L=Eco.byId.get(g.leader);if(!L||L.dead||L.sex!=='M'||Eco.juv(L))return false;const ra=this.rank(a),rl=this.rank(L);
    if(!(ra>rl*1.05||L.age>L.life*.75&&ra>rl*.85||L.hp<.6&&ra>rl*.8))return false;if(Math.hypot(L.x-a.x,L.y-a.y)>8)return false;
    this.start(a,L,'lead');return true},
  start(a,b,kind){if(kind==='rut')a.rutT=b.rutT=W.time+DAY*.5;for(const[x,y]of[[a,b],[b,a]]){Eco.set(x,'display',y.x,y.y,0,y.id);x.fk=kind;x.fT=0;x.face=(y.x-y.y)>(x.x-x.y)?1:-1}
    this.call(a,kind==='rut'?'rut':'roar');this.call(b,kind==='rut'?'rut':'roar')},
  /* actions: 'display' (a stand-off: face each other, call), 'fight' (clash, wound), 'mourn' */
  act(a,dt,wx){const st=a.state;
    if(st==='mourn'){if(a.tx!=null&&Math.hypot(a.tx-a.x,a.ty-a.y)>.3&&a.mournAt&&Math.hypot(a.mournAt[0]-a.x,a.mournAt[1]-a.y)>1.6)Eco.move(a,dt,a.tx,a.ty,0,wx);if(!(a.mourn>W.time)){a.state='idle';a.think=0}return}
    const b=Eco.byId.get(a.tgt);a.fT=(a.fT||0)+dt;
    if(!b||b.dead||(b.state!=='display'&&b.state!=='fight')||b.tgt!==a.id){a.state='idle';a.think=0;return}
    const d=Math.hypot(b.x-a.x,b.y-a.y),reach=.3+(a.sp.h+b.sp.h)*.24;a.face=(b.x-b.y)>(a.x-a.y)?1:-1;
    if(st==='display'){if(d>reach*1.6)Eco.move(a,dt,b.x,b.y,0,wx,.6);if(a.fT>2.5+Math.random()*.5){a.state='fight';a.fT=0;a.bite=Math.random()*.6}return}
    /* fight */
    if(d>reach){Eco.move(a,dt,b.x,b.y,0,wx);return}
    a.bite=(a.bite||0)-dt;if(a.bite>0)return;a.bite=.9+Math.random()*.6;a.lunge=.3;
    const k=a.fk,base=k==='pride'?.085:k==='lead'?.04:k==='terr'?.05:.028,dm=base*Math.sqrt(Eco.mass(a)/Math.max(.2,Eco.mass(b)))*(.6+Math.random()*.8)*Math.sqrt(this.rank(a)/Math.max(.1,this.rank(b)));
    a.stamina=Math.max(0,a.stamina-.08);b.stamina=Math.max(0,b.stamina-.1);
    if(Math.random()<.55){b.hp-=dm;b.bleed=Math.min(1.5,(b.bleed||0)+dm*(k==='rut'?.5:1.2));b.hit=.3;b.lastHurt='killed by a rival';if(dm>.05)Eco.splat(b.x,b.y,.12,0)}
    const quit=k==='pride'?.3:k==='lead'?.5:.55;
    if(b.hp<=0){Eco.die(b,'killed by a rival',a);this.won(a,b,k,true);return}
    if(b.hp<quit||b.stamina<.08)this.won(a,b,k,false);else if(a.fT>40){if(a.hp>=b.hp)this.won(a,b,k,false);else this.won(b,a,k,false)}},
  won(w,l,k,killed){w.state='idle';w.think=.6;w.wins=(w.wins||0)+1;this.call(w,k==='rut'?'rut':'roar');w.fk=null;
    if(!killed){l.fk=null;l.lostT=W.time+DAY*(k==='rut'?.8:.4);Eco.flee(l,w);
      /* a beaten lion is finished off now and then: the winner keeps at it */
      if(k==='pride'&&Math.random()<.3){Eco.die(l,'killed by a rival',w);killed=true}}
    const sp=w.sp,nm=sp.name.toLowerCase();
    if(k==='rut'){w.harem=W.time+DAY*.8;if(sp.mass>=2)this.log(w.name+' won the rut contest against '+l.name+' ('+this.pl(nm)+')'+(killed?', killing it':'')+'.','rut'+sp.id)}
    else if(k==='lead'){const g=Eco.groups.get(w.group);if(g&&!killed&&g.id===l.group){g.leader=w.id;if(Math.random()<.35){l.natal=g.id;Eco.leave(l);l.nomad=1}}else if(g&&killed)g.leader=w.id;
      this.log(w.name+' took the lead of the '+nm+' pack from '+l.name+(killed?', who died of the fight':'')+'.','leadch'+sp.id)}
    else if(k==='pride'){this.takeover(w,l,killed)}
    else if(k==='terr'&&sp.mass>=2)this.log('Two '+nm+' groups clashed at the edge of their ranges; '+w.name+"'s held its ground.",'terr'+sp.id)},

  /* ---------- territory ---------- */
  territory(a,g){const sp=a.sp,h=this.home(g);if(!h)return false;const L=Eco.byId.get(g.leader);if(L&&L.state==='sleep'){h.x+=(L.x-h.x)*.05;h.y+=(L.y-h.y)*.05}   /* the home range drifts with where the group beds down */
    let ix=null;Eco.near(a,Math.min(14,sp.territory),b=>{if(b.sp.kind!==sp.kind||b.group===a.group||Eco.juv(b)||b.dead||b.state==='flee')return;if(Math.hypot(b.x-h.x,b.y-h.y)>sp.territory)return;if(!ix||Eco.mass(b)>Eco.mass(ix))ix=b});
    if(!ix)return false;this.call(a,'roar');
    if(sp.pride&&ix.sex==='M'&&a.sex==='M'){if(!(ix.lostT>W.time)){this.start(a,ix,'pride');ix.fk='pride';a.fk='pride'}return true}
    const gs=G=>{let m=0;if(!G)return 0;for(const id of G.members){const b=Eco.byId.get(id);if(b&&!Eco.juv(b))m+=Eco.mass(b)}return m};
    const mine=gs(g),theirs=ix.group?gs(Eco.groups.get(ix.group)):Eco.mass(ix);
    if(mine>theirs*1.2){Eco.set(a,'defend',ix.x,ix.y,1,ix.id);if(ix.group)for(const id of Eco.groups.get(ix.group)?.members||[]){const b=Eco.byId.get(id);if(b&&!b.dead&&b.state!=='fight')Eco.flee(b,a)}else Eco.flee(ix,a);return true}
    if(theirs>mine*1.4){h.x+=(a.x-ix.x)*.3;h.y+=(a.y-ix.y)*.3;Eco.flee(a,ix);return true}   /* outnumbered: give ground */
    if(Math.random()<.25&&!(ix.lostT>W.time)){this.start(a,ix,'terr');return true}return false},

  /* ---------- lions ---------- */
  lion(a,g){const sp=a.sp;
    if(g&&a.sex==='M'&&!a.nomad){const c=this.pride(g);if(c.M>1){/* two grown males in one pride: the weaker goes, or they fight it out */let o=null;for(const id of g.members){const b=Eco.byId.get(id);if(b&&b!==a&&b.sex==='M'&&!Eco.juv(b))o=b}
        if(o&&o.state!=='fight'&&o.state!=='display'){if(this.rank(a)<this.rank(o)*.8){a.natal=g.id;Eco.leave(a);a.nomad=1;return true}this.start(a,o,'pride');return true}}}
    if(a.group)return false;
    /* alone: a nomad looks for a pride */
    let best=null,bs=0,fem=null;Eco.near(a,34,(b,d2)=>{if(b.sp.kind!==sp.kind||b.dead||Eco.juv(b)||b===a)return;
      if(!b.group){if(b.sex!==a.sex&&!fem)fem=b;return}const G=Eco.groups.get(b.group);if(!G||G.id===a.natal)return;const s=1/(1+Math.sqrt(d2)*.05);if(s>bs){bs=s;best=G}});
    if(best){const c=this.pride(best);
      if(this.prideFits(a,best)){Eco.join(a,best);a.nomad=0;this.call(a,'roar');if(a.sex==='M')this.log('A nomad '+sp.name.toLowerCase()+', '+a.name+', took over a pride that had no male.','prideM');return true}
      if(a.sex==='M'&&c.M===1&&!(a.lostT>W.time)&&a.hp>.75){let res=null;for(const id of best.members){const b=Eco.byId.get(id);if(b&&b.sex==='M'&&!Eco.juv(b))res=b}
        if(res&&res.state!=='fight'&&res.state!=='display'){const d=Math.hypot(res.x-a.x,res.y-a.y);if(d<7){if(this.rank(a)>this.rank(res)*.7){this.start(a,res,'pride');this.log('A nomad '+sp.name.toLowerCase()+', '+a.name+', challenged '+res.name+' for his pride.','prideC'+res.id)}else{a.lostT=W.time+DAY*.5;Eco.flee(a,res)}return true}
          Eco.set(a,'roam',res.x,res.y,0);return true}}}
    if(fem&&!fem.group){const G=Eco.newGroup(a.sex==='F'?a:fem);Eco.join(a.sex==='F'?fem:a,G);a.nomad=fem.nomad=0;G.home={x:a.x,y:a.y};this.call(a,'roar');return true}
    if(a.state!=='roam'&&Math.random()<.4){const an=Math.random()*6.283,r=10+Math.random()*16;Eco.set(a,'roam',a.x+Math.cos(an)*r,a.y+Math.sin(an)*r,0);return true}
    return false},
  takeover(w,l,killed){const sp=w.sp,Gl=Eco.groups.get(l.group),Gw=Eco.groups.get(w.group);
    if(Gl&&Gl!==Gw&&(!Gw||w.nomad)){   /* the challenger won: the pride is his */
      if(!killed){l.natal=Gl.id;Eco.leave(l);l.nomad=1}
      if(this.prideFits(w,Gl)){Eco.join(w,Gl);w.nomad=0}
      for(const id of[...Gl.members]){const c=Eco.byId.get(id);if(c&&Eco.juv(c)&&c.sex==='M'&&c.father===l.id&&c.age>c.sp.mature*.5){c.natal=Gl.id;Eco.leave(c);c.nomad=1}}   /* the old male's half-grown sons are driven out with him */
      this.log(w.name+' '+(killed?'killed':'drove off')+' '+l.name+' and took over his pride.','prideT'+Gl.id)}
    else this.log(w.name+' '+(killed?'killed':'drove off')+' '+l.name+(Gw?' and kept his pride.':'.'),'prideD'+w.id)},

  /* lions hunt as a pride: alone a lion is a poor hunter (power and bite fall off) */
  coop(p){if(!p.sp.coop)return 1;let help=0;Eco.near(p,5,b=>{if(b!==p&&b.group&&b.group===p.group&&!Eco.juv(b)&&!b.dead)help++});return help?1:.55}
};

;
