/* ---- src/sim/mining.js ---- */
'use strict';
/* ===== Phase 3.12: mines, gold and the smithies =====
   Veins       under the rocky hills lie veins of ore and, far rarer, of gold. A vein holds so much and no more: a poor one
               feeds a village for a generation, a rich one for several. The deeper the diggers follow it, the slower the
               work. When it is worked out the mine is left to fall in, and the people must look for another or buy metal.
   The mine    a timbered shaft with a winch. In the Early Medieval age a people with iron tools and hands enough opens the
               ground right up: an open pit, where three can dig at once, that also reaches what the shaft could not.
               Miners go down and stay below; what the winch brings up they carry home.
   Danger      the timbers rot and must be renewed (it costs wood). Where they are not, the roof comes down: on those who
               are below. Whoever is trapped has a day and a night: the village drops everything and digs. An earthquake brings
               a mine down whatever its timbers; long rain fills it.
   Gold        is found by chance, by someone out in the hills or washing in a stream below them. It is panned by hand at
               first, then mined and washed in a sluice. It buys what a people lacks (every neighbour wants some), makes a
               circlet for the chief, an image for the holy ground, and, where there is writing and an advanced forge, coin.
               It also draws envy: raiders look for it.
   Smithies    the village forge; the advanced forge of the Early Medieval age (faster, two smiths); the grand forge of a
               town of guilds (faster still, three smiths, the best weapons). The old one is rebuilt, or works on until the new
               one is ready. A forge that has made tools enough makes arms: warriors of a people that knows iron but has forged no
               weapons still fight with stone and wood.
   Parties     a mine far from the village is built and worked by a party that camps at it for some days with its own food.
   Desert peoples have a forge of their own, and mines dug in the desert look like it (skins.js picks the picture). */
Object.assign(GOODS,{gold:'gold'});Object.assign(MAT_NAME,{gold:'gold'});
Object.assign(FOLK_STATE,{trek:'On the way to the mine',pan:'Washing for gold',mineGold:'Mining gold',dig:'Digging out the mine',trapped:'Trapped in the mine',arms:'Forging weapons',goldwork:'Working gold'});
Object.assign(COMMIT,{pan:30,mineGold:44,dig:26,trapped:1e9,arms:18,goldwork:26});
Object.assign(WORK_STILL,{pan:1,mineGold:1,dig:1,trapped:1,arms:1,goldwork:1});
Object.assign(SHELTER.cave_mine,{name:'Shaft mine',warm:.3,foot:4.4,work:34,cost:{wood:8},fn:'A timbered shaft with a winch over it: miners bring out ore three times as fast as picking it from the rocks.'});
Object.assign(SHELTER.smithy,{name:'Village forge',foot:3.1,light:0,fn:'Forge, bellows and anvil under one thatched roof: ore is smelted into metal and metal into tools here.'});
SHELTER.gold_mine={name:'Gold mine',cat:'workshop',cap:0,warm:.3,cost:{wood:10,stone:2},work:44,foot:4.7,far:1,fn:'A shaft on the vein, a winch, and a sluice where the river water washes the gold out of the gravel.'};
Object.assign(BUILD_PRI,{smithy:56,cave_mine:52,gold_mine:49});
/* what a rebuilt mine or smithy is (kept on the building itself, b.bdef, with its level b.lv) */
const MINE_PIT=Object.assign({},SHELTER.cave_mine,{name:'Open pit mine',cost:{wood:16,stone:4},work:90,foot:5.6,fn:'The hill opened up in terraces, with a crane over the pit: three can dig at once, and it reaches what the shaft could not.'});
const SMITHY_LV=[null,SHELTER.smithy,
  Object.assign({},SHELTER.smithy,{name:'Advanced forge',foot:3.7,cost:{wood:9,stone:9},work:76,fn:'A tiled workshop with great bellows, a grindstone and a quenching trough: two smiths work here, a quarter faster, and gold can be worked.'}),
  Object.assign({},SHELTER.smithy,{name:'Grand forge',foot:4.7,cost:{stone:22,wood:8,metal:3},work:140,fn:'The armoury and forge of a town, its hammers driven by water: three smiths, half again as fast, and the best weapons in the land.'})];
for(const k of['mine_pit','mine_pit_desert','gold_mine_desert','forge_advanced','forge_grand','forge_desert','forge_blacksmith'])if(!SKIN_ART.includes(k))SKIN_ART.push(k);
const VEIN_NAME=r=>r>.72?'rich':r>.34?'fair':'poor';

