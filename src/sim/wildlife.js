/* ---- src/sim/wildlife.js ---- */
'use strict';
/* ===== The balance of the wild =====
   Before: rabbits, hares and hedgehogs filled half the world within two years and died of old age, while deer and bison, whose bulls
   seldom found a cow in the few days of the rut, grew fewer every year. Now
     room       each kind has its share of the land (room): small game little more than it began with, big game twice that, and the
                small hunters (foxes, badgers) as much as there is small game to feed them - they follow their prey up and down
     crowding   as a warren fills, fewer does take, and litters are smaller; where it is overfull a sickness goes round
     courtship  in the season of rut a bull and a cow that share the same ground find each other, also while nobody is watching
     spreading  young ones leave a crowded ground and look for one where none of their kind lives, also close to the fields; a land cut
                off by water gets its small game back over the ice or on driftwood, a few at a time
     young      hares and rabbits have litters they can feed
   No animal is taken away or put there by this: they are born, eaten, fall sick and die like all the others. */
const Wild={
  off:0,acc:0,sick:0,court:0,moved:0,came:0,dead:{},reset(){this.acc=0;this.dn=0;this.sick=this.court=this.moved=this.came=0;this.dead={}},
  /* what the kinds die of: [age and hunger, eaten, hunted by people, sickness and the rest] */
  fell(a,c){if(!a||a.owner||!a.sp)return;const k=a.sp.kind||a.spId,o=this.dead[k]||(this.dead[k]=[0,0,0,0]);c=String(c||'');o[/human|snare|slaughter/i.test(c)?2:/predat|eaten|caught by|mauled|hounds/i.test(c)?1:/old age|starv|hunger/i.test(c)?0:3]++},
  small(sp){return !sp.fly&&!sp.aquatic&&sp.cls==='wild'&&sp.mass<=.5},
  fox(sp){return sp.mass>.5&&sp.mass<=1.3&&sp.diet!=='herbivore'&&!sp.fly&&!!sp.hunts},
  root(sp){if(sp.root0)return sp.root0;let id=sp.id;const D=typeof Providence!=='undefined'&&Providence.made?Providence.made:[];for(let k=0;k<6;k++){const d=D.find(q=>q.id===id);if(!d)break;id=d.base}return sp.root0=id},
  /* how many of a kind the land has room for */
  room(sp){const c=Eco.ctx||{};if(c.room&&c.room[sp.id]!=null)return c.room[sp.id];if(!c.room)c.room={};const r=this.root(sp),b=Math.max(4,Eco.base&&Eco.base[r]||(Eco.cap[r]||12)*.25),own=r===sp.id?1:.45;let v;if(this.small(sp))v=b*1.6*own;else if(this.fox(sp)){let n=0,o=0;for(const id of['rabbit','hare','squirrel','hedgehog','jerboa']){n+=c.counts&&c.counts[id]||0;o+=Eco.base&&Eco.base[id]||0}v=b*own*(.5+1.5*cl(n/Math.max(20,o),0,1.3))}else v=b*2.1*own;return c.room[sp.id]=Math.max(6,Math.min(Eco.cap[sp.id]||1e9,v))},
  /* once a day: some of the young go to look for a ground of their own */
  empty(sp,x,y,r){let ok=true;Eco.near({x,y},r,b=>{if(b.sp.kind===sp.kind){ok=false;return false}});return ok},
  spread(){if(this.off||!Eco.list.length||!Eco.ctx)return;const N=W.N,T=typeof Folk!=='undefined'&&Folk.tribes?[...Folk.tribes.values()]:[],C=Eco.ctx.counts||{},by={};
    for(const a of Eco.list){const sp=a.sp;if(a.dead||a.owner||sp.fly||sp.aquatic||sp.pride||sp.hunts||!(sp.cls==='wild'||!sp.tameOnly))continue;(by[a.spId]||(by[a.spId]=[])).push(a)}
    const free=(sp,x,y)=>{const i=(y|0)*N+(x|0);return x>2&&y>2&&x<N-3&&y<N-3&&Eco.walkable(x,y,sp)&&Eco.suit(sp,i)>=.3&&!T.some(t=>Math.hypot(t.camp.x-x,t.camp.y-y)<(this.small(sp)?6:13))&&this.empty(sp,x,y,this.small(sp)?9:14)};
    for(const id in by){const L=by[id],sp=SPECIES[id],sm=this.small(sp),n=C[sp.kind]||L.length;if(n>=this.room(sp)*1.1)continue;let k=sm?3:1;
      for(let q=0;q<14&&k>0;q++){const a=L[Math.random()*L.length|0];if(a.disp||a.preg>0||a.hunger>.6||a.thirst>.6||a.age<sp.mature*.6||a.age>a.life*.6)continue;let c=0,m=null;Eco.near(a,7,b=>{if(b.spId===id&&!b.owner){c++;if(!m&&b.sex!==a.sex&&!b.disp&&b.age>sp.mature*.6)m=b}});if(c<(sm?4:6)||!m)continue;
        const rg=Eco.region(a.x,a.y);for(let j=0;j<24;j++){const an=Math.random()*6.283,r=(sm?11:16)+Math.random()*30,x=a.x+Math.cos(an)*r,y=a.y+Math.sin(an)*r;if(!free(sp,x,y)||Eco.region(x,y)!==rg)continue;for(const b of[a,m]){b.disp={x:+x.toFixed(1),y:+y.toFixed(1),to:W.time+DAY*(sm?3:4)};b.think=Math.min(b.think,.5)}this.moved++;k--;break}}}
    /* lands without small game */
    if(Math.random()<.5)for(let j=0;j<60;j++){const x=2+Math.random()*(N-4),y=2+Math.random()*(N-4),K=['rabbit','hare','squirrel','hedgehog','jerboa'].filter(k=>SPECIES[k]&&Eco.base&&Eco.base[k]&&Eco.walkable(x,y,SPECIES[k])&&Eco.suit(SPECIES[k],(y|0)*N+(x|0))>=.4);if(!K.length)continue;const id=K[Math.random()*K.length|0],sp=SPECIES[id];if((C[sp.kind]||0)>=this.room(sp)*.8||!free(sp,x,y))continue;const rg=Eco.region(x,y);if((by[id]||[]).some(a=>Eco.region(a.x,a.y)===rg))continue;if(Eco.release(id,x,y,3).length){this.came++;break}}},
  go(a){const d=a.disp;if(!d)return;const D=Math.hypot(d.x-a.x,d.y-a.y);if(W.time>d.to||D<2||a.owner){a.disp=undefined;if(D<3&&!a.owner){if(a.group)Eco.leave(a);let g=null;Eco.near(a,4,b=>{if(b.spId===a.spId&&b.group&&!g)g=Eco.groups.get(b.group)});if(a.sp.social!=='solitary')g?Eco.join(a,g):Eco.newGroup(a);if(a.sp.burrow)a.home={x:a.x,y:a.y}}return}
    if(!/^(idle|graze|explore|rest|herd|forage|migrate|display|play)$/.test(a.state)||a.hunger>.7||a.thirst>.6)return;const an=Math.atan2(d.y-a.y,d.x-a.x);for(const q of[0,.5,-.5,1,-1,1.5,-1.5]){const s=Math.min(6,D),x=a.x+Math.cos(an+q)*s,y=a.y+Math.sin(an+q)*s;if(Eco.walkable(x,y,a.sp)&&Eco.clear(a,x,y)){Eco.set(a,'migrate',x,y,0);return}}},
  /* four times a day: who has found whom, and what goes round in the warrens */
  tick(){if(this.off||!Eco.list.length||!Eco.ctx)return;Eco.census();Eco.ctx.room=null;const bx=Eco.box,fever={};
    for(const a of Eco.list){if(a.dead||a.owner||a.sp.cls==='domestic'&&a.sp.tameOnly)continue;const sp=a.sp;
      if(this.small(sp)){const n=Eco.ctx.counts[sp.kind]||0,K=this.room(sp);if(n>K*1.2&&!a.sick&&Math.random()<.012*Math.min(4,n/K-1)){let c=0;Eco.near(a,7,b=>{if(b.sp.kind===sp.kind)c++});if(c>=4){a.sick=1;this.sick++;Eco.near(a,4,b=>{if(b.sp.kind===sp.kind&&Math.random()<.45)b.sick=1})}}continue}
      if(a.sex!=='F'||a.preg||a.cool>0||sp.fly||sp.pride||sp.aquatic||Eco.juv(a)||!Eco.canMate(a)||Math.random()>.3)continue;
      if(bx&&a.x>bx[0]&&a.x<bx[2]&&a.y>bx[1]&&a.y<bx[3]&&a.state==='mate')continue;const R=(Eco.ctx.counts[sp.kind]||0)<this.room(sp)*.35?30:17;let m=null,bd=R*R;Eco.near(a,R,(b,d2)=>{if(b.sex==='M'&&b.sp.kind===sp.kind&&!b.owner&&!Eco.juv(b)&&b.hp>.4&&d2<bd&&!(b.mother&&b.mother===a.id)){bd=d2;m=b}});
      if(!m||Eco.region&&Eco.region(m.x,m.y)!==Eco.region(a.x,a.y)&&Eco.region(a.x,a.y)>=0)continue;a.preg=sp.gest*(.9+Math.random()*.2);a.mate=m.id;m.cool=sp.cool*.3;this.court++}},
};
{const D0=Eco.decide;Eco.decide=function(a){const r=D0.apply(this,arguments);if(a.disp&&!a.dead&&!Wild.off)Wild.go(a);return r}}
{const C=Eco.canMate;Eco.canMate=function(a){if(Wild.off||a.owner||a.sp.cls!=='wild'&&a.sp.tameOnly)return C.apply(this,arguments);if(!C.apply(this,arguments))return false;const sp=a.sp;if(sp.fly||sp.pride)return true;const r=(this.ctx.counts[sp.kind]||0)/Wild.room(sp);if(r>=1)return false;if(!Wild.small(sp))return true;if(a.sex!=='F')return true;
   if(Math.random()<r*r){a.cool=.1+Math.random()*.15;return false}let n=0;this.near(a,7,b=>{if(b.sp.kind===sp.kind)n++});if(n>7){a.cool=.12;return false}return true};
 const B=Eco.birth;Eco.birth=function(m){const sp=m.sp;if(Wild.off||!Wild.small(sp)||m.owner)return B.apply(this,arguments);const L=sp.litter,r=(this.ctx&&this.ctx.counts?this.ctx.counts[sp.kind]||0:0)/Wild.room(sp);if(r<.7)return B.apply(this,arguments);sp.litter=[Math.max(1,L[0]-1),Math.max(1,L[1]-(r>.95?2:1))];try{return B.apply(this,arguments)}finally{sp.litter=L}};
 const N=Eco.census;Eco.census=function(){const r=N.apply(this,arguments);this.ctx.room=null;return r}}
DV.on('simStep',sd=>{Wild.acc+=sd;if(Wild.acc>=DAY/4){Wild.acc=0;try{Wild.tick();Wild.dn=(Wild.dn||0)+1;if(Wild.dn%4===0)Wild.spread()}catch(e){console.error(e)}}});
DV.on('worldReset',()=>Wild.reset());DV.on('animalDied',(a,c)=>Wild.fell(a,c));SAVE_MODS.Wild=[()=>Wild,'off acc dn'];
{const U=SaveGame.unpack;SaveGame.unpack=function(){const r=U.apply(this,arguments),f=()=>{Wild.moved=+Wild.moved||0;Wild.came=+Wild.came||0;if(!Wild.dead||typeof Wild.dead!=='object')Wild.dead={};for(const k in Wild.dead){const o=Wild.dead[k];if(!Array.isArray(o)||o.length!==4||o.some(x=>!isFinite(x)))delete Wild.dead[k]}};if(r&&r.then)return r.then(v=>{f();return v});f();return r}}

;
