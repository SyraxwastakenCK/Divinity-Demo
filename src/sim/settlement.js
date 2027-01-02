/* ---- src/sim/settlement.js ---- */
'use strict';
/* ===== Phase 3.2: settlement sites and primitive shelters =====
   Natural caves and rock shelters are part of the world from the start (at the foot of rocky slopes). A tribe or a band
   of wanderers that finds one can live in it; it is warm, dry and safe from beasts.
   Every tribe camp is a settlement that grows by need:
     temporary camp   people sleep on hide bedrolls around the fire
     seasonal camp    the tribe raises hide tents (yurts in cold lands). Tents are packed and carried when the tribe moves
     permanent camp   a tribe that has lived well in one place for a year stops moving with the seasons and builds huts
                      suited to the land (earth lodges in the cold, mud huts in dry country, stilt huts by wet ground,
                      wattle round huts elsewhere) and a smokehouse that keeps meat from spoiling
   Nothing is placed as decoration: the chief approves each project when the tribe lacks beds or storage, a site is chosen
   near the fire, builders cut wood from real trees (which disappear), cut reeds and grass from the food fields, take
   hides from the animals the hunters killed, carry everything to the site and build over time. A finished shelter
   houses a family: they sleep inside, are warm and dry, sickness spreads less and beasts cannot reach them.
   When a tribe leaves, tents go with it; huts are abandoned, decay, and can be used by wanderers. */
const SHELTER={
  bridge:{name:'Footbridge',cat:'infra',cap:0,proc:1,foot:1,cost:{wood:4},work:10,fn:'Logs and planks laid across a river too deep to wade: the way to the fields, the woods and the hunting grounds on the other bank.'},
  cave_stone:{name:'Cave',cat:'shelter',cap:12,warm:.85,natural:1,foot:3.2,fn:'A dry cave: shelter for a whole band, warm and safe from beasts.'},
  cave_block:{name:'Rock cave',cat:'shelter',cap:10,warm:.85,natural:1,foot:3.2,fn:'A cave under great blocks of stone: cool by day, safe by night.'},
  cave_moss:{name:'Mossy cave',cat:'shelter',cap:10,warm:.8,natural:1,foot:3.2,fn:'An earthen cave under ferns and moss, deep in the green.'},
  cave_root:{name:'Root cave',cat:'shelter',cap:8,warm:.8,natural:1,foot:3,fn:'A hollow under the roots of an ancient tree.'},
  cave_drip:{name:'Dripping cave',cat:'shelter',cap:10,warm:.75,natural:1,foot:3.2,fn:'A wet cave where water drips from the rock: there is always water to drink.'},
  cave_falls:{name:'Waterfall cave',cat:'shelter',cap:10,warm:.75,natural:1,foot:3.3,fn:'A cave behind a waterfall: water close by and hidden from beasts.'},
  cave_crystal:{name:'Crystal cave',cat:'shelter',cap:10,warm:.8,natural:1,foot:3.2,fn:'A cave glittering with crystals: a place the spirits must love.'},
  cave_ice:{name:'Ice cave',cat:'shelter',cap:10,warm:.7,natural:1,foot:3.2,fn:'A cave in the frozen hills: out of the wind, the only shelter for miles.'},
  cave_lava:{name:'Ember cave',cat:'shelter',cap:10,warm:1,natural:1,foot:3.2,fn:'A cave warmed by the fire under the mountain.'},
  cave_shelter:{name:'Rock shelter',cat:'shelter',cap:8,warm:.65,natural:1,foot:3.2,fn:'An overhang of rock: a dry roof against rain and snow.'},
  hide_tent:{name:'Hide tent',cat:'shelter',cap:4,warm:.6,cost:{hides:2,wood:3},work:16,foot:1.45,portable:1,fn:'Poles and sewn hides: sleeps a family, packed up and carried when the tribe moves.'},
  hide_yurt:{name:'Hide yurt',cat:'shelter',cap:6,warm:.8,cost:{hides:4,wood:4},work:24,foot:1.8,portable:1,fn:'A round frame covered in thick hides: warm enough for the cold lands, and it moves with the tribe.'},
  wattle_roundhut:{name:'Wattle round hut',cat:'shelter',cap:5,warm:.8,cost:{wood:4,thatch:3},work:30,foot:1.8,fn:'Woven branches and a thatched roof: a lasting home for a family.'},
  mud_hut:{name:'Mud hut',cat:'shelter',cap:5,warm:.75,cost:{wood:2,thatch:3},work:34,foot:1.75,fn:'Thick earth walls that keep out the heat of dry country.'},
  earth_lodge:{name:'Earth lodge',cat:'shelter',cap:7,warm:.95,cost:{wood:5},work:40,foot:2.3,fn:'Dug into the ground and roofed with sod: the warmest home in the cold north.'},
  stilt_hut:{name:'Stilt hut',cat:'shelter',cap:5,warm:.75,cost:{wood:6,thatch:3},work:36,foot:1.75,fn:'Raised above wet ground on poles, safe from floods and damp.'},
  smokehouse:{name:'Smokehouse',cat:'storage',cap:0,cost:{wood:4,thatch:2},work:26,foot:1.75,fn:'Racks over a smoky fire: dried and smoked meat keeps more than twice as long.'},
};
/* raising or flooding the land under a building destroys it */
DV.on('terrainChanged',(x0,y0,x1,y1)=>{if(!Settle.list.length)return;for(const b of Settle.list.slice()){if(b.x<x0-1||b.x>x1+2||b.y<y0-1||b.y>y1+2)continue;const i=Eco.idx(b);if(b.kind==='bridge')continue;
  if(W.H[i]<W.sea||!Folk.ok(b.x,b.y)&&!(Eco.Hole&&Eco.Hole[i])||W.Vo[i]>.1){const t=Folk.tribes.get(b.tribe);if(t){Folk.event(t,'The '+SHELTER[b.kind].name.toLowerCase()+' at '+t.camp.name+' was destroyed when the land changed.','tragedy');if(t.project===b.id)t.project=0}Settle.remove(b)}}});
const HIDES={deer:1,bison:2.5,boar:1,goat:.8,sheep:.8,rabbit:.15,hare:.15,squirrel:0};   // hides from a carcass
const MAT_NAME={hides:'hides',wood:'wood',thatch:'reeds and grass'};
FOLK_STATE.chop='Cutting wood';FOLK_STATE.reeds='Cutting reeds and grass';FOLK_STATE.build='Building';FOLK_STATE.fetch='Fetching materials';
ROLE_NAME.builder='Builder';
COMMIT.chop=40;COMMIT.reeds=40;COMMIT.build=20;COMMIT.fetch=20;

/* the priorities of the build queue, by kind or by category (higher first); add a line to change one */
const BUILD_PRI={seat:42,market:50,guild:44,shelter:100,storage:70,pen:66,well:62,farm:60,infra:58,workshop:46,mill:46,tower:40,hall:36,culture:30,temple:30,
  smokehouse:64,granary:72,wicker_granary:72,raised_granary:66,chief_lodge:44};
