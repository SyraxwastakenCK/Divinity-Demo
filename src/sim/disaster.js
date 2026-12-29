/* ---- src/sim/disaster.js ---- */
'use strict';
/* ===== Phase 4.2: natural disasters, one simulation under them all =====
   What the existing world lacked and this adds, each a real process the rest of the simulation feels:
   - Regional weather zones (Disaster.zones): a storm, a drought, a deep cold, an ash cloud over one part of the world,
     while the rest keeps the world's own weather. Env.weatherAt(i) and Env.temp(i) read them, so people (thirst,
     shelter, warmth, speed), animals (thirst, shelter, migration from cold and heat), fields (water, frost) and plant
     regrowth all answer to the weather where they are. A drought also dries the small rivers in it (Env.waterField),
     so the nearest water moves away.
   - Fire (Disaster.burn): a cell burns while it has fuel (grass, shrubs, trees), and spreads to its neighbours by
     its fuel, how dry it is (season, weather, drought), and the wind; water and bare rock stop it; rain puts it out.
     Burning cells kill the trees and plants in them (the ground stays scorched for a long time), burn people and
     animals, who flee, and set buildings alight. A burning building is fought by its people (they carry water) and
     burns down if they cannot save it.
   - Buildings take damage (b.dmg 0..1) from fire, quakes, floods, storms and falling stars; a damaged house gives
     less warmth; at 1 it is a ruin (abandoned, its people homeless) and the village builds anew. Damaged buildings
     are mended by their people with wood.
   - Floods (Disaster.flood): the water rises from rivers and shores over the low ground nearby. Flooded cells slow
     and drown, spoil the crops and the stores, damage houses, and leave the fields richer when the water goes.
   - The ground itself: earthquakes open a crack along a fault (the land drops along it), falling stars leave craters
     (terrain edits through touch(): rivers, plants, buildings and faith all follow, as they do for the god's own
     terrain tools). The fallen star becomes the Wonders star the peoples can build a sanctuary round.
   - Fear: people and animals run from fire, lava, falling stars, quakes and floods.
   Every hurt and loss is counted against the intervention that caused it (Disaster.hit(R,...)), even when a fire
   spreads on its own or a storm's lightning starts one, so the record holds what really followed. */