const Mining={
  lodes:[],nid:1,acc:0,sacc:0,
  reset(){this.hk=0;Eco.Hole=null;this.lodes=[];this.nid=1;this.acc=0;this.sacc=0;this.seed()},
  /* ---------- the veins ---------- */
  rocky(x,y){const N=W.N,i=(y|0)*N+(x|0);let r=0;for(let k=-2;k<=2;k++)for(let l=-2;l<=2;l++){const j=i+k*N+l;if(Eco.Ac[j]>=2&&Eco.Ac[j]<5)r++}return r},
  flat(x,y){const N=W.N,i=(y|0)*N+(x|0);return i>0&&i<N*N&&Eco.Ac[i]<=1&&!Eco.Wet[i]&&W.H[i]>=W.sea&&!(W.Vo[i]>.05)&&Eco.walkable(x,y,HUMAN)},
  /* gold lies at the foot of the hills, in the same places for the same world */
  seed(){const N=W.N;if(!Eco.Ac)return;const R=rng((+cfg.seed||1)*7919+N),want=Math.max(3,Math.round(N*N/7500));
    for(let k=0;k<want*900&&this.lodes.length<want;k++){const x=5+R()*(N-10),y=5+R()*(N-10),q=R();if(!this.flat(x,y)||this.rocky(x,y)<5)continue;if(this.lodes.some(l=>Math.hypot(l.x-x,l.y-y)<22))continue;
      this.add('gold',x,y,14+q*q*60,q)}},
  add(k,x,y,full,rich){const l={id:this.nid++,k,x,y,full,left:full,rich:cl(rich),found:0,by:0};this.lodes.push(l);return l},
  /* the vein of ore under a place where a people digs: the same for whoever comes later */
  ore(x,y,make){let b=null,bd=6;for(const l of this.lodes)if(l.k==='ore'){const d=Math.hypot(l.x-x,l.y-y);if(d<bd){bd=d;b=l}}if(b||!make)return b;const h=Math.abs(Math.sin((x|0)*12.9898+(y|0)*78.233+(+cfg.seed||1)*.37)*43758.5453)%1;return this.add('ore',x,y,90+h*h*330,h)},
  spent(x,y){for(const l of this.lodes)if(l.k==='ore'&&l.left<=0&&Math.hypot(l.x-x,l.y-y)<6.5)return true;return false},
  lode(m){return m&&this.lodes.find(l=>l.id===m.lode)},
  depth(l){return l?1-l.left/l.full:0},
  take(t,m,l,v){if(!l)return v;v=Math.min(v,l.left);l.left-=v;if(l.left<=.01){l.left=0;if(m)this.out(t,m,l)}return v},
  /* worked out */
  out(t,m,l){for(const p of this.below(m)){p.inside=0;Folk.done(p)}m.abandoned=W.time;m.was=t.name;m.tribe=0;m.spent=1;t.geo=null;if(l.k==='gold')t.goldAt=0;
    Folk.event(t,'The vein under the '+Settle.def(m).name.toLowerCase()+' at '+t.camp.name+' ran out after '+Math.max(1,Math.round((W.time-(m.built||W.time))/YEAR))+' years. The miners took their tools and left it to the bats.','economy')},
  below(m){return Folk.list.filter(p=>!p.dead&&(p.inside===m.id||p.tgt===m.id&&(p.state==='mine'||p.state==='mineGold')&&Math.hypot(p.x-m.x,p.y-m.y)<3.4))},
  mineOf(t){return Settle.of(t).find(b=>b.kind==='cave_mine'&&b.done)},
  goldMine(t){return Settle.of(t).find(b=>b.kind==='gold_mine'&&b.done)},
  smithy(t){let s=null;for(const b of Settle.of(t))if(b.kind==='smithy'&&b.done&&(!s||(b.lv||1)>(s.lv||1)))s=b;return s},
  lv(t){const s=this.smithy(t);return s?s.lv||1:0},
  speed(t){return[1,1,1.25,1.55][this.lv(t)]},
  metalWant(t){const v=this.lv(t);return[0,6,13,24][v]+(v?Military.metal(t):0)},
  /* ---------- where a mine can be opened: flat ground wide enough at the foot of the rocks ---------- */
  site(t,at,foot,skip,R=8,loose=!!skip){const c=t.camp,reg=Eco.region(c.x,c.y),h=foot*.4;let best=null,bs=-1e9;
    for(let r=0;r<=R;r+=.5)for(let k=0;k<(r?14:1);k++){const a=k/14*6.283+r,x=at[0]+Math.cos(a)*r,y=at[1]+Math.sin(a)*r;if(x<5||y<5||x>W.N-5||y>W.N-5||!this.flat(x,y))continue;
      if(W.oases&&W.oases.length){const oz=oasisNear(x,y);if(oz&&oz.d<oz.o.rs+foot*.5+.4)continue}
      let bad=0,n=0;for(let v=-1;v<=1;v+=.5)for(let u=-1;u<=1;u+=.5){if(u*u+v*v>1.3)continue;n++;const X=x+u*h,Y=y+v*h;if(!this.flat(X,Y)){bad++;const i=(Y|0)*W.N+(X|0);if(Eco.Wet[i]||W.H[i]<W.sea)bad+=9}}if(bad>(loose?5:3))continue;
      if(Eco.region(x+h+.5,y+h+.5)!==reg&&Eco.region(x,y+h+.4)!==reg&&Eco.region(x+h+.4,y)!==reg)continue;
      if(t.holy&&Sanctum.inside(t.holy,x,y,foot*.5+.5)||(t.graves||[]).some(g=>Math.hypot(g.x-x,g.y-y)<foot*.5+.4)||typeof Fort!=='undefined'&&Fort.blocks(x,y,foot*.45+.8))continue;
      if(Hydro.falls&&Hydro.falls.some(f=>Math.hypot(f.x-x,f.y-y)<foot+1))continue;
      if(Settle.list.some(b=>b!==skip&&Math.hypot(b.x-x,(b.y-y)*1.15)<((Settle.def(b).foot||1)+foot)*(loose?.43:.5)+.15)||!Settle.room(x,y,foot*(foot>4?1:Skins.desert(t)?1.5:1.3),skip))continue;
      let rl=0;if(typeof Relief!=='undefined'&&Relief.on){let a=1e9,b=-1e9;for(const[u,v]of[[0,0],[1,1],[-1,-1],[1,-1],[-1,1]]){const q=Relief.lift(x+u*h,y+v*h);a=Math.min(a,q);b=Math.max(b,q)}rl=(b-a)*3+Math.max(Relief.occ(x,y),Relief.occ(x+.7,y+.7))*9}   /* not on a slope, and not where a hill in front hides it */
      const s=-r*.5-bad*1.2-rl-(Math.hypot(x-c.x,y-c.y)<foot*.5+4?6:0);if(s>bs){bs=s;best=[x,y]}}
    return best&&(this.near(t,best[0]+h*.75,best[1]+h*.75)||this.near(t,best[0],best[1]+h+.3))?best:null},
  /* near enough on foot, by the way one really has to go, for a day's work there and back */
  way(t,x,y){const c=t.camp;if(!Way.joined(c.x,c.y,x,y))return 1e9;const P=Way.find(c.x,c.y,x,y,9000);if(!P)return 1e9;let l=0,a=[c.x,c.y];for(const q of P){l+=Math.hypot(q[0]-a[0],q[1]-a[1]);a=q}return l},
  near(t,x,y,m){return this.way(t,x,y)<(m||28)},
  far(t,s,foot){const h=foot*.4;return Math.min(this.way(t,s[0]+h*.75,s[1]+h*.75),this.way(t,s[0],s[1]+h+.3))>8.5?1:0},
  /* ---------- the mining party ----------
     A mine more than a morning's walk away is not worked from the hearth. A few people go out with food for some days,
     sleep in the mine, dig, and come home together loaded when the food runs low. They also build it that way. */
  party(t,ppl){if(W.time<(t.partyT||0)||t.moving||ppl.some(p=>p.mc)||War.of(t).length||Econ.days(t,ppl.length)<2.2||ppl.length<12)return;const r=t.res;let m=null;
    for(const b of Settle.of(t)){if(!b.afar||b.abandoned||!/^(cave_mine|gold_mine)$/.test(b.kind))continue;if(!b.done?!Settle.missing(b):b.shut||(b.kind==='gold_mine'?(r.gold||0)<14:(r.ore||0)<(b.lv===2?14:7)&&(r.metal||0)<this.metalWant(t)+3)){m=b;if(b.kind==='gold_mine'||!b.done)break}}
    if(!m)return;const L=ppl.filter(p=>p.age>=16&&p.age<50&&p.hp>.65&&p.energy>.45&&!(p.preg>.2)&&!p.sick&&!p.trap&&!p.war&&!p.trade&&!p.away&&!p.ship&&!p.crew&&!p.pilgrim&&!p.refuge&&!p.novice&&p.id!==t.chief&&!/^(shaman|elder|soldier|smith|scribe|herder)$/.test(p.role)&&!(p.role==='farmer'&&(Farm.sowing(t)||seasonAt()===2)));
    const N=Math.min(L.length,m.lv===2?4:3,Math.max(1,Math.floor(ppl.length/9)));if(!N)return;L.sort((a,b)=>(b.role==='miner')-(a.role==='miner')||(b.sex==='M')-(a.sex==='M')||(b.skill.build||0)-(a.skill.build||0));t.partyT=W.time+DAY*5;
    for(const p of L.slice(0,N)){const k=Math.min(2.7,t.store*.12);t.store-=k;Folk.drop(p);p.carry=0;p.inside=0;p.mc={m:m.id,prov:k,wat:2.4,load:0,k:'',t0:W.time};Folk.done(p)}
    if(!m.partied){m.partied=1;Folk.event(t,L.slice(0,N).map(p=>p.name).join(' and ')+' went out with food for some days to '+(m.done?'work':'build')+' the '+Settle.def(m).name.toLowerCase()+' in the hills.','economy')}},
  home(p){const C=p.mc;p.mc=0;p.inside=0;if(C&&C.load>.05){p.carry=C.load;p.carryKind=C.k}const t=Folk.tribes.get(p.tribe);if(t)t.partyT=Math.max(t.partyT||0,W.time+DAY*1.5);Folk.done(p)},
  camp(p){const C=p.mc,t=Folk.tribes.get(p.tribe),m=Settle.byId.get(C.m);if(!t||!m||m.gone||m.abandoned||m.tribe!==t.id||W.time-C.t0>DAY*8||p.hp<.4||p.preg>.5){this.home(p);return false}
    const th=Folk.danger(p),td=th?Math.hypot(th.x-p.x,th.y-p.y):99;if(td<2.6){C.shy=W.time+9;return false}if(td<6&&C.shy>W.time)return false;if(p.thirst>.2&&Eco.atWater(Folk.idx(p))){C.wat=2.4;return false}if(p.thirst>.42&&C.wat>0){const k=Math.min(C.wat,p.thirst);C.wat-=k;p.thirst-=k}if(p.thirst>.55)return false;   /* skins of water, filled again at every stream */
    if(p.hunger>.42&&C.prov>0){const k=Math.min(C.prov,p.hunger);C.prov-=k;p.hunger-=k}
    const d=Settle.door(m),dd=Math.hypot(p.x-d[0],p.y-d[1]),c=Folk.lctx(Folk.idx(p));if(C.prov<.08&&p.hunger>.5){this.home(p);return false}
    if(p.state==='sleep'&&(p.energy<.8||c.hr<6.2)&&p.energy<.99){if(dd<2&&m.done)p.inside=m.id;return true}
    if(dd<3.2&&(c.night||c.storm||p.energy<.12)||p.energy<.08){Folk.set(p,'sleep');if(m.done&&dd<3.2)p.inside=m.id;return true}
    if(dd>4.8){Folk.set(p,'trek',d[0]+((p.id*7)%5-2)*.2,d[1]+.3);return true}
    if(p.stT<(p.commit||0)&&/^(build|mine|mineGold|dig)$/.test(p.state))return true;
    if(!m.done){if(Settle.missing(m)){this.home(p);return false}Settle.workAt(p,m);return true}
    if(m.shut){this.goDig(p,m);return true}
    Folk.set(p,m.kind==='gold_mine'?'mineGold':'mine',d[0]+((p.id*3)%5-2)*.14,d[1]+.15);p.tgt=m.id;return true},
  /* ---------- what the smiths and miners ask the village to build (Tech.need) ---------- */
  need(t,ppl,mine){const K=t.knows,n=ppl.length,r=t.res,ns=t.noSite||{},no=k=>ns[k]&&W.time-ns[k]<YEAR*2,g=Tech.geo(t),MM=mine.filter(b=>b.kind==='cave_mine'),M=MM[0],S=mine.filter(b=>b.kind==='smithy');
    if(K.smelting&&!M&&!no('cave_mine')&&g.ore&&!g.bog&&Math.hypot(g.oreAt[0]-t.camp.x,g.oreAt[1]-t.camp.y)<17){const s=this.site(t,g.oreAt,SHELTER.cave_mine.foot);if(s)return{kind:'cave_mine',why:'the miners need a shaft into the hill',xy:s,afar:this.far(t,s,SHELTER.cave_mine.foot),lode:this.ore(g.oreAt[0],g.oreAt[1],1).id};(t.noSite||(t.noSite={})).cave_mine=W.time}   /* a far hill is mined without a shaft */
    if(K.smelting&&!S.length&&!no('smithy'))return{kind:'smithy',why:'ore must be smelted and metal forged'};
    const G=t.goldAt&&this.lodes.find(l=>l.id===t.goldAt);
    if(G&&G.left>1&&n>=12&&!no('gold_mine')&&(K.smelting||K.masonry)&&!mine.some(b=>b.kind==='gold_mine')){const s=this.site(t,[G.x,G.y],SHELTER.gold_mine.foot);if(s)return{kind:'gold_mine',why:'there is gold in the hill',xy:s,afar:this.far(t,s,SHELTER.gold_mine.foot),lode:G.id};(t.noSite||(t.noSite={})).gold_mine=W.time}
    if(t.era>=3&&S.length===1&&S[0].done&&!S[0].fake&&!no('smithy')){const lv=S[0].lv||1,up=lv===1&&K.ironworking&&n>=17?2:lv===2&&K.guilds&&n>=28?3:0;
      if(up&&this.stocked(r,SMITHY_LV[up].cost,.8)){const D=SMITHY_LV[up],o={kind:'smithy',why:up===2?'one small forge can no longer keep the village in iron':'the guild of the smiths wants a forge worthy of the town',bdef:D,lv:up},q=S[0];
        const s=this.site(t,[q.x,q.y],D.foot,q);return s&&Math.hypot(s[0]-q.x,s[1]-q.y)<2.2?Object.assign(o,{replace:q.id,xy:s}):Object.assign(o,{after:q.id},(z=>z&&{xy:z})(this.site(t,[t.camp.x,t.camp.y],D.foot,null,13,true)))}}   /* rebuilt where it stands if there is room, else beside it, the old one working until the new one is ready */
    if(MM.length===1&&M.done&&!M.fake&&(M.lv||1)===1&&!no('cave_mine')&&t.era>=3&&K.ironworking&&n>=20&&!M.shut&&!no('mine_pit')){const l=this.lode(M);
      if(l&&l.left>l.full*.15&&this.stocked(r,MINE_PIT.cost,.5)){const s=this.site(t,[M.x,M.y],MINE_PIT.foot,M);if(s&&Math.hypot(s[0]-M.x,s[1]-M.y)<5)return{kind:'cave_mine',why:'the shaft no longer brings up enough',bdef:MINE_PIT,lv:2,replace:M.id,xy:s,lode:M.lode,afar:M.afar};(t.noSite||(t.noSite={})).mine_pit=W.time}}
    return null},
  stocked(r,c,k){for(const m in c)if((r[m]||0)<c[m]*k)return false;return true},
  /* a building of these kinds is finished (Settle.finish) */
  finish(b,t){if(this.WIDE.test(b.kind))this.wipe(b);if(b.kind==='cave_mine'||b.kind==='gold_mine'){b.prop=1;b.out=b.out||0;const l=this.lode(b);if(b.lv===2&&l){const x=l.full*.35;l.full+=x;l.left+=x}}   /* the pit reaches what the shaft could not */
    if(b.after&&b.kind!=='pier'){const o=Settle.byId.get(b.after);b.after=0;if(o&&!o.gone){const c=Settle.def(o).cost||{};for(const k in c)t.res[k]=(t.res[k]||0)+c[k]*.4;b.hot=o.hot;Settle.remove(o);Folk.event(t,'The fire was carried from the old forge at '+t.camp.name+' to the new one, and the old one was pulled down.','building')}}
    if(b.kind==='gold_mine'&&!this.firstGold){this.firstGold=1;History.add(t,'The '+t.name+' opened the first gold mine in the world.','economy')}},
  /* ---------- the trades: how many (Tech.assign) ---------- */
  assign(t,ppl,want){const K=t.knows,r=t.res,n=ppl.length,lv=this.lv(t),M=this.mineOf(t),pit=M&&M.lv===2;
    if(K.smelting&&lv)want.smith=lv>=3&&n>=34?3:lv>=2&&n>=22?2:1;
    const oreLow=(r.ore||0)<(pit?14:6)&&((r.metal||0)<this.metalWant(t)||!lv);
    if(K.smelting&&oreLow&&n>=16)want.miner=pit&&n>=30?3:n>=28?2:1;
    if(M&&M.shut)want.miner=Math.max(want.miner||0,1);
    const g=t.goldAt&&this.lodes.find(l=>l.id===t.goldAt);if(g&&g.left>0&&n>=12)want.miner=(want.miner||0)+(this.goldMine(t)&&n>=26?2:1)},
  /* ---------- the miner's and the smith's next job (Tech.job) ---------- */
  miner(p,t){const r=t.res,M=this.mineOf(t),G=this.goldMine(t),gl=t.goldAt&&this.lodes.find(l=>l.id===t.goldAt);
    for(const m of[M,G])if(m&&m.shut&&!m.afar){this.goDig(p,m);return true}
    const ore=t.knows.smelting&&(r.ore||0)<(M&&M.lv===2?14:6)&&(r.metal||0)<this.metalWant(t)+2,L=Folk.member(t,q=>q.role==='miner'),gold=gl&&gl.left>0&&!(G&&G.afar);
    if(gold&&(!ore||(L.length>1?L.indexOf(p)%2===1:(r.ore||0)>=2))){if(G){const d=Settle.door(G);Folk.set(p,'mineGold',d[0]+(Math.random()-.5)*.4,d[1]+.15);p.tgt=G.id;return true}
      if(this.near(t,gl.x,gl.y,13)){Folk.set(p,'pan',gl.x+(Math.random()-.5)*1.2,gl.y+(Math.random()-.5)*1.2);p.tgt=gl.id;return true}}
    if(!ore)return false;
    if(M&&M.afar)return false;
    if(M){const d=Settle.door(M);Folk.set(p,'mine',d[0]+(Math.random()-.5)*.5,d[1]+.2);p.tgt=M.id;return true}
    const o=Tech.geo(t).oreAt;if(o){Folk.set(p,'mine',o[0],o[1]);p.tgt=0;return true}return false},
  goDig(p,m){const d=Settle.door(m);Folk.set(p,'dig',d[0]+(Math.random()-.5)*.9,d[1]+(Math.random()-.5)*.5,this.held(m).length?1:0);p.tgt=m.id},
  smith(p,t){const r=t.res,s=this.smithy(t);if(!s)return false;const n=Math.max(0,Folk.member(t,q=>q.role==='smith').indexOf(p)),go=(st,dx)=>{const d=Tech.spot(p,t,s,dx+n*.3,.15+n*.12);Folk.set(p,st,d[0],d[1]);p.tgt=s.id;return true};
    const tools=r.tools<Econ.workers(t)*(1.05+.1*(s.lv||1));
    if(tools&&(r.metal||0)>=.5&&r.wood>=.3)return go('forge',.35);
    if((r.ore||0)>=2&&r.wood>=1&&(r.metal||0)<this.metalWant(t))return go('smelt',-.35);
    const w=this.goldJob(t,s);if(w&&n===0)return go('goldwork',.1);
    if(t.mil?Military.order(t):(r.metal||0)>=1.5&&r.wood>=.3&&(t.arms||0)<this.fighters(t))return go('arms',.35);
    if((r.ore||0)<2&&(r.metal||0)<this.metalWant(t)*.6&&n===0)return this.miner(p,t);
    return false},
  fighters(t){let n=0;for(const id of t.members){const p=Folk.byId.get(id);if(p&&War.able(p,t))n++}return n},
  /* how much a warrior gains from what the smiths know and have forged (War.str) */
  might(t){if(!t||!t.knows)return 1;const g=Tech.grade(t);if(!g)return 1;const c=t.armC||0;return 1+g*(.05+.1*c)+((t.smL||0)>=3?.06*c:0)},
  /* ---------- the work itself (Tech.work) ---------- */
  work(p,t,dt){const r=t.res;
    switch(p.state){
      case'mine':case'mineGold':{if(!Folk.arrived(p,.7))return true;const au=p.state==='mineGold',m=p.tgt&&Settle.byId.get(p.tgt);
        if(p.tgt&&(!m||m.shut||m.abandoned||m.dmg>.55)){p.inside=0;Folk.done(p);return true}
        const G=(typeof Town!=='undefined'?Town.guild(t,p.role):1)*Econ.eff(t),o=!m&&Tech.geo(t),l=m?this.lode(m):o&&o.oreAt&&!o.bog?this.ore(o.oreAt[0],o.oreAt[1],1):null,wx=Env.weatherAt(Eco.idx(p)),wet=m&&(wx.shelter||wx.name==='Rain')?1+this.depth(l)*.7:1;
        const need=(m?(m.lv===2?6.4:9):o&&o.bog?20:16)*(1+this.depth(l)*.5)*wet/G;
        p.mineT=(p.mineT||0)+dt;if(m&&m.lv!==2&&p.mineT<need-1.2)p.inside=m.id;else{p.inside=0;if((p.stT%1.1)<dt)p.lunge=.32}                     /* down the shaft; the pit is open to the sky */
        if(p.mineT<=need)return true;p.inside=0;p.mineT=0;   /* what was begun is not lost when the evening calls them home */
       
        const got=this.take(t,m,l,au?.55:m?3:1.5);if(m){m.out=(m.out||0)+got;m.prop=Math.max(0,(m.prop==null?1:m.prop)-(m.lv===2?.008:.022));if(m.prop<.62&&(r.wood||0)>=1.5){r.wood-=1;Econ.flow(t,'wood',-1);m.prop=Math.min(1,m.prop+.4)}}
        if(got>0){if(p.mc){p.mc.load+=got;p.mc.k=au?'gold':'ore';if(p.mc.load>=(au?2.6:14))this.home(p)}else{p.carry=got;p.carryKind=au?'gold':'ore'}if(!au&&!t.oreMined){t.oreMined=1;Folk.event(t,p.name+' brought the first ore down from the hills.','economy')}}
        Folk.done(p);if(m&&!m.abandoned)this.risk(t,m,l,p);return true}
      case'pan':{if(!Folk.arrived(p,.8))return true;if((p.stT%1.5)<dt)p.lunge=.22;p.mineT=(p.mineT||0)+dt;if(p.mineT>18){p.mineT=0;const l=this.lodes.find(q=>q.id===p.tgt),got=l?this.take(t,null,l,.22):0;if(got>0){p.carry=got;p.carryKind='gold'}Folk.done(p)}return true}
      case'dig':{if(!Folk.arrived(p,1))return true;const m=Settle.byId.get(p.tgt);if(!m||!m.shut){Folk.done(p);return true}if((p.stT%1)<dt)p.lunge=.34;m.dug=(m.dug||0)+dt*(.7+(p.skill.build||0)*.5);this.clear(t,m);return true}
      /* one firing of the furnace takes what ore there is, up to what it holds; what was begun is not lost at dusk */
      case'smelt':{if(!Folk.arrived(p,.6))return true;p.blocked=0;this.heat(p);p.mineT=(p.mineT||0)+dt;if((p.stT%.8)<dt)p.lunge=.3;if(p.mineT>12/this.pace(p,t)){p.mineT=0;const n=Math.min([0,2,3,5][this.lv(t)]||1,Math.floor((r.ore||0)/2),Math.floor(r.wood/.6));if(n>0){r.ore-=2*n;r.wood-=.6*n;r.metal=(r.metal||0)+n;const m0=t.stats.metal||0;t.stats.metal=m0+n;Econ.flow(t,'ore',-2*n);Econ.flow(t,'wood',-.6*n);Econ.flow(t,'metal',n);
          if(!m0)Folk.event(t,p.name+' poured the first metal of the '+t.name+' at the smithy.','economy')}Folk.done(p)}return true}
      case'forge':{if(!Folk.arrived(p,.6))return true;p.blocked=0;this.heat(p);p.mineT=(p.mineT||0)+dt;if((p.stT%.7)<dt)p.lunge=.34;if(p.mineT>10/this.pace(p,t)){p.mineT=0;const n=(r.metal||0)>=1&&r.wood>=.6?2:1;if((r.metal||0)>=.5*n&&r.wood>=.3*n){r.metal-=.5*n;r.wood-=.3*n;Econ.flow(t,'metal',-.5*n);Econ.flow(t,'wood',-.3*n);Econ.addTools(t,1.5*n,Tech.grade(t));this.skill(p)}Folk.done(p)}return true}
      case'arms':{if(!Folk.arrived(p,.6))return true;p.blocked=0;this.heat(p);if((p.stT%.6)<dt)p.lunge=.36;if(p.stT>13/this.pace(p,t)){if(t.mil&&t.mil.units.length){if(Military.forge(p,t)){this.skill(p);if(!t.armsMade){t.armsMade=1;Folk.event(t,p.name+' forged the first '+Tech.metalName(Tech.grade(t))+' weapons of the '+t.name+'.','economy')}}}else if((r.metal||0)>=.6&&r.wood>=.3){r.metal-=.6;r.wood-=.3;Econ.flow(t,'metal',-.6);Econ.flow(t,'wood',-.3);t.arms=(t.arms||0)+1;this.skill(p);
          if(!t.armsMade){t.armsMade=1;Folk.event(t,p.name+' forged the first '+Tech.metalName(Tech.grade(t))+' weapons of the '+t.name+'.','economy')}}Folk.done(p)}return true}
      case'goldwork':{if(!Folk.arrived(p,.6))return true;p.blocked=0;this.heat(p);if((p.stT%.9)<dt)p.lunge=.22;if(p.stT>20/this.pace(p,t)){this.goldDone(p,t);this.skill(p);Folk.done(p)}return true}
      case'trapped':return true}
    return false},
  pace(p,t){return(typeof Town!=='undefined'?Town.guild(t,'smith')*(1+Polity.mod(t,'craft')):1)*this.speed(t)*(.9+(p.skill.craft||0)*.25)},
  skill(p){p.skill.craft=Math.min(1,(p.skill.craft||0)+.03)},
  heat(p){const s=p.tgt&&Settle.byId.get(p.tgt);if(s)s.hot=W.time},
  /* ---------- cave-ins ---------- */
  risk(t,m,l,p){const pr=m.prop==null?1:m.prop,c=(m.lv===2?.0008:.0016)+this.depth(l)*.002+(pr<.35?(.35-pr)*.09:0);if(Math.random()<c)this.fall(t,m,pr<.35?'the timbers had not been renewed':'the rock gave way without a sound')},
  fall(t,m,why){if(m.shut||!m.done||m.abandoned)return;m.shut=W.time;m.dug=0;m.falls=(m.falls||0)+1;m.prop=.2;const B=this.below(m),dead=[],in_=[];
    if(typeof FX!=='undefined'&&FX.dust)for(let k=0;k<4;k++)FX.dust(m.x+(Math.random()-.5)*2,m.y+(Math.random()-.5)*1.4,[0,0]);
    for(const p of B){const deep=p.inside===m.id;p.inside=0;if(Math.random()<(deep?.28:.1)){dead.push(p);continue}p.hp=Math.max(.12,p.hp-.2-Math.random()*.25);p.hurtBy='a fall of rock in the mine';
      if(deep){p.trap=m.id;p.trapT=W.time;p.state='trapped';p.stT=0;p.commit=1e9;p.path=null;p.moving=0;p.inside=m.id;p.tx=p.x;p.ty=p.y;p.carry=0;in_.push(p)}else Folk.done(p)}
    const nm=L=>L.map(p=>p.name).join(' and ');for(const p of dead)Folk.die(p,'killed by falling rock in the mine');
    Folk.event(t,'The '+Settle.def(m).name.toLowerCase()+' at '+t.camp.name+' came down: '+why+'.'+(dead.length?' '+nm(dead)+' died under the rock.':'')+(in_.length?' '+nm(in_)+(in_.length>1?' are':' is')+' trapped below, and the village runs to dig.':dead.length?'':' Nobody was hurt.'),'disaster');
    t.mineDead=(t.mineDead||0)+dead.length;this.call(t,m)},
  held(m){return Folk.list.filter(p=>p.trap===m.id&&!p.dead)},
  /* everyone near who can hold a shovel */
  call(t,m){const n=this.held(m).length?7:0;if(!n)return;const have=Folk.member(t,q=>q.state==='dig'&&q.tgt===m.id).length;
    Folk.member(t,q=>q.age>=14&&q.age<60&&q.hp>.45&&!q.trap&&!q.war&&!q.trade&&!q.away&&!q.ship&&!q.crew&&!q.pilgrim&&!q.refuge&&!(q.preg>.4)&&q.state!=='dig'&&q.state!=='carried'&&q.thirst<.6&&q.hunger<.75&&Math.hypot(q.x-m.x,q.y-m.y)<34)
      .sort((a,b)=>Math.hypot(a.x-m.x,a.y-m.y)-Math.hypot(b.x-m.x,b.y-m.y)).slice(0,Math.max(0,n-have)).forEach(q=>{q.inside=0;Folk.drop(q);this.goDig(q,m)})},
  clear(t,m){const H=this.held(m);if(H.length&&m.dug>34){for(const p of H){this.free(p);const d=Settle.door(m);p.x=d[0]+(Math.random()-.5)*.6;p.y=d[1]+.3;Folk.note(p,'Was dug out of the fallen mine alive')}
      Folk.event(t,H.map(p=>p.name).join(' and ')+(H.length>1?' were':' was')+' dug out of the mine at '+t.camp.name+' alive, after '+Math.max(1,Math.round((W.time-m.shut)/DAY*24))+' hours in the dark.','life');t.dugOut=(t.dugOut||0)+H.length;if(typeof Statecraft!=='undefined')Statecraft.mem(t,'commons',4)}
    const w=2;if(m.dug>52&&(t.res.wood||0)>=w){t.res.wood-=w;Econ.flow(t,'wood',-w);m.shut=0;m.dug=0;m.prop=1;m.dmg=Math.min(m.dmg||0,.1);for(const q of Folk.member(t,q=>q.state==='dig'&&q.tgt===m.id))Folk.done(q);Folk.event(t,'The mine at '+t.camp.name+' was cleared and propped with new timber.','building')}},
  free(p){p.trap=0;p.trapT=0;p.inside=0;p.commit=0;p.state='idle';p.stT=0;p.think=0},
  /* ---------- gold ---------- */
  /* someone out in the hills sees it glitter */
  prospect(t,ppl){if(t.goldAt||t.moving)return;const K=t.knows||{};for(const l of this.lodes){if(l.k!=='gold'||l.left<=1)continue;const d=Math.hypot(l.x-t.camp.x,l.y-t.camp.y);if(d>21)continue;if(l.by&&l.by!==t.id&&Folk.tribes.has(l.by)&&Folk.tribes.get(l.by).goldAt===l.id)continue;
      if(Math.random()>.006*(1.5-d/21)*(K.smelting?1.7:1)*(ppl.some(p=>p.role==='miner')?1.6:1)||!this.near(t,l.x,l.y))continue;this.strike(t,l,ppl);return}},
  strike(t,l,ppl){const F=(ppl||Folk.member(t)).filter(p=>p.age>=8&&!p.trap),p=F[Math.floor(Math.random()*F.length)];if(!p)return;t.goldAt=l.id;l.by=t.id;l.found=l.found||W.time;t.res.gold=(t.res.gold||0)+.15;
    const how=Hydro.at&&Eco.Wet&&(()=>{for(let k=0;k<12;k++){const a=k/12*6.283,i=Eco.idx({x:l.x+Math.cos(a)*4,y:l.y+Math.sin(a)*4});if(Eco.Wet[i])return 1}return 0})()?'saw something shine in the gravel of a stream':'turned over a stone in the hills and saw it glitter';
    Folk.event(t,p.name+' '+how+' near '+t.camp.name+': gold.','discovery');Folk.note(p,'Found gold in the hills');
    if(!this.goldKnown){this.goldKnown=1;History.add(t,'Gold was found for the first time, by '+p.name+' of the '+t.name+'.','economy')}DV.emit('goldFound',t,l,p)},
  /* what gold is made into: the chief's circlet, an image for the holy ground, coin */
  goldJob(t,s){const g=t.res.gold||0,U=t.goldUse||{};if(!(t.res.wood>=.5))return'';if(!U.crown&&g>=1.5&&Folk.byId.get(t.chief))return'crown';if((s.lv||1)>=2&&!U.idol&&g>=2.5&&t.holy&&t.holy.level>=1&&!t.holy.defiled)return'idol';
    if((s.lv||1)>=2&&!U.coin&&g>=4&&t.knows.writing&&t.era>=3)return'coin';return''},
  goldDone(p,t){const s=this.smithy(t),k=s&&this.goldJob(t,s);if(!k)return;const U=t.goldUse||(t.goldUse={}),c={crown:1.2,idol:2.2,coin:3}[k];t.res.gold-=c;Econ.flow(t,'gold',-c);t.res.wood-=.5;U[k]=W.time;const ch=Folk.byId.get(t.chief);
    if(k==='crown'){Folk.event(t,p.name+' hammered a circlet of gold for '+Lang.title(t.lang,'chief')+' '+ch.name+'. Whoever leads the '+t.name+' will wear it.','culture');if(typeof Statecraft!=='undefined'){for(const f of['commons','elders','warriors'])Statecraft.mem(t,f,5)}}
    else if(k==='idol'){t.holy.idol=W.time;t.holy.san=Math.min(1,t.holy.san+.15);if(t.faith)t.faith.dev=Math.min(1,t.faith.dev+.05);Folk.event(t,'A golden image was set up at '+t.holy.name+', the holy ground of the '+t.name+'.','faith');if(typeof Statecraft!=='undefined')Statecraft.mem(t,'priests',10)}
    else{const first=!this.coined;this.coined=1;Folk.event(t,'The '+t.name+' struck their first coins, small gold pieces with the mark of '+t.camp.name+'.'+(first?' No people in the world had done this before.':''),'economy');History.add(t,'The '+t.name+' struck coins of gold.','economy');if(typeof Statecraft!=='undefined')Statecraft.mem(t,'merchants',12)}},
  coin(t){return!!(t&&t.goldUse&&t.goldUse.coin)},
  /* how much a people is worth robbing (War.motive) */
  envy(t){return Math.min(14,(t.res&&t.res.gold||0)*1.4+(t.goldAt?4:0))},
  /* ---------- the works of the crafts ----------
     A growing village never has houses enough, and as long as the houses came first the kiln, the smithy, the mill and
     the halls were put off for a lifetime. A larger village sets a few people apart for them. */
  works(t,ppl){let b=Settle.byId.get(t.craftPj);if(b&&(b.done||b.gone||b.tribe!==t.id))b=null;if(!b)t.craftPj=0;t.craftCrew=t.craftCrew||[];
    const first=!Settle.of(t).some(q=>q.kind==='kiln_house'&&q.done)||t.knows.smelting&&!this.lv(t),fd=Econ.days(t,ppl.length);   /* the first kiln and the first forge do not wait for years of plenty */
    if(t.moving||t.camp.kind!=='village'&&!(first&&t.camp.kind==='permanent')||ppl.length<(first?14:18)||fd<(first?1:3)){t.craftCrew=[];if(b){b.idleT=(b.idleT||0)+Math.min(DAY,W.time-(t.wkT||W.time))}t.wkT=W.time;return}
    t.wkT=W.time;   /* hungry days, when nobody can be spared, do not count against the work */
    if(b&&b.idleW!==(b.lastWork||0)){b.idleW=b.lastWork||0;b.idleT=0}
    if(b&&W.time-Math.max(b.lastWork||0,b.gotT||0,b.started)-(b.idleT||0)>DAY*(b.prog>0?14:9)){for(const k in b.got)t.res[k]=(t.res[k]||0)+b.got[k];(t.noSite||(t.noSite={}))[b.kind]=W.time;Settle.remove(b);b=null;t.craftPj=0}
    if(!b&&W.time>=(t.craftT||0)){t.craftT=W.time+DAY*.5;const Q=Settle.of(t),w=(t.res.grain||0)>5&&!Q.some(q=>/granary/.test(q.kind))?{kind:t.id%2?'wicker_granary':'granary',why:'the grain is spoiling in baskets'}:Tech.need(t,ppl,Q),pj=Settle.byId.get(t.project);
      if(w&&!/^(shelter|seat)$/.test(SHELTER[w.kind].cat)&&!(pj&&pj.kind===w.kind)&&!(t.noSite&&W.time-(t.noSite[w.kind]||-1e9)<YEAR)){const keep=t.project;b=Settle.start(t,w.kind,w.why,w);t.project=keep;if(b){b.craft=1;t.craftPj=b.id}else(t.noSite||(t.noSite={}))[w.kind]=W.time}}
    t.craftCrew=b?ppl.filter(p=>p.age>=15&&p.age<55&&p.hp>.5&&!(p.preg>.5)&&!p.mc&&!p.trap&&!p.trade&&!p.away&&!p.ship&&!p.crew&&!p.pilgrim&&!p.refuge&&!(t.builders&&t.builders.has(p.id))&&/^(gatherer|builder|hunter|potter|miner|fisher)$/.test(p.role)).sort((a,c)=>(c.skill.build||0)-(a.skill.build||0)).slice(0,fd<3?2:ppl.length>=36?4:3).map(p=>p.id):[]},
  build(p,t){if(!t.craftCrew||!t.craftCrew.includes(p.id))return false;const b=Settle.byId.get(t.craftPj);return!!(b&&!b.done&&Settle.job(p,t,b))},
  /* ---------- the clock ---------- */
  tribe(t,ppl){const r=Econ.res(t);this.adopt(t);t.smL=this.lv(t);
    /* a far mine is the party's business once the timber has been carried out: the village goes on with its own building */
    for(const b of Settle.of(t))if(b.afar&&!b.done){if(t.project===b.id&&!Settle.missing(b))t.project=0;else if(t.project!==b.id&&W.time-Math.max(b.lastWork||0,b.gotT||0,b.started)>YEAR*1.5){Settle.remove(b);(t.noSite||(t.noSite={}))[b.kind]=W.time;Folk.event(t,'The unfinished '+Settle.def(b).name.toLowerCase()+' in the hills was given up.','building')}}
    if(t.camp&&!t.moving){this.prospect(t,ppl);this.party(t,ppl)}
    this.works(t,ppl);
    if(t.goldAt){const l=this.lodes.find(q=>q.id===t.goldAt);if(!l||l.left<=0||Math.hypot(l.x-t.camp.x,l.y-t.camp.y)>26||!Way.joined(t.camp.x,t.camp.y,l.x,l.y))t.goldAt=0}
    if(t.arms>0&&!t.mil)t.arms=Math.max(0,t.arms*.9988);t.armC=cl((t.arms||0)/Math.max(1,this.fighters(t)));
    /* a ruler's purse: gold beyond what the smith needs pays the court and the works */
    if(t.era>=3&&(r.gold||0)>5&&(t.treasury||0)<60){const x=Math.min(.12,(r.gold-5)*.05);r.gold-=x;Econ.flow(t,'gold',-x);t.treasury=(t.treasury||0)+x*14}
    for(const m of Settle.of(t))if(m.done&&(m.kind==='cave_mine'||m.kind==='gold_mine')&&m.dmg>.5&&!m.shut)this.fall(t,m,'nobody had mended the works')},
  /* mines and smithies from worlds saved before there were levels and veins */
  adopt(t){for(const b of Settle.of(t)){if(b.kind!=='cave_mine'&&b.kind!=='gold_mine'&&b.kind!=='smithy')continue;if(!b.lv)b.lv=1;if(b.kind==='smithy'&&b.lv===1&&b.done&&b.look)continue;if(!b.look){b.look=1;b.skin=Skins.pick(b);if(b.done)this.wipe(b)}
      if(b.kind==='cave_mine'&&!b.lode){const l=this.ore(b.x,b.y,1);b.lode=l.id;if(b.prop==null)b.prop=1}}},
  tick(dt){this.sacc+=dt;if(this.sacc>=2){this.sacc=0;
      for(const p of Folk.list){if(!p.trap||p.dead)continue;const m=Settle.byId.get(p.trap);if(!m||!m.shut||m.gone){this.free(p);continue}p.state='trapped';p.inside=m.id;p.commit=1e9;const t=Folk.tribes.get(p.tribe);
        if(W.time-p.trapT>DAY*1.4){p.trap=0;Folk.die(p,'buried in the fallen mine');if(t)Folk.event(t,'They dug too slowly: '+p.name+' was dead when they reached the bottom of the mine.','death');continue}
        if(t)this.call(t,m)}}
    this.acc+=dt;if(this.acc<DAY/4)return;this.acc=0;this.holes();Turns.go('mining',[...Folk.tribes.values()],DAY/6,t=>{if(t.camp&&t.members.size)this.tribe(t,Folk.member(t))})},
  /* ---------- what the god reads ---------- */
  crew(m){return Folk.list.filter(p=>p.mc&&p.mc.m===m.id)},
  /* ---------- the ground a mine or a forge stands on ----------
     Their pictures lie wide on the ground, so nothing may grow on them (nor tall trees just in front of them), and
     nobody, man or beast, walks across the mouth of a pit. */
  WIDE:/^(cave_mine|gold_mine|smithy)$/,
  uv(b,x,y){const dx=x-b.x,dy=y-b.y+.3;return[(dx-dy)*Math.SQRT1_2,(dx+dy)*Math.SQRT1_2/2]},
  cover(b,x,y,h){const f=Settle.def(b).foot,[u,v]=this.uv(b,x,y),a=u/(f*.56),c=v/(f*.31);return a*a+c*c<1||h>1.2&&v>0&&v<f*.24+h*.8&&Math.abs(u)<f*.46},
  wipe(b){const V=W.veg,N=W.N,f=Settle.def(b).foot,R=Math.ceil(f*.5+3);if(!V||!V.cell)return;const hit=new Set();
    for(let y=Math.max(0,(b.y-R)|0);y<=Math.min(N-1,(b.y+R)|0);y++)for(let x=Math.max(0,(b.x-R)|0);x<=Math.min(N-1,(b.x+R)|0);x++){const i=y*N+x;for(const L of[V.cell,V.pcell]){const a=L[i];if(!a)continue;const keep=[];
      for(const t of a){const d=DV.trees[t.d];if(this.cover(b,t.x,t.y,d&&!d.prop?d.h*(t.s||1):0)){t.dead=1;hit.add(V.chunkOf(x,y))}else keep.push(t)}L[i]=keep.length?keep:null}}
    for(const ch of hit)if(ch){ch.trees=ch.trees.filter(t=>!t.dead);ch.ver++;ch.sorted=false}},
  /* the open mouths of the mines, as cells nobody can step on */
  holes(force){const N=W.N,L=Settle.list.filter(b=>(b.kind==='cave_mine'||b.kind==='gold_mine')&&b.done);let key=N;for(const b of L)key=(key*31+b.id*8+(b.lv||1))|0;if(!force&&key===this.hk&&Eco.Hole&&Eco.Hole.length===N*N)return;this.hk=key;
    const H=Eco.Hole=new Uint8Array(N*N);for(const b of L){const f=Settle.def(b).foot,big=b.lv===2,dv=big?-.02:.02,U=f*(big?.29:.17),V=f*(big?.12:.085),D=Settle.door(b);
      for(let y=(b.y-4)|0;y<=b.y+4;y++)for(let x=(b.x-4)|0;x<=b.x+4;x++){if(x<0||y<0||x>=N||y>=N)continue;const[u,v]=this.uv(b,x+.5,y+.5),a=u/U,c=(v-f*dv)/V;if(a*a+c*c<1&&!((D[0]|0)===x&&(D[1]|0)===y))H[y*N+x]=1}}
    W.brv=(W.brv||0)+1},
  bar(v,c){return'<span class="prog"><i style="width:'+Math.round(cl(v)*100)+'%;background:'+c+'"></i></span>'},
  house(b){const t=Folk.tribes.get(b.tribe);
    if(b.kind==='smithy'){if(!b.done||!t)return'';const S=Folk.member(t,p=>p.role==='smith'),r=t.res;return'<span>Smiths</span><b>'+(S.map(p=>PeopleUI.who(p.id)+' ('+(FOLK_STATE[p.state]||p.state).toLowerCase()+')').join(', ')||'nobody at the anvil')+'</b><span>Works</span><b>'+Tech.metalName(Tech.grade(t))+' &middot; '+(r.ore||0).toFixed(1)+' ore, '+(r.metal||0).toFixed(1)+' metal in stock'+(t.arms>=1?' &middot; '+Math.floor(t.arms)+' weapons forged':'')+'</b><span>Fire</span><b>'+(b.hot&&W.time-b.hot<12?'roaring':b.hot&&W.time-b.hot<DAY?'banked':'cold')+'</b>'}
    if(b.kind!=='cave_mine'&&b.kind!=='gold_mine')return'';const l=this.lode(b),au=b.kind==='gold_mine';if(!l)return'';if(b.spent)return'<span>Vein</span><b>worked out</b>';
    const B=t?Folk.member(t,p=>p.tgt===b.id&&(p.state==='mine'||p.state==='mineGold')||p.trap===b.id):[],D=t?Folk.member(t,p=>p.state==='dig'&&p.tgt===b.id):[];
    return'<span>Vein</span><b>'+VEIN_NAME(l.rich)+(au?' in gold ':' in ore ')+this.bar(l.left/l.full,au?'#e2b33c':'#a07050')+' '+Math.round(l.left/l.full*100)+'% left</b>'+(b.done?'<span>Brought up</span><b>'+(b.out||0).toFixed(au?1:0)+(au?' of gold':' loads of ore')+'</b><span>Timbers</span><b>'+this.bar(b.prop==null?1:b.prop,b.prop<.35?'#c0503c':'#9a7a4a')+(b.prop<.35?' rotten: the roof may come down':b.prop<.62?' worn':' sound')+'</b>'+
      (b.shut?'<span>State</span><b style="color:#ff9f6a">fallen in'+(D.length?', '+D.length+' digging':'')+'</b>':'')+(b.afar?'<span>The way there</span><b>too far for a day: '+(this.crew(b).map(p=>PeopleUI.who(p.id)).join(', ')||'no party')+' out there now</b>':'')+(B.length?'<span>Below</span><b>'+B.map(p=>PeopleUI.who(p.id)+(p.trap?' (trapped)':'')).join(', ')+'</b>':'')+(b.falls?'<span>Cave-ins</span><b>'+b.falls+'</b>':''):'')},
  panel(t){const M=this.mineOf(t),G=this.goldMine(t),S=this.smithy(t),U=t.goldUse||{},g=t.goldAt&&this.lodes.find(l=>l.id===t.goldAt);if(!M&&!G&&!S&&!g)return'';const a=(b)=>'<a data-b="'+b.id+'">'+Settle.def(b).name+'</a>',st=m=>{const l=this.lode(m);return a(m)+(m.shut?' <span style="color:#ff9f6a">(fallen in)</span>':l?' ('+VEIN_NAME(l.rich)+' vein, '+Math.round(l.left/l.full*100)+'% left)':'')};
    const made=[U.crown&&'a circlet for the chief',U.idol&&'a golden image',U.coin&&'coin'].filter(Boolean);
    return(M?'<span>Mine</span><b>'+st(M)+'</b>':'')+(G?'<span>Gold</span><b>'+st(G)+'</b>':g?'<span>Gold</span><b>found in the hills, '+Math.round(Math.hypot(g.x-t.camp.x,g.y-t.camp.y))+' steps from the fire</b>':'')+(S?'<span>Smithy</span><b>'+a(S)+(t.arms>=1?' &middot; arms for '+Math.round((t.armC||0)*100)+'% of the warriors':'')+'</b>':'')+(made.length?'<span>Made of gold</span><b>'+made.join(', ')+'</b>':'')+(t.mineDead?'<span>Lost in the mine</span><b>'+t.mineDead+(t.dugOut?' &middot; '+t.dugOut+' dug out alive':'')+'</b>':'')},
  /* ---------- the glitter of gold in the hills ---------- */
  ground(vis){const K=W.K,pc=K*cam.z;if(pc<9)return;for(const l of this.lodes){if(l.k!=='gold'||l.left<=0||!vis(l))continue;if(Settle.list.some(b=>b.kind==='gold_mine'&&b.lode===l.id))continue;const R=rng(l.id*977);
      for(let k=0;k<9;k++){const a=R()*6.283,d=.25+R()*1.25,x=(l.x+Math.cos(a)*d)*K,y=(l.y+Math.sin(a)*d)*K,s=(.07+R()*.09)*K;
        ctx.fillStyle='rgba(30,24,16,.3)';ctx.beginPath();ctx.ellipse(x+s*.35,y+s*.35,s*1.3,s,a,0,6.283);ctx.fill();ctx.fillStyle=k%2?'#8d8375':'#a2978a';ctx.beginPath();ctx.ellipse(x,y,s*1.3,s,a,0,6.283);ctx.fill();
        ctx.fillStyle='#e9bd45';ctx.beginPath();ctx.ellipse(x+s*.2,y-s*.1,s*.5,s*.28,a+.6,0,6.283);ctx.fill();ctx.fillStyle='#fff0a8';ctx.beginPath();ctx.arc(x+s*.05,y-s*.18,s*.16,0,6.283);ctx.fill()}}},
};
DV.on('worldBuilt',()=>{Mining.goldKnown=0;Mining.firstGold=0;Mining.coined=0;Mining.reset()});
DV.on('simStep',sd=>{if(W&&Folk.tribes)Mining.tick(sd)});
{const D0=Folk.decide;Folk.decide=function(p){if(p.trap)return;if(p.mc&&!p.war&&!p.dead&&Mining.camp(p))return;return D0.apply(this,arguments)};
 const C0=Settle.clearAround;Settle.clearAround=function(b){C0.apply(this,arguments);if(Mining.WIDE.test(b.kind))Mining.wipe(b)};
 const L0=Settle.leave;Settle.leave=function(t){for(const p of Folk.member(t)){if(p.trap)Mining.free(p);if(p.mc)Mining.home(p)}t.goldAt=0;return L0.apply(this,arguments)};
 if(typeof Disaster!=='undefined'&&Disaster.damage){const D1=Disaster.damage;Disaster.damage=function(b,v,how){const r=D1.apply(this,arguments);if(how==='quake'&&v>.12&&b&&b.done&&b.tribe&&(b.kind==='cave_mine'||b.kind==='gold_mine')){const t=Folk.tribes.get(b.tribe);if(t)Mining.fall(t,b,'the earth shook')}return r}}}

;
