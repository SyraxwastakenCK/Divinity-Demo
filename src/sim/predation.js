/* ---- src/sim/predation.js ---- */
'use strict';
/* ===== Predation: the hunt =====
   Most hunts fail. What decides one is how near the hunter gets before it is noticed, which animal it picks, and who
   tires first.
     stalk    low and slow, from downwind if there is time (a stalker upwind of its prey circles round first). When the
              prey lifts its head the hunter freezes; stared at for long, an ambush hunter gives it up.
     pack     wolves and lions share the work: some drive from behind, one or two slip round to the far side and lie in
              the way the herd will run
     rush     a short burst (lions, foxes, bears) or a long steady run (wolves), cut across to where the prey will be; in
              the run they shift to the calf, the lame one, the old one that falls behind
     catch    small game: one snatch or pounce that takes it or misses, and after a miss it is already going the other way.
              Big game: teeth in the flank, dragging, kicked at; it slows, goes down, is finished. A kick or a horn can
              lame the hunter, and a lame hunter goes hungry (and is the one that turns up at the sheepfold).
     after    out of breath they lie down; fed, they sleep it off near the kill; foxes bury what is left and come back
   Counted in Eco.hst (hunts, kills by kind), shown in the inspector. */
Object.assign(Eco,{
  hst:{},
  rushD(a,p){const e=a.sp.endure;return(e>=14?5.6:a.sp.mass>4?4.3:a.sp.mass>1.5?3.4:2.5)*(p.state==='graze'||p.state==='eat'||p.state==='drink'?1.1:1)},
  startHunt(a,p){
    this.set(a,'hunt',p.x,p.y,0,p.id);Object.assign(a,{huntT:0,pv:null,hd:1e9,chT0:0,swT:0,charge:0,bite:0,frz:0,miss:0,role:0,cut:0});
    const hx=a.hx||(a.hx={}),h=hx[p.sp.kind]||(hx[p.sp.kind]={t:0,k:0});h.t++;const H=this.hst[a.spId]||(this.hst[a.spId]={t:0,k:0});H.t++;
    if(a.sp.social==='pack'&&a.group){let n=0;for(const id of this.groups.get(a.group)?.members||[]){const b=this.byId.get(id);if(b&&b!==a&&!this.juv(b)&&b.hunger>.2&&b.state!=='hunt'&&b.state!=='feed'&&b.state!=='down'&&Math.hypot(b.x-a.x,b.y-a.y)<20){
      this.set(b,'hunt',p.x,p.y,0,p.id);Object.assign(b,{huntT:0,charge:0,bite:Math.random()*.5,pv:null,hd:1e9,chT0:0,frz:0,miss:0,cut:0,role:n%3===1?2:1});n++}}}   /* 0 leads, 1 a flank, 2 lies in wait on the far side */
  },
  endHunt(a,sec){a.state=a.stamina<.45?'pant':'idle';a.stT=0;a.think=a.state==='pant'?2.5+Math.random()*3:.6;a.fail=sec;a.charge=0;a.miss=0},
  hunt(a,dt,wx){
    const p=this.byId.get(a.tgt),sp=a.sp;a.huntT+=dt;
    if(!p||p.dead){const c=this.corpses.find(c=>c.of===a.tgt);a.charge=0;if(c){a.state='feed';a.tgt=c.id}else{a.state='idle';a.think=0}return}
    const d=Math.hypot(p.x-a.x,p.y-a.y),long=sp.endure>=14,L=this.leader(a),led=L&&L!==a&&L.state==='hunt'&&L.tgt===a.tgt;
    if(p.hid||p.state==='climb'&&d<1.5){a.wtH=(a.wtH||0)+dt;if(d>1)this.move(a,dt,p.x,p.y,0,wx,.7);if(a.wtH>3){a.wtH=0;this.endHunt(a,4+Math.random()*4)}return}   /* gone to ground, or up a tree: it waits a little, then leaves */
    if(d>sp.vision*a.g.vision*1.7||a.stamina<=0&&d>1.2||a.hp<(a.hunger>.85?.15:.38)||a.huntT>70)return this.endHunt(a,5+Math.random()*6);
    const reach=.28+(sp.h+p.sp.h)*.22;
    if(d>reach&&this.cost(sp,this.idx(p))&&(a.huntT%1)<dt){if(++a.cut>3)return this.endHunt(a,4+Math.random()*4)}   // prey escaped across a river or up a cliff
    p.chT=W.time;p.chBy=a.group||a.id;   /* others leave this one alone */
    /* the prey's running speed, smoothed, so the hunter can run to where it will be */
    const pv=a.pv||(a.pv=[p.x,p.y,0,0]);if(dt>0){const k=Math.min(1,dt*3);pv[2]+=((p.x-pv[0])/dt-pv[2])*k;pv[3]+=((p.y-pv[1])/dt-pv[3])*k}pv[0]=p.x;pv[1]=p.y;
    const running=p.state==='flee'||p.state==='protect'||p.state==='bolt',onto=running||p.state==='defend'||p.state==='down'||p.state==='ring'||p.state==='freeze',stare=p.state==='alert'||p.state==='shift',rd=this.rushD(a,p);
    if(led&&L.charge)a.charge=1;
    if(!a.charge){
      if(p.state==='ring'&&d<6){a.rgT=(a.rgT||0)+dt;if(a.rgT>5+(a.group?this.groups.get(a.group)?.members.size||1:1)){a.rgT=0;return this.endHunt(a,7+Math.random()*6)}this.circle(a,dt,p,2.6,wx);return}   /* nothing but horns: they go round it a while, looking for a way in */
      const fast=cl(sp.run/Math.max(.5,p.sp.run),1,1.7);if(onto&&d>rd*(long?1.5:1.12*Math.min(1.25,fast))&&p.state!=='down'){if(long&&d<rd*2)a.charge=1;else return this.endHunt(a,3+Math.random()*4)}   /* it got away in time */
      else if(d<rd*.55||onto||d<rd&&(!led?this.placed(a):false))a.charge=1;
      else{a.run=0;
        if(stare&&p.eyeD!=null&&d<rd*2.4){a.frz+=dt;if(a.frz>(long?3.2:4.5)+a.ph*.5){a.frz=0;if(long||d<rd*1.25)a.charge=1;else return this.endHunt(a,4+Math.random()*5)}else{a.face=(p.x-p.y)>(a.x-a.y)?1:-1;return}}   /* it is looking this way: not a hair moves */
        let tx=p.x,ty=p.y;const ux=(a.x-p.x)/(d||1),uy=(a.y-p.y)/(d||1);
        if(a.role===2){tx=p.x-(L?((L.x-p.x)/(Math.hypot(L.x-p.x,L.y-p.y)||1)):ux)*4.6;ty=p.y-(L?((L.y-p.y)/(Math.hypot(L.x-p.x,L.y-p.y)||1)):uy)*4.6;
          if(d<rd+1.2){const side=a.id%2?1:-1;tx=p.x+(ux-uy*side*.9)*(rd+1.6);ty=p.y+(uy+ux*side*.9)*(rd+1.6)}
          if(Math.hypot(tx-a.x,ty-a.y)<.8){a.inPlace=1;return}}
        else if(a.role===1){const side=a.id%2?1:-1,f=Math.min(3,d*.45);tx=p.x-uy*side*f;ty=p.y+ux*side*f;a.inPlace=d<rd*1.2?1:0}
        else{const w=this.wind(this.idx(p)),up=-(ux*w[0]+uy*w[1]);if(up>.35&&d>rd*.9&&d<rd*3.4&&a.huntT<24){const q=Math.max(rd+.8,d*.85),side=(ux*w[1]-uy*w[0])>0?-1:1;tx=p.x+(ux*.75-uy*side*.9)*q;ty=p.y+(uy*.75+ux*side*.9)*q}}   /* its smell goes ahead of it: round to the other side first */
        if(!this.walkable(tx,ty,sp)){tx=p.x;ty=p.y}
        this.move(a,dt,tx,ty,0,wx,d>rd*2.2?.95:.5);return}}
    if(!a.chT0){a.chT0=a.huntT||.01;a.hd=d;if(p.state!=='down')p.think=Math.min(p.think,.12+Math.random()*.3)}   /* the prey needs a moment to understand */
    a.run=1;
    /* in the rush, the weakest of a fleeing herd: a calf, a limping one, if it is as near (wolves test a herd for it) */
    if((a.swT=(a.swT||0)-dt)<=0&&d>reach){a.swT=1;const vp=this.vul(p);let nb=null,nv=vp*1.25;
      this.near(p,3.2,b=>{if(b.dead||b.hid||b.sp.kind!==p.sp.kind)return;const db=Math.hypot(b.x-a.x,b.y-a.y);if(db>d+.5)return;const v=this.vul(b);if(v>nv&&this.canHunt(a,b)){nv=v;nb=b}});
      if(nb){a.tgt=nb.id;a.pv=null;a.hd=Math.hypot(nb.x-a.x,nb.y-a.y);if(a.group)for(const id of this.groups.get(a.group)?.members||[]){const b=this.byId.get(id);if(b&&b!==a&&b.state==='hunt'&&b.tgt===p.id){b.tgt=nb.id;b.pv=null}}return}}
    /* a chase it cannot win: the prey keeps pulling away, or the hunter is spent - stop early and keep the strength */
    const pat=cl(sp.endure/8,.7,2);
    a.hd=Math.min(a.hd,d);if(d>reach*2&&(a.huntT-a.chT0>2.6*pat&&d>a.hd+1.8*pat||a.huntT-a.chT0>5*pat&&d>1.3||a.stamina<.12))return this.endHunt(a,4+Math.random()*5);
    if(a.stum>W.time){this.move(a,dt,a.x+Math.cos(a.mh||0),a.y+Math.sin(a.mh||0),1,wx,.5);return}   /* threw itself past it */
    if(d>reach){const T=Math.min(1.2,d*.22),ix=p.x+pv[2]*T,iy=p.y+pv[3]*T,ok=this.walkable(ix,iy,sp);this.move(a,dt,ok?ix:p.x,ok?iy:p.y,1,wx);return}
    a.face=(p.x-p.y)>(a.x-a.y)?1:-1;if(p.moving)this.move(a,dt,p.x,p.y,1,wx);
    a.bite=(a.bite||0)-dt;if(a.bite>0)return;a.lunge=.3;
    const ma=this.mass(a),mp=this.mass(p),coop=typeof Social!=='undefined'?Social.coop(a):1,skill=1+Math.min(.3,(a.kills||0)*.03),arm=1-p.sp.armor*(p.state==='curl'?.95:.7);
    if(mp<ma*.45){   /* one snatch */
      const fresh=!running,ag=cl(p.sp.run/Math.max(.5,sp.run)-.75,0,.5),pr=cl((fresh?.62:.24)+(p.state==='sleep'?.3:0)+(1-p.stamina)*.2-ag*.35+(this.vul(p)-1)*.12,.06,.95)*arm*skill*coop*(a.lame>W.time?.7:1)*(mp<ma*.2?.5:1)*(sp.huntFirst?1.45:1);   /* a big hunter is clumsy after small game */
      if(Math.random()<pr){this.wound(p,1.4,a,'predation')}
      else{a.bite=.5+Math.random()*.5;a.stum=W.time+.28;a.v=(a.v||0)*.4;p.think=0;p.stamina=Math.max(0,p.stamina-.06);if(typeof FX!=='undefined'&&FX.near(a.x,a.y))FX.dust(a.x,a.y,[Math.cos(a.mh||0),Math.sin(a.mh||0)]);if(++a.miss>=3)return this.endHunt(a,4+Math.random()*5)}}
    else{a.bite=1+Math.random()*.6;
      if(Math.random()<((running?.22:.44)+.4*(1-p.stamina)+(p.state==='down'?.35:0)+(p.state==='freeze'||p.state==='sleep'?.3:0))*arm*skill*coop){   /* practice: each kill makes the next a little surer */
        p.grip=p.gripT>W.time-.7?Math.min(4,(p.grip||1)+1):1;p.gripT=W.time+.9;
        this.wound(p,cl(.085*Math.sqrt(ma/Math.max(.15,mp))*a.g.size*(.7+Math.random()*.6),.02,.45),a,'predation')}
      else p.gripT=0;
      /* hooves, horns, tusks */
      if(!p.dead&&p.state!=='down'&&mp>=1.8&&Math.random()<.07+p.sp.aggr*.42){this.wound(a,.075*Math.sqrt(mp/Math.max(.2,ma))*(.35+p.sp.aggr)*(.6+Math.random()*.9),p,'killed in a fight');p.lunge=.3;if(a.dead)return;if(a.lame>W.time||a.hp<.45){if(Math.random()<.6)return this.endHunt(a,10+Math.random()*8)}}}
    if(p.dead){a.kills++;const H=this.hst[a.spId];if(H)H.k++;a.hg=[p.x,p.y];if(a.hx&&a.hx[p.sp.kind])a.hx[p.sp.kind].k++;if(a.group)for(const id of this.groups.get(a.group)?.members||[]){const b=this.byId.get(id);if(b)b.hg=a.hg}   /* the pack remembers where it made its kill */
      const c=this.corpses.find(c=>c.of===p.id);a.charge=0;if(c){a.state='feed';a.tgt=c.id;for(const b of this.list)if(b.state==='hunt'&&b.tgt===p.id){b.state='feed';b.tgt=c.id;b.charge=0}}}
  },
  /* is the pack in its places? the leader waits for those going round, but not for ever */
  placed(a){if(!a.group||a.huntT>16)return true;for(const id of this.groups.get(a.group)?.members||[]){const b=this.byId.get(id);if(b&&b!==a&&b.state==='hunt'&&b.tgt===a.tgt&&b.role===2&&!b.inPlace)return false}return true},
  circle(a,dt,p,r,wx){const an=Math.atan2(a.y-p.y,a.x-p.x)+(a.id%2?1:-1)*.7,x=p.x+Math.cos(an)*r,y=p.y+Math.sin(an)*r;if(this.walkable(x,y,a.sp))this.move(a,dt,x,y,.25,wx);a.lunge=Math.random()<dt*.4?.3:a.lunge},
  /* a fed hunter sleeps it off; foxes bury what they cannot finish */
  fed(a,c){const sp=a.sp;if(sp.mass<=1.2&&!sp.fly&&/fox|fennec/.test(sp.id)&&c&&c.meat>.08&&c.m0<1.4){a.cache=[a.x+(Math.random()-.5)*3,a.y+(Math.random()-.5)*3,Math.min(.5,c.meat)];if(!this.walkable(a.cache[0],a.cache[1],sp))a.cache=[a.x,a.y,a.cache[2]];c.meat=0;a.state='idle';a.think=1;return}
    if(sp.hunts&&sp.mass>1.5&&sp.diet==='carnivore'){this.set(a,'rest');a.think=5+Math.random()*7}},
  unearth(a){const c=a.cache;if(!c||a.hunger<.4)return false;const d=Math.hypot(c[0]-a.x,c[1]-a.y);if(d>22){a.cache=null;return false}
    if(d>.6){this.set(a,'dig',c[0],c[1],.2);a.think=3;return true}a.cache=null;a.hunger=Math.max(0,a.hunger-c[2]/(a.sp.mass*.3));this.set(a,'eat');a.think=3;return true},
});
{const R0=Eco.reset;Eco.reset=function(){this.hst={};return R0.apply(this,arguments)};
 /* a deep wound to a leg lames it for days */
 const W0=Eco.wound;Eco.wound=function(v,dmg,src,cause){const r=W0.apply(this,arguments);if(!v.dead&&!v.sp.fly&&dmg>.05&&Math.random()<Math.min(.6,dmg*2.2))v.lame=Math.max(v.lame||0,W.time+DAY*(.5+Math.random()*1.8)*(1+dmg));return r}}

;
