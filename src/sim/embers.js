/* ---- src/sim/embers.js ---- */
'use strict';
/* ===== Fire on the road, and where no wood is =====
   Three of four people who froze to death in a grown world were traders and their guards: envoys and scouts carried embers and a tent, they
   did not. A band in a land without trees sat round a dead fire until the last of it had frozen. Now
   · traders, their guards and carriers make a fire on the way like everyone else who travels;
   · a grown person caught far from the hearth and near freezing gathers twigs and sits down by a small fire, and the children beside them with them.
     In a snowstorm nobody lights one: there the cold still kills;
   · where there is no wood, dry dung, turf and driftwood are burned. They give half the heat of wood. */
const Embers={
  off:0,stats:{road:0,twigs:0,turf:0},
  reset(){this.stats={road:0,twigs:0,turf:0}},
  /* may this person, chilled and outdoors, sit by a fire of their own? (Folk.needs) */
  lit(p,t,c){if(this.off)return false;
    if(t&&(p.x-t.camp.x)**2+(p.y-t.camp.y)**2<=16)return false;   /* there the hearth is the nearest fire */
    if(p.trade||p.escort){this.stats.road++;return true}
    if(p.warmth>.3&&!p.emb||c.storm){p.emb=0;return false}
    if(p.age>=13||Folk.count(p,3.2,q=>q.tribe===p.tribe&&q.age>=13)>=1){p.emb=1;this.stats.twigs++;return true}
    return false},
  /* a place near the camp where dung, turf or driftwood lies */
  turf(t){const c=t.camp;for(let k=0;k<14;k++){const a=Math.random()*6.283,r=4+Math.random()*7,x=c.x+Math.cos(a)*r,y=c.y+Math.sin(a)*r*.8;if(x<2||y<2||x>W.N-3||y>W.N-3||!Folk.ok(x,y))continue;const i=(y|0)*W.N+(x|0);if(Eco.Wet[i]||Eco.region(x,y)!==Eco.region(c.x,c.y))continue;return[x,y]}return null},
};
DV.on('worldReset',()=>Embers.reset());
{const S0=CampLife.sticks;CampLife.sticks=function(t,far){const s=S0.apply(this,arguments);if(s||far||Embers.off)return s;const q=Embers.turf(t);if(q){t.turf=W.time;Embers.stats.turf++}return q};
 const D0=CampLife.deliver;CampLife.deliver=function(p,t){const k=p.carryKind==='sticks'&&t.turf&&W.time-t.turf<DAY?this.fuel(t):-1,r=D0.apply(this,arguments);if(k>=0&&!Embers.off)t.fuel=Math.min(t.fuel,k+.4);return r}}

;
