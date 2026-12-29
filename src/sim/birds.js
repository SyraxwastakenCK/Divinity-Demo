/* ---- src/sim/birds.js ---- */
'use strict';
/* ===== Birds: animals that fly (species with fly:1; the griffon vulture and the golden eagle) =====
   Birds live in Eco's list like every other animal (needs, ageing, death, the inspector all work as usual), but this
   module does their thinking and their moving. A bird has an altitude, a.alt (in cell heights; 0 = on the ground), and
   in the air it ignores the ground: rivers, cliffs and forests pass below.

   On the ground   idle (preening), walk, feed (at a carcass), sleep (at its roost), nest (sitting on its egg),
                   takeoff (plays the take-off frames, which climb), landing (plays the landing frames, which come down).
   In the air      soar (gliding in wide circles over its range, watching), fly (flapping, heading somewhere), circle
                   (turning over a carcass, coming lower), land (the final glide down to a spot on the ground).

   A vulture finds food with its eyes, from high up: a carcass within its sight, or other vultures circling and
   dropping out of the sky, which it follows from far off (this is how a whole flock gathers at a kill). Big hunters
   still on their kill (a lion, wolves) keep them circling or waiting nearby on the ground until they leave; a hungry
   lion that walks up drives them off. At a carcass they squabble over the best place.
   They roost on high, rocky ground. Pairs keep one nest there; the female lays one egg, the pair takes turns sitting on
   it (an egg left alone too long chills), the chick stays in the nest and is fed by its parents until it is grown.
   The golden eagle (sp.hunter) turns this round: it hunts first - a stoop from high up on a rabbit, a hare, a squirrel,
   a fox cub or a fawn - and comes down to carrion only when hungry (sp.carrionAt) and nothing runs below. It does not
   follow other birds to a carcass (only sp.flockFeed does), keeps away from the desert and nests on rocks in the
   mountains, far from other pairs of its kind (sp.nestGap).
   Vultures (sp.flock [min,max]) go about in small flocks of three or four: one leads, the others soar with it in
   loose company, rest where it rests and roost by it at night. A pair keeps to one flock. */
