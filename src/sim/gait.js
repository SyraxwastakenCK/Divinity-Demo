/* ---- src/sim/gait.js ---- */
'use strict';
/* ===== Gait: how an animal moves =====
   A body has weight. It takes a moment to get going and to stop, and the heavier it is the wider it turns at speed: a
   hare can double back in a step, a bison at full gallop cannot, and a lion that has thrown itself at a gazelle's side
   runs on past it. Three paces: walk (0), trot (a part of a run, to catch up with the herd or go to water) and gallop (1).
   Animals of a group keep a body's width between them while they move, so a herd reads as a herd and not as one heap.
   A lame animal (a wound to a leg, see Eco.wound) goes at two thirds of its pace until it has healed. */
Object.assign(Eco,{
  move(a,dt,tx,ty,run,wx,slow){
    const d0=Math.hypot(tx-a.x,ty-a.y);if(d0<.08){a.moving=0;a.route=null;a.v=0;return true}
    /* round rivers, cliffs and steep ground it cannot cross: a planned way (route), not a straight line into the bank */
    const wp=this.route(a,tx,ty,d0);if(wp===false){a.moving=0;a.think=Math.min(a.think,.2);return true}
    const sp=a.sp,gx=wp?wp[0]:tx,gy=wp?wp[1]:ty,dx=gx-a.x,dy=gy-a.y,d=Math.hypot(dx,dy)||1e-6;
    const i=this.idx(a),hab=HAB[Env.hk[i]],gal=run>=.8;
    const pace=!run?sp.speed:gal?(a.stamina>0?sp.run:sp.run*.45):sp.speed+(sp.run-sp.speed)*run;
    let v=ANIMAL_SPEED*pace*a.g.speed*wx.move*(slow||1)*(Disaster.flood.size&&Disaster.flood.has(i)&&!sp.swim?.5:1)*(1-Math.min(.45,(a.bleed||0)*.5));
    if(hab==='mountain'&&!sp.climber)v*=.65;if(hab==='snow')v*=sp.cold<0?.95:.7;
    const lv=this.Ac?this.Ac[i]:0;if(lv>=2&&!sp.climber)v*=lv>=3?.5:.75;                    // climbing rocky slopes is slow work
    a.wade=this.Wet&&this.Wet[i]?1:0;if(a.wade)v*=.5;                                        // wading through a river
    if(this.juv(a))v*=.75+.25*this.growth(a);if(a.hp<.4)v*=.7;if(a.lame>W.time)v*=.66;
    if(a.gripT>W.time-.7)v/=1+.3*(a.grip||1);                                                /* a hunter hanging on its flank */
    if(typeof Snow!=='undefined')v*=Snow.drag(a,i);
    /* getting going and pulling up */
    if(a.mvA==null||W.time-a.mvA>.45+dt)a.v=v*.2;
    const acc=(gal?sp.run*1.9:sp.speed*3.2)/(1+sp.mass*.07),v0=a.v||0;a.v=v>v0?Math.min(v,v0+acc*dt):Math.max(v,v0-acc*2*dt);
    if(!gal&&!wp&&d0<.8)a.v=Math.min(a.v,.18+d0*1.6);
    let ang=Math.atan2(dy,dx);
    /* a body's width to the next one */
    if((a.group||a.owner)&&this.fine){if((a.spT||0)<=W.time){a.spT=W.time+.22+Math.random()*.1;let px=0,py=0;const R=.42+sp.h*(sp.mass>=3?.72:.42)*(gal?1.35:1);
          this.near(a,R,(b,d2)=>{if(b.hid||b.sp.kind!==sp.kind||b.mother===a.id||a.mother===b.id)return;const q=Math.sqrt(d2)||.01,f=(1-q/R)/q;px+=(a.x-b.x)*f;py+=(a.y-b.y)*f});a.spx=px;a.spy=py}
      if((a.spx||a.spy)&&d0>.5){const c=Math.cos(ang)+a.spx*.9,s=Math.sin(ang)+a.spy*.9;if(c*Math.cos(ang)+s*Math.sin(ang)>-.2)ang=Math.atan2(s,c)}}
    /* turning: a few steps round at a walk, a wide bend at a gallop; the sharper the turn, the more speed it costs */
    if(a.mh!=null&&a.mvA!=null&&W.time-a.mvA<.5+dt){const da=this.angDiff(ang,a.mh),ad=Math.abs(da),tr=(gal?(a.jink>W.time-.4?20:10.5/(1+sp.mass*.24)):Math.max(5,v*6))*(d<1?2:1)*dt;
      if(gal&&ad>.5)a.v*=Math.max(.35,1-ad*.9*Math.min(1,dt*(1.5+sp.mass*.25)));
      if(d>.3&&(ad<2.7||gal&&sp.mass>.6))ang=a.mh+Math.max(-tr,Math.min(tr,da))}
    const step=Math.min(d,a.v*dt),wz=this.wild(a)?this.zones():null,shun=this.shuns(a),inD=shun&&this.dry(i);
    for(const o of[0,.5,-.5,1,-1,1.6,-1.6,2.4,-2.4]){const nx=a.x+Math.cos(ang+o)*step,ny=a.y+Math.sin(ang+o)*step;
      if(wz){let bad=false;for(const z of wz){const r2=z.r*z.r,n2=(nx-z.x)**2+(ny-z.y)**2;if(n2<r2&&n2<(a.x-z.x)**2+(a.y-z.y)**2){bad=true;break}}if(bad)continue}   /* wild: not a step further into a settlement (raiders: encounters.js) */
      if(shun&&!inD&&this.dry((ny|0)*W.N+(nx|0)))continue;   /* not a step into the desert */
      if(this.walkable(nx,ny,sp,i)){a.x=nx;a.y=ny;a.moving=1;a.run2=run>=.6?1:0;a.mh=ang+o;a.mvA=W.time;const c=Math.cos(ang+o)-Math.sin(ang+o);if(!a.face||c*a.face<-.4)a.face=c>0?1:-1;   /* facing follows the screen (isometric) direction; it turns round only on a clear change of way */
        a.anim+=step*(4.5/Math.max(.3,sp.h*this.growth(a)));if(o!==0){a.v*=.8;if(!wp)a.blk=(a.blk||0)+dt}else a.blk=0;if(a.blk>1.2){a.blk=0;if(!(a.noWay>W.time))a.rcT=0}   /* sliding along an obstacle for a while: plan a way round */
        return !wp&&d0-step<.08}}
    a.moving=0;a.v=0;if(!(a.noWay>W.time))a.rcT=0;a.route=null;a.think=Math.min(a.think,.2);a.stk=(a.stk||0)+1;return true;                     // blocked: plan a way round next time, rethink soon
  },
  /* ---------- the small things between ---------- */
  /* big animals standing in a heap make room: a step or two aside (only on screen; the ring round a calf stays closed) */
  elbow(a,dt,wx){if(!/^(idle|alert|graze|eat|herd|display)$/.test(a.state)){a.elM=0;return}
    if(a.elM>0){a.elM-=dt;if(this.walkable(a.elX,a.elY,a.sp))this.move(a,dt,a.elX,a.elY,0,wx,.75);else a.elM=0;return}
    a.elT=(a.elT==null?Math.random():a.elT)-dt;if(a.elT>0)return;a.elT=.7+Math.random()*.9;const R=a.sp.h*1.02;let x=0,y=0,n=0;
    this.near(a,R,(b,d2)=>{if(b.hid||b.sp.mass<3||this.juv(b)||b.elM>0)return;const q=Math.sqrt(d2)||.02;x+=(a.x-b.x)/q*(1-q/R);y+=(a.y-b.y)/q*(1-q/R);n++});
    if(n){const l=Math.hypot(x,y),an=l>.02?Math.atan2(y,x):a.id*2.4;a.elX=a.x+Math.cos(an)*1.1;a.elY=a.y+Math.sin(an)*1.1;a.elM=.55+Math.random()*.4}},
  /* grazing is walking with the head down: a step now and then, more or less the way it faces, where there is grass */
  drift(a,dt,wx){if(a.owner&&typeof Herd!=='undefined'&&Herd.inPen(a))return false;
    if(a.grM>0){a.grM-=dt;const x=a.x+Math.cos(a.grA)*.5,y=a.y+Math.sin(a.grA)*.5;if(this.walkable(x,y,a.sp)&&Env.foodAt((y|0)*W.N+(x|0),a.sp.food)>Env.foodAt(this.idx(a),a.sp.food)*.55)this.move(a,dt,x,y,0,wx,.6);else a.grM=0;return a.grM>0}
    a.grT=(a.grT==null?Math.random()*3:a.grT)-dt;if(a.grT<=0){a.grT=2.2+Math.random()*4;a.grM=.5+Math.random()*.7;a.grA=(a.mh==null?Math.random()*6.283:a.mh)+(Math.random()-.5)*1.1}return false},
  /* play, dust baths: only when nothing presses */
  leisure(a,s,juv){const sp=a.sp;if(a.owner&&!juv||sp.fly||a.hunger>.6||a.thirst>.6||a.energy<.45)return false;
    if(juv&&Math.random()<.28){let q=null;this.near(a,4,b=>{if(b.sp.kind===sp.kind&&this.juv(b)&&(b.state==='idle'||b.state==='graze'||b.state==='eat'||b.state==='rest'||b.state==='explore')){q=b;return false}});
      if(q){for(const[x,y]of[[a,q],[q,a]]){this.set(x,'play',y.x,y.y,0,y.id);x.think=5+Math.random()*3;x.plT0=W.time}a.plC=1;q.plC=0;return true}}
    if(!juv&&/^(bison|boar|pig|horse_spotted|horse_saddled|camel)$/.test(a.spId)&&s!==3&&Math.random()<.02&&!(a.wlT>W.time)){a.wlT=W.time+DAY*.7;this.set(a,'wallow');a.think=3.5+Math.random()*2;return true}
    return false},
  playAct(a,dt,wx){const b=this.byId.get(a.tgt);if(!b||b.dead||b.state!=='play'||W.time-a.plT0>8){a.state='idle';a.think=0;return}const d=Math.hypot(b.x-a.x,b.y-a.y);
    if(a.plC){if(d<.45){a.plC=0;b.plC=1;a.lunge=.3;b.plE=null;a.plE=null;return}this.move(a,dt,b.x,b.y,.55,wx)}   /* tag: whoever is caught does the chasing */
    else{if(!a.plE||Math.hypot(a.plE[0]-a.x,a.plE[1]-a.y)<.3){const an=Math.atan2(a.y-b.y,a.x-b.x)+(Math.random()-.5)*2.4;a.plE=[a.x+Math.cos(an)*1.6,a.y+Math.sin(an)*1.6];if(!this.walkable(a.plE[0],a.plE[1],a.sp))a.plE=[a.x,a.y]}this.move(a,dt,a.plE[0],a.plE[1],.45,wx)}},
});

;