/* like the people (people.js Person): every building has all its fields from the start, in one order */
class Edifice{constructor(){this.ld=undefined;this.civ=undefined;this.robT=undefined;this.ext=undefined;this.tile=undefined;this.low=undefined;this.kind=undefined;this.x=undefined;this.y=undefined;this.tribe=undefined;this.prog=undefined;this.done=undefined;this.since=undefined;this.res=undefined;this.got=undefined;this.id=undefined;this.work=undefined;this.skin=undefined;this.gs=undefined;this.built=undefined;this.started=undefined;this.bld=undefined;this.mir=undefined;this.gotT=undefined;this.lastWork=undefined;this.wear=undefined;this.vac=undefined;this.dmg=undefined;this.tickT=undefined;this.pauseW=undefined;this.pause=undefined;this.stage=undefined;this.grow=undefined;this.fert=undefined;this.base=undefined;this.crop=undefined;this.hh=undefined;this.care=undefined;this.sown=undefined;this.dry=undefined;this.loss=undefined;this.bdef=undefined;this.ripeAt=undefined;this.gdN=undefined;this.gd=undefined;this.lastYield=undefined;this.craft=undefined;this.idleW=undefined;this.idleT=undefined;this.holy=undefined;this.own=undefined;this.fldUntil=undefined;this.fldV=undefined;this.sod=undefined;this.turf=undefined;this.rich=undefined;this.abandoned=undefined;this.was=undefined;this.sz=undefined;this.blaze=undefined;this.lv=undefined;this.fireRid=undefined;this.woven=undefined;this.silt=undefined;this.natural=undefined;this.pier=undefined;this.ruinBy=undefined;this.cells=undefined;this.dir=undefined;this.ends=undefined;this.style=undefined;this.look=undefined;this.wantFence=undefined;this.after=undefined;this.hot=undefined;this.eaten=undefined;this.ruinAt=undefined;this.fence=undefined;this.burnt=undefined;this.wonder=undefined;this.god=undefined;this.rid=undefined;this.wAl=undefined;this.lode=undefined;this.prop=undefined;this.out=undefined;this._bt=undefined;this.afar=undefined;this.partied=undefined;this.nobF=undefined;}}
const Settle={
  list:[],byId:new Map(),nid:1,sel:0,
  reset(){this.list=[];this.byId=new Map();this.nid=1;this.sel=0;if(!SaveGame.opening)this.caves()}   /* a saved world brings its own caves, and keeps the plants beside them */,
  add(o){o=Object.assign(new Edifice(),o);o.id=this.nid++;if(!o.skin&&typeof Skins!=='undefined'&&o.tribe){try{o.skin=Skins.pick(o)}catch(e){}}
    /* the pictures show their front to the lower right; a building on the right-hand side of the square (as the god
       looks down) is drawn mirrored, so every front faces the square and the street */
    if(o.mir==null&&o.tribe&&!o.item&&o.kind!=='field'&&o.kind!=='bridge'){const t=Folk.tribes.get(o.tribe);if(t&&t.camp){const d=(o.x-o.y)-(t.camp.x-t.camp.y);o.mir=d>.6?1:d<-.6?0:(o.x+o.y<t.camp.x+t.camp.y?(o.id&1):0)}}this.list.push(o);this.byId.set(o.id,o);return o},   /* the look of the building (skins.js) */
  def(b){return b.bdef||SHELTER[b.kind]},
  /* the real width of a building's picture, in cells (bigger.js) */
  wide(b){const d=b.foot?b:b.bdef&&b.bdef.foot?b.bdef:SHELTER[b.kind]||CAMP_ITEMS[b.kind],s=SHELTER[b.kind];return d.foot*(d===b?b.big||(b.item&&(b.lv||b.made)?1.28:1):d.big!=null?d.big:s&&s.big||1)*(b.sz||1)*(b.skin&&CIV_SPRITES[b.skin]&&CIV_SPRITES[b.skin].big||1)},
  bigOf(kind,foot,t){return foot>7?1:(SHELTER[kind]&&SHELTER[kind].big||1)*(t&&Skins.desert(t)&&SHELTER[kind].cat!=='culture'?1.2:1)},   /* what a new one will need */
  remove(b){b.gone=1;for(const p of Folk.list){if(p.home===b.id)p.home=0;if(p.inside===b.id)p.inside=0}   /* nobody lives in a house that is no more */
    this.list=this.list.filter(q=>q!==b);this.byId.delete(b.id);if(this.sel===b.id)this.sel=0},
  /* the middle of a building's ground (the base its sprite stands on; see BuildArt.place) */
  centre(b){return b.item||b.kind==='field'||b.pier?[b.x,b.y]:[b.x,b.y-.3]},
  /* the doorway on the ground, in front of the building: the sprite's door column (D.door, from the left edge) on the
     front edges of its 2:1 ground diamond, turned back into a map point through the projection */
  door(b){const D=b.skin&&CIV_SPRITES[b.skin]||CIV_SPRITES[b.kind],d=this.def(b),[cx,cy]=this.centre(b),o=((D&&D.door?D.door[0]:.5)-.5)*(b.mir?-1:1),f=this.wide(b),[dx,dy]=Iso.un(o*f,f/4*(1-2*Math.abs(o))+.12);return[cx+dx,cy+dy]},

  /* ---------- natural caves: at the foot of rocky slopes ---------- */
  caves(){
    const N=W.N;if(!Eco.Ac)return;const want=Math.max(3,Math.round(N*N/2300)),cand=[];
    for(let y=4;y<N-4;y++)for(let x=4;x<N-4;x++){const i=y*N+x;if(W.H[i]<W.sea||Eco.Ac[i]>1||Eco.Wet[i]||W.Vo[i]>.05||Env.Wd[i]<=0||W.oases&&oasisNear(x+.5,y+.5))continue;
      let rock=0;for(let dy=-3;dy<=-1;dy++)for(let dx=-1;dx<=1;dx++)if(Eco.Ac[i+dy*N+dx]>=2&&Eco.Ac[i+dy*N+dx]<5)rock++;
      if(rock<5)continue;let open=0;for(let dx=-1;dx<=1;dx++)for(let dy=0;dy<=1;dy++){const j=i+dy*N+dx;if(Eco.Ac[j]<=1&&W.H[j]>=W.sea&&!Eco.Wet[j])open++}
      if(open<5)continue;cand.push([x,y,rock+Math.random()*3])}
    cand.sort((a,b)=>b[2]-a[2]);const got=[];
    for(const c of cand){if(got.length>=want)break;if(got.some(g=>(g[0]-c[0])**2+(g[1]-c[1])**2<14*14))continue;got.push(c)}
    for(const[x,y]of got){const i=y*N+x,h=HAB[Env.hk[i]],t=Env.temp(i,true);
      let vo=0,fall=Hydro.falls&&Hydro.falls.some(f=>Math.hypot(f.x-x,f.y-y)<5);for(let dy=-6;dy<=6;dy+=2)for(let dx=-6;dx<=6;dx+=2){const j=(y+dy)*N+x+dx;if(j>=0&&j<N*N&&W.Vo[j]>.1)vo=1}
      const kind=vo?'cave_lava':t<.22||h==='snow'||h==='tundra'?'cave_ice':fall?'cave_falls':Env.Wd[i]<=1.5?'cave_drip':h==='forest'||h==='taiga'?(Math.random()<.5?'cave_moss':'cave_root'):h==='desert'||h==='savanna'?'cave_block':
        Math.random()<.12?'cave_crystal':Math.random()<.3?'cave_shelter':'cave_stone';
      const b=this.add({kind,x:x+.5,y:y+.55,tribe:0,prog:1,done:1,natural:1,since:0,res:[],got:{}});const dr=this.door(b);if(!Eco.walkable(dr[0],dr[1],HUMAN)||Eco.Wet[(dr[1]|0)*N+(dr[0]|0)]){this.remove(b);continue}this.clearAround(b,1.6)}   /* a cave whose mouth opens onto a cliff or a river is no shelter */
  },
  /* trees and plants under a building are removed (people clear the ground before building) */
  clearAround(b,r){const V=W.veg,N=W.N;if(!V||!V.cell)return;const hit=new Set();
    for(let y=Math.max(0,(b.y-r-1)|0);y<=Math.min(N-1,(b.y+1)|0);y++)for(let x=Math.max(0,(b.x-r-1)|0);x<=Math.min(N-1,(b.x+r+1)|0);x++){
      const i=y*N+x;for(const L of[V.cell,V.pcell]){const a=L[i];if(!a)continue;const keep=[];for(const t of a){const dx=(t.x-b.x)/r,dy=(t.y-b.y+r*.35)/(r*.75);if(dx*dx+dy*dy<1){t.dead=1;hit.add(V.chunkOf(x,y))}else keep.push(t)}L[i]=keep.length?keep:null}}
    for(const ch of hit){ch.trees=ch.trees.filter(t=>!t.dead);ch.ver++;ch.sorted=false}this.crowns(b.x,b.y,r)},
  /* tall trees standing just south of a building would hide it under their crown: they are felled too */
  crowns(x0,y0,r){const V=W.veg,N=W.N;if(!V||!V.cell)return;const hit=new Set();
    for(let y=Math.max(0,y0|0);y<=Math.min(N-1,(y0+4)|0);y++)for(let x=Math.max(0,(x0-r-3)|0);x<=Math.min(N-1,(x0+r+3)|0);x++){const i=y*N+x,a=V.cell[i];if(!a)continue;const keep=[];
      for(const t of a){const d=DV.trees[t.d],h=d.h*(t.s||1);if(!d.prop&&h>=1.8&&t.y>y0-.2&&t.y-y0<h*.9&&Math.abs(t.x-x0)<h*.32+r*.8){t.dead=1;hit.add(V.chunkOf(x,y))}else keep.push(t)}V.cell[i]=keep.length?keep:null}
    for(const ch of hit){ch.trees=ch.trees.filter(t=>!t.dead);ch.ver++;ch.sorted=false}},
  /* ground kept clear by people: the camp, its buildings and fields (tall trees also not just south of them) */
  blocks(x,y,h){if(!this.list.length&&(!Folk.tribes||!Folk.tribes.size))return false;if(typeof Trails!=='undefined'&&Trails.onPath(x,y))return true;   /* nothing grows on a path */
    for(const t of Folk.tribes.values()){const dx=x-t.camp.x,dy=y-t.camp.y;if(dx*dx/(4.5*4.5)+dy*dy/(3.6*3.6)<1)return true;if(h>1.8&&Math.abs(dx)<3&&dy>0&&dy<h*.9+2)return true}
    for(const b of this.list){if(!b.tribe&&!b.natural)continue;if(Mining.WIDE.test(b.kind)){if(Mining.cover(b,x,y,h))return true;continue}const f=SHELTER[b.kind].foot;if(Math.abs(x-b.x)<f*.6+.4&&y>b.y-(b.kind==='field'?1.8:1.2)&&y<b.y+.6+(h>1.8?h*.8:0))return true}
    return false},
  /* whose is what: gone through once in a step and not once for every question. A building that changes hands leaves the answer at
     once (the filter); one that is taken over asks for a new count (this.ofK=null) */
  of(t){const L=this.list;let K=this.ofK;if(!K||K.L!==L||K.n!==L.length||K.at!==W.time){const G=new Map();for(const b of L){const g=G.get(b.tribe);if(g)g.push(b);else G.set(b.tribe,[b])}K=this.ofK={L,n:L.length,at:W.time,G}}const g=K.G.get(t.id);return g?g.filter(b=>b.tribe===t.id):[]},
  ofK:null,
  cap(t){let c=0;for(const b of this.list)if(b.tribe===t.id&&b.done)c+=this.def(b).cap;return c},
  freeCave(x,y,r){let best=null,bd=r*r;for(const b of this.list)if(b.natural&&!b.tribe){const d=(b.x-x)**2+(b.y-y)**2;if(d<bd){bd=d;best=b}}return best},
  /* used by Folk.siteScore: a free cave is the best camp a primitive band can find */
  siteBonus(x,y,self){let s=0;for(const b of this.list){if(!b.natural||b.tribe&&b.tribe!==(self&&self.id))continue;const d=Math.hypot(b.x-x,b.y+1.3-y);if(d<4)s=Math.max(s,1.6*(1-d/4))}return s},
  /* a tribe arriving at a site takes the cave there, and the fire goes in front of its mouth */
  claim(t){const c=this.freeCave(t.camp.x,t.camp.y-1,8);if(!c)return;c.tribe=t.id;this.ofK=null;c.since=W.time;
    const fx=c.x+.2,fy=c.y+1.35;if(Folk.ok(fx,fy)){t.camp.x=fx;t.camp.y=fy}
    Folk.event(t,'The '+t.name+' found shelter in a '+this.def(c).name.toLowerCase()+' at '+t.camp.name+'.','settlement');t.camp.kind=t.camp.kind==='camp'?'cave':t.camp.kind},

  /* where the tribe hunts and gathers: a running centre and spread of its kills and foraging trips */
  mark(t,k,x,y){const A=t.areas||(t.areas={}),a=A[k]||(A[k]={x,y,r:3,n:0});a.n++;const f=Math.max(.05,1/a.n);a.x+=(x-a.x)*f;a.y+=(y-a.y)*f;a.r+=(Math.hypot(x-a.x,y-a.y)*1.2-a.r)*f;a.r=Math.max(2.5,a.r)},
  kindLabel(t){const k=t.camp.kind||'camp';if(k==='village'&&(typeof Town!=='undefined'?Town.is(t):t.era>=4))return'Town';return{camp:'Temporary camp',cave:'Cave camp',seasonal:'Seasonal camp',permanent:'Permanent camp',village:'Village'}[k]||k},

  /* ---------- the tribe decides (every quarter day, from Folk.tribeTick) ---------- */
  tick(t,ppl){
    t.res=t.res||{hides:0,wood:0,thatch:0};t.camp.kind=t.camp.kind||'camp';
    const mine=this.of(t),cap=this.cap(t),beds=ppl.filter(p=>p.age>=3).length;
    this.homes(t,ppl,mine);
    const smoke=mine.find(b=>b.kind==='smokehouse'&&b.done);t.spoil=(smoke?.45:1)*Tech.keep(t)*Geology.keep(t)*(Ethnos.taboo(t,'waste')?.85:1);   /* pots keep food too */t.tower=mine.some(b=>b.kind==='watchtower_prim'&&b.done);t.flag=mine.some(b=>b.kind.startsWith('banner_')&&b.done);CampLife.tick(t,ppl,DAY/4);if(t.camp.kind==='village')Trails.streets(t);if(typeof Culture!=='undefined')Culture.items(t,ppl);
    /* a tribe that has fed itself well in one place for a year settles there for good */
    const held=W.time-t.camp.since;
    if(t.camp.kind!=='permanent'&&t.camp.kind!=='village'&&held>YEAR*1.5&&(t.supply||0)>=.8&&ppl.length>=5&&!t.moving){const why=this.forced(t,ppl);   /* only when they must */
      if(why){const ch=Folk.byId.get(t.chief);t.camp.kind='permanent';t.settled=W.time;Folk.event(t,(ch?ch.name+' decided that the ':'The ')+t.name+' would stay at '+t.camp.name+' for good, because '+why+': it became their first permanent camp.','settlement')}}
    if(t.camp.kind==='camp'&&mine.some(b=>b.done&&!b.natural))t.camp.kind='seasonal';
    if(t.camp.kind==='camp'&&mine.some(b=>b.natural))t.camp.kind='cave';
    /* the current project */
    let pj=this.byId.get(t.project);if(pj&&(pj.done||pj.gone)){t.project=0;pj=null}
    if(t.camp.kind!=='camp'){   /* a bridge where people keep wanting to cross: it can go before a house nobody has started on */
      if(!pj)pj=cap>=beds*.5?this.bridgeStart(t):null;   /* roofs come before bridges */else if(pj.kind!=='bridge'&&!(pj.work>0)&&cap>=beds*.6&&t.cross&&t.cross.size&&Math.max(...t.cross.values())>=10){const nb=this.bridgeStart(t);if(nb){t.queued=pj.id;pj=nb}}}
    if(!pj&&t.queued){const q=this.byId.get(t.queued);t.queued=0;if(q&&!q.done&&!q.gone){t.project=q.id;pj=q}}
    /* in a village the families see to their own houses (urban.js); the common work goes to the smithy, the granary, the
       mill... unless many are without a roof */
    const wantBeds=t.camp.kind==='village'&&typeof Urban!=='undefined'&&cap>0&&beds-cap<(ppl.length>25?9:5)?Math.min(beds,cap):beds;
    if(!pj)pj=this.choose(t,ppl,mine,cap,wantBeds);   /* the build queue: what is wanted, by priority (Phase 3.4b) */
    else if(W.time-(t.plansT||0)>DAY)this.choose(t,ppl,mine.filter(b=>b!==pj).concat([{kind:pj.kind,done:1,fake:1,x:pj.x,y:pj.y,tribe:t.id,prog:1,got:{}}]),cap+(SHELTER[pj.kind].cap||0),wantBeds,true);   /* keep the list fresh while building */
    if(pj&&!pj.done)this.turf(pj,t);
    /* builders: a few adults while there is building to do */
    t.builders=new Set();
    /* a tent that waits too long for hides becomes a hut of wood and grass */
    if(pj&&!pj.done&&SHELTER[pj.kind].portable&&W.time-pj.started>DAY*2){const m=this.missing(pj);if(m&&m.hides&&(t.res.hides||0)<.5){for(const k in pj.got)t.res[k]=(t.res[k]||0)+pj.got[k];this.remove(pj);t.project=0;t.stuck=0;
      const w=this.need(t,ppl,mine.filter(b=>b!==pj),cap,beds);if(w&&!SHELTER[w.kind].portable){pj=this.start(t,w.kind,'there were not enough hides for a tent')}else pj=null}}
    const days=Econ.days(t,ppl.length);
    const cult=pj&&!/^(shelter|storage|infra)$/.test(this.def(pj).cat)&&!/^(field|kiln_house|smithy|well|smokehouse)$/.test(pj.kind);   /* sacred things, workshops and halls wait for good times; homes, stores and bridges do not */
    /* even a hungry people keeps one pair of hands at a roof, a granary or a kiln: without them it would stay hungry for ever
       (peoples that never had two days of food in store built nothing for a hundred years) */
    const lean=days<=.9&&!cult&&!(cap===0&&Env.temp(Eco.idx(t.camp),true)<.3);
    if(pj&&(cult?days>1.9:days>.9||cap===0&&Env.temp(Eco.idx(t.camp),true)<.3||ppl.length>=4)){                 /* food comes first, unless the cold will kill them first */const adults=ppl.filter(p=>p.age>=14&&p.age<55&&!p.preg&&p.hp>.5&&p.role!=='chief'&&p.role!=='shaman'&&p.role!=='elder'&&!/^(farmer|herder|toolmaker|potter|miner|smith|scribe)$/.test(p.role)).sort((a,b)=>(b.skill.build||0)-(a.skill.build||0)+(a.role==='hunter'?.3:0)-(b.role==='hunter'?.3:0));
      const sup=t.supply==null?1:t.supply,n=Math.min(adults.length,lean?1:cult?(sup<1?1:2):Math.max(1,Math.round(ppl.length*(sup<.9||days<3?.1:.2))),cult?2:Math.max(5,Math.min(12,ppl.length/22+((t.homeless||0)>ppl.length*.2?2:0)|0)));   /* fewer builders while food is short; a town has more than five pairs of hands for it */for(const p of adults.slice(0,n))t.builders.add(p.id);
      /* when every adult has a trade, the woodcutters, potters and (outside the harvest) farmers lend a hand */
      if(t.builders.size<(lean?1:sup<.9?1:2))for(const p of ppl.filter(p=>p.age>=16&&p.age<55&&!p.preg&&p.hp>.5&&/^(woodcutter|potter|miner|farmer|herder)$/.test(p.role)&&!p.mc&&!p.trap).sort((a,b)=>/^(woodcutter|potter|miner)$/.test(b.role)-/^(woodcutter|potter|miner)$/.test(a.role))){if(t.builders.size>=(sup<.9?1:2))break;t.builders.add(p.id)}}
    /* a project nobody has worked on for eight days (the site cannot be reached) is given up and its materials taken back */
    /* the days on which nobody could be spared for it do not count (the site is not to blame) */
    if(pj&&!pj.done){if(!t.builders.size&&pj.tickT&&!cult)pj.pause=(pj.pause||0)+Math.min(DAY,W.time-pj.tickT);pj.tickT=W.time;if(pj.pauseW!==(pj.lastWork||0)){pj.pauseW=pj.lastWork||0;pj.pause=0}}
    if(pj&&!pj.done&&W.time-Math.max(pj.lastWork||0,pj.started||0)-(pj.pause||0)>DAY*6&&!this.missing(pj)){for(const k in pj.got)t.res[k]=(t.res[k]||0)+pj.got[k];(t.noSite||(t.noSite={}))[pj.kind]=W.time;if(pj.kind==='bridge')t.bridgeAt=W.time+DAY*6;
      Folk.event(t,'The '+t.name+' gave up on the '+this.def(pj).name.toLowerCase()+': nobody could work at the site.','building');Plans.again(t,pj);this.remove(pj);t.project=0;t.builders.clear()}
    /* a project whose materials never come (no hides from the hunt, no trees or stone within reach) blocks every other:
       while there are builders and food, after ten days without anything brought to it it is given up, and for a year
       nothing of that kind but homes, stores and bridges is begun again */
    else if(pj&&!pj.done&&!(pj.work>0)&&(t.builders.size||W.time-Math.max(pj.gotT||0,pj.started||0)>DAY*20)&&this.missing(pj)&&W.time-Math.max(pj.gotT||0,pj.started||0)>DAY*10){for(const k in pj.got)t.res[k]=(t.res[k]||0)+pj.got[k];(t.noSite||(t.noSite={}))[pj.kind]=W.time;
      const m=Object.keys(this.missing(pj)).join(' and ');Folk.event(t,'The '+t.name+' gave up on the '+this.def(pj).name.toLowerCase()+': they could not find the '+m+' for it.','building');Plans.again(t,pj);this.remove(pj);t.project=0;t.builders.clear()}
  },
  /* Hunter-gatherers do not settle down because they can: moving on keeps the land around them rich. A band stays
     for good only when it must: neighbours all around leave no land to roam, the last moves found nowhere better, it
     has grown too big to move, or it has too many small children to carry from camp to camp. Null: they keep moving. */
  forced(t,ppl){const c=t.camp,near=[...Folk.tribes.values()].filter(o=>o!==t&&Math.hypot(o.camp.x-c.x,o.camp.y-c.y)<28);
    if(near.length>=2)return'the '+near[0].name+' and the '+near[1].name+' live all around them and there is no free land left to roam';
    if((t.roamFail||0)>=4||near.length&&(t.roamFail||0)>=2)return'for years they could find nowhere better to go';
    if(ppl.length>=22)return'they had grown too many to move camp with their old, their sick and their children';
    const small=ppl.filter(p=>p.age<5).length;if(ppl.length>=16&&small>=ppl.length*.45)return'there were too many small children to carry from camp to camp';
    return null},
  need(t,ppl,mine,cap,beds){
    const ci=Eco.idx(t.camp),temp=Env.temp(ci,true),h=HAB[Env.hk[ci]],perm=t.camp.kind==='permanent'||t.camp.kind==='village',vil=t.camp.kind==='village',K=t.knows||{};
    const wet=h==='wetland'||this.wetNear(t.camp)>=6,cold=temp<.3,dry=h==='desert'||h==='savanna'||temp>.74;
    if(beds>cap+1||beds>cap&&ppl.length<=6){
      const vh=cold?['pit_dwelling','hide_longhouse','log_house']:wet?['stilt_house','stilt_hut','daub_house']:dry?['round_mud_hut','daub_house','cottage']:['daub_house','thatch_lodge','round_mud_hut','two_storey_hut','hut_compound','timber_house'],nh=mine.filter(b=>SHELTER[b.kind].cat==='shelter').length;
      const bare=(t.trees==null?99:t.trees)<34&&!cold&&(t.res.wood||0)<8;   /* hardly a tree left: walls of mud */
      const hut=bare&&(t.era||1)<3?(vil?'round_mud_hut':'mud_hut'):vil?(t.era>=3?Tech.house(t,mine):vh[(nh+t.id)%vh.length]):cold?'earth_lodge':wet?'stilt_hut':dry?'mud_hut':'wattle_roundhut',tent=cold?'hide_yurt':'hide_tent';
      if(perm)return{kind:hut,why:'families need a lasting home'};
      /* a moving people prefer tents they can carry, if the hunters have brought enough hides; otherwise they build from wood and grass */
      if((t.res.hides||0)>=SHELTER[tent].cost.hides*.5||t.stuck&&W.time-t.stuck<DAY*4)return{kind:tent,why:'the tribe needs shelter'};
      return{kind:hut,why:'the tribe needs shelter and has no hides for tents'}}
    if(perm){
      const PN=mine.filter(b=>SHELTER[b.kind].cat==='pen'&&SHELTER[b.kind].animals>0),pens=PN.length,room=PN.reduce((a,b)=>a+SHELTER[b.kind].animals,0),herd=typeof Herd!=='undefined'?Herd.of(t).length:0;
      if(K.herding&&(pens===0&&(herd>=1||!t.cattle||W.time-((t.noSite||{})[Herd.penKind(t)]||-1e9)>YEAR*2)||herd>room*.85&&pens<4))return{kind:typeof Herd!=='undefined'?Herd.penKind(t):'animal_pen',why:pens?'the herd has outgrown its pens':'the animals need a pen'};
      /* a coop and fold for the small stock, a shelter for the traders' pack animals (Phase 3.4b) */
      if(vil&&K.herding&&ppl.length>=20&&!mine.some(b=>b.kind==='coop')&&herd>=6)return{kind:'coop',why:'the goats and small stock want a fold of their own'};
      if(perm&&(t.stats.trades||0)>=2&&!mine.some(b=>b.kind==='pack_shelter'))return{kind:'pack_shelter',why:'the traders\' pack animals need shade and water'};
      if(!mine.some(b=>b.kind==='granary'||b.kind==='wicker_granary')&&(t.res.grain||0)>5)return{kind:t.id%2?'wicker_granary':'granary',why:'the grain is spoiling in baskets'};
      if(typeof Polity!=='undefined'){const pn=Polity.need(t,ppl,mine);if(pn)return pn}   /* the ruler's seat (polity.js) */
      if(typeof Urban!=='undefined'){const un=Urban.need(t,ppl,mine);if(un)return un}     /* midden, second well, farmsteads (urban.js) */
      if(typeof Town!=='undefined'){const wn=Town.need(t,ppl,mine);if(wn)return wn}       /* market, inn, guild halls (town.js) */
      {const tn=Tech.need(t,ppl,mine);if(tn)return tn}   /* what knowledge asks for: kiln, mine, smithy, halls, mills, the houses of a new age (tech.js) */
      if(vil&&ppl.length>=10&&Folk.byId.get(t.chief)&&!mine.some(b=>b.kind==='chief_lodge'))return{kind:'chief_lodge',why:'the chief needs a house where the village can gather'};
      if(ppl.some(p=>p.role==='toolmaker')&&!mine.some(b=>b.kind==='workshop_hut')&&W.time-t.founded>YEAR*3)return{kind:'workshop_hut',why:'the toolmaker needs a workshop'};
      if(ppl.some(p=>p.role==='woodcutter')&&!mine.some(b=>b.kind==='tool_shelter')&&W.time-t.founded>YEAR*3)return{kind:'tool_shelter',why:'the woodpile needs a roof'};
      if(typeof Herd!=='undefined'&&Herd.of(t).length>=4&&!mine.some(b=>b.kind==='hay_shelter'))return{kind:'hay_shelter',why:'the herd needs hay for the winter'};
      if(vil&&!mine.some(b=>b.kind==='well')&&Env.Wd[ci]>2.5)return{kind:'well',why:'the water is far from the village'};
      if(!mine.some(b=>b.kind==='smokehouse')&&ppl.length>=6&&(t.stats.meat>20||t.stats.fish>20))return{kind:'smokehouse',why:'meat and fish spoil too fast'};
      const tent=mine.find(b=>b.done&&this.def(b).portable);if(tent)return{kind:cold?'earth_lodge':wet?'stilt_hut':dry?'mud_hut':'wattle_roundhut',why:'tents are to be replaced with huts',replace:tent.id}}
    /* a band living in a cave still builds outside it what it needs */
    else if((t.camp.kind==='cave'||W.time-t.camp.since>YEAR*.6)&&!mine.some(b=>b.kind==='smokehouse')&&ppl.length>=6&&(t.stats.meat>20||t.stats.fish>20))return{kind:'smokehouse',why:'meat and fish spoil too fast'};
    const cw=typeof Culture!=='undefined'?Culture.need(t,ppl,mine):null;return cw&&t.holy&&Sanctum.holds(cw.kind)&&cw.kind!=='cave_temple'?null:cw},   /* sacred things are raised by the faithful on their holy ground (sanctum.js) */
  /* ---------- the build queue (Phase 3.4b) ----------
     Everything the tribe wants built goes on a list: need() is asked again and again, each time as if the last answer
     had already been built, so it names the next want (up to six). Each want gets a priority from what it is for
     (BUILD_PRI: homes before stores before pens, wells and fields before workshops, halls and holy things last), plus
     a little for every day it has waited and a little if the materials are already on the pile. The chief starts the
     first one a site can be found for. The list is kept on the tribe (t.plans) and shown in the tribe panel. */
  choose(t,ppl,mine,cap,beds,dry){const Q=[],seen=new Set();let m=mine;t.plansT=W.time;
    try{for(let k=0;k<8;k++){const w=this.need(t,ppl,m,cap,beds);if(!w||seen.has(w.kind)||!SHELTER[w.kind])break;seen.add(w.kind);Q.push(w);
      if(SHELTER[w.kind].cat==='shelter'&&beds>cap)break;   /* people without a roof: nothing else is even thought of */
      m=m.concat([{kind:w.kind,done:1,fake:1,x:t.camp.x,y:t.camp.y,tribe:t.id,prog:1,got:{}}])}}catch(e){}
    const old=t.plans||[],now=W.time;
    t.plans=Q.map(w=>{const d=SHELTER[w.kind],o=old.find(x=>x.kind===w.kind),since=o?o.since:now,c=d.cost||{};let ready=1;for(const k in c)if((t.res[k]||0)<c[k])ready=0;
      const pri=(BUILD_PRI[w.kind]!=null?BUILD_PRI[w.kind]:BUILD_PRI[d.cat]!=null?BUILD_PRI[d.cat]:30)+Math.min(30,(now-since)/DAY*1.5)+(ready?8:0)+(w.replace?-10:0);
      return{kind:w.kind,why:w.why,pri,since,o:w}}).sort((a,b)=>b.pri-a.pri);
    if(dry)return null;
    for(const P of t.plans){const r=this.start(t,P.kind,P.why,P.o);if(r){P.started=1;return r}}
    return null},
  wetNear(c){const N=W.N;let n=0;for(let dy=-3;dy<=3;dy++)for(let dx=-3;dx<=3;dx++){const i=((c.y|0)+dy)*N+(c.x|0)+dx;if(i>=0&&i<N*N&&HAB[Env.hk[i]]==='wetland')n++}return n},   /* marshy ground around the camp */
  /* the chief approves a project and a site is chosen near the fire, never on water, cliffs, or another building */
  start(t,kind,why,o){
    o=o||{};const d=o.bdef||SHELTER[kind],c=t.camp,mine=this.of(t);let best=null,bs=-1e9;if(!d)return null;const X={};for(const k of['bdef','lv','after','lode','afar','skin','pier','mir'])if(o[k])X[k]=o[k];   /* a higher level of a mine or a smithy (mining.js) */
    if(t.noSite&&t.noSite[kind]&&W.time-t.noSite[kind]<YEAR&&!/^(shelter|storage|infra)$/.test(d.cat))return null;   /* given up lately */
    /* a house of the new age goes up where the old hut stood: the hut is pulled down and some of it reused */
    const old=o.replace&&this.byId.get(o.replace);
    if(old&&!old.gone){const oc=this.def(old).cost||{};for(const k in oc)t.res[k]=(t.res[k]||0)+oc[k]*.4;this.remove(old);
      if(this.siteOk(old.x,old.y,Math.min(d.foot,2))&&!this.list.some(b=>Math.hypot(b.x-old.x,(b.y-old.y)*1.3)<(this.def(b).foot+d.foot)*.5))best=[old.x,old.y]}
    if(o.xy)best=o.xy.slice();   /* the place has been chosen already (mining.js) */
    /* a mill on the river bank: at the place the land offers */
    if(!best&&o.at){const ok=(x,y)=>{if(W.oases&&W.oases.length){const oz=oasisNear(x,y);if(oz&&oz.d<oz.o.rs+d.foot*.5+.4)return false}if(!Folk.ok(x,y)||!Folk.ok(x-d.foot*.4,y)||!Folk.ok(x+d.foot*.4,y)||!Folk.ok(x,y-.5))return false;const i=Eco.idx({x,y});if(Eco.Wet[i]||W.H[i]<W.sea||W.Vo[i]>.05)return false;
        return!this.list.some(b=>Math.hypot(b.x-x,(b.y-y)*1.3)<(this.def(b).foot+d.foot)*.55+.2)};
      for(let r=0;r<4&&!best;r+=.5)for(let k=0;k<12&&!best;k++){const a=k/12*6.283,x=o.at[0]+Math.cos(a)*r,y=o.at[1]+Math.sin(a)*r;if(ok(x,y))best=[x,y]}
      if(!best){(t.noSite||(t.noSite={}))[kind]=W.time;return null}}
    if(best){const b=this.add(Object.assign({kind,x:best[0],y:best[1],tribe:t.id,prog:0,done:0,work:0,got:{},since:W.time,res:[],started:W.time},X));t.project=b.id;this.clearAround(b,d.foot*.62+(t.camp.kind==='village'&&d.cat!=='culture'?.75:0));   /* a village keeps the ground round its houses open (yards, gardens) */
      if(!o.quiet)Folk.event(t,(old?'The old '+this.def(old).name.toLowerCase()+' at '+c.name+' was pulled down to make way for '+Social.an(d.name.toLowerCase())+'.':'Work began on '+Social.an(d.name.toLowerCase())+' near '+c.name+', because '+why+'.'),'building');return b}
    const reg=Eco.region(c.x,c.y),fits=(x,y)=>{if(!this.siteOk(x,y,d.foot))return false;if(t.holy&&!Sanctum.holds(kind)&&Sanctum.inside(t.holy,x,y,d.foot*.5+.5))return false;if((t.graves||[]).some(g=>Math.hypot(g.x-x,g.y-y)<d.foot*.5+.3))return false;if(typeof Fort!=='undefined'&&Fort.blocks(x,y,d.foot*.45+.8))return false;if(Eco.region(x,y)!==reg&&Eco.region(x,y+.6)!==reg)return false;   /* on the camp's side of the river */for(const b of this.about(x,y)){if(Math.hypot(b.x-x,(b.y-y)*1.3)<(this.def(b).foot+d.foot)*.55+.25)return false;if(b.kind==='field'&&Math.abs(b.x-x)<1.2+d.foot*.5&&y>b.y-2.1&&y<b.y+1.1)return false}
      return!(Math.hypot(x-c.x,(y-c.y)*1.3)<1.9||Math.abs(x-c.x)<1&&y<c.y&&c.y-y<3.2)};
    const plan=typeof Layout!=='undefined'?Layout.pick(t,kind,d.foot,fits):null;if(plan){best=plan;bs=0}   /* the planned place first (camplife.js) */
    const R0=d.ring?d.ring[0]:2.1,R1=d.ring?d.ring[1]:2.1+1.6+mine.length*.35;
    /* a grown village has no gap left near the fire: then further and further out (the kiln, the granary and the forge found no place for a hundred years) */
    const far=/^(kiln_house|smithy|granary|wicker_granary|raised_granary|mill_house|inn|alehouse)$/.test(kind);
    for(let k=0;k<(plan?0:far?230:70)&&!(k>=70&&best&&bs>-1e8);k++){const a=Math.random()*6.283,r=R0+Math.random()*(R1-R0+(k<70?0:k<150?4:8)),x=c.x+Math.cos(a)*r,y=c.y+Math.sin(a)*r*.72;
      if(!this.siteOk(x,y,d.foot)||t.holy&&!Sanctum.holds(kind)&&Sanctum.inside(t.holy,x,y,d.foot*.5+.5)||Eco.region(x,y)!==reg&&Eco.region(x,y+.6)!==reg)continue;let s=-r*.4-Math.abs(Math.sin(a))*.2;
      for(const b of this.about(x,y)){const dd=Math.hypot(b.x-x,(b.y-y)*1.3),need=(this.def(b).foot+d.foot)*.55+.25;if(dd<need){s=-1e9;break}if(b.tribe===t.id)s+=Math.max(0,1-(dd-need)/3)*.3}   /* near the others: a camp, not a scatter */
      if(Math.hypot(x-c.x,(y-c.y)*1.3)<1.9||Math.abs(x-c.x)<1&&y<c.y&&c.y-y<3.2)s=-1e9;   /* nothing tall right behind the fire */for(const f of this.about(x,y))if(f.kind==='field'&&Math.abs(f.x-x)<1.2+d.foot*.5&&y>f.y-2.1&&y<f.y+1.1)s=-1e9;if(s>bs){bs=s;best=[x,y]}}
    if(!best||bs<-1e8)return null;
    const b=this.add(Object.assign({kind,x:best[0],y:best[1],tribe:t.id,prog:0,done:0,work:0,got:{},since:W.time,res:[],started:W.time},X));t.project=b.id;this.clearAround(b,d.foot*.62+(t.camp.kind==='village'&&d.cat!=='culture'?.75:0));   /* a village keeps the ground round its houses open (yards, gardens) */
    const ch=Folk.byId.get(t.chief);
    Folk.event(t,(ch?Lang.title(t.lang,'chief')+' '+ch.name+' approved':'The tribe began')+' '+Social.an(d.name.toLowerCase())+' at '+c.name+', because '+why+'.','building');return b},
  siteOk(x,y,foot){const N=W.N;if(W.oases&&W.oases.length){const oz=oasisNear(x,y);if(oz&&oz.d<oz.o.rs+foot*.5+.4)return false}   /* never on the oasis picture */for(const[dx,dy]of[[0,0],[-foot*.45,0],[foot*.45,0],[0,-.5],[-foot*.3,-.6],[foot*.3,-.6]]){const xx=x+dx,yy=y+dy;if(!Folk.ok(xx,yy))return false;const i=(yy|0)*N+(xx|0);if(Eco.Wet[i]||Eco.Ac[i]>(this.terr?2:1)||W.Vo[i]>.05||Env.Wd[i]<.5)return false}
    for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const i=((y|0)+dy)*N+(x|0)+dx;if(i>=0&&i<N*N&&(Eco.Wet[i]||W.H[i]<W.sea))return false}   /* not on a river bank */
    if(Hydro.falls&&Hydro.falls.some(f=>Math.hypot(f.x-x,f.y-y)<foot+1))return false;return this.room(x,y,foot*(foot>7?1:this.sk||1.34))},
  /* the houses are larger than the ground they ask for: the squares they really cover may touch, not overlap (w: the width of the picture) */
  /* the buildings round a square of twelve cells, kept while the same moment is being thought about (a town asks for hundreds of places at once) */
  round(x,y){const n=this.list.length,l=n?this.list[n-1]:null;let M=this.rdM;if(!M||this.rdT!==W.time||this.rdN!==n||this.rdL!==l){M=this.rdM=new Map();this.rdT=W.time;this.rdN=n;this.rdL=l}const i=Math.floor(x/12),j=Math.floor(y/12),k=j*4096+i;let q=M.get(k);if(!q){q=[];const x0=i*12-8,x1=i*12+20,y0=j*12-8,y1=j*12+20;for(const b of this.list)if(b.x>x0&&b.x<x1&&b.y>y0&&b.y<y1&&!b.item&&!b.pier&&b.kind!=='field'&&b.kind!=='bridge')q.push(b);M.set(k,q)}return q},
  /* and everything that stands or is sown near enough to be in the way of a new building, in the order of the list */
  about(x,y){this.round(x,y);const k=Math.floor(y/12)*4096+Math.floor(x/12),A=this.rdA&&this.rdA.M===this.rdM?this.rdA:(this.rdA={M:this.rdM,m:new Map(),f:this.list.reduce((v,b)=>Math.max(v,this.def(b).foot||0),15)});let q=A.m.get(k);
    if(!q){const r=A.f*1.1+4,x0=Math.floor(x/12)*12-r,y0=Math.floor(y/12)*12-r,x1=x0+12+2*r,y1=y0+12+2*r;q=this.list.filter(b=>b.x>x0&&b.x<x1&&b.y>y0&&b.y<y1);A.m.set(k,q)}return q},
  room(x,y,w,skip){const h=w*.354-.08;for(const b of this.round(x,y)){if(b===skip||b.gone)continue;const dx=Math.abs(b.x-x),dy=Math.abs(b.y-y);if(dx<8&&dy<8&&Math.max(dx,dy)<this.wide(b)*.354+h)return false}return true},
  /* ---------- bridges ----------
     People cannot wade a deep river (Eco.Deep). Every time someone has to stop on the bank, the tribe remembers the
     spot (Folk.bank); once a spot near home has been wished across often enough, the tribe looks there for the
     narrowest straight crossing (at most 8 cells of water) to land on the far bank, and builds a footbridge: wood,
     about one and a half poles per cell of water, worked from both banks. Short ones are lashed logs, longer ones
     plank bridges with rails, the longest rope-and-plank bridges. When it is finished the river cells under it
     can be walked (Eco.BR) and the paths cross on it. */
  bridgeStart(t){if(!t.cross||!t.cross.size||W.time-(t.bridgeAt||0)<DAY*.5||!Eco.Deep)return null;t.bridgeAt=W.time;
    if(this.of(t).filter(b=>b.kind==='bridge').length>=4){t.cross.clear();return null}
    let best=-1,bc=0;for(const[k,c]of t.cross)if(c>bc){bc=c;best=k}if(bc<5)return null;
    const N=W.N,bx=best%N,by=best/N|0,home=Eco.region(t.camp.x,t.camp.y);let plan=null;
    for(let oy=-2;oy<=2;oy++)for(let ox=-2;ox<=2;ox++){const sx=bx+ox,sy=by+oy,r0=Eco.region(sx+.5,sy+.5);if(r0<0||home>=0&&r0!==home)continue;   /* begun from the bank they live on */
      for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const cells=[];let x=sx+dx,y=sy+dy,ok=false;
        for(let s=0;s<9;s++,x+=dx,y+=dy){if(x<1||y<1||x>=N-1||y>=N-1)break;const i=y*N+x;if(W.H[i]<W.sea)break;
          if(Eco.Deep[i]&&!Eco.BR[i]||Eco.Wet[i]){cells.push(i);continue}
          if(cells.some(c=>Eco.Deep[c])&&Folk.ok(x+.5,y+.5))ok=true;break}
        if(ok&&cells.length<=8&&(!plan||cells.length<plan.cells.length))plan={cells,dx,dy,a:[sx+.5,sy+.5],b:[x+.5,y+.5]}}}
    t.cross.clear();if(!plan)return null;
    const L=plan.cells.length,mid=plan.cells[L>>1],h=HAB[Env.hk[mid]],
      style=h==='snow'||h==='tundra'?'snowy':h==='desert'||h==='beach'?'sandy':L<=2?'logs':L<=5?'railed':'rope_bridge';
    const b=this.add({kind:'bridge',x:mid%N+.5,y:(mid/N|0)+.5,tribe:t.id,prog:0,done:0,work:0,got:{},since:W.time,res:[],started:W.time,cells:plan.cells,dir:plan.dx?'x':'y',ends:[plan.a,plan.b],style,
      bdef:Object.assign({},SHELTER.bridge,{cost:{wood:Math.round(2+L*1.5)},work:6+L*4})});
    t.project=b.id;const ch=Folk.byId.get(t.chief);Folk.event(t,(ch?ch.name:'The chief')+' had the '+t.name+' start a footbridge: too many of them were turned back by the river near '+t.camp.name+'.','building');return b},
  /* no reeds to be had round the camp: the roof is made of turf and branches instead (a little more wood, a little colder) */
  turf(b,t){const d=this.def(b),m=this.missing(b);if(m&&m.hides>.3&&!d.portable&&!b.woven&&W.time-Math.max(b.gotT||0,b.started||0)>DAY*3){const c=Object.assign({},d.cost);c.hides=b.got.hides||0;if(!c.hides)delete c.hides;c.thatch=(c.thatch||0)+1;b.bdef=Object.assign({},d,{cost:c});b.woven=1;b.gotT=W.time;return}   /* no hides: woven mats of reed do instead */
    if(m&&m.wood&&!b.sod&&d.cat==='shelter'&&!d.portable&&(t.trees==null?99:t.trees)<22&&W.time-Math.max(b.gotT||0,b.started||0)>DAY*3){const c=Object.assign({},d.cost);c.wood=b.got.wood||0;if(!c.wood)delete c.wood;b.bdef=Object.assign({},d,{cost:c,work:Math.round(d.work*1.5)});b.sod=1;b.gotT=W.time;if(!t.sodAt){t.sodAt=1;Folk.event(t,'There was no timber to be had round '+t.camp.name+': the '+d.name.toLowerCase()+' is raised of sod and stones alone.','building')}return}
    if(b.turf||!m||!m.thatch||W.time-Math.max(b.gotT||0,b.started||0)<DAY*2.5)return;const c=Object.assign({},d.cost);c.wood=(c.wood||0)+Math.ceil(m.thatch*.6);c.thatch=b.got.thatch||0;if(!c.thatch)delete c.thatch;
    b.bdef=Object.assign({},d,{cost:c,warm:(d.warm||0)*.95});b.turf=1;b.gotT=W.time;Folk.event(t,'There were no reeds left round '+t.camp.name+': the '+d.name.toLowerCase()+' gets a roof of turf and branches.','building')},
  missing(b){const d=this.def(b),m={};let any=false;for(const k in d.cost||{}){const v=d.cost[k]-(b.got[k]||0);if(v>.01){m[k]=v;any=true}}return any?m:null},

  /* ---------- a builder's next job (called from Folk.decide) ---------- */
  job(p,t,b0){   /* b0: the works of the faithful, beside the village's own project (sanctum.js): they take from the pile only what the houses do not need */
    const b=b0||this.byId.get(t.project),own=b0&&this.byId.get(t.project),keep=own&&!own.done&&own!==b0&&!b0.craft?this.missing(own):null;if(!b||b.done)return false;
    /* materials already in the camp pile go onto the site */
    let miss=this.missing(b);if(miss)for(const k in miss){const g=Math.min(miss[k],(t.res[k]||0)-(keep&&keep[k]||0)-(k==='wood'?(t.worn?Math.min(2,t.worn*.35):0)+(t.craftW||0):k==='stone'&&t.craftW?1.2:0));if(g>0){t.res[k]-=g;b.got[k]=(b.got[k]||0)+g;b.gotT=W.time;Econ.flow(t,k,-g)}}
    miss=this.missing(b);
    if(!miss)return b.afar?false:this.workAt(p,b);   /* a mine far out is built by a party that camps there (mining.js) */
    if(miss.wood){const tr=this.tree(p,t);if(tr){Folk.set(p,'chop',tr.x+(tr.x<p.x?.45:-.45),tr.y+.1);p.tgt=0;p.tree=tr;return true}}
    if(miss.thatch){const g=this.grass(p,t);if(g){Folk.set(p,'reeds',g[0],g[1]);return true}}
    if(miss.stone){const q=Econ.quarry(p,t);if(q){Folk.set(p,'quarry',q[0],q[1]);return true}}
    if(miss.hides&&!miss.wood&&!miss.thatch){                     /* only hides missing: the builders hunt for them */
      if(p.skill.hunt>.2&&p.age<50){Folk.goHunt(p,t);return true}}
    return false},
  workAt(p,b){if(b.pier){const q=b.pier;for(let k=0;k<8;k++){const x=q.x-q.dx*(.1+Math.random()*.8)+(q.dy?(Math.random()-.5)*2:0),y=q.y-q.dy*(.1+Math.random()*.8)+(q.dx?(Math.random()-.5)*2:0);if(k<7&&!Folk.ok(x,y))continue;Folk.set(p,'build',k<7?x:q.x,k<7?y:q.y);p.tgt=b.id;return true}}   /* a pier is driven out from its land end */
   if(b.kind==='bridge'){const rp=Eco.region(p.x,p.y),e=b.ends.find(q=>Eco.region(q[0],q[1])===rp);if(!e)return false;Folk.set(p,'build',e[0]+(Math.random()-.5)*.5,e[1]+(Math.random()-.5)*.5);p.tgt=b.id;return true}   /* bridges are built from the bank */
   const d=this.def(b),reg=Eco.region(p.x,p.y);let x,y;for(let k=0;k<10;k++){const a=Math.random()*6.283;if(d.far){const f=this.wide(b),u=Math.cos(a)*f*.5,v=Math.sin(a)*f*.26,q=Iso.un(u,v);x=b.x+q[0];y=b.y-.3+q[1]}else{x=b.x+Math.cos(a)*this.wide(b)*.44;y=b.y+Math.sin(a)*.35+.25}   /* all round the edge of a mine */
     if(Folk.ok(x,y)&&Eco.region(x,y)===reg)break}Folk.set(p,'build',x,y);p.tgt=b.id;return true},
  /* nearest standing tree to the camp: real trees are felled and disappear */
  tree(p,t){const V=W.veg,N=W.N;if(!V||!V.cell)return null;const c=t.camp,reg=Eco.region(c.x,c.y);
    /* near the camp first; when the woods round it are gone, further out (a long carry). Saplings are left to grow */
    for(const[R0,R,S0]of[[0,10,.72],[0,8,.58],[10,18,.72],[8,18,.58],[18,30,.72],[30,42,.72]]){let best=null,bd=1e9;const y0=Math.max(0,(c.y-R)|0),y1=Math.min(N-1,(c.y+R)|0),x0=Math.max(0,(c.x-R)|0),x1=Math.min(N-1,(c.x+R)|0);
      for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){if(R0&&Math.abs(x-c.x)<R0-1&&Math.abs(y-c.y)<R0-1)continue;const a=V.cell[y*N+x];if(!a)continue;
        for(const tr of a){if(tr.dead||DV.trees[tr.d].prop||tr.s<S0||t.holy&&Sanctum.grove(t,tr.x,tr.y))continue;const d=(tr.x-c.x)**2+(tr.y-c.y)**2+(tr.x-p.x)**2*.3+(tr.y-p.y)**2*.3+(DV.trees[tr.d].fruit?600:0);   /* a date palm feeds people: it is felled last */if(d<bd&&Folk.ok(tr.x+.45,tr.y+.1)&&(R<=18||Eco.region(tr.x+.45,tr.y+.1)===reg)){bd=d;best=tr}}}
      if(best)return best}
    return null},
  /* a village cuts its woods for the shoots that follow: the stool left in the ground grows again, straight and fast (coppice);
     wandering bands cut a tree down for good */
  cut(tr,t){if((t.camp.kind==='village'||(t.era||1)>=2)&&!DV.trees[tr.d].dead&&!DV.trees[tr.d].under){const def=DV.trees[tr.d];tr.s=.44;tr.ds=.44;tr.w=def.w*.44;tr.st=0;tr.cut=0;tr.cop=(tr.cop||0)+1;const ch=W.veg.chunkOf(tr.x|0,tr.y|0);if(ch){ch.ver++;ch.sorted=false}Env.recap(tr.x|0,tr.y|0,tr.x|0,tr.y|0);
      if(!t.coppice){t.coppice=1;Folk.event(t,'The woodcutters of '+t.camp.name+' learned to cut their trees low and let the stools grow again: a wood that never ends.','discovery')}return}
    this.fell(tr)},
  fell(tr){const V=W.veg,N=W.N,x=tr.x|0,y=tr.y|0,i=y*N+x;tr.dead=1;const a=V.cell[i];if(a){const k=a.filter(q=>q!==tr);V.cell[i]=k.length?k:null}
    const ch=V.chunkOf(x,y);if(ch){ch.trees=ch.trees.filter(q=>q!==tr);ch.ver++;ch.sorted=false}Settle.felled=(Settle.felled||0)+1},
  grass(p,t){let best=null,bs=.05;const c=t.camp;for(let k=0;k<16;k++){const x=c.x+(Math.random()-.5)*16,y=c.y+(Math.random()-.5)*12;if(!Folk.ok(x,y))continue;const i=(y|0)*W.N+(x|0);if(Eco.Wet[i])continue;
    const v=(Env.G[i]+Env.B[i]*.6)*(Env.Wd[i]<=2?1.5:1)-Math.hypot(x-p.x,y-p.y)*.01;if(v>bs){bs=v;best=[x,y]}}return best},

  /* ---------- doing it (logic step, from Folk.work) ---------- */
  work(p,t,dt){
    switch(p.state){
      case'chop':{let tr=p.tree;if(tr&&tr.dead&&!(p.carry>0)&&t){tr=this.tree(p,t);if(tr&&Math.hypot(tr.x-p.x,tr.y-p.y)<9){p.tree=tr;p.tx=tr.x+.45;p.ty=tr.y+.1;break}tr=null}   /* somebody else felled it: the next one stands near by */if(!tr||tr.dead&&!p.carry){Folk.done(p);break}if(!Folk.arrived(p,.6))break;
        p.chopT=(p.chopT||0)+dt*(.7+(p.skill.build||0)*.6)*(this.of(t).some(b=>b.kind==='tool_shelter'&&b.done)?1.3:1);if((p.chopT%1.1)<dt)p.lunge=.3;p.face=(tr.x-tr.y)<(p.x-p.y)?1:-1;
        if(p.chopT>7){p.chopT=0;tr.cut=(tr.cut||0)+1;p.carry=(4.6+Math.min(4,(t&&t.era||1)-1)*.8)*(t&&t.res&&t.res.tools>=1?1.5:1.1)*(t&&t.camp?1+cl((Math.hypot(tr.x-t.camp.x,tr.y-t.camp.y)-5)/11,0,1.5):1);/* who has walked half a day to the wood comes back with a loaded sledge, not with an armful; *//* a day here is six weeks of the year: with good axes and a sledge more than an armful comes home */p.carryKind='wood';if(tr.cut>=(tr.s>1.12?5:3))this.cut(tr,t);p.skill.build=Math.min(1,(p.skill.build||0)+.01);p.tree=null;Folk.done(p)}break}
      case'reeds':{if(!Folk.arrived(p,.6))break;const i=Folk.idx(p),got=Env.eat(i,{grass:1,browse:.6},.14*dt)*(HAB[Env.hk[i]]==='wetland'||Env.Wd[i]<=1?2.4:1.6);p.carry+=got;p.carryKind='thatch';
        if(got<.002*dt||p.carry>=2.5){Folk.done(p);if(got<.002*dt&&p.carry<.3){p.carry=0;p.carryKind=''}}break}
      case'build':{if(p.fortW){Fort.work(p,t,dt);break}if(p.douse){Disaster.douse(p,t,dt);break}if(p.repB){Disaster.repair(p,t,dt);break}const b=this.byId.get(p.tgt);if(!b||b.done||b.gone){Folk.done(p);break}if(!Folk.arrived(p,.6))break;
        p.face=(b.x-b.y)<(p.x-p.y)?1:-1;if(this.missing(b)){Folk.done(p);break}
        if(b.work<0)b.work=0;b.work+=dt*(.6+(p.skill.build||0)*.6)*Tech.build(t)*(typeof Polity!=='undefined'?Polity.build(t):1);b.lastWork=W.time;b.prog=Math.min(1,b.work/this.def(b).work);p.buildT=(p.buildT||0)+dt;if((p.buildT%1.2)<dt)p.lunge=.32;
        p.skill.build=Math.min(1,(p.skill.build||0)+dt*.0008);if(b.prog>=1)this.finish(b,t);break}
    }
  },
  /* materials carried home go on the camp pile (Folk 'return' state) */
  deliver(p,t){Econ.res(t);if(p.carryKind==='grain')t.inflow=(t.inflow||0)+p.carry*3;
    if(Tech.has(t,'wheel')&&/^(wood|stone|ore|clay|thatch|grain)$/.test(p.carryKind))p.carry*=1.3;   /* carts and barrows */
    if(p.carryKind==='stone')t.stats.stone=(t.stats.stone||0)+p.carry;   /* a harvest feeds the tribe as surely as a hunt */
    t.res[p.carryKind]=(t.res[p.carryKind]||0)+p.carry;Econ.flow(t,p.carryKind,p.carry);p.carry=0;p.carryKind=''},
  finish(b,t){b.done=1;b.prog=1;b.built=W.time;const d=this.def(b);if(t.project===b.id)t.project=0;
    if(b.kind==='bridge'){for(const i of b.cells){Eco.BR[i]=1;if(typeof Trails!=='undefined')Trails.clearCell(i%W.N,i/W.N|0)}Eco.regDirty=1;W.brv=(W.brv||0)+1;Folk.event(t,'The '+t.name+' finished a footbridge over the river near '+t.camp.name+': the far bank is theirs to walk now.','building');return}
    Folk.event(t,'A new '+d.name.toLowerCase()+' stands at '+t.camp.name+'.','building');if(typeof Mining!=='undefined')Mining.finish(b,t);
    /* a hut replaces a tent: the tent is taken down and its hides kept */
    if(d.cat==='shelter'&&!d.portable){const tent=this.of(t).find(q=>q.done&&this.def(q).portable);if(tent&&this.cap(t)-this.def(tent).cap>=Folk.member(t,p=>p.age>=1).length){const c=this.def(tent).cost;t.res.hides+=c.hides*.85;t.res.wood+=c.wood*.5;this.remove(tent)}}
    this.homes(t,Folk.member(t),this.of(t))},
  /* hides from a butchered kill (Folk 'butcher' state, once per carcass) */
  skin(t,cc){if(cc.skinned)return;cc.skinned=1;const k=(HIDES[cc.spId]||0)*(cc.juv?.4:1)*(this.of(t).some(b=>b.kind==='tannery'&&b.done)?1.5:1);if(k>0){Econ.res(t);t.res.hides+=k;Econ.flow(t,'hides',k)}},
  /* families share a shelter: partners, their children, then the rest */
  homes(t,ppl,mine){
    const sh=mine.filter(b=>b.done&&this.def(b).cat==='shelter').sort((a,b)=>this.def(b).cap-this.def(a).cap);for(const b of sh)b.res=[];
    const placed=new Set(),fams=[];
    for(const p of ppl){if(placed.has(p.id)||p.age<14&&(Folk.byId.get(p.mother)?.tribe===t.id))continue;const f=[p];placed.add(p.id);
      const q=Folk.byId.get(p.partner);if(q&&q.tribe===t.id&&!placed.has(q.id)){f.push(q);placed.add(q.id)}
      for(const a of f.slice())for(const k of a.kids){const c=Folk.byId.get(k);if(c&&c.tribe===t.id&&c.age<14&&!placed.has(c.id)){f.push(c);placed.add(c.id)}}fams.push(f)}
    for(const p of ppl)if(!placed.has(p.id)){fams.push([p]);placed.add(p.id)}
    fams.sort((a,b)=>b.length-a.length);
    /* a family keeps the house it lives in; the shaman and the novices live by the holy ground */
    const was=new Map();for(const p of ppl)was.set(p.id,p.home);for(const p of ppl)p.home=0;
    const left=[];for(const f of fams){const need=f.filter(p=>p.age>=3).length,holy=f.some(p=>p.novice||p.id===t.shaman);let b=holy?sh.find(b=>b.kind==='priest_house'):null;if(!b)b=sh.find(b=>b.id===was.get(f[0].id)&&b.kind!=='priest_house');
      if(!b||b.res.filter(id=>(Folk.byId.get(id)?.age??9)>=3).length+need>this.def(b).cap){left.push(f);continue}for(const p of f){b.res.push(p.id);p.home=b.id}}
    const big=b=>b.res.reduce((n,id)=>n+((Folk.byId.get(id)?.age??9)>=3?1:0),0);for(const f of left){const need=f.filter(p=>p.age>=3).length;const com=b=>b.kind!=='priest_house'||f.some(p=>p.novice||p.id===t.shaman);let b=sh.find(b=>com(b)&&b.res.filter(id=>(Folk.byId.get(id)?.age??9)>=3).length+need<=this.def(b).cap);if(!b)b=sh.find(b=>com(b)&&big(b)<this.def(b).cap);if(!b)continue;
      /* small children take no place: a house with infants in it used to look free and yet let nobody in, and every family after that was sent to it and stayed outside */
      for(const p of f){if(p.age>=3&&big(b)>=this.def(b).cap)continue;b.res.push(p.id);p.home=b.id}}},   /* small children sleep with their mother and need no place of their own */
  /* a tribe that moves packs its tents and leaves its huts */
  /* the people is no more: their great sanctuary stands on, belonging to no one; one never finished is quarried away */
  orphan(t){for(const b of this.list.slice())if(b.tribe===t.id){if(b.done){b.tribe=0;b.was=t.name;if(!b.wonder&&!b.natural)b.abandoned=W.time}else this.remove(b)}},
  leave(t){const mine=this.of(t);let packed=0,left=0;
    for(const b of mine){const d=this.def(b);
      if(b.natural){b.tribe=0;continue}
      if(b.wonder)continue;   /* a great sanctuary stays theirs wherever they go (wonders.js) */
      if(d.portable){if(b.done){t.res.hides+=d.cost.hides*.85;t.res.wood+=d.cost.wood*.6;packed++}else{for(const k in b.got)t.res[k]=(t.res[k]||0)+b.got[k]}this.remove(b);continue}
      if(!b.done){for(const k in b.got)if(k==='hides')t.res.hides+=b.got[k];this.remove(b);continue}
      b.tribe=0;b.abandoned=W.time;b.was=t.name;left++}
    t.project=0;t.res.wood=Math.min(t.res.wood,8);t.res.thatch=0;        /* poles travel, bundles of grass do not */
    for(const id of t.members){const p=Folk.byId.get(id);if(p)p.home=0}
    t.camp.kind='camp';t.settled=0;t.herdOut=0
    return(packed?' They packed '+packed+' tent'+(packed>1?'s':'')+' and carried '+(packed>1?'them':'it')+' with them.':'')+(left?' '+left+' hut'+(left>1?'s were':' was')+' left behind.':'')},
  /* abandoned huts fall apart over the years */
  decay(){for(const b of this.list.slice())if(b.abandoned&&W.time-b.abandoned>YEAR*3)this.remove(b)},
  /* wanderers: an empty cave or hut nearby is the best place to spend the night */
  nightShelter(p){let best=null,bd=9*9;for(const b of this.list){if(!b.done||b.tribe||this.def(b).cat!=='shelter')continue;const d=(b.x-p.x)**2+(b.y-p.y)**2;if(d<bd){bd=d;best=b}}return best},
};

;