const BIRD_AIR={soar:1,fly:1,circle:1,land:1,hunt:1};
const Birds={
  nests:[],nid:1,
  reset(){this.nests=[];this.nid=1;this.fl=new Map()},
  fl:new Map(),
  /* ---------- flocks ---------- */
  leader(a){if(!a.flk||a.flk===a.id)return null;const L=Eco.byId.get(a.flk);if(!L||L.dead||L.flk!==L.id){a.flk=0;return null}return L},
  off(a){const an=(a.id*2.39)%6.283,r=1.6+(a.id%3)*.7;return[Math.cos(an)*r,Math.sin(an)*r*.8]},
  flocks(){const M=this.fl=new Map();const loose=[];
    for(const a of Eco.list){if(a.dead||!a.sp.flock||a.nestId)continue;if(Eco.juv(a)){a.flk=0;continue}
      if(a.flk){const L=a.flk===a.id?a:Eco.byId.get(a.flk);if(L&&!L.dead&&L.flk===L.id){(M.get(L.id)||M.set(L.id,[]).get(L.id)).push(a);continue}a.flk=0}loose.push(a)}
    for(const a of loose){const mx=a.sp.flock[1];let best=null,bd=120*120;
      const p=a.pairId&&Eco.byId.get(a.pairId),pf=p&&p.flk&&M.get(p.flk);
      if(pf&&pf.length<mx+1)best=p.flk;   /* with its mate (a pair may make a flock one over) */
      else for(const[id,m]of M){if(m.length>=mx||m[0].spId!==a.spId)continue;const L=Eco.byId.get(id),d2=(L.x-a.x)**2+(L.y-a.y)**2;if(d2<bd){bd=d2;best=id}}
      if(best){a.flk=best;M.get(best).push(a);const L=Eco.byId.get(best);if(!this.myNest(a)&&L.home){a.home={x:L.home.x,y:L.home.y};a.homeRock=L.homeRock}}
      else{a.flk=a.id;M.set(a.id,[a])}}
    /* a flock of one joins up with another small one when they meet */
    for(const[id,m]of M){if(m.length!==1)continue;const a=m[0];for(const[id2,m2]of M){if(id2===id||m2.length>=a.sp.flock[1]||m2[0].spId!==a.spId)continue;const L=Eco.byId.get(id2);if(Math.hypot(L.x-a.x,L.y-a.y)<120){a.flk=id2;m2.push(a);M.delete(id);break}}}},
  isAir(a){return a.alt>.02||BIRD_AIR[a.state]},
  nest(a){return a.nestId?this.nests.find(n=>n.id===a.nestId):null},

  /* ---------- places ---------- */
  /* a roost and nest site: high, rocky, dry ground away from people and other nests, near where it is */
  site(a){const N=W.N;let best=null,bs=-1;
    for(let k=0;k<260;k++){const r=6+Math.random()*30,an=Math.random()*6.283,x=a.x+Math.cos(an)*r,y=a.y+Math.sin(an)*r;
      if(x<2||y<2||x>N-2||y>N-2)continue;const i=(y|0)*N+(x|0);if(W.H[i]<W.sea||W.Vo[i]>=.5||!Eco.walkable(x,y,a.sp)||Eco.zoneAt(x,y))continue;
      if(Eco.Wet&&Eco.Wet[i])continue;
      const dd=Veg.DD?Veg.DD[i]:0;if(a.sp.nearDesert&&dd>a.sp.nearDesert)continue;   /* its roost is in or by the desert */
      if(!a.sp.desert&&!a.sp.nearDesert&&Eco.dry(i))continue;   /* an eagle's is not */
      const gap=a.sp.nestGap||4,mine=a.nestOf||0;
      const hab=HAB[Env.hk[i]],rock=(Eco.Ac?Eco.Ac[i]:0),s=(hab==='mountain'?(a.sp.hunter?3:2):0)+Math.min(2,rock)+W.H[i]*(a.sp.hunter?3:2)+(a.sp.nearDesert?(hab==='desert'?1:hab==='oasis'?.8:0)-dd*.08:0)-Math.min(3,(Env.Wd[i]||0)/30)+Eco.suit(a.sp,i)
        -(this.nests.some(n=>n.id!==mine&&Math.hypot(n.x-x,n.y-y)<(n.spId===a.spId?gap:4))?5:0);   /* away from other nests: far from its own kind's (an eagle pair's territory) */
      if(s>bs){bs=s;best={x,y,rock:hab==='mountain'||rock>=1}}}
    return best||{x:a.x,y:a.y,rock:false}},
  /* the nearest carcass worth landing at, in sight (from high up a vulture sees far) */
  carcass(a){const R=(this.isAir(a)?a.sp.vision:a.sp.vision*.4)*a.g.vision*(1+Math.max(0,a.hunger-.5));   /* a hungry bird searches harder, scanning further */
    let best=null,bs=0;for(const c of Eco.corpses){if(c.meat<.3||c.sp.fly)continue;const d=Math.hypot(c.x-a.x,c.y-a.y);if(d>R)continue;const s=Math.min(c.meat,3)/(d+6);if(s>bs){bs=s;best=c}}return best},   /* worth the trip: the most meat for the distance (a jerboa's scraps are not) */
  /* something to kill, when there is no carcass about: first anything wounded and small enough (or collapsed), then the
     small desert animals it can take - lizards, jerboas, fennec kits (sp.prey; 'kit' = only the young) */
  prey(a){const sp=a.sp,L=sp.prey||{},R=(this.isAir(a)?sp.vision*.6:sp.vision*.25)*a.g.vision*(1+Math.max(0,a.hunger-.5)),ma=Eco.mass(a);let best=null,bs=0;
    Eco.near(a,R,(b,d2)=>{if(b.dead||b===a||b.sp.fly||b.owner||b.alt>.02||b.state==='hibernate'&&b.home&&Math.hypot(b.home.x-b.x,b.home.y-b.y)<.5)return;
      const mb=Eco.mass(b),hurt=b.state==='down'||b.hp<.45||(b.bleed||0)>.05;let w=0;
      if(hurt&&(b.state==='down'?mb<ma*3.5:mb<ma*1.4))w=2.2+(1-b.hp);                              // the wounded first
      else{const k=L[b.spId];if(k&&(k.kit?Eco.juv(b):true))w=k.w}
      if(!w||(b.chT>W.time-3&&b.chBy!==a.id))return;const s=w/(Math.sqrt(d2)+4);if(s>bs){bs=s;best=b}});
    return best},
  /* the strike: talons and beak; small prey, wounded or collapsed prey is easier to kill. A miss wounds, or nothing */
  strike(a,p){const hurt=p.state==='down'?1:p.hp<.45?.3:0,ch=Math.min(.95,.42+hurt+(1-p.hp)*.2-(p.state==='flee'?.12:0)+(Eco.mass(a)/(Eco.mass(p)+.05)>6?.15:0)+(a.sp.strike||0));
    a.lunge=.6;a.face=(p.x-p.y)>(a.x-a.y)?1:-1;p.hit=.35;
    if(Math.random()<ch){Eco.die(p,'predation',a);const c=Eco.corpses[Eco.corpses.length-1];if(c&&c.of===p.id){a.tgt=c.id;a.kill=c.id;return c}return null}
    p.hp-=.18+Math.random()*.15;p.bleed=(p.bleed||0)+.04;p.lastHurt='predation';if(p.hp<=0)Eco.die(p,'wounds from a predator',a);a.huntMiss=(a.huntMiss||0)+1;return null},
  /* where other vultures are going down: circling, landing, feeding (seen from much further than a carcass) */
  follow(a){if(!this.isAir(a)||!a.sp.flockFeed)return null;const R=a.sp.vision*2.2;let best=null,bd=R*R;
    for(const b of Eco.list){if(b===a||b.dead||b.spId!==a.spId||(b.state!=='circle'&&b.state!=='land'&&b.state!=='feed'))continue;const c=Eco.corpses.find(c=>c.id===b.tgt);if(!c||c.meat<.3)continue;
      const d2=(b.x-a.x)**2+(b.y-a.y)**2;if(d2<bd){bd=d2;best=c}}return best},
  /* the nearest water's edge, searched far and wide (a bird crosses the desert to an oasis or a river in an hour) */
  water(a){const N=W.N;for(let r=4;r<=260;r+=5){let best=null,bd=1e9;const n=Math.min(48,8+r);
      for(let k=0;k<n;k++){const an=k/n*6.283+r*.37,x=a.x+Math.cos(an)*r,y=a.y+Math.sin(an)*r;if(x<1||y<1||x>=N-1||y>=N-1)continue;const j=(y|0)*N+(x|0);
        if(Eco.atWater(j)&&Eco.walkable(x,y,a.sp)){const d=Math.hypot(x-a.x,y-a.y);if(d<bd){bd=d;best=[x,y]}}}
      if(best)return best}return null},
  /* a big hunter on this carcass (or right by it): wait */
  held(a,c){const g=c.guard;if(g&&g.t>W.time-4&&g.m>Eco.mass(a)*1.3)return true;
    let h=false;Eco.near({x:c.x,y:c.y},2,b=>{if(!b.dead&&!b.sp.fly&&b.sp.hunts&&b.sp.mass>1.5&&(b.tgt===c.id||b.state==='feed')){h=true;return false}});return h},
  /* something on the ground that would catch it: a hunter close by that is not busy eating, or a person */
  danger(a){let th=null;Eco.near(a,a.state==='feed'?2.4:3.2,b=>{if(b.dead||b.sp.fly||b===a)return;
      if(b.sp.hunts&&b.sp.mass>1.5&&!(b.state==='feed'&&b.tgt===a.tgt)&&(b.hunger>.45||b.state==='hunt'||b.state==='feed')){th=b;return false}});
    if(!th&&typeof Folk!=='undefined')th=Folk.scare(a);return th},

  /* ---------- deciding ---------- */
  decide(a,s,hr,wx,juv){
    const sp=a.sp,night=hr<6||hr>19.5,air=this.isAir(a),st=a.state;
    if(st==='takeoff'||st==='landing')return;                         // committed
    if((st==='hunt'||st==='pounce')&&(a.huntT||0)<30&&Eco.byId.get(a.tgt)&&!Eco.byId.get(a.tgt).dead)return;   // on a hunt: act() sees it through
    // a nestling: stays in the nest until it is grown; looks round and begs by day, sleeps at night
    if(a.nestId&&juv){const n=this.nest(a);if(n){a.x=n.x+.03;a.y=n.y+.03}else a.nestId=0;a.alt=0;a.state=night?'sleep':'idle';return}
    if(a.nestId&&!juv){a.nestId=0;this.say(a,'fledged');}
    const n=this.myNest(a);
    if(!air){
      const th=this.danger(a);if(th){this.takeoff(a,a.x+(a.x-th.x)*4+(Math.random()-.5)*4,a.y+(a.y-th.y)*4+(Math.random()-.5)*4,'soar');return}
      if(st==='feed'&&a.hunger>.06)return;                             // eating (act() ends it)
      if(st==='drink'&&a.thirst>.05&&Eco.atWater(Eco.idx(a)))return;   // drinking its fill
      if(n&&n.egg&&n.sit===a.id&&this.at(a,n,.8)&&this.duty(a,n)){a.state='nest';return}   /* its turn on the egg */
    }
    // dying of thirst or hunger comes before the egg, the night and everything else
    const parched=a.thirst>.68,starving=a.hunger>.85;
    if(parched&&!(starving&&a.hunger>a.thirst)){if(!air&&Eco.atWater(Eco.idx(a))){a.state='drink';return}const w=a.wpos&&Math.random()<.7?a.wpos:this.water(a);if(w){this.goTo(a,w[0],w[1],'drink');return}}
    // pairs, eggs and chicks
    if(a.pairId){const p=Eco.byId.get(a.pairId);if(!p||p.dead)a.pairId=0}   /* widowed: it will pair again */
    if(!juv&&!a.pairId&&Eco.canMate(a))this.pair(a);
    if(n&&n.egg&&this.duty(a,n)){this.goTo(a,n.x,n.y,'nest');return}
    if(n&&n.chick&&a.hunger<.25&&a.fedT!==n.chick&&(W.time-(a.feedAt||-1e9))<DAY*.6){this.goTo(a,n.x,n.y,'feedChick');return}
    if(a.sex==='F'&&a.pairId&&!a.preg&&Eco.canMate(a)&&!(n&&(n.egg||n.chick))){const m=Eco.byId.get(a.pairId);if(m&&!m.dead&&Math.hypot(m.x-a.x,m.y-a.y)<4&&Eco.canMate(m)){a.preg=sp.gest*(.9+Math.random()*.2);a.mate=m.id;m.cool=sp.cool*.4;this.say(a,'pair')}}
    // night: back to the roost
    if((night||a.energy<.12)&&!starving){const h=this.home(a),n2=this.myNest(a);
      if(!n2&&Math.hypot(h.x-a.x,h.y-a.y)>25){if(!air){a.state='sleep';return}const g=this.ground(a);a.state='land';a.tx=g[0];a.ty=g[1];a.after='sleep';return}   /* far from home at dusk: roosts where it is */
      if(this.at(a,h,1)){if(!air){a.state='sleep';return}}this.goTo(a,h.x,h.y,'sleep');return}
    // thirst: down to a river, lake or oasis edge to drink (it gets some water from carcasses)
    if(a.thirst>.5&&!(a.hunger>.75&&a.hunger>a.thirst)){if(!air&&Eco.atWater(Eco.idx(a))){a.state='drink';return}
      const w=a.wpos&&Math.random()<.7?a.wpos:this.water(a);if(w){this.goTo(a,w[0],w[1],'drink');return}}
    // hunger: find food
    // its own kill, however small, is eaten before anything else
    if(a.kill){const k=Eco.corpses.find(c=>c.id===a.kill&&c.meat>.01);if(!k)a.kill=0;else if(a.hunger>.05){a.tgt=k.id;const d=Math.hypot(k.x-a.x,k.y-a.y);
      if(!air){if(d<.9){a.state='feed';return}a.state='walk';a.tx=k.x;a.ty=k.y;return}a.state='land';a.tx=k.x+.3;a.ty=k.y+.2;a.after='feed';return}}
    const huntAt=sp.huntAt||.38,carrAt=sp.carrionAt||.3;
    if(a.hunger>Math.min(huntAt,carrAt)){
      /* no carcass in sight (a vulture), or first of all (an eagle): hunt - the wounded first, then its prey */
      const hunt=()=>{if(a.hunger<=huntAt||a.fail>W.time)return false;const p=this.prey(a);if(!p)return false;a.tgt=p.id;a.huntT=0;a.huntMiss=0;p.chT=W.time;p.chBy=a.id;
          if(!air&&Math.hypot(p.x-a.x,p.y-a.y)<1.6){a.state='pounce';return true}
          if(air){a.state='hunt';return true}this.takeoff(a,p.x,p.y,'hunt');return true};
      if(sp.hunter&&hunt())return;
      const c=a.hunger>carrAt?(air?this.follow(a):null)||this.carcass(a):null;
      if(c){a.tgt=c.id;const d=Math.hypot(c.x-a.x,c.y-a.y),held=this.held(a,c);
        if(!air){if(held||d>6){this.takeoff(a,c.x,c.y,held?'circle':'fly');return}
          if(d<.9){a.state='feed';return}a.state='walk';a.tx=c.x+(Math.random()-.5)*.6;a.ty=c.y+(Math.random()-.5)*.4;return}
        if(d>4){a.state='fly';a.tx=c.x;a.ty=c.y;a.flap=d>25?1:0;return}
        if(held){if(a.state!=='circle')a.circT=0;a.state='circle';a.cx=c.x;a.cy=c.y;return}
        if(a.state==='circle'&&(a.circT||0)<5){return}               // a few turns before going down
        const spot=this.spot(a,c);a.state='land';a.tx=spot[0];a.ty=spot[1];a.after='feed';return}
      if(!sp.hunter&&hunt())return;
      if(air){this.soar(a);return}
      this.takeoff(a,a.x+(Math.random()-.5)*20,a.y+(Math.random()-.5)*20,'soar');return}
    // fed: rest at the roost in the heat of the day, otherwise soar over its range; a flock does it together
    const FL=this.leader(a);
    if(FL){const o=this.off(a),fx=FL.x+o[0],fy=FL.y+o[1],fd=Math.hypot(fx-a.x,fy-a.y);
      if(this.isAir(FL)){if(!air){this.takeoff(a,fx,fy,'soar');return}this.soar(a);return}
      if(fd>2.5){this.goTo(a,fx,fy,'idle');return}if(air){const g=this.ground(a);a.state='land';a.tx=fx;a.ty=fy;a.after='idle';return}a.state='idle';return}
    if(!air){if(Math.random()<(hr>10&&hr<16?.25:.08)){this.takeoff(a,a.x+(Math.random()-.5)*16,a.y+(Math.random()-.5)*16,'soar');return}a.state='idle';return}
    const h=this.home(a);if(Math.random()<.04||(hr>11&&hr<15&&Math.random()<.08)){this.goTo(a,h.x,h.y,'idle');return}
    this.soar(a);
  },
  say(a,k){if(typeof Social==='undefined')return;const nm=a.name,sn=a.sp.name.toLowerCase(),where=a.sp.hunter?'in the mountains':'on the rocks';
    if(k==='pair')Social.log(nm+' and her mate are nesting: a '+sn+' pair '+where+'.','vpair'+a.id);
    else if(k==='egg')Social.log('A '+sn+' has laid an egg in her nest '+where+'.','vegg'+a.id);
    else if(k==='hatch')Social.log('A '+sn+' chick has hatched.','vhatch'+a.id);
    else if(k==='chill')Social.log('A '+sn+' egg, left alone too long, has gone cold.','vchill'+a.id);
    else if(k==='fledged')Social.log('A young '+sn+', '+nm+', has left the nest and taken to the air.','vfl'+a.id)},
  home(a){if(!a.home||!a.homeRock&&Math.random()<.02){const s=this.site(a);a.home={x:s.x,y:s.y};a.homeRock=s.rock?1:0}
    const n=this.myNest(a);if(n)return{x:n.x,y:n.y};const L=this.leader(a);if(L&&!this.myNest(L)&&L.home){const o=this.off(a);return{x:L.home.x+o[0]*.6,y:L.home.y+o[1]*.6}}return a.home},
  myNest(a){if(a.nestOf){const n=this.nests.find(n=>n.id===a.nestOf);if(n)return n;a.nestOf=0}return null},
  at(a,p,r){return Math.hypot(p.x-a.x,p.y-a.y)<r},
  /* go to a place: fly if far (taking off first), walk if close */
  goTo(a,x,y,then){const d=Math.hypot(x-a.x,y-a.y);a.after=then;
    if(!this.isAir(a)){if(d<1.2&&!(then==='drink'&&!Eco.atWater(Eco.idx(a)))){a.state=then==='feedChick'?'idle':then;if(then==='feedChick')this.feedChick(a);return}if(d<5){a.state='walk';a.tx=x;a.ty=y;a.wfail=(a.wfail||0)+(d<1.2?1:0);if(a.wfail>4){a.wpos=null;a.wfail=0}return}this.takeoff(a,x,y,'fly');a.after=then;return}
    if(d<3){a.state='land';a.tx=x;a.ty=y;return}a.state='fly';a.tx=x;a.ty=y;a.flap=d>30?1:0},
  takeoff(a,x,y,next){if(!isFinite(x)||!isFinite(y)){x=a.x;y=a.y}a.state='takeoff';a.stT=0;a.alt=0;a.next=next||'soar';a.tx=Math.max(1,Math.min(W.N-1,x));a.ty=Math.max(1,Math.min(W.N-1,y));if(a.next==='circle'){a.cx=a.tx;a.cy=a.ty;a.circT=0}a.face=(a.tx-a.ty)>(a.x-a.y)?1:-1},
  soar(a){const L=this.leader(a);
    if(L&&this.isAir(L)){const o=this.off(a),lx=L.x+o[0]*1.6,ly=L.y+o[1]*1.6;a.tx=Math.max(2,Math.min(W.N-2,lx+(L.tx-L.x)*.3));a.ty=Math.max(2,Math.min(W.N-2,ly+(L.ty-L.y)*.3));a.state='soar';a.flap=Math.hypot(lx-a.x,ly-a.y)>12?1:0;return}   /* in the leader's company, a little apart */
    const h=this.home(a);if(a.state!=='soar'||Math.hypot(a.tx-a.x,a.ty-a.y)<3||Math.random()<.05){
      const R=(a.sp.range||40)*(1+Math.max(0,a.hunger-.3)*3);   /* soars over the desert and its edges: a hungry one ranges further, still over dry land */
      for(let k=0;k<8;k++){const an=Math.random()*6.283,r=R*Math.sqrt(Math.random()),x=Math.max(2,Math.min(W.N-2,h.x+Math.cos(an)*r)),y=Math.max(2,Math.min(W.N-2,h.y+Math.sin(an)*r));a.tx=x;a.ty=y;
        const j=(y|0)*W.N+(x|0);if(!a.sp.desert&&!a.sp.nearDesert){if(!Eco.dry(j))break;continue}   /* an eagle: over its hills and plains, never the desert */
        if(!Veg.DD||a.hunger>.8||Veg.DD[j]<=(a.sp.nearDesert||255)*(a.hunger>.6?3:1))break}}   /* a starving one goes wherever there may be food */
    a.state='soar';a.flap=0},
  /* a place at the carcass: round it, a little apart from the birds already there */
  spot(a,c){let k=0;Eco.near({x:c.x,y:c.y},1.6,b=>{if(b!==a&&b.sp.fly&&b.state==='feed')k++});const an=(a.id*2.39+k*1.3)%6.283,r=.45+Math.min(1,k*.18);return[c.x+Math.cos(an)*r,c.y+Math.sin(an)*r*.7]},

  /* ---------- nesting ---------- */
  pair(a){let best=null,bd=120*120;   /* a bird looks for a mate far and wide */for(const b of Eco.list){if(b===a||b.dead||b.spId!==a.spId||b.sex===a.sex||b.pairId||Eco.juv(b))continue;const d2=(b.x-a.x)**2+(b.y-a.y)**2;if(d2<bd){bd=d2;best=b}}
    if(!best)return;a.pairId=best.id;best.pairId=a.id;const f=a.sex==='F'?a:best,m=f===a?best:a;this.home(f);m.home=f.home;m.homeRock=f.homeRock},
  /* the egg (Eco.birth calls this for birds) */
  lay(m){const sp=m.sp;this.home(m);let n=this.myNest(m);
    if(!n){n={id:this.nid++,spId:m.spId,x:m.home.x,y:m.home.y,v:m.homeRock?1+(this.nid%3):0,egg:0,chick:0,sit:0,alone:0,ani:3,dead:0};this.nests.push(n);m.nestOf=n.id;const p=Eco.byId.get(m.pairId);if(p)p.nestOf=n.id}
    n.egg=1;n.eggT=W.time;n.mom=m.id;n.dad=m.mate||m.pairId||0;n.sit=m.id;n.alone=0;m.preg=0;m.cool=sp.cool;this.say(m,'egg')},
  /* whose turn it is on the egg: the mother, unless she is hungry and her mate is not */
  duty(a,n){const m=Eco.byId.get(n.mom),d=Eco.byId.get(n.dad);
    const need=Math.max(a.hunger,a.thirst*1.1);   /* hungry or thirsty: its mate takes over, or it leaves the egg */
    if(n.sit===a.id){if(need>.55){const o=a===m?d:m;if(o&&!o.dead&&Math.max(o.hunger,o.thirst*1.1)<.45){n.sit=o.id;return false}if(need>.8){n.sit=0;return false}}return true}
    if(!n.sit||!Eco.byId.get(n.sit)||Eco.byId.get(n.sit).dead){if(need<.5){n.sit=a.id;return true}}
    return false},
  feedChick(a){const n=this.myNest(a);if(!n||!n.chick)return;const c=Eco.byId.get(n.chick);if(!c||c.dead){n.chick=0;return}
    c.hunger=Math.max(0,c.hunger-.55);c.thirst=Math.max(0,c.thirst-.3);a.hunger=Math.min(1,a.hunger+.12);a.fedT=n.chick;a.feedAt=-1e9},
  /* the eggs, every step */
  tick(dt){
    if((this.flT=(this.flT||0)-dt)<=0){this.flT=4;this.flocks()}
    for(const n of this.nests){
      if(n.egg){const s=n.sit&&Eco.byId.get(n.sit),on=s&&!s.dead&&s.state==='nest'&&this.at(s,n,.8);n.alone=on?0:n.alone+dt;
        if(n.alone>DAY*.35){n.egg=0;n.sit=0;const m=Eco.byId.get(n.mom);if(m)this.say(m,'chill');continue}
        const sp=SPECIES[n.spId];if(W.time-n.eggT>=sp.incub*YEAR){const m=Eco.byId.get(n.mom),f=Eco.byId.get(n.dad);
          const genes={};for(const key of GENES)genes[key]=cl(((m?m.g[key]:1)+(f?f.g[key]:(m?m.g[key]:1)))/2+gauss()*.035,.6,1.5);
          const c=Eco.spawn(n.spId,n.x+.05,n.y+.05,{age:0,mother:m?m.id:0,father:f?f.id:0,genes,gen:(m?m.gen:1)+1});
          n.egg=0;n.sit=0;if(c){c.nestId=n.id;c.alt=0;c.state='idle';n.chick=c.id;if(m)m.kids.push(c.id);if(f&&f.kids)f.kids.push(c.id);Eco.stats.births++;Eco.stats.bornSp[c.spId]=(Eco.stats.bornSp[c.spId]||0)+1;DV.emit('animalBorn',c,m);if(m)this.say(m,'hatch')}}}
      if(n.chick){const c=Eco.byId.get(n.chick);if(!c||c.dead||!c.nestId)n.chick=0}
    }
    // a nest nobody uses any more falls apart after a while
    this.nests=this.nests.filter(n=>{const used=n.egg||n.chick||Eco.list.some(b=>b.nestOf===n.id&&!b.dead);if(used)n.idle=0;else n.idle=(n.idle||0)+dt;return n.idle<DAY*8})},

  /* ---------- acting ---------- */
  act(a,dt,wx){
    const sp=a.sp,st=a.state;a.alt=a.alt||0;a.flapNow=0;
    switch(st){
      case'takeoff':{const q=this.seqData(a,'takeoff');a.alt=0;if(a.stT>=q.n/q.fps){a.alt=q.lift[q.n-1]/this.px(a)*sp.h;a.state=a.next||'soar';if(a.state==='fly')a.flap=1;a.stT=0}break}
      case'landing':{const q=this.seqData(a,'landing');a.alt=0;if(a.stT>=q.n/q.fps){a.state=a.after==='feedChick'?'idle':a.after||'idle';if(a.after==='feedChick')this.feedChick(a);a.after=null;a.think=0}break}
      case'soar':case'fly':case'circle':case'land':this.flyStep(a,dt,wx);break;
      case'hunt':{const p=Eco.byId.get(a.tgt);a.huntT=(a.huntT||0)+dt;
        if(!p||p.dead||a.huntT>30||a.huntMiss>=3||Math.hypot(p.x-a.x,p.y-a.y)>a.sp.vision*.9){a.state='soar';a.charge=0;a.fail=W.time+DAY*.15;a.think=0;break}
        p.chT=W.time;p.chBy=a.id;this.flyStep(a,dt,wx);
        if(a.state==='hunt'&&a.alt<.55&&Math.hypot(p.x-a.x,p.y-a.y)<.75){const c=this.strike(a,p);   /* the stoop ends in a strike from the air */
          if(c){a.charge=0;a.state='land';a.tx=c.x+(Math.random()-.5)*.4;a.ty=c.y+.25;a.after='feed'}else{a.alt=Math.max(a.alt,.6);a.hd+=Math.PI*.6}}   // missed: pulls up, turns, tries again
        break}
      case'pounce':{const p=Eco.byId.get(a.tgt);a.huntT=(a.huntT||0)+dt;   /* on the ground: a hop and a lunge with open wings */
        if(!p||p.dead||a.huntT>12||Math.hypot(p.x-a.x,p.y-a.y)>3){a.state='idle';a.think=0;a.fail=W.time+DAY*.1;break}
        p.chT=W.time;p.chBy=a.id;
        if(Math.hypot(p.x-a.x,p.y-a.y)>.6){Eco.move(a,dt,p.x,p.y,1,wx);break}
        if((a.pT=(a.pT||0)-dt)<=0){a.pT=.9;const c=this.strike(a,p);if(c){a.state='feed';a.tgt=c.id}else if(a.huntMiss>=3){a.state='idle';a.think=0;a.fail=W.time+DAY*.1}}
        break}
      case'walk':{if(Eco.move(a,dt,a.tx,a.ty,0,wx)){a.state=a.after==='nest'?'nest':a.after==='sleep'?'sleep':a.after==='drink'?'drink':a.tgt&&a.after!=='nest'&&a.after!=='sleep'&&Eco.corpses.some(c=>c.id===a.tgt&&Math.hypot(c.x-a.x,c.y-a.y)<1)?'feed':'idle';if(a.after==='feedChick')this.feedChick(a);a.after=null;a.think=0}break}
      case'feed':{const c=Eco.corpses.find(c=>c.id===a.tgt);if(!c||c.meat<=0){a.state='idle';a.think=0;break}
        const d=Math.hypot(c.x-a.x,c.y-a.y);if(d>1.1){if(Eco.move(a,dt,c.x,c.y,0,wx))a.state='feed';break}
        a.face=(c.x-c.y)>(a.x-a.y)?1:-1;
        const bite=Math.min(c.meat,dt*.12*sp.mass*.3);c.meat-=bite;const got=bite/(sp.mass*.3);a.hunger=Math.max(0,a.hunger-got);a.thirst=Math.max(0,a.thirst-got*.8);a.feedAt=W.time;a.fedT=0;
        /* the squabble: a lunge with open wings at a neighbour; the weaker one backs off a step */
        if(Math.random()<dt*.35){let o=null;Eco.near(a,.9,b=>{if(b!==a&&b.sp.fly&&b.state==='feed'){o=b;return false}});
          if(o){a.lunge=.6;const w=Eco.mass(a)*a.hp>=Eco.mass(o)*o.hp;const l=w?o:a;l.x+=(l.x-(w?a:o).x)*.4;l.y+=(l.y-(w?a:o).y)*.4}}
        if(a.hunger<.04){a.state='idle';a.think=0}break}
      case'flee':{this.takeoff(a,a.tx||a.x+(Math.random()-.5)*10,a.ty||a.y+(Math.random()-.5)*10,'soar');break}   /* driven off a carcass (Eco.guard): up into the air */
      case'nest':{const n=this.myNest(a)||this.nest(a);if(n&&!a.nestId&&!this.at(a,n,.7)){a.state='walk';a.tx=n.x;a.ty=n.y;a.after='nest'}else if(n&&!a.nestId){a.x=n.x+.02;a.y=n.y+.02}break}
      case'drink':if(!Eco.atWater(Eco.idx(a))){a.state='idle';a.think=0;break}a.thirst=Math.max(0,a.thirst-dt*.25);a.wpos=[a.x,a.y];if(a.thirst<.04){a.state='idle';a.think=0}break;
      case'sleep':case'idle':case'rest':if(st==='idle'&&Math.random()<dt*.1)a.face=-a.face;break;
      default:a.state=a.alt>.02?'soar':'idle';
    }
    if(a.alt<=.02&&!BIRD_AIR[a.state])a.alt=0;
  },
  seqData(a,k){return ANIMAL_ANIMS[a.sp.anims.M].seq[k]},
  px(a){return ANIMAL_ANIMS[a.sp.anims.M].px},
  /* moving through the air: a steady heading that turns toward the target (wide arcs, not zig-zags); circling goes round
     the carcass; the height follows the task: high when soaring, lower when circling, down to the ground when landing */
  flyStep(a,dt,wx){const sp=a.sp,st=a.state;
    let tx=a.tx,ty=a.ty;
    if(st==='hunt'){const p=Eco.byId.get(a.tgt);if(p){tx=p.x;ty=p.y;if(p.moving&&p.tx!=null){tx+=(p.tx-p.x)*.12;ty+=(p.ty-p.y)*.12}}}   /* aims a little ahead of a running animal */
    if(st==='circle'){if(a.cx==null){a.cx=a.tx;a.cy=a.ty}a.circT=(a.circT||0)+dt;const R=2.6,an=(a.circA=(a.circA||Math.random()*6.283)+dt*.55);tx=a.cx+Math.cos(an)*R;ty=a.cy+Math.sin(an)*R}
    const dx=tx-a.x,dy=ty-a.y,d=Math.hypot(dx,dy);
    if(st==='hunt'){a.charge=d<6?1:0}
    const want=st==='hunt'?(d<6?Math.max(.2,(d-.4)*.45):2.6):st==='land'?Math.min(a.alt,Math.max(0,(d-.3)*.9)):st==='circle'?Math.max(1.6,2.8-(a.circT||0)*.15):st==='fly'?3:3.6;
    const climb=(want-a.alt);a.alt=Math.max(0,a.alt+Math.sign(climb)*Math.min(Math.abs(climb),dt*(climb>0?(a.flap?.9:.45):st==='land'?1.6:st==='hunt'&&a.charge?2.4:.6)));
    if(climb>.4&&!a.flap)a.flapNow=1;
    const v=(a.flap||a.flapNow?2.4:2.0)*sp.speed*(st==='land'?.75:1)*(wx.move||1)*(st==='circle'?.8:1)*(st==='hunt'&&a.charge?1.5:1);   /* the stoop: folded wings, fast */
    const turn=st==='hunt'&&d<3?6:st==='circle'?1.6:Math.max(.9,Math.min(6,2.4*v/Math.max(.4,d)));   /* tighter as it nears the target, so it never orbits it */
    if(a.hd==null)a.hd=Math.atan2(dy,dx);let da=Math.atan2(dy,dx)-a.hd;while(da>Math.PI)da-=6.283;while(da<-Math.PI)da+=6.283;
    a.hd+=Math.max(-turn*dt,Math.min(turn*dt,da));
    if(!isFinite(a.hd))a.hd=0;
    const step=Math.min(v*dt,st==='circle'?v*dt:d+.01);a.x=Math.max(.5,Math.min(W.N-.5,a.x+Math.cos(a.hd)*step));a.y=Math.max(.5,Math.min(W.N-.5,a.y+Math.sin(a.hd)*step));
    a.moving=1;const c=Math.cos(a.hd)-Math.sin(a.hd);if(Math.abs(c)>.15)a.face=c>0?1:-1;a.anim+=step*2;
    if(st==='land'){if(d<.35||a.alt<.2&&d<1.2){a.alt=0;a.x=Math.max(.5,Math.min(W.N-.5,a.x));if(!Eco.walkable(a.x,a.y,sp)){const p=this.ground(a);a.x=p[0];a.y=p[1]}a.state='landing';a.stT=0;a.moving=0}return}
    if(st==='fly'&&d<3.5){a.flap=0;a.think=0}
    if(st==='soar'&&d<2)a.think=0;
  },
  ground(a){for(let r=.5;r<6;r+=.5)for(let k=0;k<8;k++){const x=a.x+Math.cos(k*.785)*r,y=a.y+Math.sin(k*.785)*r;if(Eco.walkable(x,y,a.sp))return[x,y]}return[a.x,a.y]},
};

;