/* the pictures of fire and lightning (tools/fxart.py), named here so the build embeds them */
const FX_ART=['fx_fire_f0','fx_fire_f1','fx_fire_f2','fx_fire_f3','fx_fire_h0','fx_fire_h1','fx_fire_h2','fx_fire_h3','fx_fire_h4','fx_fire_h5','fx_fire_a0','fx_fire_a1','fx_fire_a2','fx_fire_a3','fx_bolt_0','fx_bolt_1','fx_bolt_2','fx_bolt_3','fx_bolt_4'];
const DISASTER_ZONES={
  storm:{name:'Storm',wx:'storm',dT:-.05,veg:1.2,thirst:.8,move:.75,shelter:1,wet:1,dry:.2},
  drought:{name:'Drought',wx:'drought',dT:.06,veg:.15,thirst:1.6,move:1,dry:1.9,parch:1},
  cold:{name:'Deep cold',wx:'snow',dT:-.45,veg:.15,thirst:.9,move:.7,shelter:1,dry:.3,frost:1},
  heat:{name:'Heatwave',wx:'heatwave',dT:.16,veg:.45,thirst:1.9,move:.85,dry:1.7,parch:1},
  ash:{name:'Ash fall',wx:'storm',dT:-.03,veg:.2,thirst:1.2,move:.85,shelter:1,dry:.8,ash:1},
};
const Disaster={
  seen:new Map(),burn:new Map(),scar:new Map(),flood:new Map(),zones:[],zid:1,dryR:null,ver:0,acc:0,racc:0,
  wind:[1,0],
  reset(){this.seen=new Map();this.burn=new Map();this.scar=new Map();this.flood=new Map();this.zones=[];this.zid=1;this.dryR=null;this.ver++;this.acc=0;this.racc=0;this.bolts=[];this.shake=0},
  idx(x,y){return(y|0)*W.N+(x|0)},
  inside(x,y){return x>=0&&y>=0&&x<W.N&&y<W.N},
  land(i){return W.H[i]>=W.sea},
  /* ---------- the record of what an intervention caused ---------- */
  hit(R,k,n,t){if(!R)return;const v=n==null?1:n,D=R.dmg||(R.dmg={});D[k]=(D[k]||0)+v;if(t){const T=R.tribes||(R.tribes={}),m=T[t.id]||(T[t.id]={});m[k]=(m[k]||0)+v;t.disT=W.time}},   /* t: the tribe it fell on (its own tally) */
  rid(R){return R?R.id:0},
  /* a village struck by a disaster, or under one, waits it out: it does not walk away from its houses and fields over
     a few days of flood, cold or fire (people.js camp moves), unless its camp itself is no longer safe */
  shaken(t){if(W.time-(t.disT||-1e9)<DAY*2.5)return true;if(this.zones.length&&this.zoneAt(Eco.idx(t.camp)))return true;return false},
  /* the ground under a camp's heart changed (a crack, a crater): the heart moves to the nearest sound ground close by,
     so the people keep their village instead of leaving it as unsafe */
  safe(x,y){const i=Eco.idx({x,y});return Folk.ok(x,y)&&!(Eco.Wet&&Eco.Wet[i])&&!(W.Vo[i]>.1)},
  recamp(x0,y0,x1,y1){for(const t of Folk.tribes.values()){const c=t.camp;if(!c||c.x<x0-3||c.x>x1+3||c.y<y0-3||c.y>y1+3)continue;this.nudge(t)}},
  nudge(t){const c=t.camp;if(!c||this.safe(c.x,c.y))return false;let best=null,bd=1e9;
    for(let dy=-3;dy<=3;dy+=.5)for(let dx=-3;dx<=3;dx+=.5){const x=c.x+dx,y=c.y+dy,d=dx*dx+dy*dy;if(d<bd&&d<=7.5&&this.inside(x,y)&&this.safe(x,y)){bd=d;best=[x,y]}}
    if(!best)return false;c.x=best[0];c.y=best[1];t.disT=W.time;return true},
  R(id){if(!id)return null;if(typeof id==='string'&&id[0]==='w')return typeof WorldEvents!=='undefined'?WorldEvents.rec(id)||null:null;return typeof Divine!=='undefined'?Divine.rec(id):null},   /* a god's intervention, or a world event (events.js) */
  /* ---------- regional weather ---------- */
  zone(kind,x,y,r,days,o){const K=DISASTER_ZONES[kind],z=Object.assign({id:this.zid++,kind,x,y,r,start:W.time,until:W.time+days*DAY,rid:o&&o.rid||0,i:o&&o.i||1},o||{});
    z.w=Object.assign({},WEATHER[K.wx],{name:K.name,dT:K.dT*(.6+.2*z.i),veg:K.veg,thirst:K.thirst,move:K.move,shelter:K.shelter||0,zone:kind});
    if(kind==='cold')z.cap=.14-.08*(z.i-1);   /* however warm the land, a deep cold brings it below freezing */
    this.zones.push(z);if(kind==='drought')this.dry();this.mask();this.ver++;return z},
  /* each cell's share of plant growth under the zones (Env.update) */
  mask(){const N=W.N;if(!this.zones.length){this.zmask=null;return}const M=this.zmask&&this.zmask.length===N*N?this.zmask:(this.zmask=new Float32Array(N*N));M.fill(1);
    for(const z of this.zones){const r=z.r,v=Math.min(1,z.w.veg);for(let y=Math.max(0,z.y-r|0);y<=Math.min(N-1,z.y+r|0);y++)for(let x=Math.max(0,z.x-r|0);x<=Math.min(N-1,z.x+r|0);x++)if((x-z.x)**2+(y-z.y)**2<=r*r)M[y*N+x]=Math.min(M[y*N+x],v)}},
  zoneAt(i){if(!this.zones.length)return null;const x=i%W.N+.5,y=(i/W.N|0)+.5;let best=null;for(const z of this.zones){const d=(x-z.x)**2+(y-z.y)**2;if(d<=z.r*z.r&&(!best||z.r<=best.r))best=z}return best},   /* the smallest zone over the place, the newest of equals */
  zoneEnd(z){this.zones.splice(this.zones.indexOf(z),1);if(z.kind==='drought')this.dry();this.mask();this.ver++;
    const R=this.R(z.rid);if(R&&typeof Divine!=='undefined')Divine.note(R,DISASTER_ZONES[z.kind].name+' lifted.',true)},
  /* a drought dries the smaller rivers in it: the nearest water moves away (Env.Wd is rebuilt) */
  dry(){const S=new Set();for(const z of this.zones){if(z.kind!=='drought')continue;const r=z.r,N=W.N;
      for(let y=Math.max(0,z.y-r|0);y<=Math.min(N-1,z.y+r|0);y++)for(let x=Math.max(0,z.x-r|0);x<=Math.min(N-1,z.x+r|0);x++){if((x-z.x)**2+(y-z.y)**2>r*r)continue;const i=y*N+x;
        if(W.R[i]&&(z.i>=3||(this.flow(i)<(z.i>=2?3:2))))S.add(i)}}
    this.dryR=S.size?S:null;Env.waterSoon()},
  /* how much river runs through a cell (how many river cells round it): small streams dry first */
  flow(i){const N=W.N,x=i%N;let n=0;for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){const j=i+dy*N+dx;if(x+dx>=0&&x+dx<N&&j>=0&&j<N*N&&W.R[j])n++}return n},
  /* ---------- fear ---------- */
  flee(x,y,r,why){const run=(e,human)=>{const dx=e.x-x,dy=e.y-y,d=Math.hypot(dx,dy)||1,k=(r+4-d)/d,tx=Math.max(1,Math.min(W.N-2,e.x+dx*k)),ty=Math.max(1,Math.min(W.N-2,e.y+dy*k));
      if(human){if(e.war||e.douse||e.state==='flee'&&e.stT<2)return;Folk.set(e,'flee',tx,ty);e.run=1;e.commit=8;e.fleeWhy=why}else if(Eco.set)Eco.set(e,'flee',tx,ty,1)};
    for(const p of Divine.peopleNear(x,y,r))run(p,1);for(const a of Divine.animalsNear(x,y,r))if(!a.fly)run(a,0)},
  /* ---------- harm to the living ---------- */
  hurt(e,v,cause,R){if(!e||e.dead)return;e.hp-=v;e.hit=.35;const first=this.once(R,e);if(!first&&e.hp>0)return;if(R&&!e.spId){const t=Folk.tribes.get(e.tribe);if(t)Divine.civ(R,t,'touched')}const tb=!e.spId&&Folk.tribes.get(e.tribe);if(e.hp<=0){if(e.spId){Eco.die(e,cause);this.hit(R,'animals')}else{Folk.die(e,cause);this.hit(R,'killed',1,tb)}if(!first)this.hit(R,e.spId?'animalsHurt':'hurt',-1,tb)}else this.hit(R,e.spId?'animalsHurt':'hurt',1,tb)},
  /* each creature is counted once per intervention, however many times the fire or the water reaches it */
  once(R,e){if(!R)return true;let S=this.seen.get(R.id);if(!S){S=new Set();this.seen.set(R.id,S)}const k=(e.spId?'a':'p')+e.id;if(S.has(k))return false;S.add(k);return true},
  /* ---------- buildings ---------- */
  bname(b){const d=Settle.def(b);return((d&&d.name)||b.kind.replace(/_/g,' ')).toLowerCase()},
  stone(b){return/stone|castle|keep|citadel|fortif|mason|brick|adobe|mud|cob|temple_court|gatehouse|tower|treasury|clock/.test(b.kind)},
  flam(b){const d=Settle.def(b);if(d&&d.natural)return 0;return/tent|lean|wind|hide/.test(b.kind)?1.4:this.stone(b)?.25:d&&d.cat==='field'?.6:1},
  build(x,y,r){return Settle.list.filter(b=>b.kind!=='bridge'&&!b.gone&&(b.x-x)**2+(b.y-y)**2<=r*r)},
  damage(b,v,how,R){if(!b||b.gone||b.abandoned||b.kind==='bridge')return;if(b.kind==='field'){this.crop(b,how,R);return}
    if(!b.done){b.prog=Math.max(0,(b.prog||0)-v);this.hit(R,'sites');return}
    const was=b.dmg||0;b.dmg=Math.min(1,was+v);if(was<.05&&b.dmg>=.05)this.hit(R,'damaged');if(b.dmg>=1)this.ruin(b,how,R);this.ver++},
  ruin(b,how,R){const t=Folk.tribes.get(b.tribe);b.ruinAt=W.time;if(R&&t)Divine.civ(R,t,'touched',2);b.abandoned=W.time;b.ruinBy=how;if(how==='fire')b.burnt=1;b.blaze=0;
    for(const p of Folk.list)if(p.home===b.id){p.home=0;if(p.inside===b.id)p.inside=0}
    if(t){b.was=t.name;b.tribe=0;Folk.event(t,'The '+Disaster.bname(b)+' at '+t.camp.name+(how==='fire'?' burned down':how==='quake'?' fell in the earthquake':how==='flood'?' was swept away by the flood':how==='star'?' was crushed by the falling star':how==='lava'?' was swallowed by the fire from the mountain':' was destroyed')+'.','famine');
      /* what was stored in it is lost */
      const d=Settle.def(b);if(d&&d.cat==='storage'){const lost=Math.min(t.store,t.store*.3);t.store-=lost;this.hit(R,'food',Math.round(lost))}}
    this.hit(R,'ruined',1,t);this.ver++},
  /* a field: the crop is lost */
  crop(f,how,R){if(f.stage==='growing'||f.stage==='ripe'){f.stage='failed';f.grow=0;const t=Folk.tribes.get(f.tribe);this.hit(R,'fields',1,t);if(R&&t)Divine.civ(R,t,'touched');if(t&&W.time-(t.cropLossAt||-1e9)>DAY){t.cropLossAt=W.time;
      Folk.event(t,'The crop in the fields at '+t.camp.name+' was lost'+(how==='fire'?' to fire':how==='flood'?' to the flood':how==='frost'?' to the cold':how==='ash'?' under the ash':how==='drought'?' to the drought':how==='locusts'?' to the locusts':'')+'.','famine')}}},
  /* ---------- fire ---------- */
  fuel(i){let f=(Env.G[i]||0)*.5+(Env.B[i]||0)*.9+(Env.F[i]||0)*.2;const a=W.veg&&W.veg.cell[i];if(a)for(const tr of a)if(!tr.dead)f+=.7;return f},
  dryness(i){const z=this.zoneAt(i),wx=z?z.w:Env.weatherAt(i),s=seasonAt(),h=HAB[Env.hk[i]];
    return(z?DISASTER_ZONES[z.kind].dry:wx.name==='Rain'?.15:wx.name==='Storm'?.25:wx.name==='Snow'?.05:wx.name==='Drought'?1.8:wx.name==='Heatwave'?1.5:1)*[.8,1.25,1,.45][s]*(h==='wetland'?.3:h==='snow'||h==='tundra'?.3:1)*(this.flood.has(i)?0:1)*(typeof Snow!=='undefined'&&Snow.F?Math.max(0,1-Snow.at(i%W.N,i/W.N|0)*1.6):1)*(BIO_BASE[W.Bi[i]]===8?.05:1)},   /* snow does not burn, nor what lies under it */
  ignite(x,y,heat,R){if(!this.inside(x,y))return false;const i=this.idx(x,y);if(!this.land(i)||this.flood.has(i))return false;const c=this.burn.get(i);
    if(c){c.h=Math.max(c.h,heat);return true}const f=this.fuel(i);const bs=this.build(x+.5,y+.5,1.1).filter(b=>b.done&&!b.abandoned&&b.kind!=='field');if(f<.15&&!bs.length)return false;
    this.burn.set(i,{h:heat,f:Math.max(f,bs.length?.6:0),rid:this.rid(R),t:W.time});this.hit(R,'cells');return true},
  fireStep(dt){if(!this.burn.size)return;const N=W.N,[wx,wy]=this.wind,add=[];
    for(const[i,c]of this.burn){const x=i%N,y=i/N|0,dry=this.dryness(i),R=this.R(c.rid);
      c.f-=dt*.05*(.5+c.h);c.h=Math.min(1,c.h+dt*.05*dry-(dry<.3?dt*.12:0));
      if(c.f<=0||c.h<=.05){this.burnOut(i,c,R);continue}
      /* spread: fuel and dryness of the neighbour, the wind behind it */
      for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dy)continue;const X=x+dx,Y=y+dy;if(X<0||Y<0||X>=N||Y>=N)continue;const j=Y*N+X;if(this.burn.has(j)||!this.land(j)||this.flood.has(j))continue;
        const w=1+((dx*wx+dy*wy)/Math.hypot(dx,dy))*.8,p=dt*.09*c.h*Math.min(1.6,this.fuel(j))*this.dryness(j)*w*(dx&&dy?.7:1);if(Math.random()<p)add.push([X,Y,c.h*.85,R])}
      /* buildings in it catch fire */
      if(c.h>.35)for(const b of this.build(x+.5,y+.5,1.1))if(b.done&&!b.abandoned&&b.kind!=='field'&&b.kind!=='bridge'&&!(b.blaze>0)&&Math.random()<dt*.25*this.flam(b)){b.blaze=.25;b.fireRid=c.rid}
        else if(b.kind==='field'&&Math.random()<dt*.3)this.crop(b,'fire',R)}
    for(const[X,Y,h,R]of add)if(this.burn.size<5000)this.ignite(X,Y,h,R);
    if(this.burn.size){this.fireHarm(dt);this.fireWalls(dt)}},
  /* the living and the fire: only the fire in their own place burns them (once, however many burning places touch
     it), and whoever has fire round them runs out of it, away from all of it at once, to ground that is not burning */
  fireHarm(dt){const N=W.N,B=this.burn;
    for(const p of Folk.list){if(p.dead)continue;const i=Folk.idx(p),c=B.get(i);
      if(c&&c.h>.2)this.hurt(p,dt*(p.douse?.02:.07)*c.h,'burned in the fire',this.R(c.rid));
      if(p.douse||p.war||p.state==='carried')continue;if(!c&&!this.hotNear(i))continue;
      if(p.thirst>.8&&!c&&Eco.atWater(i)){if(p.state!=='drink')Folk.set(p,'drink');continue}   /* at the bank, and parched: drink */
      if(p.state==='flee'&&p.fleeWhy==='fire'&&p.stT<10&&!B.has(this.idx(p.tx,p.ty))&&!(c&&p.stT>3))continue;
      const g=this.away(p.x,p.y);if(g){Folk.set(p,'flee',g[0],g[1]);p.run=1;p.commit=8;p.fleeWhy='fire'}}
    for(const a of Eco.list){if(a.dead||a.fly&&a.alt>.1)continue;const i=Eco.idx(a),c=B.get(i);
      if(c&&c.h>.2)this.hurt(a,dt*.08*c.h,'fire',this.R(c.rid));if(!c&&!this.hotNear(i))continue;
      if(a.state==='flee'&&a.stT<4&&!B.has(this.idx(a.tx||0,a.ty||0)))continue;const g=this.away(a.x,a.y);if(g&&Eco.set)Eco.set(a,'flee',g[0],g[1],1)}},
  hotNear(i){const N=W.N,x=i%N;for(let e_=0,d;e_<8&&(d=e_===0?-1:e_===1?1:e_===2?-N:e_===3?N:e_===4?-N-1:e_===5?-N+1:e_===6?N-1:N+1,true);e_++){const j=i+d,jx=j%N;if(Math.abs(jx-x)<=1&&this.burn.has(j))return true}return false},
  /* where to run from the fire: away from every burning place near, weighted by nearness, to the first place on that
     line with no fire in it or next to it */
  away(x,y){const N=W.N,X=x|0,Y=y|0;let vx=0,vy=0;
    for(let dy=-5;dy<=5;dy++)for(let dx=-5;dx<=5;dx++){const j=(Y+dy)*N+X+dx;if(X+dx<0||Y+dy<0||X+dx>=N||Y+dy>=N)continue;const c=this.burn.get(j);if(!c)continue;const ex=x-(X+dx+.5),ey=y-(Y+dy+.5),d2=ex*ex+ey*ey+.3;vx+=ex/d2*c.h;vy+=ey/d2*c.h}
    let d=Math.hypot(vx,vy);if(d<1e-6){const a=Math.random()*6.283;vx=Math.cos(a);vy=Math.sin(a);d=1}vx/=d;vy/=d;
    for(const turn of[0,.5,-.5,1,-1,1.6,-1.6]){const c=Math.cos(turn),s=Math.sin(turn),ux=vx*c-vy*s,uy=vx*s+vy*c;
      for(let r=2.5;r<=10;r+=1){const tx=Math.max(1,Math.min(N-2,x+ux*r)),ty=Math.max(1,Math.min(N-2,y+uy*r)),j=this.idx(tx,ty);if(!this.land(j))break;if(!this.burn.has(j)&&!this.hotNear(j))return[tx,ty]}}
    return[Math.max(1,Math.min(N-2,x+vx*8)),Math.max(1,Math.min(N-2,y+vy*8))]},
  /* a palisade in the fire burns: the stretch must be built again */
  fireWalls(dt){for(const t of Folk.tribes.values()){const f=t.fort;if(!f||FORT_STYLES[f.style].mat!=='wood')continue;
    for(const s of f.segs){if(s.gap||!s.done||s.burnt)continue;const c=this.burn.get(this.idx(s.x,s.y));if(c&&c.h>.4&&Math.random()<dt*.06)this.breakWall(t,s,'fire',this.R(c.rid))}}},
  /* the walls (src/sim/fort.js): a stretch knocked down or burned is rubble the people build again (Fort.labour) */
  breakWall(t,s,how,R){if(s.burnt||!s.done)return false;s.burnt=1;s.prog=0;if(s.gate&&t.fort)t.fort.gateHp=0;this.hit(R,'walls',1,t);if(R)Divine.civ(R,t,'touched');
    if(W.time-(t.wallLossAt||-1e9)>DAY*.5){t.wallLossAt=W.time;Folk.event(t,'Part of the wall at '+t.camp.name+(how==='fire'?' burned':how==='quake'?' fell in the earthquake':how==='star'?' was smashed by the falling star':how==='lava'?' was swallowed by the fire from the mountain':' was thrown down')+'.','famine')}
    if(typeof Fort!=='undefined')Fort.items(t);this.ver++;return true},
  walls(x,y,r,how,chance,R){if(typeof Fort==='undefined')return 0;let n=0;for(const t of Folk.tribes.values()){const f=t.fort;if(!f)continue;
    for(const s of f.segs){if(s.gap||!s.done||s.burnt)continue;const d=Math.hypot(s.x-x,s.y-y);if(d>r)continue;if(Math.random()<chance(d/r,s,FORT_STYLES[f.style]))if(this.breakWall(t,s,how,R))n++}}return n},
  burnOut(i,c,R){this.burn.delete(i);this.scar.set(i,{t:W.time,k:'burnt'});Env.G[i]*=.05;Env.B[i]*=.05;Env.F[i]=0;Env.I[i]*=.3;
    const V=W.veg;if(V){const a=V.cell[i];if(a)for(const tr of a.slice()){Settle.fell(tr);this.hit(R,'trees')}const pa=V.pcell&&V.pcell[i];if(pa){for(const q of pa)q.dead=1;V.pcell[i]=null;const ch=V.chunkOf(i%W.N,i/W.N|0);if(ch){ch.trees=ch.trees.filter(q=>!q.dead);ch.ver++}}}
    this.ver++},
  /* burning buildings, and the people who fight the fire */
  buildFire(dt){for(const b of Settle.list){if(!(b.blaze>0))continue;if(b.abandoned||b.gone||b.kind==='bridge'||b.kind==='field'){b.blaze=0;continue}const i=Eco.idx(b),dry=this.dryness(i),R=this.R(b.fireRid),fl=this.flam(b);
      b.blaze=Math.min(1,b.blaze+dt*.03*dry*fl-(dry<.3?dt*.1:0));if(b.blaze<=0){b.blaze=0;continue}
      this.damage(b,dt*.035*b.blaze*fl,'fire',R);if(b.blaze>.7&&Math.random()<dt*.2){const a=Math.random()*6.283,r=1.7+Math.random();this.ignite(b.x+Math.cos(a)*r,b.y+Math.sin(a)*r,.5,R)}   /* sparks carry to the ground round it */
      if(Math.random()<dt*.15&&Iso.on&&typeof FX!=='undefined'&&Iso.on(b.x,b.y,80))FX.hot(b.x+(Math.random()-.5)*.6,b.y-.2,.6,{vh:1.4,g:-.2,life:2,r:.06,col:'#ffb060',streak:0})}},
  douseLabour(){for(const t of Folk.tribes.values()){const B=Settle.of(t).filter(b=>b.blaze>0&&!b.abandoned);if(!B.length)continue;
      for(const b of B){const have=Folk.member(t,p=>p.douse===b.id&&p.state==='build').length;if(have>=5)continue;
        const L=Folk.member(t,p=>!p.dead&&p.age>=12&&p.age<65&&p.hp>.45&&!p.war&&!p.trade&&!p.away&&!p.ship&&!p.refuge&&p.douse!==b.id&&!(p.state==='sleep'&&(p.x-b.x)**2+(p.y-b.y)**2>36)&&(p.x-b.x)**2+(p.y-b.y)**2<16*16).slice(0,5-have);
        for(const p of L){const a=Math.random()*6.283;Folk.set(p,'build',b.x+Math.cos(a)*1.2,b.y+Math.sin(a)*.8);p.douse=b.id;p.commit=30;p.run=1}}}},
  douse(p,t,dt){const b=Settle.byId.get(p.douse);if(!b||!(b.blaze>0)||b.abandoned){p.douse=0;Folk.done(p);return}if(!Folk.arrived(p,.8))return;
    p.face=(b.x-b.y)<(p.x-p.y)?1:-1;if((p.stT%1.4)<dt)p.lunge=.3;const near=Env.Wd[Eco.idx(b)]<=4?1:.45;b.blaze=Math.max(0,b.blaze-dt*.12*near);p.hp-=dt*.004*b.blaze;if(p.hp<=0){Folk.die(p,'burned fighting the fire');this.hit(this.R(b.fireRid),'killed',1,t);return}
    if(b.blaze<=0){b.blaze=0;p.douse=0;Folk.done(p);const R=this.R(b.fireRid);this.hit(R,'saved');if(t&&W.time-(t.savedAt||-1e9)>DAY*.5){t.savedAt=W.time;Folk.event(t,'The '+t.name+' put out the fire in the '+Disaster.bname(b)+' at '+t.camp.name+' with water carried by hand.','life')}}},
  /* damaged buildings are mended by their people (wood) */
  repairLabour(){const hr=hourAt();if(hr<7||hr>19)return;for(const t of Folk.tribes.values()){if((t.res.wood||0)<.5)continue;const B=Settle.of(t).filter(b=>b.dmg>.04&&b.dmg<1&&!(b.blaze>0)&&!b.abandoned);if(!B.length)continue;
      const busy=Folk.member(t,p=>p.repB&&p.state==='build').length,want=Math.min(B.length*2,Math.ceil(t.members.size/8)+(B.length>5?1:0));if(busy>=want)continue;
      const L=Folk.member(t,p=>!p.dead&&p.role!=='fisher'&&p.age>=15&&p.age<60&&p.hp>.6&&!p.war&&!p.trade&&!p.away&&!p.ship&&!p.refuge&&!p.crew&&!p.repB&&!p.pty&&!p.douse&&!p.fortW&&p.hunger<.6&&p.thirst<.6&&!/^(sow|harvest|tendField|serve|offer|mourn|sleep|eat|drink|seekWater|fetchWater|flee|defend|shipbuild|toship|aboard|butcher|haul|return|build|heal|ritual|rite|carried|follow|wonder|pilgrim|pray|trade|march|fight|hide|teach|migrate|quarry|chop|warm|craft|forge|smelt|arms|goldwork|mine|mineGold|pan|dig|trapped|trek|pots|digClay|write|reeds|drill|guard|post|relieved|fletch)$/.test(p.state)&&!p.mc&&!p.biv&&!(p.sol&&Military.busy(p,t))).sort((a,b)=>CRAFTSMAN.test(a.role)-CRAFTSMAN.test(b.role)).slice(0,want-busy);
      B.sort((a,b)=>(b.dmg||0)+(b.res&&b.res.length?.6:0)-(a.dmg||0)-(a.res&&a.res.length?.6:0));let bi=0;   /* lived-in houses first, the worst of them before the rest */
      for(const p of L){const own=p.home&&B.find(b=>b.id===p.home&&b.dmg>.1),b=own||B[Math.min(B.length-1,bi++>>1)];Folk.set(p,'build',b.x+(Math.random()-.5)*1.2,b.y+.7);p.repB=b.id;p.commit=40}}},
  repair(p,t,dt){const b=Settle.byId.get(p.repB);if(!b||b.abandoned||!(b.dmg>0)){p.repB=0;Folk.done(p);return}if(!Folk.arrived(p,.8))return;if((p.stT%1.2)<dt)p.lunge=.3;
    const r=dt*.025*(1+(p.skill.build||0));if(t&&(t.res.wood||0)>=r*1.2+(t.craftW||0))t.res.wood-=r*1.2;else if(t&&(t.res.wood||0)<.2+(t.craftW||0)){p.repB=0;Folk.done(p);return}   /* no wood left: the mending waits */b.dmg=Math.max(0,b.dmg-r);if(b.dmg<=0){b.dmg=0;p.repB=0;Folk.done(p);this.ver++}},
  /* ---------- floods ---------- */
  /* the water rises from rivers, lakes and the shore in the area over land lower than the water plus the depth */
  floodArea(x,y,r,depth,days,R){const N=W.N,src=[],lv=new Map(),x0=Math.max(1,x-r|0),x1=Math.min(N-2,x+r|0),y0=Math.max(1,y-r|0),y1=Math.min(N-2,y+r|0);
    for(let Y=y0;Y<=y1;Y++)for(let X=x0;X<=x1;X++){if((X-x)**2+(Y-y)**2>r*r)continue;const i=Y*N+X;if(W.H[i]<W.sea||W.R[i]){const L=Math.max(W.H[i],W.sea)+depth;src.push(i);lv.set(i,L)}}
    const q=src.slice();let n=0,qh=0;const until=W.time+days*DAY;
    while(qh<q.length){const i=q[qh++],L=lv.get(i);for(let e_=0,j;e_<4&&(j=e_===0?i-1:e_===1?i+1:e_===2?i-N:i+N,true);e_++){const jx=j%N,jy=j/N|0;if(jx<x0||jx>x1||jy<y0||jy>y1||(jx-x)**2+(jy-y)**2>r*r)continue;
        if(lv.has(j)||W.H[j]>=L)continue;lv.set(j,L);q.push(j);if(W.H[j]>=W.sea&&!W.R[j]){const f=this.flood.get(j);this.flood.set(j,{until:Math.max(until,f?f.until:0),d:L-W.H[j],rid:this.rid(R)});n++}}}
    if(n){this.ver++;for(const i of this.flood.keys())if(this.burn.has(i))this.burn.delete(i)}return n},
  /* out of the water by the shortest way, and then stay on that way (each flooded place used to send them another way, so
     they stood in the flood for days); whoever is parched drinks first */
  wade(p){
    /* no way out of the water (an island in the flood, a wall behind them): who has not moved a cell in several tries makes do on the spot
       for half a day, sleeps, eats and drinks, and tries again; they used to stand there "fleeing" for days without a wink of sleep */
    if(p.fldN>W.time)return;
    if(p.state==='flee'&&p.fleeWhy==='flood'&&p.stT>=6){if(p.fldX!=null&&Math.hypot(p.x-p.fldX,p.y-p.fldY)<1){p.fldN=W.time+DAY*.5;p.fldX=null;Folk.done(p);return}p.fldX=p.x;p.fldY=p.y}
    if(p.state==='carried'||p.war&&p.war.stage!=='rest'||p.state==='drink'||p.state==='flee'&&p.fleeWhy==='flood'&&p.stT<9&&!this.flood.has(Folk.idx({x:p.tx,y:p.ty})))return;if(p.thirst>.6&&!p.sick){Folk.set(p,'drink');return}
    const N=W.N,g=Eco.region(p.x,p.y);let b=null,bd=1e9;for(let r=1;r<=14&&!b;r++)for(let k=0;k<8*r;k++){const a=k/(8*r)*6.283,X=(p.x+Math.cos(a)*r)|0,Y=(p.y+Math.sin(a)*r)|0;if(X<1||Y<1||X>=N-1||Y>=N-1)continue;const j=Y*N+X;if(this.flood.has(j)||!Folk.ok(X+.5,Y+.5)||g>=0&&Eco.region(X+.5,Y+.5)!==g)continue;const d=r-(W.H[j]-W.H[Folk.idx(p)])*30;if(d<bd){bd=d;b=[X+.5,Y+.5]}}
    if(!b)return;Folk.set(p,'flee',b[0],b[1]);p.run=1;p.commit=6;p.fleeWhy='flood';if(!Way.clear(p.x,p.y,b[0],b[1])){const P=Folk.path(p,b[0],b[1]);if(P&&P.length)p.path=P}},
  floodStep(dt){if(!this.flood.size)return;const N=W.N,done=[];
    for(const[i,f]of this.flood){if(W.time>=f.until){done.push(i);continue}const x=i%N+.5,y=(i/N|0)+.5,R=this.R(f.rid);
      /* each building takes the water once per flood (not once for every flooded place round it), by the deepest water at it */
      if(!f.hitB){f.hitB=1;for(const b of this.build(x,y,.9)){if(b.kind==='field'){this.crop(b,'flood',R);b.silt=1;continue}const v=(this.stone(b)?.15:.45)*Math.min(1,f.d*40);
          if(b.fldUntil>=W.time&&(b.fldV||0)>=v)continue;const add=v-(b.fldUntil>=W.time?b.fldV||0:0);b.fldUntil=f.until;b.fldV=v;this.damage(b,add,'flood',R)}Env.G[i]*=.3;Env.I[i]*=.3}
      if(Math.random()<dt*.4){for(const p of Divine.peopleNear(x,y,.8)){this.wade(p);if(f.d>.012)this.hurt(p,dt*(p.age<8?.06:.02),'drowned in the flood',R)}
        for(const a of Divine.animalsNear(x,y,.8))if(!a.fly&&!a.sp.swim){this.flee(x,y,4,'flood');if(f.d>.012)this.hurt(a,dt*.03,'drowned',R)}}}
    if(done.length){for(const i of done){this.flood.delete(i);this.scar.set(i,{t:W.time,k:'silt'})}
      /* the water leaves silt: the fields it covered are richer */
      for(const b of Settle.list)if(b.silt&&!this.flood.has(Eco.idx(b))){b.silt=0;b.fert=Math.min(1,(b.fert||.5)+.15)}this.ver++}},
  /* the stores of a tribe whose storehouse stands in the water spoil */
  /* ---------- the ground moves ---------- */
  quake(x,y,r,I,R,o){const N=W.N;let ruined=0,dmg=0;
    for(const b of this.build(x,y,r)){if(b.kind==='field')continue;const d=Math.hypot(b.x-x,b.y-y)/r,frag=/tent|lean|hide|wind/.test(b.kind)?.15:this.stone(b)?1:.6,v=I*.35*(1-d*.7)*frag*(.6+Math.random()*.8);
      const was=b.abandoned;this.damage(b,v,'quake',R);if(!was&&b.abandoned)ruined++;else dmg++;if(Math.random()<.5&&typeof FX!=='undefined'&&FX.dust)FX.dust(b.x,b.y,[0,0])}
    for(const p of Divine.peopleNear(x,y,r)){const d=Math.hypot(p.x-x,p.y-y)/r;const inB=p.inside&&Settle.byId.get(p.inside);const v=(inB&&inB.abandoned?.6:.035)*I*(1-d*.6)*Math.random();if(v>.06)this.hurt(p,v,inB&&inB.abandoned?'crushed when the house fell':'hurt in the earthquake',R)}
    for(const a of Divine.animalsNear(x,y,r*1.2))if(!a.fly)Eco.set(a,'flee',a.x+(a.x-x)*1.5,a.y+(a.y-y)*1.5,1);
    this.flee(x,y,r*.7,'quake');
    /* walls crack and fall: stone ones hardest, a palisade bends */
    this.walls(x,y,r,'quake',(d,s,S)=>I*(S.mat==='wood'?.05:.14)*(1-d*.7)*(s.tower?1.3:1),R);
    /* trees topple near the heart of it */
    if(I>=2&&W.veg){for(let Y=Math.max(0,y-r*.5|0);Y<=Math.min(N-1,y+r*.5|0);Y++)for(let X=Math.max(0,x-r*.5|0);X<=Math.min(N-1,x+r*.5|0);X++){const a=W.veg.cell[Y*N+X];if(a)for(const tr of a.slice())if(Math.random()<.08*I){Settle.fell(tr);this.hit(R,'trees')}}}
    if(typeof Divine!=='undefined'&&Divine.shake!=null)Divine.shake=Math.max(Divine.shake,.6+.4*I);this.shake=Math.max(this.shake||0,I);
    return{ruined,dmg}},
  /* a crack opens along a fault through the heart of the quake: the ground drops along it */
  rupture(x,y,len,I,R){const N=W.N,a=Math.random()*Math.PI,ux=Math.cos(a),uy=Math.sin(a),drop=.012*I;let x0=N,y0=N,x1=0,y1=0,n=0;const seen=new Set();
    for(let s=-len/2;s<=len/2;s+=.5){const wob=Math.sin(s*.9+a*3)*.8,X=Math.round(x+ux*s-uy*wob),Y=Math.round(y+uy*s+ux*wob);if(X<2||Y<2||X>=N-2||Y>=N-2)continue;const i=Y*N+X;if(seen.has(i)||W.H[i]<W.sea)continue;seen.add(i);
      W.H[i]-=drop*(1-Math.abs(s)/(len/2)*.5);n++;x0=Math.min(x0,X);y0=Math.min(y0,Y);x1=Math.max(x1,X);y1=Math.max(y1,Y);this.scar.set(i,{t:W.time,k:'crack'})}
    if(n){touch(x0,y0,x1,y1);this.recamp(x0,y0,x1,y1);this.hit(R,'crack',n);this.ver++}return{n,a}},
  /* a crater: a bowl with a raised rim, everything in it gone */
  crater(x,y,r,R){const N=W.N,x0=Math.max(1,x-r*1.6|0),x1=Math.min(N-2,x+r*1.6|0),y0=Math.max(1,y-r*1.6|0),y1=Math.min(N-2,y+r*1.6|0),depth=.018*r;
    for(let Y=y0;Y<=y1;Y++)for(let X=x0;X<=x1;X++){const d=Math.hypot(X+.5-x,Y+.5-y)/r,i=Y*N+X;if(d>1.6||W.H[i]<W.sea)continue;
      W.H[i]+=d<1?-depth*(1-d*d):depth*.35*Math.max(0,1-(d-1)/.6);this.scar.set(i,{t:W.time,k:d<1.15?'crater':'burnt'})}
    touch(x0,y0,x1,y1);this.recamp(x0,y0,x1,y1);
    /* the plants that grew back with the new ground go too */
    if(W.veg)for(let Y=y0;Y<=y1;Y++)for(let X=x0;X<=x1;X++){if(Math.hypot(X+.5-x,Y+.5-y)>r*1.25)continue;const i=Y*N+X,a=W.veg.cell[i];if(a)for(const tr of a.slice()){Settle.fell(tr);this.hit(R,'trees')}Env.G[i]=Env.B[i]=Env.F[i]=0}
    this.ver++},
  /* a falling star strikes (the god's power, or one out of a meteor shower: world events) */
  impact(x,y,I,R){const E={i:I},r=1+I*.8;
    for(const p of Divine.peopleNear(x,y,r*2.2)){const d=Math.hypot(p.x-x,p.y-y);Disaster.hurt(p,d<r?2:.5*(1-(d-r)/(r*1.2)),'killed by the falling star',R)}
    for(const a of Divine.animalsNear(x,y,r*2.2)){const d=Math.hypot(a.x-x,a.y-y);Disaster.hurt(a,d<r?2:.5*(1-(d-r)/(r*1.2)),'the falling star',R)}
    for(const b of Disaster.build(x,y,r*2.2)){const d=Math.hypot(b.x-x,b.y-y);if(b.kind==='field')Disaster.crop(b,'star',R);else Disaster.damage(b,d<r*1.2?1:.6*(1-(d-r)/(r*1.2)),'star',R)}
    Disaster.walls(x,y,r*2,'star',d=>d<.6?1:.5*(1-d),R);
    Disaster.crater(x,y,r,R);for(let k=0;k<10+E.i*6;k++){const a=Math.random()*6.283,rr=r*(1.2+Math.random()*1.4);Disaster.ignite(x+Math.cos(a)*rr,y+Math.sin(a)*rr,.8,R)}
    Disaster.quake(x,y,r*3,E.i*.7,R);Disaster.flee(x,y,r*4,'star');
    if(typeof Wonders!=='undefined'&&!Wonders.star){Wonders.star={x,y,at:W.time,owner:0};Divine.note(R,'The star lay smoking in its crater.',true)}
    Divine.note(R,'It struck the earth: a crater '+Math.round(r*2)+' cells across.',true)},
  /* a volcano erupts: lava down the steepest ways from the crater's rim, burning and swallowing what it meets, and an ash cloud over the country round (the god's power, or the mountain's own pressure: world events) */
  erupt(v,I,R){const slept=(v[3]||'active')!=='active';v[3]='active';const cx=v[0]+.5,cy=v[1]+.5,N=W.N;
    if(typeof Volcano!=='undefined')Volcano.erupt(v);if(I>=2)Cosmos.dim(.012+I*.012,'the mountain burned');
    /* lava: flows down the steepest way from the crater's rim */
    let cells=0;const L=v[2]*(1+I*.6);for(let f=0;f<2+I*2;f++){const a=f*2.4+Math.random()*.8;let x=cx+Math.cos(a)*v[2]*.3,y=cy+Math.sin(a)*v[2]*.3;
      for(let s=0;s<L*2;s++){const X=x|0,Y=y|0;if(X<1||Y<1||X>=N-1||Y>=N-1)break;const i=Y*N+X;if(W.H[i]<W.sea)break;cells++;Disaster.scar.set(i,{t:W.time,k:'lava'});Disaster.ignite(X,Y,1,R);
        for(const p of Divine.peopleNear(X+.5,Y+.5,.8))Disaster.hurt(p,1.5,'swallowed by the lava',R);for(const an of Divine.animalsNear(X+.5,Y+.5,.8))Disaster.hurt(an,1.5,'lava',R);
        for(const b of Disaster.build(X+.5,Y+.5,1))if(b.kind==='field')Disaster.crop(b,'lava',R);else Disaster.damage(b,1,'lava',R);Disaster.walls(X+.5,Y+.5,1.1,'lava',()=>1,R);
        let bx=0,by=0,bh=W.H[i];for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const j=(Y+dy)*N+X+dx,h=W.H[j]+Math.random()*.004;if(h<bh){bh=h;bx=dx;by=dy}}
        if(!bx&&!by){const aa=Math.random()*6.283;bx=Math.round(Math.cos(aa));by=Math.round(Math.sin(aa))}x+=bx*.9+(Math.random()-.5)*.3;y+=by*.9+(Math.random()-.5)*.3}}
    Disaster.hit(R,'lava',cells);Disaster.ver++;const ar=v[2]*2.5+4+I*2;Disaster.zone('ash',cx,cy,ar,.3+.25*I,{rid:R?R.id:0,i:I});Disaster.flee(cx,cy,v[2]*2+4,'eruption');
    return{cells,ar,slept}},
  /* ---------- the weather in the zones does its work ---------- */
  zoneStep(dt){const N=W.N;for(const z of this.zones.slice()){if(W.time>=z.until){this.zoneEnd(z);continue}const K=DISASTER_ZONES[z.kind],R=this.R(z.rid);
      /* plants wither or freeze, crops fail */
      z.vacc=(z.vacc||0)+dt;if(z.vacc>=2){const d=z.vacc;z.vacc=0;const m=1-Math.min(.5,(1-K.veg)*.02*d*z.i);
        for(let Y=Math.max(0,z.y-z.r|0);Y<=Math.min(N-1,z.y+z.r|0);Y+=1)for(let X=Math.max(0,z.x-z.r|0);X<=Math.min(N-1,z.x+z.r|0);X++){if((X-z.x)**2+(Y-z.y)**2>z.r*z.r)continue;const i=Y*N+X;Env.G[i]*=m;Env.B[i]*=1-(1-m)*.5;Env.F[i]*=m}
        for(const b of this.build(z.x,z.y,z.r))if(b.kind==='field'&&b.stage==='growing'){
          if(K.frost&&Env.temp(Eco.idx(b))<.28)this.crop(b,'frost',R);else if(K.ash&&Math.random()<.15*d/10*z.i)this.crop(b,'ash',R);else if(K.parch&&(b.dry||0)>DAY*1.15*(4-z.i))this.crop(b,'drought',R)}}
      if(z.kind==='storm'){
        /* lightning out of the storm */
        z.lacc=(z.lacc||0)+dt*(.04+.05*z.i);while(z.lacc>=1){z.lacc--;const a=Math.random()*6.283,rr=Math.sqrt(Math.random())*z.r*.85;this.strike(z.x+Math.cos(a)*rr,z.y+Math.sin(a)*rr,.6+.2*z.i,R,'storm')}
        /* the wind tears at roofs and tents and brings down trees */
        if(Math.random()<dt*.08*z.i){const B=this.build(z.x,z.y,z.r).filter(b=>b.done&&!b.abandoned&&b.kind!=='field');if(B.length){const b=B[Math.floor(Math.random()*B.length)];if(!this.stone(b))this.damage(b,.05+.05*z.i*(/tent|lean|hide/.test(b.kind)?2:1),'storm',R)}}
        if(z.i>=2&&W.veg&&Math.random()<dt*.15*z.i){const X=Math.round(z.x+(Math.random()-.5)*z.r*1.4),Y=Math.round(z.y+(Math.random()-.5)*z.r*1.4);if(this.inside(X,Y)){const a=W.veg.cell[Y*N+X];if(a&&a.length){Settle.fell(a[0]);this.hit(R,'trees')}}}
        /* rain puts fires out, and falls a little beyond the storm's edge, so a fire its lightning starts there does not run away */
        const rr=(z.r*1.35)**2;for(const[i,c]of this.burn){const x=i%N+.5,y=(i/N|0)+.5;if((x-z.x)**2+(y-z.y)**2<rr)c.h-=dt*.12}
        /* a long, strong storm floods the low ground */
        if(z.i>=3&&!z.flooded&&W.time-z.start>DAY*.35){z.flooded=1;const n=this.floodArea(z.x,z.y,z.r,.01,1.2,R);if(n&&R)Divine.note(R,'The rain flooded the low ground: '+n+' places under water.',true)}}}},
  /* lightning: the stricken die or are burned, a tree or a roof catches fire */
  strike(x,y,I,R,src){if(!this.inside(x,y))return;if(!this.bolts)this.bolts=[];if(!(typeof Warp!=='undefined'&&Warp.on)){this.bolts.push({x,y,t:vt});if(this.bolts.length>12)this.bolts.shift()}   /* not the strikes of skipped years, all at once */this.hit(R,'strikes');
    let hitE=null,bd=.8*.8;for(const e of[...Divine.peopleNear(x,y,.8),...Divine.animalsNear(x,y,.8)]){const d=(e.x-x)**2+(e.y-y)**2;if(d<bd){bd=d;hitE=e}}
    if(hitE){this.hurt(hitE,.45+.35*I,'struck by lightning',R);if(!hitE.spId&&!hitE.dead)Folk.note(hitE,'Was struck by lightning and lived')}
    const i=this.idx(x,y),tree=W.veg&&W.veg.cell[i]&&W.veg.cell[i].length,b=this.build(x,y,1).find(b=>b.done&&!b.abandoned&&b.kind!=='field');
    const dry=this.dryness(i);if(b&&this.flam(b)>0&&Math.random()<.6*this.flam(b)){b.blaze=Math.max(b.blaze||0,.3+.2*I);b.fireRid=this.rid(R);this.hit(R,'roofs')}
    else if((tree||this.fuel(i)>.4)&&Math.random()<Math.min(.95,.35+.35*dry))this.ignite(x,y,.5+.2*I,R);
    this.flee(x,y,2.5,'lightning')},
  /* ---------- the clock ---------- */
  tick(sd){if(!W||!Folk.tribes)return;this.acc+=sd;if(this.acc<.5)return;const dt=this.acc;this.acc=0;
    /* the wind turns slowly */
    const a=W.time*.0011+Math.sin(W.time*.0003)*2;this.wind=[Math.cos(a),Math.sin(a)];
    this.fireStep(dt);this.buildFire(dt);this.floodStep(dt);this.zoneStep(dt);
    this.racc+=dt;if(this.racc>=3){this.racc=0;this.douseLabour();this.repairLabour()}
    /* old scars fade: burnt ground greens again in about two years, craters stay */
    if(this.scar.size&&Math.random()<dt*.02){for(const[i,s]of this.scar)if(s.k!=='crater'&&s.k!=='crack'&&W.time-s.t>YEAR*2){this.scar.delete(i);this.ver++}}},
  /* ---------- keeping ---------- */
  save(){return{burn:[...this.burn],scar:[...this.scar],flood:[...this.flood],zones:this.zones.map(z=>Object.assign({},z,{w:undefined})),zid:this.zid,
    bfire:Settle.list.filter(b=>b.blaze>0||b.dmg>0).map(b=>[b.id,b.blaze||0,b.dmg||0,b.fireRid||0])}},
  load(S){this.reset();if(!S)return;const arr=v=>Array.isArray(v)?v:[];this.burn=new Map(arr(S.burn));this.scar=new Map(arr(S.scar));this.flood=new Map(arr(S.flood));this.zid=S.zid||1;
    for(const z of arr(S.zones)){if(!DISASTER_ZONES[z.kind])continue;const zz=this.zone(z.kind,z.x,z.y,z.r,0,z);zz.until=z.until;zz.start=z.start}this.zid=Math.max(S.zid||1,...this.zones.map(z=>z.id+1),1);
    for(const[id,f,d,r]of arr(S.bfire)){const b=Settle.byId.get(id);if(b){b.blaze=f;b.dmg=d;b.fireRid=r}}this.dry();this.ver++},
};
/* local weather: the world's own, unless a zone lies over the cell */
/* (the weather and temperature under a zone: sky.js) */
/* deaths under a zone's weather belong to the intervention that brought it: the cold that froze them, the drought they died of thirst in */
{const D0=Folk.die;Folk.die=function(p,cause){if(p&&!p.dead&&Disaster.zones.length&&(cause==='cold'||cause==='thirst')){const z=Disaster.zoneAt(this.idx(p));
    if(z&&z.rid&&(cause==='cold'?z.kind==='cold':z.kind==='drought')){const R=Disaster.R(z.rid),t=this.tribes.get(p.tribe);if(R){Disaster.hit(R,cause==='cold'?'frozen':'thirst',1,t);Disaster.hit(R,'killed',1,t);if(t)Divine.civ(R,t,'touched')}}}
  return D0.apply(this,arguments)}}
DV.on('simStep',sd=>Disaster.tick(sd));
DV.on('worldBuilt',()=>Disaster.reset());

;
