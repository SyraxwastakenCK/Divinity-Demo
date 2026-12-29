'use strict';
/* ===== Land and mouths (Phase 10.11) =====
   How many people the country round a village can carry, and what happens when it is full. Before, nothing but hunger and people who starved on the
   way home held the numbers down; since they find their way, a small world would have filled without end.
     cap(t)     the ground within a day's walk, weighed by what grows on it (LAND_FEED), times what the tools of the age take from it
     full(t)    the people who live there now, of every people, against that: 1 = full
     births(t)  where the land is full the young find no holding of their own: they marry later and have fewer children. Nobody is taken away.
     It also makes a people look at the land of others (Relations and War ask full()).
   Reckoned again every few days for each people; nothing is saved but the day it was last told. */
const LAND_FEED={grass:1,forest:.8,savanna:.8,steppe:.6,taiga:.45,tundra:.15,snow:.04,mountain:.15,desert:.13,wetland:.5,beach:.6,oasis:1.6,volcanic:.2},LAND_AGE=[0,.06,.13,.22,.3];
const Landfull={
  off:0,R:24,M:new Map(),w:null,
  reset(){this.M.clear();this.w=null},
  /* the ground: counted once for a place, again after some years (the sea takes land, deserts grow) */
  ground(t){const g=this.M.get(t.id)||{},c=t.camp;if(g.x===c.x&&g.y===c.y&&W.time-g.at<YEAR*4&&W.time>=g.at&&g.W===W)return g;const N=W.N,R=this.R,x0=c.x|0,y0=c.y|0;let a=0;
    for(let y=-R;y<=R;y+=2)for(let x=-R;x<=R;x+=2){if(x*x+y*y>R*R)continue;const X=x0+x,Y=y0+y;if(X<0||Y<0||X>=N||Y>=N)continue;const i=Y*N+X;if(W.H[i]<W.sea||W.Vo[i]>=.5)continue;a+=4*(LAND_FEED[HAB[Env.hk[i]]]||0)}
    const q={W,x:c.x,y:c.y,at:W.time,a,f:0,ft:-1e9};this.M.set(t.id,q);return q},
  cap(t){return Math.max(16,this.ground(t).a*LAND_AGE[Math.max(1,Math.min(4,t.era||1))]*(t.shoreT||typeof Shorefolk!=='undefined'&&Shorefolk.by&&Shorefolk.by(t)?1.25:1))},
  full(t){if(this.off||!t||!t.camp||!Folk.tribes)return 0;const g=this.ground(t);if(W.time-g.ft<DAY*3&&W.time>=g.ft)return g.f;g.ft=W.time;let n=0;const R2=this.R*this.R;for(const o of Folk.tribes.values())if(o.camp&&(o.camp.x-t.camp.x)**2+(o.camp.y-t.camp.y)**2<R2)n+=o.members.size;g.n=n;return g.f=n/this.cap(t)},
  k(f){return f<=.6?1:Math.max(.12,1-(f-.6)*.95)},
  births(t){const f=this.full(t),k=this.k(f);if(k===1)return 1;
    if(f>1&&t.members.size>=20&&t.camp.name&&W.time-(t.fullT||-1e9)>YEAR*40){t.fullT=W.time;Folk.event(t,'No land was left round '+t.camp.name+' for the young of the '+t.name+' to live on: they marry later now, and fewer children are born.','settlement')}return k}};
